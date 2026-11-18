import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BillingService } from '../src/pos/billing-service';
import { UPIGenerator } from '../src/pos/upi-generator';
import { CounterPayment } from '../src/pos/counter-payment';
import { EventBus } from '../src/core/event-bus';

describe('POS Billing, Tables & Counter Payment', () => {
  let eventBus: EventBus;
  let billingService: BillingService;

  beforeEach(() => {
    eventBus = new EventBus();
    billingService = new BillingService(eventBus, 6); // 6 tables initialized
  });

  it('should initialize 6 tables in vacant state', () => {
    const tables = billingService.getAllTables();
    expect(tables).toHaveLength(6);
    expect(tables[0].tableNumber).toBe(1);
    expect(tables[0].status).toBe('vacant');
    expect(tables[5].tableNumber).toBe(6);
  });

  it('should add orders to a table and transition status to occupied', async () => {
    const order = await billingService.addOrderToTable(3, [
      { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 2, unitPrice: 340.0 },
      { menuItemId: 'dish-2', menuItemName: 'Garlic Naan', quantity: 4, unitPrice: 60.0 },
    ]);

    expect(order.tableNumber).toBe(3);
    expect(order.subtotal).toBe(680.0 + 240.0); // 920.0
    expect(billingService.getTable(3)?.status).toBe('occupied');
  });

  it('should generate GST compliant invoice with subtotal, 5% GST, and discounts', async () => {
    await billingService.addOrderToTable(3, [
      { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 1, unitPrice: 300.0 },
    ]);

    const invoice = billingService.generateInvoice(3, { discountAmount: 20.0 });
    // Subtotal: 300
    // After discount: 280
    // 5% GST: 14.0
    // Total: 294.0
    expect(invoice.subtotal).toBe(300.0);
    expect(invoice.discountAmount).toBe(20.0);
    expect(invoice.taxAmount).toBe(14.0);
    expect(invoice.totalAmount).toBe(294.0);
  });

  it('should generate valid dynamic UPI intent QR string with pre-filled amount and invoice ref', () => {
    const upiUri = UPIGenerator.generateIntentString({
      payeeVpa: 'cavernhearth@okicici',
      payeeName: 'Cavern Hearth Restaurant',
      invoiceNumber: 'INV-202611-0042',
      amount: 620.0,
      note: 'Table 3 Feast',
    });

    expect(upiUri).toContain('upi://pay?');
    expect(upiUri).toContain('pa=cavernhearth%40okicici');
    expect(upiUri).toContain('am=620.00');
    expect(upiUri).toContain('tr=INV-202611-0042');
  });

  it('should lock table and trigger counter alert when customer chooses Pay at Counter', async () => {
    await billingService.addOrderToTable(3, [
      { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 1, unitPrice: 340.0 },
    ]);

    const billRequest = billingService.requestBillAtCounter(3);
    expect(billRequest.tableNumber).toBe(3);
    expect(billingService.getTable(3)?.status).toBe('bill_requested');
  });

  it('should calculate cash return change accurately', () => {
    // Bill ₹620, customer pays ₹1,000 note
    const change = CounterPayment.calculateCashChange(620.0, 1000.0);
    expect(change.changeToReturn).toBe(380.0);
    expect(change.isExact).toBe(false);

    // Exact pay
    const exactChange = CounterPayment.calculateCashChange(620.0, 620.0);
    expect(exactChange.changeToReturn).toBe(0.0);
    expect(exactChange.isExact).toBe(true);
  });

  it('should settle table payment, emit order.paid, and reset table to vacant', async () => {
    const paidListener = vi.fn();
    eventBus.subscribe('order.paid', paidListener);

    await billingService.addOrderToTable(3, [
      { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 1, unitPrice: 300.0 },
    ]);

    const settled = await billingService.settleTablePayment(3, {
      paymentMode: 'cash',
      amountPaid: 315.0, // 300 + 5% GST = 315
      cashierId: 'staff-01',
    });

    expect(settled.status).toBe('paid');
    expect(billingService.getTable(3)?.status).toBe('vacant');
    expect(paidListener).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: 'order.paid',
        payload: expect.objectContaining({
          tableNumber: 3,
          amount: 315.0,
        }),
      })
    );
  });
});
