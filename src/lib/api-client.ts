import { POSOrderItem, RestaurantTable } from '../pos/types';
import { KDSTicket } from '../kds/types';
import { InventoryItem } from '../inventory/types';
import { MenuItem } from '../menu/menu-service';

const API_BASE = '/api';

export const apiClient = {
  async getTables(): Promise<RestaurantTable[]> {
    const res = await fetch(`${API_BASE}/tables`);
    if (!res.ok) throw new Error('Failed to fetch tables');
    return res.json();
  },

  async getMenu(): Promise<MenuItem[]> {
    const res = await fetch(`${API_BASE}/menu`);
    if (!res.ok) throw new Error('Failed to fetch menu');
    return res.json();
  },

  async getCategories(): Promise<string[]> {
    const res = await fetch(`${API_BASE}/menu/categories`);
    if (!res.ok) throw new Error('Failed to fetch categories');
    return res.json();
  },

  async getKDSTickets(): Promise<KDSTicket[]> {
    const res = await fetch(`${API_BASE}/kds/tickets`);
    if (!res.ok) throw new Error('Failed to fetch KDS tickets');
    return res.json();
  },

  async getInventory(): Promise<InventoryItem[]> {
    const res = await fetch(`${API_BASE}/inventory`);
    if (!res.ok) throw new Error('Failed to fetch inventory');
    return res.json();
  },

  async placeOrder(tableNumber: number, items: POSOrderItem[]): Promise<any> {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableNumber, items }),
    });
    if (!res.ok) throw new Error('Failed to place order');
    return res.json();
  },

  async requestBillAtCounter(tableNumber: number): Promise<any> {
    const res = await fetch(`${API_BASE}/orders/pay-counter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableNumber }),
    });
    if (!res.ok) throw new Error('Failed to request bill at counter');
    return res.json();
  },

  async settlePayment(
    tableNumber: number,
    payment: {
      paymentMode: string;
      amountPaid: number;
      paymentReference?: string;
      cashierId?: string;
    }
  ): Promise<any> {
    const res = await fetch(`${API_BASE}/orders/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableNumber, ...payment }),
    });
    if (!res.ok) throw new Error('Failed to settle payment');
    return res.json();
  },

  async bumpKDSTicket(orderId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/kds/bump`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    if (!res.ok) throw new Error('Failed to bump ticket');
    return res.json();
  },

  async toggleItem86(menuItemId: string, is86: boolean, reason?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/kds/toggle86`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ menuItemId, is86, reason }),
    });
    if (!res.ok) throw new Error('Failed to toggle item 86');
    return res.json();
  },

  async restockInventory(id: string, quantity: number, notes?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/inventory/restock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity, notes }),
    });
    if (!res.ok) throw new Error('Failed to restock ingredient');
    return res.json();
  },

  async logWastage(id: string, quantity: number, reason: string): Promise<any> {
    const res = await fetch(`${API_BASE}/inventory/waste`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity, reason }),
    });
    if (!res.ok) throw new Error('Failed to log wastage');
    return res.json();
  },
};
