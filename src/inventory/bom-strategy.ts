export interface RecipeIngredientRequirement {
  ingredientId: string;
  baseQuantity: number; // e.g. 0.150 kg for 1 portion
  yieldLossFactor?: number; // e.g. 0.05 for 5% prep waste
}

export interface BOMFormulaContext {
  orderId: string;
  menuItemId: string;
  quantityOrdered: number;
  requirement: RecipeIngredientRequirement;
  costPerUnit: number;
}

export interface BOMCalculationResult {
  calculatedQuantity: number;
  theoreticalCost: number;
}

/**
 * Pluggable BOM Formula Contract
 * Hot-swappable with custom user-provided formulas.
 */
export interface IBOMCalculationStrategy {
  calculate(context: BOMFormulaContext): BOMCalculationResult;
}

export class StandardBOMStrategy implements IBOMCalculationStrategy {
  calculate(context: BOMFormulaContext): BOMCalculationResult {
    const yieldFactor = 1 + (context.requirement.yieldLossFactor || 0);
    const calculatedQuantity =
      context.requirement.baseQuantity * context.quantityOrdered * yieldFactor;
    const theoreticalCost = calculatedQuantity * context.costPerUnit;

    return {
      calculatedQuantity,
      theoreticalCost,
    };
  }
}
