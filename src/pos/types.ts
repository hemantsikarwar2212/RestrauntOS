export type TableStatus = 'vacant' | 'occupied' | 'bill_requested' | 'billed';
export type PaymentMode = 'cash' | 'upi_qr' | 'card' | 'split';

export interface RestaurantTable {
  tableNumber: number;
  qrHash: string;
  status: TableStatus;
  currentOrderId?: string;
  updatedAt: string;
}

export interface POSOrderItem {
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export interface POSOrder {
  orderId: string;
  orderNumber: number;
  tableNumber?: number;
  orderType: 'dine_in' | 'takeaway';
  items: POSOrderItem[];
  subtotal: number;
  status: 'active' | 'bill_requested' | 'paid' | 'cancelled';
  createdAt: string;
}

export interface Invoice {
  invoiceNumber: string;
  orderId: string;
  tableNumber?: number;
  subtotal: number;
  discountAmount: number;
  taxRatePercentage: number; // e.g. 5%
  taxAmount: number;
  totalAmount: number;
  paymentMode?: PaymentMode;
  paymentReference?: string;
  createdAt: string;
}
