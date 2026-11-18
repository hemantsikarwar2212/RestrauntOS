import { DataLoader, MenuItemSchema } from '../data/data-loader.js';
import { KDSService } from '../kds/kds-service.js';
import { z } from 'zod';

export type MenuItem = z.infer<typeof MenuItemSchema>;

export interface MenuFilterOptions {
  category?: string;
  isVeg?: boolean;
  spiceLevel?: 'mild_glow' | 'medium_ember' | 'charred_volcano';
  searchQuery?: string;
  onlyAvailable?: boolean;
}

export class MenuService {
  constructor(
    private dataLoader: DataLoader,
    private kdsService?: KDSService
  ) {}

  getAllItems(): MenuItem[] {
    return this.dataLoader.getData().menu;
  }

  getItemById(id: string): MenuItem | undefined {
    return this.dataLoader.getData().menu.find((item) => item.id === id);
  }

  getCategories(): string[] {
    const categories = new Set(this.dataLoader.getData().menu.map((i) => i.category));
    return Array.from(categories);
  }

  queryMenu(options: MenuFilterOptions): MenuItem[] {
    let items = this.dataLoader.getData().menu;

    if (options.category) {
      items = items.filter(
        (i) => i.category.toLowerCase() === options.category!.toLowerCase()
      );
    }

    if (options.isVeg !== undefined) {
      items = items.filter((i) => i.isVeg === options.isVeg);
    }

    if (options.spiceLevel) {
      items = items.filter((i) => i.spiceLevel === options.spiceLevel);
    }

    if (options.searchQuery) {
      const q = options.searchQuery.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.description && i.description.toLowerCase().includes(q))
      );
    }

    if (options.onlyAvailable) {
      items = items.filter((i) => {
        if (!i.isAvailable) return false;
        if (this.kdsService && this.kdsService.isItem86(i.id)) return false;
        return true;
      });
    }

    return items;
  }

  isAvailable(id: string): boolean {
    const item = this.getItemById(id);
    if (!item || !item.isAvailable) return false;
    if (this.kdsService && this.kdsService.isItem86(id)) return false;
    return true;
  }
}
