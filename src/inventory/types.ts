export type InventoryCategory =
  | 'veggies'
  | 'fruits'
  | 'dairy'
  | 'cooking_oils'
  | 'spices'
  | 'dry_goods'
  | 'packaging';

export type InventoryUnit = 'kg' | 'g' | 'l' | 'ml' | 'pcs';

export interface IngredientConfig {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: InventoryUnit;
  minThreshold: number;
  costPerUnit: number;
  isPerishable: boolean;
  defaultShelfLifeDays?: number;
}

export interface InventoryItem extends IngredientConfig {
  currentStock: number;
  updatedAt: string;
}

export type StockDeltaReason =
  | 'order_bom_deduction'
  | 'manual_restock'
  | 'spoilage_wastage'
  | 'audit_adjustment';

export interface StockLog {
  id: string;
  ingredientId: string;
  delta: number;
  reason: StockDeltaReason;
  notes?: string;
  costImpact?: number;
  userId?: string;
  timestamp: string;
}

export type ExpiryStatus = 'fresh' | 'expiring_soon' | 'expired_blocked';

export interface InventoryBatch {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  expiryDate: string;
  status: ExpiryStatus;
  isSafeForConsumption: boolean;
  registeredAt: string;
}
