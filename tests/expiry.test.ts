import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExpiryEvaluator } from '../src/inventory/expiry-evaluator';
import { EventBus } from '../src/core/event-bus';

describe('ExpiryEvaluator (Perishable Hygiene Engine)', () => {
  let eventBus: EventBus;
  let evaluator: ExpiryEvaluator;

  beforeEach(() => {
    eventBus = new EventBus();
    evaluator = new ExpiryEvaluator(eventBus);
  });

  it('should categorize fresh batches correctly', () => {
    const today = new Date();
    const expiry = new Date(today);
    expiry.setDate(today.getDate() + 5); // 5 days later

    const status = evaluator.evaluateDate(expiry);
    expect(status).toBe('fresh');
  });

  it('should flag batch as expiring_soon if within 48h warning threshold', () => {
    const today = new Date();
    const expiryTomorrow = new Date(today);
    expiryTomorrow.setDate(today.getDate() + 1);

    const status = evaluator.evaluateDate(expiryTomorrow);
    expect(status).toBe('expiring_soon');
  });

  it('should flag batch as expired_blocked and emit batch.expired when past date', async () => {
    const listener = vi.fn();
    eventBus.subscribe('batch.expired', listener);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const batch = evaluator.registerBatch({
      id: 'batch-dairy-101',
      ingredientId: 'ing-paneer',
      ingredientName: 'Fresh Paneer',
      quantity: 5.0,
      expiryDate: yesterday.toISOString(),
    });

    const results = await evaluator.scanBatches();
    expect(results.expiredCount).toBe(1);

    const evaluated = evaluator.getBatch('batch-dairy-101');
    expect(evaluated?.status).toBe('expired_blocked');
    expect(evaluated?.isSafeForConsumption).toBe(false);

    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: 'batch.expired',
        payload: expect.objectContaining({
          batchId: 'batch-dairy-101',
          ingredientName: 'Fresh Paneer',
          severity: 'critical_hazard',
        }),
      })
    );
  });
});
