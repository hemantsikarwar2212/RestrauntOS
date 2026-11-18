export interface CashChangeResult {
  billAmount: number;
  cashReceived: number;
  changeToReturn: number;
  isExact: boolean;
}

export class CounterPayment {
  static calculateCashChange(billAmount: number, cashReceived: number): CashChangeResult {
    if (cashReceived < billAmount) {
      throw new Error(`Insufficient cash received. Needed: ₹${billAmount}, Received: ₹${cashReceived}`);
    }

    const change = Math.round((cashReceived - billAmount) * 100) / 100;

    return {
      billAmount,
      cashReceived,
      changeToReturn: change,
      isExact: change === 0,
    };
  }
}
