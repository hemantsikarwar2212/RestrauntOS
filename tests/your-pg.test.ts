import { describe, it, expect, beforeEach, vi } from 'vitest';
import { YourPG } from '../src/payment/your-pg';
import { EventBus } from '../src/core/event-bus';

describe('yourPG (Zero-Provider Direct Payment Engine)', () => {
  let eventBus: EventBus;
  let pg: YourPG;

  beforeEach(() => {
    eventBus = new EventBus();
    pg = new YourPG('cavernhearth@okaxis', 'Cavern Hearth Restaurant', eventBus);
  });

  it('should create dynamic UPI intent with pre-filled amount and invoice ref', () => {
    const intent = pg.createPaymentIntent({
      invoiceNumber: 'INV-202611-0089',
      tableNumber: 3,
      amount: 714.0,
      channel: 'UPI_INTENT_QR',
      note: 'Table 3 Feast',
    });

    expect(intent.transactionId).toBeDefined();
    expect(intent.status).toBe('PENDING');
    expect(intent.upiUri).toContain('upi://pay?');
    expect(intent.upiUri).toContain('am=714.00');
    expect(intent.upiUri).toContain('tr=INV-202611-0089');
  });

  it('should settle UPI payment when valid bank UTR is confirmed', () => {
    const intent = pg.createPaymentIntent({
      invoiceNumber: 'INV-202611-0089',
      amount: 714.0,
      channel: 'UPI_INTENT_QR',
    });

    const receipt = pg.settleTransaction(intent.transactionId, {
      channel: 'UPI_INTENT_QR',
      amountReceived: 714.0,
      referenceNumber: 'UTR492049281920',
      cashierId: 'staff-01',
    });

    expect(receipt.isVerified).toBe(true);
    expect(receipt.referenceNumber).toBe('UTR492049281920');
    expect(pg.getTransaction(intent.transactionId)?.status).toBe('CONFIRMED');
  });

  it('should handle cash payments and compute change accurately', () => {
    const intent = pg.createPaymentIntent({
      invoiceNumber: 'INV-202611-0090',
      amount: 620.0,
      channel: 'CASH',
    });

    // Customer hands ₹1,000 note
    const receipt = pg.settleTransaction(intent.transactionId, {
      channel: 'CASH',
      amountReceived: 1000.0,
      cashierId: 'staff-02',
    });

    expect(receipt.cashReceived).toBe(1000.0);
    expect(receipt.changeReturned).toBe(380.0);
  });

  it('should settle split-tender payments atomically', () => {
    const intent = pg.createPaymentIntent({
      invoiceNumber: 'INV-202611-0091',
      amount: 1000.0,
      channel: 'SPLIT_TENDER',
    });

    const receipt = pg.settleTransaction(intent.transactionId, {
      channel: 'SPLIT_TENDER',
      amountReceived: 1000.0,
      cashierId: 'staff-01',
      splitDetails: [
        { channel: 'UPI_INTENT_QR', amount: 600.0, reference: 'UTR1122334455' },
        { channel: 'CASH', amount: 400.0 },
      ],
    });

    expect(receipt.isVerified).toBe(true);
    expect(receipt.splitDetails).toHaveLength(2);
    expect(receipt.totalAmount).toBe(1000.0);
  });
});
