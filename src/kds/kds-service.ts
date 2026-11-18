import { EventBus } from '../core/event-bus.js';
import { KDSTicket, KDSUrgencyLevel } from './types.js';

export class KDSService {
  private tickets = new Map<string, KDSTicket>();
  private items86 = new Map<string, { is86: boolean; reason?: string }>();

  constructor(private eventBus: EventBus) {
    this.initSubscriptions();
  }

  private initSubscriptions(): void {
    this.eventBus.subscribe('order.created', (event) => {
      const payload = event.payload as any;
      const ticket: KDSTicket = {
        orderId: payload.orderId,
        orderNumber: payload.orderNumber,
        orderType: payload.orderType,
        tableNumber: payload.tableNumber,
        items: (payload.items || []).map((i: any) => ({
          menuItemId: i.menuItemId,
          menuItemName: i.menuItemName,
          quantity: i.quantity,
          notes: i.notes,
          status: 'preparing',
        })),
        status: 'preparing',
        createdAt: event.timestamp || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        urgency: 'normal_green',
      };

      this.tickets.set(ticket.orderId, ticket);
    });
  }

  getActiveTickets(): KDSTicket[] {
    return Array.from(this.tickets.values())
      .filter((t) => t.status === 'received' || t.status === 'preparing')
      .map((t) => ({
        ...t,
        urgency: this.calculateUrgency(t.createdAt),
      }))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  calculateUrgency(createdAtIso: string): KDSUrgencyLevel {
    const elapsedMinutes = (Date.now() - new Date(createdAtIso).getTime()) / (1000 * 60);

    if (elapsedMinutes >= 20) {
      return 'critical_red';
    }
    if (elapsedMinutes >= 10) {
      return 'warning_amber';
    }
    return 'normal_green';
  }

  async bumpTicket(orderId: string): Promise<KDSTicket> {
    const ticket = this.tickets.get(orderId);
    if (!ticket) throw new Error(`Ticket #${orderId} not found`);

    ticket.status = 'ready';
    ticket.updatedAt = new Date().toISOString();
    ticket.items.forEach((i) => (i.status = 'ready'));

    await this.eventBus.publish({
      topic: 'kds.bumped',
      timestamp: new Date().toISOString(),
      payload: {
        orderId: ticket.orderId,
        orderNumber: ticket.orderNumber,
        tableNumber: ticket.tableNumber,
        status: ticket.status,
      },
    });

    return ticket;
  }

  toggleItem86(menuItemId: string, is86: boolean, reason?: string): void {
    this.items86.set(menuItemId, { is86, reason });
  }

  isItem86(menuItemId: string): boolean {
    return this.items86.get(menuItemId)?.is86 ?? false;
  }

  getItem86Reason(menuItemId: string): string | undefined {
    return this.items86.get(menuItemId)?.reason;
  }
}
