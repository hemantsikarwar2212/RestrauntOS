import { EventBus } from '../core/event-bus.js';
import { Invoice, PaymentMode, POSOrder, POSOrderItem, RestaurantTable } from './types.js';

export class BillingService {
  private tables = new Map<number, RestaurantTable>();
  private orders = new Map<string, POSOrder>();
  private invoices = new Map<string, Invoice>();
  private orderCounter = 100;

  constructor(private eventBus: EventBus, tableCount: number = 6) {
    this.initTables(tableCount);
  }

  private initTables(count: number): void {
    for (let i = 1; i <= count; i++) {
      this.tables.set(i, {
        tableNumber: i,
        qrHash: `qr-table-${i}-${Math.random().toString(36).slice(2, 8)}`,
        status: 'vacant',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  getAllTables(): RestaurantTable[] {
    return Array.from(this.tables.values());
  }

  getTable(tableNumber: number): RestaurantTable | undefined {
    return this.tables.get(tableNumber);
  }

  async addOrderToTable(tableNumber: number, items: POSOrderItem[]): Promise<POSOrder> {
    const table = this.tables.get(tableNumber);
    if (!table) throw new Error(`Table #${tableNumber} does not exist`);

    const orderId = `ord-${Date.now()}`;
    const orderNumber = ++this.orderCounter;
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const order: POSOrder = {
      orderId,
      orderNumber,
      tableNumber,
      orderType: 'dine_in',
      items,
      subtotal,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    this.orders.set(orderId, order);
    table.status = 'occupied';
    table.currentOrderId = orderId;
    table.updatedAt = new Date().toISOString();

    await this.eventBus.publish({
      topic: 'order.created',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        tableNumber: order.tableNumber,
        items: order.items,
        subtotal: order.subtotal,
      },
    });

    return order;
  }

  requestBillAtCounter(tableNumber: number): { tableNumber: number; orderId: string; subtotal: number } {
    const table = this.tables.get(tableNumber);
    if (!table || !table.currentOrderId) {
      throw new Error(`Table #${tableNumber} has no active order`);
    }

    const order = this.orders.get(table.currentOrderId);
    if (!order) throw new Error(`Active order not found for Table #${tableNumber}`);

    table.status = 'bill_requested';
    table.updatedAt = new Date().toISOString();
    order.status = 'bill_requested';

    return {
      tableNumber,
      orderId: order.orderId,
      subtotal: order.subtotal,
    };
  }

  generateInvoice(
    tableNumber: number,
    options?: { discountAmount?: number; taxRatePercentage?: number }
  ): Invoice {
    const table = this.tables.get(tableNumber);
    if (!table || !table.currentOrderId) {
      throw new Error(`Table #${tableNumber} has no active order`);
    }

    const order = this.orders.get(table.currentOrderId);
    if (!order) throw new Error(`Order for Table #${tableNumber} not found`);

    const discountAmount = options?.discountAmount || 0;
    const taxRatePercentage = options?.taxRatePercentage ?? 5.0; // Standard 5% Restaurant GST
    const taxableAmount = Math.max(0, order.subtotal - discountAmount);
    const taxAmount = Math.round((taxableAmount * (taxRatePercentage / 100)) * 100) / 100;
    const totalAmount = Math.round((taxableAmount + taxAmount) * 100) / 100;

    const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${order.orderNumber}`;

    const invoice: Invoice = {
      invoiceNumber,
      orderId: order.orderId,
      tableNumber,
      subtotal: order.subtotal,
      discountAmount,
      taxRatePercentage,
      taxAmount,
      totalAmount,
      createdAt: new Date().toISOString(),
    };

    this.invoices.set(invoiceNumber, invoice);
    return invoice;
  }

  async settleTablePayment(
    tableNumber: number,
    payment: {
      paymentMode: PaymentMode;
      amountPaid: number;
      paymentReference?: string;
      cashierId: string;
    }
  ): Promise<{ status: string; invoice: Invoice }> {
    const table = this.tables.get(tableNumber);
    if (!table || !table.currentOrderId) {
      throw new Error(`Table #${tableNumber} has no active order to settle`);
    }

    const invoice = this.generateInvoice(tableNumber);
    invoice.paymentMode = payment.paymentMode;
    invoice.paymentReference = payment.paymentReference;

    const order = this.orders.get(table.currentOrderId);
    if (order) {
      order.status = 'paid';
    }

    // Reset table back to vacant
    table.status = 'vacant';
    const settledOrderId = table.currentOrderId;
    table.currentOrderId = undefined;
    table.updatedAt = new Date().toISOString();

    await this.eventBus.publish({
      topic: 'order.paid',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: settledOrderId,
        invoiceNumber: invoice.invoiceNumber,
        tableNumber,
        amount: payment.amountPaid,
        paymentMode: payment.paymentMode,
        cashierId: payment.cashierId,
      },
    });

    return { status: 'paid', invoice };
  }
}
