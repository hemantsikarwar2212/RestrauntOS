export interface UPIIntentParams {
  payeeVpa: string;
  payeeName: string;
  invoiceNumber: string;
  amount: number;
  note?: string;
  currency?: string;
}

export class UPIGenerator {
  static generateIntentString(params: UPIIntentParams): string {
    const vpa = encodeURIComponent(params.payeeVpa);
    const name = encodeURIComponent(params.payeeName);
    const amount = params.amount.toFixed(2);
    const ref = encodeURIComponent(params.invoiceNumber);
    const note = encodeURIComponent(params.note || `Bill ${params.invoiceNumber}`);
    const currency = params.currency || 'INR';

    return `upi://pay?pa=${vpa}&pn=${name}&am=${amount}&tr=${ref}&tn=${note}&cu=${currency}`;
  }
}
