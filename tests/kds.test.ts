import { describe, it, expect, beforeEach, vi } from 'vitest';
import { KDSService } from '../src/kds/kds-service';
import { EventBus } from '../src/core/event-bus';

describe('KDSService (Chef Kitchen Display Queue & Bump Bar)', () => {
  let eventBus: EventBus;
  let kdsService: KDSService;

  beforeEach(() => {
    eventBus = new EventBus();
    kdsService = new KDSService(eventBus);
  });

  it('should ingest incoming dine-in and takeaway orders into the kitchen queue', async () => {
    await eventBus.publish({
      topic: 'order.created',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: 'ord-201',
        orderNumber: 101,
        orderType: 'dine_in',
        tableNumber: 3,
        items: [
          { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 2, notes: 'Extra spicy' },
          { menuItemId: 'dish-2', menuItemName: 'Garlic Naan', quantity: 4 },
        ],
      },
    });

    const activeTickets = kdsService.getActiveTickets();
    expect(activeTickets).toHaveLength(1);
    expect(activeTickets[0].orderId).toBe('ord-201');
    expect(activeTickets[0].tableNumber).toBe(3);
    expect(activeTickets[0].status).toBe('preparing');
    expect(activeTickets[0].items).toHaveLength(2);
  });

  it('should calculate prep urgency status based on elapsed time', () => {
    const now = Date.now();
    // 5 mins ago -> green
    expect(kdsService.calculateUrgency(new Date(now - 5 * 60 * 1000).toISOString())).toBe('normal_green');
    // 15 mins ago -> amber warning
    expect(kdsService.calculateUrgency(new Date(now - 15 * 60 * 1000).toISOString())).toBe('warning_amber');
    // 25 mins ago -> red critical
    expect(kdsService.calculateUrgency(new Date(now - 25 * 60 * 1000).toISOString())).toBe('critical_red');
  });

  it('should support item-level and ticket-level bump to ready status', async () => {
    const bumpListener = vi.fn();
    eventBus.subscribe('kds.bumped', bumpListener);

    await eventBus.publish({
      topic: 'order.created',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: 'ord-202',
        orderNumber: 102,
        orderType: 'dine_in',
        tableNumber: 1,
        items: [
          { menuItemId: 'dish-1', menuItemName: 'Smoked Paneer Angara', quantity: 1 },
        ],
      },
    });

    // Chef bumps the ticket to ready
    const updated = await kdsService.bumpTicket('ord-202');
    expect(updated.status).toBe('ready');

    expect(bumpListener).toHaveBeenCalledTimes(1);
    expect(bumpListener).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: 'kds.bumped',
        payload: expect.objectContaining({
          orderId: 'ord-202',
          status: 'ready',
        }),
      })
    );
  });

  it('should toggle Item 86 (Out of Stock) emergency kitchen override', () => {
    expect(kdsService.isItem86('dish-mutton-rogan')).toBe(false);

    kdsService.toggleItem86('dish-mutton-rogan', true, 'Shortage of fresh mutton');
    expect(kdsService.isItem86('dish-mutton-rogan')).toBe(true);
    expect(kdsService.getItem86Reason('dish-mutton-rogan')).toBe('Shortage of fresh mutton');

    kdsService.toggleItem86('dish-mutton-rogan', false);
    expect(kdsService.isItem86('dish-mutton-rogan')).toBe(false);
  });
});
