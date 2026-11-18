import http from 'http';
import { appInstance, createRestaurantApp } from './app-instance.js';

export { appInstance, createRestaurantApp };

// Helper to parse JSON body
function parseJsonBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

export const server = http.createServer(async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = req.url?.split('?')[0];

  try {
    // 1. Health check
    if (req.method === 'GET' && url === '/health') {
      res.writeHead(200);
      res.end(JSON.stringify({ status: 'ok', service: 'Restaurant OS Backend' }));
      return;
    }

    // 2. Menu Endpoints
    if (req.method === 'GET' && url === '/api/menu') {
      res.writeHead(200);
      res.end(JSON.stringify(appInstance.menuService.getAllItems()));
      return;
    }

    if (req.method === 'GET' && url === '/api/menu/categories') {
      res.writeHead(200);
      res.end(JSON.stringify(appInstance.menuService.getCategories()));
      return;
    }

    // 3. Tables & POS Endpoints
    if (req.method === 'GET' && url === '/api/tables') {
      res.writeHead(200);
      res.end(JSON.stringify(appInstance.billingService.getAllTables()));
      return;
    }

    if (req.method === 'POST' && url === '/api/orders') {
      const body = await parseJsonBody(req);
      const { tableNumber, items } = body;
      if (!tableNumber || !items || !Array.isArray(items)) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'tableNumber and items array are required' }));
        return;
      }
      const order = await appInstance.billingService.addOrderToTable(tableNumber, items);
      res.writeHead(201);
      res.end(JSON.stringify({ success: true, order }));
      return;
    }

    if (req.method === 'POST' && url === '/api/orders/pay-counter') {
      const body = await parseJsonBody(req);
      const { tableNumber } = body;
      const request = appInstance.billingService.requestBillAtCounter(tableNumber);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, request }));
      return;
    }

    if (req.method === 'POST' && url === '/api/orders/settle') {
      const body = await parseJsonBody(req);
      const { tableNumber, paymentMode, amountPaid, paymentReference, cashierId } = body;
      const result = await appInstance.billingService.settleTablePayment(tableNumber, {
        paymentMode: paymentMode || 'cash',
        amountPaid: Number(amountPaid),
        paymentReference,
        cashierId: cashierId || 'cashier-01',
      });
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, ...result }));
      return;
    }

    // 4. Chef KDS Endpoints
    if (req.method === 'GET' && url === '/api/kds/tickets') {
      res.writeHead(200);
      res.end(JSON.stringify(appInstance.kdsService.getActiveTickets()));
      return;
    }

    if (req.method === 'POST' && url === '/api/kds/bump') {
      const body = await parseJsonBody(req);
      const { orderId } = body;
      const ticket = await appInstance.kdsService.bumpTicket(orderId);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, ticket }));
      return;
    }

    if (req.method === 'POST' && url === '/api/kds/toggle86') {
      const body = await parseJsonBody(req);
      const { menuItemId, is86, reason } = body;
      appInstance.kdsService.toggleItem86(menuItemId, is86, reason);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, menuItemId, is86 }));
      return;
    }

    // 5. Inventory Endpoints
    if (req.method === 'GET' && url === '/api/inventory') {
      res.writeHead(200);
      res.end(JSON.stringify(appInstance.inventoryService.getAllIngredients()));
      return;
    }

    if (req.method === 'POST' && url === '/api/inventory/restock') {
      const body = await parseJsonBody(req);
      const { id, quantity, notes } = body;
      appInstance.inventoryService.restock(id, Number(quantity), notes);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, ingredient: appInstance.inventoryService.getIngredient(id) }));
      return;
    }

    if (req.method === 'POST' && url === '/api/inventory/waste') {
      const body = await parseJsonBody(req);
      const { id, quantity, reason } = body;
      appInstance.inventoryService.logWastage(id, Number(quantity), reason);
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, ingredient: appInstance.inventoryService.getIngredient(id) }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: `Endpoint ${url} not found` }));
  } catch (error: any) {
    console.error('API Error:', error);
    res.writeHead(500);
    res.end(JSON.stringify({ error: error.message || 'Internal Server Error' }));
  }
});

const PORT = process.env.PORT || 3001;
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`[Restaurant OS] HTTP Backend running on http://localhost:${PORT}`);
  });
}
