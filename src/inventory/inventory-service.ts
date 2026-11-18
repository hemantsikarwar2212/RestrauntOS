import { EventBus } from '../core/event-bus.js';
import {
  IngredientConfig,
  InventoryItem,
  StockDeltaReason,
  StockLog,
} from './types.js';

export class InventoryService {
  private ingredients = new Map<string, InventoryItem>();
  private logs: StockLog[] = [];

  constructor(private eventBus: EventBus) {}

  addIngredient(config: IngredientConfig): InventoryItem {
    const item: InventoryItem = {
      ...config,
      currentStock: 0,
      updatedAt: new Date().toISOString(),
    };
    this.ingredients.set(config.id, item);
    return item;
  }

  getIngredient(id: string): InventoryItem | undefined {
    return this.ingredients.get(id);
  }

  getAllIngredients(): InventoryItem[] {
    return Array.from(this.ingredients.values());
  }

  getStock(id: string): number {
    return this.ingredients.get(id)?.currentStock ?? 0;
  }

  restock(id: string, quantity: number, notes?: string, userId?: string): void {
    const item = this.ingredients.get(id);
    if (!item) throw new Error(`Ingredient ${id} not found`);

    item.currentStock += quantity;
    item.updatedAt = new Date().toISOString();

    this.logs.push({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ingredientId: id,
      delta: quantity,
      reason: 'manual_restock',
      notes,
      costImpact: quantity * item.costPerUnit,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  async deductStock(
    id: string,
    quantity: number,
    reason: StockDeltaReason = 'order_bom_deduction',
    notes?: string
  ): Promise<void> {
    const item = this.ingredients.get(id);
    if (!item) throw new Error(`Ingredient ${id} not found`);

    item.currentStock -= quantity;
    item.updatedAt = new Date().toISOString();

    this.logs.push({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ingredientId: id,
      delta: -quantity,
      reason,
      notes,
      costImpact: quantity * item.costPerUnit,
      timestamp: new Date().toISOString(),
    });

    if (item.currentStock <= item.minThreshold) {
      await this.eventBus.publish({
        topic: 'stock.depleted',
        timestamp: new Date().toISOString(),
        payload: {
          ingredientId: item.id,
          name: item.name,
          remainingStock: item.currentStock,
          minThreshold: item.minThreshold,
          unit: item.unit,
        },
      });
    }
  }

  logWastage(id: string, quantity: number, reasonNotes: string, userId?: string): void {
    const item = this.ingredients.get(id);
    if (!item) throw new Error(`Ingredient ${id} not found`);

    item.currentStock -= quantity;
    item.updatedAt = new Date().toISOString();

    this.logs.push({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ingredientId: id,
      delta: -quantity,
      reason: 'spoilage_wastage',
      notes: reasonNotes,
      costImpact: quantity * item.costPerUnit,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  getWastageLogs(): StockLog[] {
    return this.logs.filter((l) => l.reason === 'spoilage_wastage');
  }

  getAllLogs(): StockLog[] {
    return [...this.logs];
  }
}
