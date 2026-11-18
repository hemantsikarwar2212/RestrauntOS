import { describe, it, expect, beforeEach } from 'vitest';
import { DataLoader } from '../src/data/data-loader';
import { MenuService } from '../src/menu/menu-service';
import { KDSService } from '../src/kds/kds-service';
import { EventBus } from '../src/core/event-bus';

describe('MenuService (Cave Theme Menu & Availability)', () => {
  let dataLoader: DataLoader;
  let eventBus: EventBus;
  let kdsService: KDSService;
  let menuService: MenuService;

  beforeEach(() => {
    dataLoader = new DataLoader();
    eventBus = new EventBus();
    kdsService = new KDSService(eventBus);
    menuService = new MenuService(dataLoader, kdsService);
  });

  it('should list all menu items and distinct categories', () => {
    const items = menuService.getAllItems();
    expect(items.length).toBeGreaterThan(0);

    const categories = menuService.getCategories();
    expect(categories).toContain('From the Fire Pit');
    expect(categories).toContain('Earth & Roots');
    expect(categories).toContain('The Feast');
  });

  it('should filter items by category and spice level', () => {
    const firePit = menuService.queryMenu({ category: 'From the Fire Pit' });
    expect(firePit).toHaveLength(1);
    expect(firePit[0].name).toBe('Smoked Paneer Angara');

    const volcano = menuService.queryMenu({ spiceLevel: 'charred_volcano' });
    expect(volcano).toHaveLength(1);
    expect(volcano[0].name).toBe('Obsidian Clay-Pot Dum Biryani');
  });

  it('should search dishes by name or description keyword', () => {
    const searchResults = menuService.queryMenu({ searchQuery: 'biryani' });
    expect(searchResults).toHaveLength(1);
    expect(searchResults[0].id).toBe('dish-obsidian-dum-biryani');
  });

  it('should dynamically mark dish unavailable when Chef triggers Item 86 on KDS', () => {
    expect(menuService.isAvailable('dish-paneer-angara')).toBe(true);

    // Chef runs out of paneer and flags 86 on KDS
    kdsService.toggleItem86('dish-paneer-angara', true, 'Paneer stock depleted');

    expect(menuService.isAvailable('dish-paneer-angara')).toBe(false);

    const availableItems = menuService.queryMenu({ onlyAvailable: true });
    expect(availableItems.find((i) => i.id === 'dish-paneer-angara')).toBeUndefined();
  });
});
