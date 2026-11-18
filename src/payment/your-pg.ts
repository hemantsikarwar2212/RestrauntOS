import { UPIGenerator } from '../pos/upi-generator.js';
import { CounterPayment } from '../pos/counter-payment.js';
import { EventBus } from '../core/event-bus.js';

export type PaymentChannel = 'UPI_INTENT_QR' | 'CASH' | 'CARD_TERMINAL' | 'SPLIT_TENDER';

export interface PaymentIntent {
  transactionId: string;
  invoiceNumber: string;
  tableNumber?: number;
  amount: number;
  currency: string;
  channel: PaymentChannel;
  upiUri?: string;
  createdAt: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REFUNDED';
  metadata?: Record<string, any>;
}

export interface SplitTenderItem {
  channel: 'UPI_INTENT_QR' | 'CASH' | 'CARD_TERMINAL';
  amount: number;
  reference?: string;
}

export interface SettleOptions {
  channel: PaymentChannel;
  amountReceived: number;
  referenceNumber?: string; // UPI UTR or Card auth code
  splitDetails?: SplitTenderItem[];
  cashierId: string;
}

export interface SettlementReceipt {
  transactionId: string;
  invoiceNumber: string;
  tableNumber?: number;
  totalAmount: number;
  channel: PaymentChannel;
  referenceNumber?: string;
  cashReceived?: number;
  changeReturned?: number;
  splitDetails?: SplitTenderItem[];
  settledAt: string;
  cashierId: string;
  isVerified: boolean;
}

/**
 * yourPG: Zero-Provider, Self-Contained Restaurant Payment Engine
 * No third-party payment gateways, zero transaction fees, 100% direct settlement.
 */
export class YourPG {
  private transactions = new Map<string, PaymentIntent>();
  private settledReceipts = new Map<string, SettlementReceipt>();

  constructor(
    private payeeVpa: string,
    private payeeName: string,
    private eventBus: EventBus
  ) {}

  createPaymentIntent(params: {
    invoiceNumber: string;
    tableNumber?: number;
    amount: number;
    channel: PaymentChannel;
    note?: string;
  }): PaymentIntent {
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    let upiUri: string | undefined;
    if (params.channel === 'UPI_INTENT_QR' || params.channel === 'SPLIT_TENDER') {
      upiUri = UPIGenerator.generateIntentString({
        payeeVpa: this.payeeVpa,
        payeeName: this.payeeName,
        invoiceNumber: params.invoiceNumber,
        amount: params.amount,
        note: params.note || `Invoice ${params.invoiceNumber}`,
      });
    }

    const intent: PaymentIntent = {
      transactionId,
      invoiceNumber: params.invoiceNumber,
      tableNumber: params.tableNumber,
      amount: params.amount,
      currency: 'INR',
      channel: params.channel,
      upiUri,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
    };

    this.transactions.set(transactionId, intent);
    return intent;
  }

  settleTransaction(
    transactionId: string,
    options: SettleOptions
  ): SettlementReceipt {
    const intent = this.transactions.get(transactionId);
    if (!intent) {
      throw new Error(`Transaction ${transactionId} not found in yourPG`);
    }

    if (intent.status === 'CONFIRMED') {
      throw new Error(`Transaction ${transactionId} has already been settled`);
    }

    let cashReceived: number | undefined;
    let changeReturned: number | undefined;

    if (options.channel === 'CASH') {
      const changeCalc = CounterPayment.calculateCashChange(intent.amount, options.amountReceived);
      cashReceived = options.amountReceived;
      changeReturned = changeCalc.changeToReturn;
    } else if (options.channel === 'SPLIT_TENDER') {
      if (!options.splitDetails || options.splitDetails.length === 0) {
        throw new Error('Split tender requires splitDetails breakdown');
      }
      const sum = options.splitDetails.reduce((acc, s) => acc + s.amount, 0);
      if (Math.abs(sum - intent.amount) > 0.01) {
        throw new Error(`Split amounts sum (${sum}) does not match total amount (${intent.amount})`);
      }
    } else if (options.channel === 'UPI_INTENT_QR') {
      if (!options.referenceNumber || options.referenceNumber.trim().length === 0) {
        throw new Error('UPI settlement requires 12-digit bank UTR reference');
      }
    }

    intent.status = 'CONFIRMED';

    const receipt: SettlementReceipt = {
      transactionId,
      invoiceNumber: intent.invoiceNumber,
      tableNumber: intent.tableNumber,
      totalAmount: intent.amount,
      channel: options.channel,
      referenceNumber: options.referenceNumber,
      cashReceived,
      changeReturned,
      splitDetails: options.splitDetails,
      settledAt: new Date().toISOString(),
      cashierId: options.cashierId,
      isVerified: true,
    };

    this.settledReceipts.set(transactionId, receipt);

    this.eventBus.publish({
      topic: 'order.paid',
      timestamp: receipt.settledAt,
      payload: {
        transactionId,
        invoiceNumber: intent.invoiceNumber,
        tableNumber: intent.tableNumber,
        amount: intent.amount,
        channel: options.channel,
        referenceNumber: options.referenceNumber,
        cashierId: options.cashierId,
      },
    });

    return receipt;
  }

  getTransaction(transactionId: string): PaymentIntent | undefined {
    return this.transactions.get(transactionId);
  }

  getReceipt(transactionId: string): SettlementReceipt | undefined {
    return this.settledReceipts.get(transactionId);
  }

  getAllSettledReceipts(): SettlementReceipt[] {
    return Array.from(this.settledReceipts.values());
  }
}
