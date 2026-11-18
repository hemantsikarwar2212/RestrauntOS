import { EventBus } from '../core/event-bus.js';
import { InventoryService } from './inventory-service.js';
import {
  IBOMCalculationStrategy,
  RecipeIngredientRequirement,
  StandardBOMStrategy,
} from './bom-strategy.js';

export interface MenuItemRecipe {
  menuItemId: string;
  menuItemName: string;
  sellingPrice: number;
  ingredients: RecipeIngredientRequirement[];
}

export interface OrderItemDeductionRequest {
  orderId: string;
  items: Array<{
    menuItemId: string;
    quantity: number;
  }>;
}

export class BOMService {
  private recipes = new Map<string, MenuItemRecipe>();

  constructor(
    private inventoryService: InventoryService,
    private eventBus: EventBus,
    private strategy: IBOMCalculationStrategy = new StandardBOMStrategy()
  ) {}

  setStrategy(newStrategy: IBOMCalculationStrategy): void {
    this.strategy = newStrategy;
  }

  linkRecipe(recipe: MenuItemRecipe): void {
    this.recipes.set(recipe.menuItemId, recipe);
  }

  getRecipe(menuItemId: string): MenuItemRecipe | undefined {
    return this.recipes.get(menuItemId);
  }

  async deductForOrder(request: OrderItemDeductionRequest): Promise<{
    success: boolean;
    totalTheoreticalCost: number;
  }> {
    let totalTheoreticalCost = 0;

    for (const item of request.items) {
      const recipe = this.recipes.get(item.menuItemId);
      if (!recipe) continue;

      for (const req of recipe.ingredients) {
        const ingredient = this.inventoryService.getIngredient(req.ingredientId);
        const costPerUnit = ingredient?.costPerUnit ?? 0;

        const result = this.strategy.calculate({
          orderId: request.orderId,
          menuItemId: item.menuItemId,
          quantityOrdered: item.quantity,
          requirement: req,
          costPerUnit,
        });

        totalTheoreticalCost += result.theoreticalCost;

        await this.inventoryService.deductStock(
          req.ingredientId,
          result.calculatedQuantity,
          'order_bom_deduction',
          `Order #${request.orderId} - ${recipe.menuItemName} x${item.quantity}`
        );
      }
    }

    await this.eventBus.publish({
      topic: 'inventory.deducted',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: request.orderId,
        theoreticalFoodCost: totalTheoreticalCost,
      },
    });

    return { success: true, totalTheoreticalCost };
  }

  getFoodCostAnalysis(menuItemId: string): {
    menuItemId: string;
    menuItemName: string;
    sellingPrice: number;
    theoreticalCost: number;
    foodCostPercentage: number;
    grossProfitMargin: number;
  } {
    const recipe = this.recipes.get(menuItemId);
    if (!recipe) throw new Error(`Recipe for ${menuItemId} not found`);

    let theoreticalCost = 0;
    for (const req of recipe.ingredients) {
      const ingredient = this.inventoryService.getIngredient(req.ingredientId);
      const costPerUnit = ingredient?.costPerUnit ?? 0;
      const yieldFactor = 1 + (req.yieldLossFactor || 0);
      theoreticalCost += req.baseQuantity * yieldFactor * costPerUnit;
    }

    const foodCostPercentage = recipe.sellingPrice > 0
      ? (theoreticalCost / recipe.sellingPrice) * 100
      : 0;
    const grossProfitMargin = 100 - foodCostPercentage;

    return {
      menuItemId: recipe.menuItemId,
      menuItemName: recipe.menuItemName,
      sellingPrice: recipe.sellingPrice,
      theoreticalCost: Math.round(theoreticalCost * 100) / 100,
      foodCostPercentage: Math.round(foodCostPercentage * 100) / 100,
      grossProfitMargin: Math.round(grossProfitMargin * 100) / 100,
    };
  }
}
