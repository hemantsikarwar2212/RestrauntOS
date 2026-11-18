# Petpooja Feature Architecture & Firecrawl Extraction Specification

A comprehensive technical breakdown of **Petpooja's Restaurant POS & SaaS Ecosystem**, paired with production-ready **Firecrawl Skills & Schemas** to scrape, monitor, and reverse-engineer SaaS features into this `billingSaas` repository.

---

## Part 1: Comprehensive Petpooja Feature Matrix

```
                      +---------------------------------------+
                      |       Petpooja SaaS Ecosystem         |
                      +---------------------------------------+
                                          |
    +-------------------+-----------------+-------------------+-------------------+
    |                   |                                     |                   |
+---v----+          +---v----+                            +---v----+          +---v----+
|  FOH   |          |  BOH   |                            | Supply |          | Growth |
| Billing|          |Kitchen |                            | & Inv. |          | & CRM  |
+--------+          +--------+                            +--------+          +--------+
| 3-Click|          | KDS    |                            | Recipe |          | Loyalty|
| Tables |          | KOTs   |                            | Central|          | Promo  |
| Splits |          | Routing|                            | Vendor |          | Direct |
| mPOS   |          | Prep   |                            | Audit  |          | Feedbk |
+--------+          +--------+                            +--------+          +--------+
```

### 1. Front-of-House (FOH) & Core Billing
* **High-Speed Counter Billing:**
  * 3-click fast punch interface optimized for keyboards, touchscreens, and barcode/weight scales.
  * Multi-format billing: Dine-in, Takeaway, Delivery, Counter Quick-Pay, Drive-thru.
  * Offline-first data persistence: Local SQLite / IndexedDB sync engine that allows uninterrupted billing during network dropouts and merges records once reconnected.
* **Table & Floor Management:**
  * Interactive 2D floor visualizer: Real-time table status (Vacant, Seated, KOT Placed, Billed, Dirty).
  * Table operations: Split tables, merge tables, change table, shift items between tables.
* **Tender & Payment Handling:**
  * Dynamic UPI QR codes printed on receipts or displayed on customer-facing screens.
  * Split payments: Cash, credit/debit card, digital wallets, loyalty balance, food vouchers (Sodexo), and post-paid credit ledger.
* **Captain / Waiter App (mPOS):**
  * Android/iOS table-side ordering tablet.
  * Voice-to-KOT ordering and upselling prompts (combos, chef's specials).
  * Instant digital bill presentation and mobile payment capture.

### 2. Back-of-House (BOH) & Kitchen Operations
* **Kitchen Order Tickets (KOT) Management:**
  * Automated station routing: Multi-printer setup splitting beverages to the Bar, tandoor to BBQ, desserts to Pantry.
  * Modifier handling: Cooking instructions (e.g., "no onion", "extra spicy", "dressing on the side").
* **Kitchen Display System (KDS):**
  * Paperless digital screens replacing physical paper tickets.
  * Color-coded preparation timers (Green -> Amber -> Red based on prep SLA thresholds).
  * One-tap bump bar to mark items as "In Prep" or "Ready for Pickup".
  * Direct "Item 86 / Mark Out of Stock" toggle directly from the kitchen to POS and aggregators.
* **Token Management System (TMS):**
  * Public-facing queue screens for food courts and QSR pickup counters.
  * Sound chime and automated SMS alerts when orders are ready.

### 3. Inventory, BOM & Supply Chain
* **Recipe Costing & Bill of Materials (BOM):**
  * Raw material auto-deduction: Deducts gram/milliliter portions upon bill punch based on master recipes.
  * Multi-stage production: Track bulk base preparations (gravies, doughs, marinated proteins) into semi-finished batches before final service assembly.
* **Central Kitchen & Commissary Management:**
  * Outlet store requisitions (indenting), central production scheduling, and automated dispatch challans.
  * In-transit inventory tracking and inter-outlet stock transfers.
* **Procurement & Vendor Management:**
  * Purchase Orders (PO), Goods Received Notes (GRN), and purchase return challans.
  * Expiry tracking, minimum order quantity (MOQ) alerts, and deadstock alerts.
  * Physical vs. system stock variance audits with wastage/theft logging.

### 4. Omnichannel Delivery & Aggregator Sync
* **Unified Aggregator Integration (Swiggy, Zomato, Magicpin, ONDC):**
  * 1-Screen Order Consolidation: Auto-accept and route food delivery orders without separate aggregator tablets.
  * Central Menu & Catalog Management: Instant push of prices, descriptions, and images to all platforms.
  * Single-click rider hand-off tracking.
* **Financial Reconciliation & Commission Auditing:**
  * Aggregator payout discrepancy reports (gross order value vs. commissions vs. delivery deduction vs. net settlement).
  * Cancellation dispute management and lost revenue tracking.
* **Direct-to-Consumer (D2C) Ordering:**
  * Contactless QR scan-and-order on tables (no app download required).
  * Custom-branded online ordering web portal and WhatsApp chatbot ordering.

### 5. CRM, Marketing & Loyalty
* **Unified Customer Data Platform (CDP):**
  * Profiles indexed by phone number: Order history, average ticket size, dietary tags, lifetime value (LTV).
* **Automated Marketing Workflows:**
  * Triggered WhatsApp API & SMS campaigns (inactive diner win-back, birthday perks, festive specials).
* **Loyalty & Digital Wallet Engine:**
  * Tiered rewards program (Silver, Gold, Platinum).
  * Points accrual, cashback percentages, and prepaid gift cards.
* **Instant Feedback & Escalation:**
  * Digital feedback forms via SMS or QR receipt.
  * Real-time manager alert on ratings under 3 stars before the guest departs.

### 6. Multi-Outlet Enterprise Governance & Analytics
* **Central Administration:**
  * Role-Based Access Control (RBAC): Strict permission rings (Cashier, Captain, Head Chef, Outlet Manager, Owner).
  * Fraud Prevention: Anti-theft audits, mandatory manager PIN for bill voids, item cancellations, and discount caps.
* **Business Intelligence (90+ Reports):**
  * Real-time sales dashboards via mobile app.
  * Hourly heatmaps, category Pareto analysis, table turnaround time, server productivity, and end-of-day Z-reports.
* **ERP & Accounting Integration:**
  * Automatic export to Tally ERP, Zoho Books, SAP, and direct GST e-invoicing.

---

## Part 2: Extracting & Defining Features Using Firecrawl Skills

Using Firecrawl, we can automate extracting full feature specs, pricing schemas, and integration lists directly from Petpooja’s public digital surfaces.

### 1. Firecrawl Map & Discovery (`firecrawl-build-search`)
Map the full Petpooja URL hierarchy to isolate product features, marketplace integrations, and documentation.

```bash
# Map the domain structure into structured endpoints
npx firecrawl map https://www.petpooja.com
```

Target endpoints discovered:
- `https://www.petpooja.com/pos` (Core POS & Billing)
- `https://www.petpooja.com/pos/captain-app` (Waiter mPOS)
- `https://www.petpooja.com/pos/kitchen-display-system-kds` (Kitchen Display)
- `https://www.petpooja.com/pos/inventory-management-software` (Inventory & BOM)
- `https://www.petpooja.com/pos/online-ordering-system` (Aggregator Sync)
- `https://www.petpooja.com/marketplace` (Third-Party Integrations)
- `https://www.petpooja.com/pricing` (SaaS Pricing & Bundles)

---

### 2. Structured Extraction Pattern (`firecrawl-build-scrape`)
A Firecrawl extraction script using TypeScript and `@mendable/firecrawl-js` to extract features conforming to a strict JSON Schema:

```typescript
import FirecrawlApp from '@mendable/firecrawl-js';
import { z } from 'zod';

const app = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

// Schema defining the feature model for our Billing SaaS
const PetpoojaFeatureSchema = z.object({
  moduleName: z.string().describe("Name of the POS module, e.g., Inventory, KDS, Billing"),
  targetUserRole: z.string().describe("Primary user, e.g., Cashier, Waiter, Kitchen Staff, Owner"),
  offlineSupport: z.boolean().describe("Whether this module operates offline"),
  keyCapabilities: z.array(z.string()).describe("List of core capabilities offered"),
  hardwareRequirements: z.array(z.string()).describe("Supported hardware e.g., Thermal Printer, Android Tablet"),
  integrations: z.array(z.string()).describe("Third-party services integrated with this module"),
  benefitsReported: z.array(z.string()).describe("Quantified benefits like reduced table turnover time")
});

async function extractModuleFeatures(url: string) {
  const result = await app.scrapeUrl(url, {
    formats: ['extract'],
    extract: {
      schema: PetpoojaFeatureSchema,
      prompt: "Extract the complete restaurant POS capabilities, operational workflows, and integrations described on this page."
    }
  });

  return result.extract;
}

// Example usage:
// const kdsFeatures = await extractModuleFeatures("https://www.petpooja.com/pos/kitchen-display-system-kds");
// console.log(JSON.stringify(kdsFeatures, null, 2));
```

---

### 3. Interactive Scraping & Deep-Crawl (`firecrawl-build-interact`)
When pages hide features behind tabs, accordion dropdowns, or comparison sliders, Firecrawl actions are executed before extracting the content:

```json
{
  "url": "https://www.petpooja.com/marketplace",
  "formats": ["markdown", "extract"],
  "actions": [
    { "type": "wait", "milliseconds": 2000 },
    { "type": "click", "selector": "button:has-text('Payment Gateways')" },
    { "type": "wait", "milliseconds": 1000 },
    { "type": "click", "selector": "button:has-text('Online Delivery')" }
  ]
}
```

---

### 4. Continuous Competitive Monitoring
Using Firecrawl Monitor to trigger webhooks when Petpooja releases new pricing plans, features, or marketplace apps:

```typescript
// Registering a periodic scrape schedule to monitor product updates
const monitorJob = await app.monitor({
  url: "https://www.petpooja.com/pos",
  frequency: "weekly",
  formats: ["markdown"],
  changeDetection: {
    alertOnChange: true
  }
});
```
