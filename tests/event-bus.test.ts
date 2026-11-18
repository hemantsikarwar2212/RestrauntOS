import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../src/core/event-bus';
import { DomainEvent } from '../src/core/types';

describe('EventBus (Decoupled Pub/Sub)', () => {
  it('should deliver published events to subscribed handlers', async () => {
    const bus = new EventBus();
    const handler = vi.fn();

    bus.subscribe('order.created', handler);

    const testEvent: DomainEvent<'order.created', { orderId: string; tableNumber: number }> = {
      topic: 'order.created',
      timestamp: new Date().toISOString(),
      payload: { orderId: 'ord-101', tableNumber: 3 },
    };

    await bus.publish(testEvent);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(testEvent);
  });

  it('should allow unsubscribing handlers', async () => {
    const bus = new EventBus();
    const handler = vi.fn();

    const unsubscribe = bus.subscribe('order.created', handler);

    unsubscribe();

    await bus.publish({
      topic: 'order.created',
      timestamp: new Date().toISOString(),
      payload: { orderId: 'ord-102', tableNumber: 1 },
    });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should not throw if no subscribers exist for an event', async () => {
    const bus = new EventBus();
    await expect(
      bus.publish({
        topic: 'stock.depleted',
        timestamp: new Date().toISOString(),
        payload: { ingredientId: 'ing-1', remainingStock: 0 },
      })
    ).resolves.not.toThrow();
  });
});
