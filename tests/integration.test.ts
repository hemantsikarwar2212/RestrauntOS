import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '../src/core/event-bus';
import { InventoryService } from '../src/inventory/inventory-service';
import { BOMService } from '../src/inventory/bom-service';
import { StandardBOMStrategy } from '../src/inventory/bom-strategy';
import { KDSService } from '../src/kds/kds-service';
import { BillingService } from '../src/pos/billing-service';
import { CounterPayment } from '../src/pos/counter-payment';

describe('End-to-End Restaurant OS Integration Lifecycle', () => {
  let eventBus: EventBus;
  let inventoryService: InventoryService;
  let bomService: BOMService;
  let kdsService: KDSService;
  let billingService: BillingService;

  beforeEach(() => {
    eventBus = new EventBus();

    // 1. Initialize Inventory & BOM
    inventoryService = new InventoryService(eventBus);
    bomService = new BOMService(inventoryService, eventBus, new StandardBOMStrategy());

    inventoryService.addIngredient({
      id: 'ing-paneer',
      name: 'Paneer Cubes',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 1.0,
      costPerUnit: 350.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-paneer', 5.0); // 5 kg

    inventoryService.addIngredient({
      id: 'ing-tomato',
      name: 'Tomato Puree',
      category: 'veggies',
      unit: 'kg',
      minThreshold: 2.0,
      costPerUnit: 40.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-tomato', 10.0); // 10 kg

    inventoryService.addIngredient({
      id: 'ing-butter',
      name: 'Butter',
      category: 'dairy',
      unit: 'kg',
      minThreshold: 0.5,
      costPerUnit: 500.0,
      isPerishable: true,
    });
    inventoryService.restock('ing-butter', 3.0); // 3 kg

    // 2. Link Recipe for "Smoked Paneer Angara"
    bomService.linkRecipe({
      menuItemId: 'dish-paneer-angara',
      menuItemName: 'Smoked Paneer Angara',
      sellingPrice: 340.0,
      ingredients: [
        { ingredientId: 'ing-paneer', baseQuantity: 0.15, yieldLossFactor: 0.0 }, // 150g
        { ingredientId: 'ing-tomato', baseQuantity: 0.1, yieldLossFactor: 0.05 },  // 100g + 5%
        { ingredientId: 'ing-butter', baseQuantity: 0.025, yieldLossFactor: 0.0 }, // 25g
      ],
    });

    // 3. Initialize Chef KDS
    kdsService = new KDSService(eventBus);

    // 4. Wire BOM listener to automatically deduct stock on order.created
    eventBus.subscribe('order.created', async (event) => {
      await bomService.deductForOrder({
        orderId: event.payload.orderId,
        items: event.payload.items.map((i: any) => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity,
        })),
      });
    });

    // 5. Initialize POS Billing Service (6 Tables)
    billingService = new BillingService(eventBus, 6);
  });

  it('should successfully orchestrate the full order, KDS prep, BOM deduction, and counter payment flow', async () => {
    // Step 1: Customer sits at Table 3, scans QR and orders 2x Smoked Paneer Angara
    const order = await billingService.addOrderToTable(3, [
      { menuItemId: 'dish-paneer-angara', menuItemName: 'Smoked Paneer Angara', quantity: 2, unitPrice: 340.0 },
    ]);

    expect(order.tableNumber).toBe(3);
    expect(order.subtotal).toBe(680.0);
    expect(billingService.getTable(3)?.status).toBe('occupied');

    // Step 2: KDS should automatically have received the ticket for Chef display
    const activeTickets = kdsService.getActiveTickets();
    expect(activeTickets).toHaveLength(1);
    expect(activeTickets[0].tableNumber).toBe(3);
    expect(activeTickets[0].items[0].menuItemName).toBe('Smoked Paneer Angara');
    expect(activeTickets[0].items[0].quantity).toBe(2);

    // Step 3: BOM Engine should have auto-deducted raw ingredients in real-time
    // 5kg - (2 * 0.150kg) = 4.7kg
    expect(inventoryService.getStock('ing-paneer')).toBeCloseTo(4.7);
    // 10kg - (2 * 0.100 * 1.05) = 10 - 0.21 = 9.79kg
    expect(inventoryService.getStock('ing-tomato')).toBeCloseTo(9.79);
    // 3kg - (2 * 0.025kg) = 2.95kg
    expect(inventoryService.getStock('ing-butter')).toBeCloseTo(2.95);

    // Step 4: Chef finishes cooking and taps Bump button on KDS
    const bumpedTicket = await kdsService.bumpTicket(order.orderId);
    expect(bumpedTicket.status).toBe('ready');

    // Step 5: Customer chooses "Pay at Counter" on their phone
    const counterReq = billingService.requestBillAtCounter(3);
    expect(counterReq.tableNumber).toBe(3);
    expect(billingService.getTable(3)?.status).toBe('bill_requested');

    // Step 6: Cashier generates the final invoice (Subtotal ₹680 + 5% GST = ₹714)
    const invoice = billingService.generateInvoice(3);
    expect(invoice.subtotal).toBe(680.0);
    expect(invoice.taxAmount).toBe(34.0); // 5% of 680
    expect(invoice.totalAmount).toBe(714.0);

    // Step 7: Customer pays with ₹1,000 note at the counter
    const changeCalc = CounterPayment.calculateCashChange(invoice.totalAmount, 1000.0);
    expect(changeCalc.changeToReturn).toBe(286.0); // 1000 - 714

    // Step 8: Cashier confirms settlement
    const settlement = await billingService.settleTablePayment(3, {
      paymentMode: 'cash',
      amountPaid: 714.0,
      cashierId: 'staff-01',
    });

    expect(settlement.status).toBe('paid');
    expect(settlement.invoice.totalAmount).toBe(714.0);

    // Step 9: Table 3 is automatically released and reset to vacant
    expect(billingService.getTable(3)?.status).toBe('vacant');
    expect(billingService.getTable(3)?.currentOrderId).toBeUndefined();
  });
});
