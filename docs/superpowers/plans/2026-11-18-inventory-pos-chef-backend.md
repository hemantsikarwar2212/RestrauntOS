# Inventory Management, POS, and Chef KDS Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a robust, decoupled, high-performance TypeScript backend for the Restaurant OS covering Inventory (with Perishable Shelf-Life/Expiry), Pluggable Recipe BOM Auto-Deductions, Chef KDS (Real-time Prep & Bump Bar), and POS Billing (Tables 1–6+, Dynamic UPI QR, Invoicing, Cash Change Calculator).

**Architecture:** Domain-Driven, event-decoupled TypeScript service architecture. The core runs on a lightweight Hono / Fastify engine backed by an ACID-compliant repository (SQLite / in-memory for testing, swappable for Postgres/Supabase), coordinating through an in-process EventEmitter / Pub-Sub bus.

**Tech Stack:** Node.js, TypeScript, Vitest (TDD test runner), Hono / Node HTTP, Zod (schema validation), EventEmitter.

**Spec:** [docs/superpowers/specs/2026-11-13-restaurant-os-hld-lld.md](file:///d:/billingSaas/docs/superpowers/specs/2026-11-13-restaurant-os-hld-lld.md)

## Global Constraints
- Decoupled modules: Inventory, KDS, and POS must communicate via explicit interfaces and event topics (`order.created`, `kds.bumped`, `inventory.deducted`, `stock.expired`).
- Pluggable BOM: Recipe deduction logic must remain behind `IBOMCalculationStrategy` so custom formulas can be hot-swapped without refactoring.
- Concurrency: Order placement and stock deduction must be atomic to prevent negative stock race conditions under 100+ orders/hr.
- Zero external paid dependencies: Standard UPI QR intent protocol, native timers, and pure TypeScript math.

---

## File Structure

```
billingSaas/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── src/
│   ├── core/
│   │   ├── event-bus.ts            # Decoupled EventPubSub bus
│   │   └── types.ts                # Shared enums (Role, OrderStatus, etc.)
│   ├── inventory/
│   │   ├── types.ts                # InventoryItem, Batch, Wastage models
│   │   ├── inventory-service.ts    # Stock add, edit, audit, low-stock checks
│   │   ├── expiry-evaluator.ts     # Perishable hygiene & FIFO expiry engine
│   │   ├── bom-strategy.ts         # Pluggable IBOMCalculationStrategy
│   │   └── bom-service.ts          # Recipe auto-deduction orchestrator
│   ├── kds/
│   │   ├── types.ts                # KDS ticket, prep timers, bump actions
│   │   └── kds-service.ts          # Chef order queue, timers, bump bar
│   ├── pos/
│   │   ├── types.ts                # Table, Order, Invoice, Tender models
│   │   ├── upi-generator.ts        # Dynamic UPI intent QR string generator
│   │   ├── billing-service.ts      # Table orders, GST, discounts, invoices
│   │   └── counter-payment.ts      # Pay-at-counter & Cash change calculator
│   └── server.ts                   # Lightweight HTTP/API entrypoint
└── tests/
    ├── inventory.test.ts
    ├── bom.test.ts
    ├── expiry.test.ts
    ├── kds.test.ts
    ├── pos.test.ts
    └── integration.test.ts
```

---

### Task 1: Project Scaffolding & Core Event Bus

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `src/core/event-bus.ts`
- Create: `src/core/types.ts`
- Test: `tests/event-bus.test.ts`

**Interfaces:**
- Produces: `EventBus` singleton with `.publish(topic, payload)` and `.subscribe(topic, handler)`.
- Produces: Domain event types (`OrderCreatedEvent`, `OrderBumpedEvent`, `StockDepletedEvent`, `BatchExpiredEvent`).

- [ ] **Step 1: Write failing test for EventBus**
Create `tests/event-bus.test.ts` testing event registration, payload delivery, and unsubscribe.

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/event-bus.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Setup project configs and implement EventBus**
Initialize `package.json` with TypeScript, Vitest, and Zod dependencies. Implement `src/core/event-bus.ts` and `src/core/types.ts`.

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/event-bus.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add package.json tsconfig.json vitest.config.ts src/core/ tests/ && git commit -m "feat(core): scaffold typescript environment and event bus"`

---

### Task 2: Inventory Management & Perishable Hygiene (Expiry Engine)

**Files:**
- Create: `src/inventory/types.ts`
- Create: `src/inventory/inventory-service.ts`
- Create: `src/inventory/expiry-evaluator.ts`
- Test: `tests/inventory.test.ts`
- Test: `tests/expiry.test.ts`

**Interfaces:**
- Consumes: `EventBus` from `src/core/event-bus.ts`.
- Produces: `InventoryService` (`addIngredient`, `updateStock`, `logWastage`, `getLowStockAlerts`).
- Produces: `ExpiryEvaluator` (`evaluateBatch`, `getExpiringBatches`, `blockExpiredBatches`).

- [ ] **Step 1: Write failing tests for InventoryService & ExpiryEvaluator**
Test adding ingredients across categories (Veggies, Fruits, Dairy, Oils, Spices), restocking batches with shelf-life dates, triggering low-stock threshold alerts, and hygiene expiry warnings (Yellow 48h, Red Expired/Blocked).

- [ ] **Step 2: Run tests to verify they fail**
Run: `npx vitest run tests/inventory.test.ts tests/expiry.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement InventoryService & ExpiryEvaluator**
Implement category models, batch tracking, stock ledger, and FIFO batch status evaluation.

- [ ] **Step 4: Run tests to verify they pass**
Run: `npx vitest run tests/inventory.test.ts tests/expiry.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add src/inventory/ tests/inventory.test.ts tests/expiry.test.ts && git commit -m "feat(inventory): implement inventory ledger and perishable hygiene engine"`

---

### Task 3: Pluggable Recipe BOM Auto-Deduction Engine

**Files:**
- Create: `src/inventory/bom-strategy.ts`
- Create: `src/inventory/bom-service.ts`
- Test: `tests/bom.test.ts`

**Interfaces:**
- Consumes: `InventoryService` from `src/inventory/inventory-service.ts`.
- Produces: `IBOMCalculationStrategy` interface (contract for user-provided formula).
- Produces: `BOMService` (`linkDishRecipe`, `deductForOrder`, `calculateTheoreticalFoodCost`).

- [ ] **Step 1: Write failing test for BOMService**
Test linking a dish (e.g. *Paneer Butter Masala*) to raw ingredients (Paneer, Tomato Puree, Butter, Oil, Spices). Test auto-deduction when 2 orders are punched, including yield loss factor and custom formula pluggability.

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/bom.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement StandardBOMStrategy and BOMService**
Implement formula calculation, atomic stock decrements, and low-stock event emission.

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/bom.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add src/inventory/bom* tests/bom.test.ts && git commit -m "feat(bom): implement pluggable recipe bill of materials deduction engine"`

---

### Task 4: Chef Kitchen Display System (KDS) Backend Service

**Files:**
- Create: `src/kds/types.ts`
- Create: `src/kds/kds-service.ts`
- Test: `tests/kds.test.ts`

**Interfaces:**
- Consumes: `EventBus` (`order.created` event).
- Produces: `KDSService` (`getActiveTickets`, `bumpItemStatus`, `bumpTicketStatus`, `toggleItem86`, `getUrgencyStatus`).

- [ ] **Step 1: Write failing test for KDSService**
Test incoming order ticket ingestion, color-coded urgency timer states (Green < 10m, Amber 10-20m, Red > 20m), bumping item from "Preparing" to "Ready", and toggling dish availability (Item 86 / Out of Stock).

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/kds.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement KDSService**
Implement active ticket queue, bump bar state transitions, and dish out-of-stock emergency broadcast.

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/kds.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add src/kds/ tests/kds.test.ts && git commit -m "feat(kds): implement chef kitchen display order queue and bump controller"`

---

### Task 5: POS Billing, Tables 1–6+, Dynamic UPI QR & Pay-at-Counter

**Files:**
- Create: `src/pos/types.ts`
- Create: `src/pos/upi-generator.ts`
- Create: `src/pos/billing-service.ts`
- Create: `src/pos/counter-payment.ts`
- Test: `tests/pos.test.ts`

**Interfaces:**
- Consumes: `EventBus` (`order.created`, `order.paid`).
- Produces: `UPIGenerator` (`generateIntentString`, `generateQRDataURL`).
- Produces: `BillingService` (`getTableState`, `addItemToTable`, `generateInvoice`, `requestBillAtCounter`, `settlePayment`).
- Produces: `CounterPayment` (`calculateCashChange`, `splitTender`).

- [ ] **Step 1: Write failing test for POS Billing & Dynamic UPI**
Test 6 dine-in tables state management, takeaway queue, GST tax computation, Dynamic UPI QR string generation with locked invoice amount, Pay-at-Counter transition (locking table cart, alerting cashier), and cash change calculation.

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/pos.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement UPIGenerator, BillingService, and CounterPayment**
Implement complete cashier business logic, dynamic UPI intent parser, table status cycles, and receipt serialization.

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/pos.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**
`git add src/pos/ tests/pos.test.ts && git commit -m "feat(pos): implement billing engine, dynamic upi qr, and counter settlement"`

---

### Task 6: End-to-End Integration Test (Dine-in Order ➔ KDS ➔ BOM Deduction ➔ Counter Bill)

**Files:**
- Create: `tests/integration.test.ts`
- Create: `src/server.ts`

**Interfaces:**
- Glues all 3 subsystems (Inventory, KDS, POS) together via `EventBus`.

- [ ] **Step 1: Write comprehensive end-to-end integration test**
Simulate complete restaurant lifecycle:
1. Customer scans Table 3 QR and orders 2x *Paneer Butter Masala*.
2. Order emits `order.created` -> KDS receives ticket with prep timer.
3. BOM engine deducts Paneer, Butter, Tomatoes from raw stock.
4. Chef bumps order to "Ready".
5. Customer selects "Pay at Counter".
6. Cashier settles Table 3 with Cash (pays ₹1000, returns change), prints invoice, and Table 3 resets to Vacant.

- [ ] **Step 2: Run integration test**
Run: `npx vitest run tests/integration.test.ts`
Expected: PASS.

- [ ] **Step 3: Wire lightweight API server**
Implement `src/server.ts` exposing endpoints for POS, KDS, and Inventory.

- [ ] **Step 4: Verify full test suite passes**
Run: `npm test`
Expected: All unit and integration tests PASS.

- [ ] **Step 5: Commit**
`git add src/server.ts tests/integration.test.ts && git commit -m "feat(api): wire end-to-end integration flow and test suite"`
