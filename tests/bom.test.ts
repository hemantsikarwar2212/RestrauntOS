import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InventoryService } from '../src/inventory/inventory-service';
import { BOMService } from '../src/inventory/bom-service';
import { StandardBOMStrategy, IBOMCalculationStrategy } from '../src/inventory/bom-strategy';
import { EventBus } from '../src/core/event-bus';

describe('BOMService (Pluggable Recipe Bill of Materials)', () => {
  let eventBus: EventBus;
  let inventoryService: InventoryService;
  let bomService: BOMService;

  beforeEach(() => {
    eventBus = new EventBus();
    inventoryService = new InventoryService(eventBus);
    bomService = new BOMService(inventoryService, eventBus, new StandardBOMStrategy());

    // Setup base stock
    inventoryService.addIngredient({
      id: 'ing-paneer',
      name: 'Paneer Cubes',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 1.0,
      costPerUnit: 350.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-paneer', 5.0); // 5kg

    inventoryService.addIngredient({
      id: 'ing-tomato',
      name: 'Tomato Puree',
      category: 'veggies',
      unit: 'kg',
      minThreshold: 2.0,
      costPerUnit: 40.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-tomato', 10.0); // 10kg

    inventoryService.addIngredient({
      id: 'ing-butter',
      name: 'Cooking Butter',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 0.5,
      costPerUnit: 500.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-butter', 2.0); // 2kg
  });

  it('should link dish recipe with ingredients and yield loss factor', () => {
    bomService.linkRecipe({
      menuItemId: 'dish-paneer-butter-masala',
      menuItemName: 'Paneer Butter Masala',
      sellingPrice: 340.0,
      ingredients: [
        { ingredientId: 'ing-paneer', baseQuantity: 0.15, yieldLossFactor: 0.0 }, // 150g
        { ingredientId: 'ing-tomato', baseQuantity: 0.1, yieldLossFactor: 0.05 },  // 100g + 5% waste
        { ingredientId: 'ing-butter', baseQuantity: 0.025, yieldLossFactor: 0.0 }, // 25g
      ],
    });

    const recipe = bomService.getRecipe('dish-paneer-butter-masala');
    expect(recipe).toBeDefined();
    expect(recipe?.ingredients).toHaveLength(3);
  });

  it('should auto-deduct raw ingredients upon order punch via StandardBOMStrategy', async () => {
    bomService.linkRecipe({
      menuItemId: 'dish-pbm',
      menuItemName: 'Paneer Butter Masala',
      sellingPrice: 340.0,
      ingredients: [
        { ingredientId: 'ing-paneer', baseQuantity: 0.15, yieldLossFactor: 0.0 },
        { ingredientId: 'ing-tomato', baseQuantity: 0.1, yieldLossFactor: 0.05 },
        { ingredientId: 'ing-butter', baseQuantity: 0.025, yieldLossFactor: 0.0 },
      ],
    });

    // Order 2 portions of Paneer Butter Masala
    const deduction = await bomService.deductForOrder({
      orderId: 'ord-101',
      items: [{ menuItemId: 'dish-pbm', quantity: 2 }],
    });

    expect(deduction.success).toBe(true);
    // 5kg - (2 * 0.150kg) = 4.7kg
    expect(inventoryService.getStock('ing-paneer')).toBeCloseTo(4.7);
    // 10kg - (2 * 0.100 * 1.05) = 10 - 0.21 = 9.79kg
    expect(inventoryService.getStock('ing-tomato')).toBeCloseTo(9.79);
    // 2kg - (2 * 0.025kg) = 1.95kg
    expect(inventoryService.getStock('ing-butter')).toBeCloseTo(1.95);
  });

  it('should calculate theoretical food cost and gross profit margin', () => {
    bomService.linkRecipe({
      menuItemId: 'dish-pbm',
      menuItemName: 'Paneer Butter Masala',
      sellingPrice: 300.0,
      ingredients: [
        { ingredientId: 'ing-paneer', baseQuantity: 0.2, yieldLossFactor: 0.0 }, // 0.2 * 350 = 70
        { ingredientId: 'ing-butter', baseQuantity: 0.04, yieldLossFactor: 0.0 }, // 0.04 * 500 = 20
      ],
    });

    const costAnalysis = bomService.getFoodCostAnalysis('dish-pbm');
    // Total raw food cost = 70 + 20 = 90
    expect(costAnalysis.theoreticalCost).toBe(90.0);
    // Margin = (300 - 90) / 300 = 70%
    expect(costAnalysis.foodCostPercentage).toBe(30.0); // 90 / 300 = 30%
    expect(costAnalysis.grossProfitMargin).toBe(70.0);
  });

  it('should support plugging in a custom user formula strategy', async () => {
    // Custom formula strategy provided by user
    const customStrategy: IBOMCalculationStrategy = {
      calculate: vi.fn(({ requirement, quantityOrdered }) => {
        // Custom formula: base * quantity + fixed 0.01 buffer
        const calculatedQty = requirement.baseQuantity * quantityOrdered + 0.01;
        return {
          calculatedQuantity: calculatedQty,
          theoreticalCost: calculatedQty * 350.0,
        };
      }),
    };

    bomService.setStrategy(customStrategy);

    bomService.linkRecipe({
      menuItemId: 'dish-custom',
      menuItemName: 'Custom Dish',
      sellingPrice: 200.0,
      ingredients: [{ ingredientId: 'ing-paneer', baseQuantity: 0.1, yieldLossFactor: 0 }],
    });

    await bomService.deductForOrder({
      orderId: 'ord-custom',
      items: [{ menuItemId: 'dish-custom', quantity: 1 }],
    });

    expect(customStrategy.calculate).toHaveBeenCalledTimes(1);
    // 5.0 - (0.1 * 1 + 0.01) = 5.0 - 0.11 = 4.89
    expect(inventoryService.getStock('ing-paneer')).toBeCloseTo(4.89);
  });
});
