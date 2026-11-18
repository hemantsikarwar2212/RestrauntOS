import { EventBus } from '../core/event-bus.js';
import { ExpiryStatus, InventoryBatch } from './types.js';

export class ExpiryEvaluator {
  private batches = new Map<string, InventoryBatch>();

  constructor(private eventBus: EventBus) {}

  registerBatch(params: {
    id: string;
    ingredientId: string;
    ingredientName: string;
    quantity: number;
    expiryDate: string;
  }): InventoryBatch {
    const status = this.evaluateDate(new Date(params.expiryDate));
    const batch: InventoryBatch = {
      ...params,
      status,
      isSafeForConsumption: status !== 'expired_blocked',
      registeredAt: new Date().toISOString(),
    };

    this.batches.set(batch.id, batch);
    return batch;
  }

  getBatch(id: string): InventoryBatch | undefined {
    return this.batches.get(id);
  }

  evaluateDate(expiryDate: Date): ExpiryStatus {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDate);
    exp.setHours(0, 0, 0, 0);

    const diffMs = exp.getTime() - today.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return 'expired_blocked'; // 🔴 Food Safety Hazard: Expired
    }
    if (diffDays <= 2) {
      return 'expiring_soon'; // 🟡 Urgent: 48h warning
    }
    return 'fresh'; // 🟢 Safe
  }

  async scanBatches(): Promise<{
    freshCount: number;
    expiringSoonCount: number;
    expiredCount: number;
  }> {
    let freshCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    for (const batch of this.batches.values()) {
      const newStatus = this.evaluateDate(new Date(batch.expiryDate));
      batch.status = newStatus;
      batch.isSafeForConsumption = newStatus !== 'expired_blocked';

      if (newStatus === 'expired_blocked') {
        expiredCount++;
        await this.eventBus.publish({
          topic: 'batch.expired',
          timestamp: new Date().toISOString(),
          payload: {
            batchId: batch.id,
            ingredientId: batch.ingredientId,
            ingredientName: batch.ingredientName,
            quantity: batch.quantity,
            expiryDate: batch.expiryDate,
            severity: 'critical_hazard',
          },
        });
      } else if (newStatus === 'expiring_soon') {
        expiringSoonCount++;
      } else {
        freshCount++;
      }
    }

    return { freshCount, expiringSoonCount, expiredCount };
  }
}
