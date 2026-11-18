# Restaurant OS: High-Level Design (HLD) & Low-Level Design (LLD)

**Project:** Full-Featured Restaurant OS & Billing SaaS  
**Architecture:** Next.js 15 App Router + Supabase (PostgreSQL, Realtime WebSockets, Auth, Storage)  
**Cost Target:** $0.00 / month (Fully operational on free-tier services)  
**Date:** 2026-11-13  

---

# Part 1: High-Level Design (HLD)

## 1. System Overview & Context Diagram

The Restaurant OS is a multi-tenant-ready, event-driven restaurant management system providing distinct interfaces for Customers (QR Dine-in / Takeaway), Kitchen Chefs (KDS), Floor Staff/Cashiers (POS), Managers (Inventory, BOM, Pricing), and Admins (Analytics, P&L, Staff, Cloud Sync).

```
+---------------------------------------------------------------------------------------------------+
|                                        CLIENT TOUCHPOINTS                                         |
+-------------------+--------------------+----------------------+--------------------+--------------+
|   Customer Phone  |    Chef Tablet     | Waiter / Cashier PC  |  Manager Dashboard |  Admin Phone |
|  (QR Scan / Menu) |    (KDS Screen)    |    (Billing POS)     |  (Inventory & BOM) |  (P&L & Org) |
+---------+---------+---------+----------+----------+-----------+---------+----------+-------+------+
          |                   |                     |                     |                  |
          | HTTPS / WSS       | WSS (Realtime)      | HTTPS / WSS         | HTTPS            | HTTPS
          v                   v                     v                     v                  v
+---------------------------------------------------------------------------------------------------+
|                                 APPLICATION GATEWAY (Next.js 15)                                  |
|   - Dynamic Role-Based Route Protection (Middleware)                                              |
|   - Server Actions & REST API Endpoints                                                           |
|   - PWA Service Worker (Native Windows Desktop & Mobile Web Push)                                 |
+-------------------------------------------------+-------------------------------------------------+
                                                  |
                                                  v
+---------------------------------------------------------------------------------------------------+
|                                  SUPABASE CLOUD INFRASTRUCTURE                                    |
|  +------------------------+  +--------------------------+  +-----------------------------------+  |
|  |     PostgreSQL 15      |  |    Supabase Realtime     |  |          Supabase Auth            |  |
|  | - Row Level Security   |  | - WebSockets Pub/Sub     |  | - JWT, Role-Based Access (RBAC)   |  |
|  | - Database Triggers    |  | - Broadcast & Presence   |  | - Staff PIN / Password Auth       |  |
|  +------------------------+  +--------------------------+  +-----------------------------------+  |
+------------------------+---------------------------------------------------+----------------------+
                         |                                                   |
                         v                                                   v
+------------------------------------+             +------------------------------------------------+
|       EXTERNAL FREE SERVICES       |             |             HARDWARE PERIPHERALS               |
| - Telegram Bot API (Instant Alerts)|             | - ESC/POS Network/USB Thermal Receipt Printers |
| - Google Drive API (Monthly P&L)   |             | - Customer-Facing Dynamic UPI QR Displays      |
+------------------------------------+             +------------------------------------------------+
```

---

## 2. Loosely Coupled Domain Subsystems

To prevent changes in one domain from breaking others, the application is divided into 7 decoupled modules communicating via explicit contracts and event topics:

```
+---------------------------------------------------------------------------------------+
|                                    EVENT BUS TOPICS                                   |
|   [order.created]  [order.status_updated]  [inventory.depleted]  [hygiene.expired]    |
+-------------------------------------------+-------------------------------------------+
       ^                                    |                                    |
       | emits                              v listens                            v listens
+------+---------------+             +------+---------------+             +------+---------------+
| 1. Ordering Service  |             | 2. Kitchen (KDS) Svc |             | 3. Inventory Service |
| - 6+ Table QR Codes  |             | - Prep Timer Engine  |             | - Recipe BOM Calc    |
| - Takeaway Tokenizer |             | - Bump Bar Controller|             | - Auto Deductions    |
| - Cart & Modifiers   |             | - Out-of-Stock (86)  |             | - Spoilage Logging   |
+----------------------+             +----------------------+             +----------------------+
       |                                                                         |
       v emits [invoice.settled]                                                 v emits [stock.critical]
+------+---------------+             +----------------------+             +------+---------------+
| 4. Billing & POS Svc |             | 5. Food Hygiene Svc  |             | 6. Alert Dispatcher  |
| - Table Bill Ledger  |             | - Dairy Expiry Watch |             | - Windows Web Push   |
| - Split Payments     |             | - FIFO Batch Tracker |             | - Telegram Bot       |
| - GST / Invoicing    |             | - Hazard Blocker     |             | - Audio Chimes       |
+----------------------+             +----------------------+             +----------------------+
                                                |
                                                v
                                     +----------+-----------+
                                     | 7. Finance & Sync    |
                                     | - P&L Calculator     |
                                     | - Google Drive OAuth |
                                     +----------------------+
```

---

## 3. End-to-End Operational Sequences

### Sequence A: Dine-in Customer Order -> KDS -> Inventory BOM Deduction

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Table 3 QR)
    participant WebApp as Next.js Web App
    participant EventBus as Supabase Realtime
    actor Chef as Chef (KDS Tablet)
    participant InvEngine as Pluggable BOM Engine
    participant DB as PostgreSQL DB
    actor Waiter as Waiter / POS

    Customer->>WebApp: Scans Table 3 QR & submits Order (Paneer Masala x2)
    WebApp->>DB: INSERT into orders & order_items
    DB-->>EventBus: Broadcast topic "order.created"
    EventBus->>Chef: KDS Screen sounds chime & shows Table 3 ticket
    EventBus->>Waiter: POS Table Grid marks Table 3 as "Occupied (In Prep)"
    
    par Async Pluggable BOM Execution
        EventBus->>InvEngine: Trigger BOM deduction for Order
        InvEngine->>DB: Query recipe BOM formula for "Paneer Masala"
        InvEngine->>DB: Decrement 300g Paneer, 200g Tomato, 50g Butter
        opt Stock drops below threshold
            InvEngine->>EventBus: Broadcast "inventory.depleted"
            EventBus->>WebApp: Push Windows Toast Alert to Manager
        end
    end

    Chef->>WebApp: Taps "Ready for Pickup" bump button
    WebApp->>DB: UPDATE order status = 'ready'
    DB-->>EventBus: Broadcast topic "order.status_updated"
    EventBus->>Customer: Screen updates: "Your order is ready!"
    EventBus->>Waiter: Vibrates waiter phone with pickup notice
```

### Sequence B: Table Bill Settlement & Invoice Generation

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Table 3)
    actor Cashier as Cashier / Staff (POS)
    participant POS as Billing Service
    participant DB as PostgreSQL
    actor Manager as Manager / Admin

    Customer->>Cashier: Requests Bill
    Cashier->>POS: Opens Table 3, clicks "Generate Invoice"
    POS->>DB: Aggregates all non-canceled order_items for Table 3
    POS->>Cashier: Displays Bill: Subtotal + 5% GST - Discount
    POS->>Cashier: Renders Dynamic UPI QR code on POS screen
    Customer->>Cashier: Scans UPI QR / Pays Cash
    Cashier->>POS: Marks Paid (Method: 'UPI', Ref: 'TXN12389')
    POS->>DB: INSERT invoices, UPDATE table status = 'vacant'
    POS-->>Customer: Prints thermal receipt / Sends digital receipt link
```

---

# Part 2: Low-Level Design (LLD)

## 1. Database Schema Definition (PostgreSQL 15 / Supabase)

```sql
-- ============================================================================
-- ENUMS & TYPES
-- ============================================================================
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'staff', 'chef');
CREATE TYPE table_status AS ENUM ('vacant', 'occupied', 'billed');
CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway');
CREATE TYPE order_status AS ENUM ('received', 'preparing', 'ready', 'served', 'completed', 'cancelled');
CREATE TYPE payment_mode AS ENUM ('cash', 'upi_qr', 'card', 'split');
CREATE TYPE inventory_category AS ENUM ('veggies', 'fruits', 'dairy', 'cooking_oils', 'spices', 'dry_goods', 'packaging');
CREATE TYPE stock_delta_reason AS ENUM ('order_bom_deduction', 'manual_restock', 'spoilage_wastage', 'stock_audit_adjustment');
CREATE TYPE expiry_status AS ENUM ('fresh', 'expiring_soon', 'expired_blocked');

-- ============================================================================
-- 1. USERS & PROFILES (RBAC)
-- ============================================================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    role user_role NOT NULL DEFAULT 'staff',
    pin_code VARCHAR(6) NULL, -- Quick switch PIN for POS terminals
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. RESTAURANT TABLES & DINING SECTIONS
-- ============================================================================
CREATE TABLE restaurant_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number INT NOT NULL UNIQUE, -- 1 through 6+
    qr_code_hash VARCHAR(64) NOT NULL UNIQUE, -- Security hash used in QR URL
    capacity INT NOT NULL DEFAULT 4,
    status table_status NOT NULL DEFAULT 'vacant',
    current_session_token VARCHAR(64) NULL, -- Groups customer orders per sitting
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. INVENTORY & BATCH EXPIRY TRACKER (FOOD HYGIENE)
-- ============================================================================
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    category inventory_category NOT NULL,
    unit VARCHAR(20) NOT NULL, -- 'kg', 'g', 'l', 'ml', 'pcs'
    current_stock NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    min_threshold NUMERIC(12, 3) NOT NULL DEFAULT 1.000,
    cost_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- Managed by Manager/Admin
    is_perishable BOOLEAN NOT NULL DEFAULT FALSE,
    default_shelf_life_days INT NULL, -- e.g. 3 days for paneer, 7 days for milk
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    batch_number VARCHAR(50) NOT NULL,
    quantity_received NUMERIC(12, 3) NOT NULL,
    quantity_remaining NUMERIC(12, 3) NOT NULL,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE NOT NULL,
    status expiry_status NOT NULL DEFAULT 'fresh',
    unit_purchase_cost NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_batch_expiry ON inventory_batches (expiry_date, status);

CREATE TABLE inventory_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    batch_id UUID NULL REFERENCES inventory_batches(id) ON DELETE SET NULL,
    delta NUMERIC(12, 3) NOT NULL, -- Negative for deductions, positive for restock
    reason stock_delta_reason NOT NULL,
    notes TEXT NULL,
    created_by UUID NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. MENU & RECIPE BILL OF MATERIALS (BOM)
-- ============================================================================
CREATE TABLE menu_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES menu_categories(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    selling_price NUMERIC(10, 2) NOT NULL,
    is_veg BOOLEAN NOT NULL DEFAULT TRUE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    image_url TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pluggable BOM linking dishes to raw ingredients
CREATE TABLE recipe_bom_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity_required NUMERIC(10, 3) NOT NULL, -- Quantity of unit (e.g. 0.150 kg)
    yield_loss_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00, -- Wastage factor
    UNIQUE (menu_item_id, inventory_item_id)
);

-- ============================================================================
-- 5. ORDERS & KITCHEN TICKETS (KDS)
-- ============================================================================
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number SERIAL UNIQUE, -- Human-readable token (e.g. #104)
    order_type order_type NOT NULL,
    table_id UUID NULL REFERENCES restaurant_tables(id) ON DELETE SET NULL,
    status order_status NOT NULL DEFAULT 'received',
    customer_name VARCHAR(100) NULL,
    customer_phone VARCHAR(20) NULL,
    notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL,
    item_status order_status NOT NULL DEFAULT 'received',
    customization_notes TEXT NULL
);

-- ============================================================================
-- 6. INVOICES & PAYMENTS (POS)
-- ============================================================================
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) NOT NULL UNIQUE, -- e.g. INV-202611-0012
    table_id UUID NULL REFERENCES restaurant_tables(id),
    subtotal NUMERIC(10, 2) NOT NULL,
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL,
    payment_mode payment_mode NOT NULL,
    payment_reference VARCHAR(100) NULL, -- UPI UTR or Card auth code
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 2. Pluggable Recipe BOM Deduction Interface

The inventory formula is isolated behind a clean TypeScript interface so any user-provided formula or yield calculation can be hot-swapped without altering order creation or KDS logic:

```typescript
// src/lib/inventory/types.ts

export interface RecipeRequirement {
  inventoryItemId: string;
  name: string;
  unit: string;
  baseQuantity: number;
  yieldLossFactor: number; // e.g. 0.05 for 5% prep waste
  costPerUnit: number;
}

export interface BOMFormulaContext {
  orderId: string;
  menuItemId: string;
  quantityOrdered: number;
  recipeRequirements: RecipeRequirement[];
  currentStock: number;
}

export interface BOMDeductionResult {
  inventoryItemId: string;
  calculatedQuantityToDeduct: number;
  theoreticalFoodCost: number;
}

/**
 * Pluggable BOM Formula Contract
 * Hot-swappable with custom formula provided by user.
 */
export interface IBOMCalculationStrategy {
  calculate(context: BOMFormulaContext): BOMDeductionResult[];
}

// src/lib/inventory/default-bom-strategy.ts
export class StandardBOMStrategy implements IBOMCalculationStrategy {
  calculate(context: BOMFormulaContext): BOMDeductionResult[] {
    return context.recipeRequirements.map(req => {
      // Default formula: (Base * Quantity) * (1 + YieldLoss)
      const calculatedQuantityToDeduct = 
        (req.baseQuantity * context.quantityOrdered) * (1 + (req.yieldLossFactor || 0));
      
      const theoreticalFoodCost = calculatedQuantityToDeduct * req.costPerUnit;

      return {
        inventoryItemId: req.inventoryItemId,
        calculatedQuantityToDeduct,
        theoreticalFoodCost
      };
    });
  }
}
```

---

## 3. Perishable Hygiene & Expiry Watcher (FIFO Engine)

To guarantee freshness and food safety for dairy and weekly perishables:

```typescript
// src/lib/hygiene/expiry-evaluator.ts

export interface BatchHygieneStatus {
  batchId: string;
  itemName: string;
  daysUntilExpiry: number;
  status: 'fresh' | 'expiring_soon' | 'expired_blocked';
  isSafeForConsumption: boolean;
}

export class ExpiryEvaluator {
  static evaluateBatch(expiryDate: Date): BatchHygieneStatus['status'] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDate);
    exp.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return 'expired_blocked'; // 🔴 Food Safety Hazard: Block from recipe use
    }
    if (diffDays <= 2) {
      return 'expiring_soon';   // 🟡 Urgent FIFO Priority Alert
    }
    return 'fresh';             // 🟢 Safe
  }
}
```

---

## 4. Zero-Cost Multi-Channel Notification Dispatcher

```typescript
// src/lib/notifications/dispatcher.ts

export interface SystemNotification {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  category: 'inventory' | 'hygiene' | 'payroll' | 'order';
}

export class NotificationDispatcher {
  /**
   * Broadcasts to Web Push (Windows Desktop Toast) + Telegram Bot (Mobile)
   */
  static async send(notification: SystemNotification): Promise<void> {
    await Promise.allSettled([
      this.sendWindowsWebPush(notification),
      this.sendTelegramAlert(notification)
    ]);
  }

  private static async sendWindowsWebPush(n: SystemNotification): Promise<void> {
    // Uses standard Web Push VAPID protocol ($0 cost)
    // Pops up native Windows 10/11 toast notification
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(n.title, {
          body: n.message,
          icon: '/icons/restaurant-alert.png',
          tag: n.category
        });
      }
    }
  }

  private static async sendTelegramAlert(n: SystemNotification): Promise<void> {
    // Official Telegram Bot API ($0 cost forever)
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) return;

    const emoji = n.severity === 'critical' ? '🚨' : n.severity === 'warning' ? '⚠️' : '📢';
    const text = `${emoji} *${n.title}*\n${n.message}`;

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
    });
  }
}
```

---

## 5. Google Drive Automated Monthly Export Architecture

```
                  Monthly Cron Trigger (Vercel Cron / Supabase Scheduled Trigger)
                                                |
                                                v
                    +-------------------------------------------------------+
                    |          Report Generator Service (/api/export)       |
                    |  1. Generate Monthly Sales Ledger (CSV)               |
                    |  2. Calculate Gross Profit & Net P&L Statement (PDF)  |
                    |  3. Export Customer Visit Directory (CSV)             |
                    +---------------------------+---------------------------+
                                                |
                                                v
                    +-------------------------------------------------------+
                    |               Google Drive API Client                 |
                    |  - Authenticates via Service Account / OAuth2         |
                    |  - Uploads archive into `/Restaurant_Reports/YYYY-MM/`|
                    +-------------------------------------------------------+
```

---

## 6. Directory Structure & Codebase Organization

```
billingSaas/
├── docs/
│   └── superpowers/specs/2026-11-13-restaurant-os-hld-lld.md
├── public/
│   ├── qr-codes/             # Pre-generated Table 1 to 6 QR PNGs
│   └── sounds/               # KDS incoming order bell chimes
├── src/
│   ├── app/
│   │   ├── (auth)/login/     # Staff PIN & Admin login
│   │   ├── (customer)/
│   │   │   ├── table/[hash]/ # Dine-in QR Menu, Cart & Live Status
│   │   │   └── takeaway/     # Takeaway counter ordering
│   │   ├── pos/              # Waiter / Cashier Table Grid & Billing
│   │   ├── kds/              # Chef Kitchen Display Screen
│   │   ├── manager/          # Manager Inventory, Recipe BOM & Pricing
│   │   ├── admin/            # Owner Dashboard, P&L, Staff & Drive Backup
│   │   └── api/
│   │       ├── export/drive/ # Google Drive monthly backup endpoint
│   │       ├── webhooks/     # Supabase Realtime event listeners
│   │       └── notifications/# Web Push VAPID endpoints
│   ├── components/
│   │   ├── kds/              # OrderTicketCard, BumpBar, PrepTimer
│   │   ├── pos/              # TableGrid, InvoiceModal, UPIQRModal
│   │   ├── customer/         # MenuCatalog, DishCard, CartSheet
│   │   └── inventory/        # BOMBuilder, ExpiryAlertBadge, StockTable
│   ├── lib/
│   │   ├── supabase/         # Client, Server & Realtime subscribers
│   │   ├── inventory/        # Pluggable BOM Strategy & Auto-Deductions
│   │   ├── hygiene/          # Dairy & Perishable Expiry Watcher
│   │   ├── notifications/    # Web Push + Telegram Dispatcher
│   │   └── export/           # CSV / PDF generator & Google Drive API
│   └── types/                # Strict TypeScript contracts & DB enums
```
