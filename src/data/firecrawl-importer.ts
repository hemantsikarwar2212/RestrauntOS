import { RestaurantData, MenuItemSchema, InventoryItemDataSchema } from './data-loader.js';
import { z } from 'zod';

export const FirecrawlScrapedItemSchema = z.object({
  name: z.string(),
  category: z.string(),
  sellingPrice: z.number(),
  isVeg: z.boolean().default(true),
  description: z.string().optional(),
  spiceLevel: z.enum(['mild_glow', 'medium_ember', 'charred_volcano']).default('medium_ember'),
  suggestedIngredients: z.array(
    z.object({
      name: z.string(),
      category: z.enum(['veggies', 'fruits', 'dairy', 'cooking_oils', 'spices', 'dry_goods', 'packaging']),
      unit: z.enum(['kg', 'g', 'l', 'ml', 'pcs']),
      estimatedQuantity: z.number(),
      costPerUnit: z.number(),
    })
  ).default([]),
});

export type FirecrawlScrapedItem = z.infer<typeof FirecrawlScrapedItemSchema>;

export class FirecrawlMenuImporter {
  /**
   * Transforms raw scraped items (from Firecrawl extraction) into decoupled RestaurantData
   */
  static transformScrapedCatalog(
    restaurantName: string,
    scrapedItems: FirecrawlScrapedItem[],
    existingData?: RestaurantData
  ): RestaurantData {
    const inventoryMap = new Map<string, any>();
    if (existingData) {
      existingData.inventory.forEach((inv) => inventoryMap.set(inv.id, inv));
    }

    const menuItems: any[] = [];

    for (const scraped of scrapedItems) {
      const dishId = `dish-${scraped.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
      const recipeBOM: any[] = [];

      for (const ing of scraped.suggestedIngredients) {
        const ingId = `ing-${ing.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

        if (!inventoryMap.has(ingId)) {
          inventoryMap.set(ingId, {
            id: ingId,
            name: ing.name,
            category: ing.category,
            unit: ing.unit,
            minThreshold: 1.0,
            costPerUnit: ing.costPerUnit,
            isPerishable: ing.category === 'dairy' || ing.category === 'veggies' || ing.category === 'fruits',
            initialStock: 10.0,
          });
        }

        recipeBOM.push({
          ingredientId: ingId,
          baseQuantity: ing.estimatedQuantity,
          yieldLossFactor: 0.0,
        });
      }

      menuItems.push({
        id: dishId,
        name: scraped.name,
        category: scraped.category,
        sellingPrice: scraped.sellingPrice,
        isVeg: scraped.isVeg,
        spiceLevel: scraped.spiceLevel,
        description: scraped.description,
        isAvailable: true,
        recipeBOM,
      });
    }

    return {
      restaurant: existingData?.restaurant || {
        name: restaurantName,
        currency: 'INR',
        taxRatePercentage: 5.0,
        payeeVpa: `${restaurantName.toLowerCase().replace(/\s+/g, '')}@okaxis`,
        payeeName: restaurantName,
        tableCount: 6,
      },
      tables: existingData?.tables || [
        { tableNumber: 1, capacity: 2 },
        { tableNumber: 2, capacity: 4 },
        { tableNumber: 3, capacity: 4 },
        { tableNumber: 4, capacity: 6 },
        { tableNumber: 5, capacity: 4 },
        { tableNumber: 6, capacity: 8 },
      ],
      inventory: Array.from(inventoryMap.values()),
      menu: menuItems,
    };
  }
}
