import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { InventoryService } from '../inventory/inventory-service.js';
import { BOMService } from '../inventory/bom-service.js';
import { BillingService } from '../pos/billing-service.js';

export const RecipeBOMItemSchema = z.object({
  ingredientId: z.string(),
  baseQuantity: z.number().positive(),
  yieldLossFactor: z.number().nonnegative().default(0),
});

export const MenuItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  sellingPrice: z.number().positive(),
  isVeg: z.boolean().default(true),
  spiceLevel: z.enum(['mild_glow', 'medium_ember', 'charred_volcano']).default('medium_ember'),
  description: z.string().optional(),
  isAvailable: z.boolean().default(true),
  recipeBOM: z.array(RecipeBOMItemSchema).default([]),
});

export const InventoryItemDataSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(['veggies', 'fruits', 'dairy', 'cooking_oils', 'spices', 'dry_goods', 'packaging']),
  unit: z.enum(['kg', 'g', 'l', 'ml', 'pcs']),
  minThreshold: z.number().nonnegative(),
  costPerUnit: z.number().nonnegative(),
  isPerishable: z.boolean().default(false),
  defaultShelfLifeDays: z.number().optional(),
  initialStock: z.number().nonnegative().default(0),
});

export const TableConfigSchema = z.object({
  tableNumber: z.number().int().positive(),
  capacity: z.number().int().positive(),
  section: z.string().optional(),
});

export const RestaurantDataSchema = z.object({
  restaurant: z.object({
    name: z.string(),
    theme: z.string().optional(),
    currency: z.string().default('INR'),
    taxRatePercentage: z.number().nonnegative().default(5.0),
    payeeVpa: z.string(),
    payeeName: z.string(),
    tableCount: z.number().int().positive().default(6),
  }),
  tables: z.array(TableConfigSchema),
  inventory: z.array(InventoryItemDataSchema),
  menu: z.array(MenuItemSchema),
});

export type RestaurantData = z.infer<typeof RestaurantDataSchema>;

export class DataLoader {
  private currentData: RestaurantData;

  constructor(initialData?: RestaurantData) {
    if (initialData) {
      this.currentData = RestaurantDataSchema.parse(initialData);
    } else {
      const defaultPath = path.resolve(__dirname, 'restaurant-data.json');
      const fileContent = fs.readFileSync(defaultPath, 'utf-8');
      this.currentData = RestaurantDataSchema.parse(JSON.parse(fileContent));
    }
  }

  getData(): RestaurantData {
    return this.currentData;
  }

  loadFromJsonString(jsonString: string): RestaurantData {
    const parsed = JSON.parse(jsonString);
    this.currentData = RestaurantDataSchema.parse(parsed);
    return this.currentData;
  }

  loadFromFile(filePath: string): RestaurantData {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return this.loadFromJsonString(raw);
  }

  hydrateServices(
    inventoryService: InventoryService,
    bomService: BOMService,
    billingService?: BillingService
  ): void {
    // 1. Populate raw inventory items and initialize stock
    for (const inv of this.currentData.inventory) {
      inventoryService.addIngredient({
        id: inv.id,
        name: inv.name,
        category: inv.category,
        unit: inv.unit,
        minThreshold: inv.minThreshold,
        costPerUnit: inv.costPerUnit,
        isPerishable: inv.isPerishable,
        defaultShelfLifeDays: inv.defaultShelfLifeDays,
      });

      if (inv.initialStock > 0) {
        inventoryService.restock(inv.id, inv.initialStock, 'Initial master inventory hydration');
      }
    }

    // 2. Link menu recipes and BOM requirements
    for (const dish of this.currentData.menu) {
      bomService.linkRecipe({
        menuItemId: dish.id,
        menuItemName: dish.name,
        sellingPrice: dish.sellingPrice,
        ingredients: dish.recipeBOM.map((b) => ({
          ingredientId: b.ingredientId,
          baseQuantity: b.baseQuantity,
          yieldLossFactor: b.yieldLossFactor,
        })),
      });
    }
  }
}
