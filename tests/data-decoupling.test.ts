import { describe, it, expect, beforeEach } from 'vitest';
import { DataLoader } from '../src/data/data-loader';
import { InventoryService } from '../src/inventory/inventory-service';
import { BOMService } from '../src/inventory/bom-service';
import { StandardBOMStrategy } from '../src/inventory/bom-strategy';
import { EventBus } from '../src/core/event-bus';

describe('Data Decoupling & Hot-Swapping BOM Data', () => {
  let eventBus: EventBus;
  let inventoryService: InventoryService;
  let bomService: BOMService;

  beforeEach(() => {
    eventBus = new EventBus();
    inventoryService = new InventoryService(eventBus);
    bomService = new BOMService(inventoryService, eventBus, new StandardBOMStrategy());
  });

  it('should hydrate inventory and recipes completely from single restaurant-data.json', () => {
    const loader = new DataLoader();
    loader.hydrateServices(inventoryService, bomService);

    // Verify inventory loaded
    expect(inventoryService.getIngredient('ing-paneer')).toBeDefined();
    expect(inventoryService.getStock('ing-paneer')).toBe(10.0);
    expect(inventoryService.getIngredient('ing-tomato')).toBeDefined();

    // Verify recipe loaded
    const recipe = bomService.getRecipe('dish-paneer-angara');
    expect(recipe).toBeDefined();
    expect(recipe?.menuItemName).toBe('Smoked Paneer Angara');
    expect(recipe?.ingredients.length).toBeGreaterThan(0);
  });

  it('should change BOM deduction values dynamically when data file changes WITHOUT touching code', async () => {
    // 1. Initial hydration from master data
    const loader = new DataLoader();
    loader.hydrateServices(inventoryService, bomService);

    // Paneer Angara initially requires 0.16 kg (160g) Paneer per portion
    const initialCost = bomService.getFoodCostAnalysis('dish-paneer-angara');

    // 2. Simulate User changing BOM in data file (e.g. increase paneer from 0.16 to 0.25 kg)
    const modifiedData = JSON.parse(JSON.stringify(loader.getData()));
    const pbmDish = modifiedData.menu.find((m: any) => m.id === 'dish-paneer-angara');
    const paneerBOM = pbmDish.recipeBOM.find((b: any) => b.ingredientId === 'ing-paneer');
    paneerBOM.baseQuantity = 0.25; // User changed BOM value in data file!

    // Reload modified data into services
    const updatedLoader = new DataLoader(modifiedData);
    updatedLoader.hydrateServices(inventoryService, bomService);

    // 3. Verify that theoretical cost and deductions immediately reflect the new BOM value
    const updatedCost = bomService.getFoodCostAnalysis('dish-paneer-angara');
    expect(updatedCost.theoreticalCost).toBeGreaterThan(initialCost.theoreticalCost);

    // Punch an order of 1 portion
    const initialStock = inventoryService.getStock('ing-paneer');
    await bomService.deductForOrder({
      orderId: 'ord-test-hot-swap',
      items: [{ menuItemId: 'dish-paneer-angara', quantity: 1 }],
    });

    // Exactly 0.25 kg was deducted according to the new data file value!
    expect(inventoryService.getStock('ing-paneer')).toBeCloseTo(initialStock - 0.25);
  });
});
