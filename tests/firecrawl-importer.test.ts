import { describe, it, expect } from 'vitest';
import { FirecrawlMenuImporter, FirecrawlScrapedItem } from '../src/data/firecrawl-importer';

describe('FirecrawlMenuImporter (Web Scraped Catalog Transformer)', () => {
  it('should transform scraped restaurant items into decoupled RestaurantData', () => {
    const scrapedItems: FirecrawlScrapedItem[] = [
      {
        name: 'Tandoori Truffle Kulcha',
        category: 'Hearth Breads',
        sellingPrice: 180.0,
        isVeg: true,
        spiceLevel: 'medium_ember',
        description: 'Crisp layered tandoor bread stuffed with smoked cottage cheese and truffle oil.',
        suggestedIngredients: [
          {
            name: 'Fine Wheat Flour',
            category: 'dry_goods',
            unit: 'kg',
            estimatedQuantity: 0.12,
            costPerUnit: 45.0,
          },
          {
            name: 'Organic Malai Paneer',
            category: 'dairy',
            unit: 'kg',
            estimatedQuantity: 0.08,
            costPerUnit: 360.0,
          },
        ],
      },
    ];

    const transformedData = FirecrawlMenuImporter.transformScrapedCatalog(
      'Cavern Hearth',
      scrapedItems
    );

    expect(transformedData.restaurant.name).toBe('Cavern Hearth');
    expect(transformedData.menu).toHaveLength(1);
    expect(transformedData.menu[0].name).toBe('Tandoori Truffle Kulcha');
    expect(transformedData.menu[0].recipeBOM).toHaveLength(2);

    // Verify raw ingredients created
    expect(transformedData.inventory).toHaveLength(2);
    expect(transformedData.inventory.find((i) => i.name === 'Fine Wheat Flour')).toBeDefined();
    expect(transformedData.inventory.find((i) => i.name === 'Organic Malai Paneer')).toBeDefined();
  });
});
