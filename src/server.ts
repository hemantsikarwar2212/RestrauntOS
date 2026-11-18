import http from 'http';
import { EventBus } from './core/event-bus.js';
import { InventoryService } from './inventory/inventory-service.js';
import { BOMService } from './inventory/bom-service.js';
import { StandardBOMStrategy } from './inventory/bom-strategy.js';
import { KDSService } from './kds/kds-service.js';
import { BillingService } from './pos/billing-service.js';
import { ExpiryEvaluator } from './inventory/expiry-evaluator.js';

export function createRestaurantApp() {
  const eventBus = new EventBus();
  const inventoryService = new InventoryService(eventBus);
  const bomService = new BOMService(inventoryService, eventBus, new StandardBOMStrategy());
  const expiryEvaluator = new ExpiryEvaluator(eventBus);
  const kdsService = new KDSService(eventBus);
  const billingService = new BillingService(eventBus, 6);

  // Wire auto BOM deduction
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
    inventoryService,
    bomService,
    expiryEvaluator,
    kdsService,
    billingService,
  };
}

export const appInstance = createRestaurantApp();

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', service: 'Restaurant OS Backend' }));
    return;
  }

  if (req.method === 'GET' && req.url === '/api/tables') {
    res.writeHead(200);
    res.end(JSON.stringify(appInstance.billingService.getAllTables()));
    return;
  }

  if (req.method === 'GET' && req.url === '/api/kds/tickets') {
    res.writeHead(200);
    res.end(JSON.stringify(appInstance.kdsService.getActiveTickets()));
    return;
  }

  if (req.method === 'GET' && req.url === '/api/inventory') {
    res.writeHead(200);
    res.end(JSON.stringify(appInstance.inventoryService.getAllIngredients()));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
});

const PORT = process.env.PORT || 3001;
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`Restaurant OS Backend running on http://localhost:${PORT}`);
  });
}
