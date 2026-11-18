import { EventBus } from './core/event-bus.js';
import { InventoryService } from './inventory/inventory-service.js';
import { BOMService } from './inventory/bom-service.js';
import { StandardBOMStrategy } from './inventory/bom-strategy.js';
import { KDSService } from './kds/kds-service.js';
import { BillingService } from './pos/billing-service.js';
import { ExpiryEvaluator } from './inventory/expiry-evaluator.js';
import { DataLoader } from './data/data-loader.js';
import { MenuService } from './menu/menu-service.js';
import { YourPG } from './payment/your-pg.js';

export function createRestaurantApp(customDataLoader?: DataLoader) {
  const eventBus = new EventBus();
  const dataLoader = customDataLoader || new DataLoader();

  const inventoryService = new InventoryService(eventBus);
  const bomService = new BOMService(inventoryService, eventBus, new StandardBOMStrategy());
  const expiryEvaluator = new ExpiryEvaluator(eventBus);
  const kdsService = new KDSService(eventBus);
  const billingService = new BillingService(eventBus, dataLoader.getData().restaurant.tableCount || 6);
  const menuService = new MenuService(dataLoader, kdsService);

  const yourPG = new YourPG(
    dataLoader.getData().restaurant.payeeVpa,
    dataLoader.getData().restaurant.payeeName,
    eventBus
  );

  // Hydrate services from master data
  dataLoader.hydrateServices(inventoryService, bomService, billingService);

  // Wire auto BOM deduction on order.created
  eventBus.subscribe('order.created', async (event) => {
    try {
      const payload = event.payload as any;
      await bomService.deductForOrder({
        orderId: payload.orderId,
        items: (payload.items || []).map((i: any) => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity,
        })),
      });
    } catch (err) {
      console.error('Failed auto BOM deduction for order:', err);
    }
  });

  return {
    eventBus,
    dataLoader,
    inventoryService,
    bomService,
    expiryEvaluator,
    kdsService,
    billingService,
    menuService,
    yourPG,
  };
}

export const appInstance = createRestaurantApp();
