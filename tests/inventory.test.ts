import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InventoryService } from '../src/inventory/inventory-service';
import { EventBus } from '../src/core/event-bus';

describe('InventoryService', () => {
  let eventBus: EventBus;
  let service: InventoryService;

  beforeEach(() => {
    eventBus = new EventBus();
    service = new InventoryService(eventBus);
  });

  it('should add ingredients across required categories and initialize stock', () => {
    const paneer = service.addIngredient({
      id: 'ing-paneer',
      name: 'Fresh Paneer',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 2.0,
      costPerUnit: 350.0,
      isPerishable: true,
      defaultShelfLifeDays: 3,
    });

    const tomato = service.addIngredient({
      id: 'ing-tomato',
      name: 'Roma Tomatoes',
      category: 'veggies',
      unit: 'kg',
      minThreshold: 5.0,
      costPerUnit: 30.0,
      isPerishable: true,
      defaultShelfLifeDays: 5,
    });

    const oil = service.addIngredient({
      id: 'ing-oil',
      name: 'Refined Cooking Oil',
      category: 'cooking_oils',
      unit: 'l',
      minThreshold: 10.0,
      costPerUnit: 120.0,
      isPerishable: false,
    });

    expect(service.getIngredient('ing-paneer')?.name).toBe('Fresh Paneer');
    expect(service.getIngredient('ing-tomato')?.category).toBe('veggies');
    expect(service.getIngredient('ing-oil')?.unit).toBe('l');
    expect(service.getStock('ing-paneer')).toBe(0);
  });

  it('should restock ingredients and update current stock', () => {
    service.addIngredient({
      id: 'ing-paneer',
      name: 'Fresh Paneer',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 2.0,
      costPerUnit: 350.0,
      isPerishable: true,
      defaultShelfLifeDays: 3,
    });

    service.restock('ing-paneer', 5.0, 'supplier invoice #401');
    expect(service.getStock('ing-paneer')).toBe(5.0);
  });

  it('should emit stock.depleted event when stock falls below min threshold', async () => {
    const listener = vi.fn();
    eventBus.subscribe('stock.depleted', listener);

    service.addIngredient({
      id: 'ing-tomato',
      name: 'Roma Tomatoes',
      category: 'veggies',
      unit: 'kg',
      minThreshold: 3.0,
      costPerUnit: 30.0,
      isPerishable: true,
    });

    service.restock('ing-tomato', 4.0, 'initial restock');
    expect(listener).not.toHaveBeenCalled();

    // Deduct below threshold
    await service.deductStock('ing-tomato', 2.0, 'order_bom_deduction');

    expect(service.getStock('ing-tomato')).toBe(2.0);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: 'stock.depleted',
        payload: expect.objectContaining({
          ingredientId: 'ing-tomato',
          remainingStock: 2.0,
          minThreshold: 3.0,
        }),
      })
    );
  });

  it('should log wastage/spoilage with reasons and update stock', () => {
    service.addIngredient({
      id: 'ing-milk',
      name: 'Full Cream Milk',
      category: 'dairy',
      unit: 'l',
      minThreshold: 5.0,
      costPerUnit: 65.0,
      isPerishable: true,
    });

    service.restock('ing-milk', 10.0, 'morning dairy batch');
    service.logWastage('ing-milk', 2.0, 'Curdled due to refrigerator power outage', 'mgr-01');

    expect(service.getStock('ing-milk')).toBe(8.0);
    const logs = service.getWastageLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].notes).toContain('Curdled due to refrigerator');
    expect(logs[0].costImpact).toBe(130.0); // 2 * 65.0
  });
});
