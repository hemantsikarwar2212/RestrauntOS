import React, { useState, useEffect } from 'react';
import { Navigation, ActiveView } from './components/Navigation';
import { FloorGrid } from './components/pos/FloorGrid';
import { OrderPunchModal } from './components/pos/OrderPunchModal';
import { SettlementModal } from './components/pos/SettlementModal';
import { KDSView } from './components/kds/KDSView';
import { InventoryDashboard } from './components/inventory/InventoryDashboard';
import { CaveQRMenu } from './components/customer/CaveQRMenu';
import { appInstance } from './server';
import { POSOrderItem } from './pos/types';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveView>('pos');
  const [tables, setTables] = useState(appInstance.billingService.getAllTables());
  const [tableOrders, setTableOrders] = useState<Record<number, any>>({});
  const [inventory, setInventory] = useState(appInstance.inventoryService.getAllIngredients());
  const [kdsTickets, setKdsTickets] = useState(appInstance.kdsService.getActiveTickets());
  const [items86, setItems86] = useState<Record<string, boolean>>({});

  // Modals
  const [punchTableNumber, setPunchTableNumber] = useState<number | null>(null);
  const [settleTableNumber, setSettleTableNumber] = useState<number | null>(null);
  const [customerActiveTable, setCustomerActiveTable] = useState<number>(3);

  const menuItems = appInstance.menuService.getAllItems();
  const categories = appInstance.menuService.getCategories();

  // Refresh reactive state
  const refreshState = () => {
    setTables([...appInstance.billingService.getAllTables()]);
    setInventory([...appInstance.inventoryService.getAllIngredients()]);
    setKdsTickets([...appInstance.kdsService.getActiveTickets()]);
  };

  useEffect(() => {
    refreshState();
  }, []);

  // Handle Order Submit (from POS or QR)
  const handleSubmitOrder = async (tableNumber: number, items: POSOrderItem[]) => {
    try {
      const order = await appInstance.billingService.addOrderToTable(tableNumber, items);
      setTableOrders((prev) => ({
        ...prev,
        [tableNumber]: order,
      }));
      setPunchTableNumber(null);
      refreshState();
    } catch (err) {
      console.error('Order submission failed:', err);
    }
  };

  // Handle Customer requesting "Pay at Counter"
  const handleRequestPayAtCounter = (tableNumber: number) => {
    try {
      appInstance.billingService.requestBillAtCounter(tableNumber);
      refreshState();
    } catch (err) {
      console.error('Failed to request bill at counter:', err);
    }
  };

  // Handle Chef Bumping ticket
  const handleBumpTicket = async (orderId: string) => {
    await appInstance.kdsService.bumpTicket(orderId);
    refreshState();
  };

  // Handle Chef toggling Item 86
  const handleToggleItem86 = (menuItemId: string, is86: boolean) => {
    appInstance.kdsService.toggleItem86(menuItemId, is86);
    setItems86((prev) => ({ ...prev, [menuItemId]: is86 }));
  };

  // Handle Inventory Restock
  const handleRestock = (id: string, quantity: number, notes?: string) => {
    appInstance.inventoryService.restock(id, quantity, notes);
    refreshState();
  };

  // Handle Inventory Wastage
  const handleLogWastage = (id: string, quantity: number, reason: string) => {
    appInstance.inventoryService.logWastage(id, quantity, reason);
    refreshState();
  };

  // Handle Settle Payment
  const handleConfirmSettlement = async (
    tableNumber: number,
    payment: {
      paymentMode: 'cash' | 'upi_qr' | 'card' | 'split';
      amountPaid: number;
      paymentReference?: string;
    }
  ) => {
    await appInstance.billingService.settleTablePayment(tableNumber, {
      ...payment,
      cashierId: 'cashier-01',
    });

    setTableOrders((prev) => {
      const copy = { ...prev };
      delete copy[tableNumber];
      return copy;
    });

    setSettleTableNumber(null);
    refreshState();
  };

  const lowStockCount = inventory.filter((i) => i.currentStock <= i.minThreshold).length;
  const billRequestedCount = tables.filter((t) => t.status === 'bill_requested').length;

  return (
    <div className="min-h-screen bg-cave-950 text-cave-100 flex flex-col">
      {/* Global Navigation */}
      <Navigation
        activeView={activeView}
        onViewChange={setActiveView}
        kdsCount={kdsTickets.length}
        lowStockCount={lowStockCount}
        billRequestedCount={billRequestedCount}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeView === 'pos' && (
          <FloorGrid
            tables={tables}
            tableOrders={tableOrders}
            onSelectTable={(tableNum) => {
              const order = tableOrders[tableNum];
              if (order) {
                setSettleTableNumber(tableNum);
              } else {
                setPunchTableNumber(tableNum);
              }
            }}
            onOpenNewOrder={(tableNum) => setPunchTableNumber(tableNum)}
            onSettleBill={(tableNum) => setSettleTableNumber(tableNum)}
          />
        )}

        {activeView === 'kds' && (
          <KDSView
            tickets={kdsTickets}
            menuItems={menuItems}
            items86={items86}
            onBumpTicket={handleBumpTicket}
            onToggleItem86={handleToggleItem86}
          />
        )}

        {activeView === 'inventory' && (
          <InventoryDashboard
            inventory={inventory}
            menuItems={menuItems}
            onRestock={handleRestock}
            onLogWastage={handleLogWastage}
          />
        )}

        {activeView === 'customer_qr' && (
          <CaveQRMenu
            menuItems={menuItems}
            categories={categories}
            activeTableNumber={customerActiveTable}
            onTableChange={setCustomerActiveTable}
            onSubmitOrder={handleSubmitOrder}
            onRequestPayAtCounter={handleRequestPayAtCounter}
            currentTableOrder={tableOrders[customerActiveTable]}
          />
        )}
      </main>

      {/* Cashier Order Punch Modal */}
      {punchTableNumber !== null && (
        <OrderPunchModal
          tableNumber={punchTableNumber}
          menuItems={menuItems}
          categories={categories}
          onClose={() => setPunchTableNumber(null)}
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      {/* Cashier Settlement Modal */}
      {settleTableNumber !== null && tableOrders[settleTableNumber] && (
        <SettlementModal
          tableNumber={settleTableNumber}
          order={tableOrders[settleTableNumber]}
          onClose={() => setSettleTableNumber(null)}
          onConfirmSettlement={handleConfirmSettlement}
        />
      )}
    </div>
  );
};
