export type KDSTicketStatus = 'received' | 'preparing' | 'ready' | 'served';
export type KDSItemStatus = 'pending' | 'preparing' | 'ready';
export type KDSUrgencyLevel = 'normal_green' | 'warning_amber' | 'critical_red';

export interface KDSOrderItem {
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  notes?: string;
  status: KDSItemStatus;
}

export interface KDSTicket {
  orderId: string;
  orderNumber: number;
  orderType: 'dine_in' | 'takeaway';
  tableNumber?: number;
  items: KDSOrderItem[];
  status: KDSTicketStatus;
  createdAt: string;
  updatedAt: string;
  urgency: KDSUrgencyLevel;
}
