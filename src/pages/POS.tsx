import { useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { MenuGrid } from "@/components/pos/MenuGrid";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { ReceiptPrint } from "@/components/pos/ReceiptPrint";
import { PromotionSelector } from "@/components/pos/PromotionSelector";
import { SplitPayment } from "@/components/pos/SplitPayment";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { PushNotifications } from "@/components/notifications/PushNotifications";
import { SmartRecommendations } from "@/components/pos/SmartRecommendations";
import { VoiceOrdering } from "@/components/pos/VoiceOrdering";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogOut, User, Printer, Search, Store } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useReactToPrint } from "react-to-print";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  menu_item_id?: string;
  combo_id?: string;
}

const POS = () => {
  const { user, signOut } = useAuth();
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [useSplitPayment, setUseSplitPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "easypaisa" | "card">("cash");
  const [orderType, setOrderType] = useState<"dine_in" | "takeaway" | "drive_thru" | "delivery">("dine_in");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [selectedPromotion, setSelectedPromotion] = useState<any>(null);
  const [lastOrder, setLastOrder] = useState<any>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Auto-select first branch if available
  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*").eq("active", true);
      if (error) throw error;
      if (data && data.length > 0 && !selectedBranch) {
        setSelectedBranch(data[0].id);
      }
      return data;
    },
  });


  const { data: tables } = useQuery({
    queryKey: ["available-tables", selectedBranch],
    queryFn: async () => {
      if (!selectedBranch) return [];
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*")
        .eq("status", "available")
        .eq("branch_id", selectedBranch)
        .order("table_number");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedBranch,
  });

  const { data: profile } = useQuery({
    queryKey: ["cashier-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
  });

  const lookupCustomer = async () => {
    if (!customerPhone) return;
    
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("phone", customerPhone)
      .single();

    if (error) {
      toast.info("Customer not found. Create new customer in Manager Dashboard.");
      setSelectedCustomer(null);
    } else {
      setSelectedCustomer(data);
      toast.success(`Customer found: ${data.name} - ${data.loyalty_points} points`);
    }
  };

  const handleItemSelect = (item: any) => {
    const isCombo = item.isCombo;
    const itemId = isCombo ? item.id : item.id;
    const existingItem = orderItems.find((oi) => 
      isCombo ? oi.combo_id === itemId : oi.menu_item_id === itemId
    );

    if (existingItem) {
      setOrderItems(
        orderItems.map((oi) =>
          (isCombo ? oi.combo_id === itemId : oi.menu_item_id === itemId)
            ? {
                ...oi,
                quantity: oi.quantity + 1,
                subtotal: (oi.quantity + 1) * oi.unit_price,
              }
            : oi
        )
      );
    } else {
      const newItem: OrderItem = {
        id: crypto.randomUUID(),
        name: item.name,
        quantity: 1,
        unit_price: isCombo ? item.combo_price : item.base_price,
        subtotal: isCombo ? item.combo_price : item.base_price,
        ...(isCombo ? { combo_id: item.id } : { menu_item_id: item.id }),
      };
      setOrderItems([...orderItems, newItem]);
    }

    toast.success(`Added ${item.name} to order`);
  };

  const handleVoiceItemDetected = async (itemName: string, quantity: number) => {
    // Query menu items and combos
    const { data: menuItems } = await supabase
      .from("menu_items")
      .select("*, categories(*)")
      .eq("active", true);
    
    const { data: combos } = await supabase
      .from("combos")
      .select("*")
      .eq("active", true);

    // Try to match menu item
    const matchedMenuItem = menuItems?.find((item) =>
      item.name.toLowerCase().includes(itemName.toLowerCase())
    );

    // Try to match combo
    const matchedCombo = combos?.find((combo) =>
      combo.name.toLowerCase().includes(itemName.toLowerCase())
    );

    const matchedItem = matchedMenuItem || matchedCombo;

    if (matchedItem) {
      const isCombo = !!matchedCombo;
      for (let i = 0; i < quantity; i++) {
        handleItemSelect({ ...matchedItem, isCombo });
      }
      toast.success(`Added ${quantity} ${matchedItem.name} to order`);
    } else {
      toast.error(`Could not find "${itemName}" in menu`);
    }
  };

  const handleRemoveItem = (id: string) => {
    setOrderItems(orderItems.filter((item) => item.id !== id));
    toast.info("Item removed");
  };

  const handleClearOrder = () => {
    setOrderItems([]);
    toast.info("Order cleared");
  };

  const handleCheckout = () => {
    if (orderItems.length === 0) {
      toast.error("Add items to order first");
      return;
    }
    setCheckoutOpen(true);
  };

  const confirmCheckout = async () => {
    try {
      if (orderType === "dine_in" && !selectedTable) {
        toast.error("Please select a table for dine-in orders");
        return;
      }

      const subtotal = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
      const tax = subtotal * 0.16;
      const total = subtotal + tax;

      // Calculate loyalty points (1 point per Rs. 100 spent)
      const pointsEarned = Math.floor(total / 100);

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          order_type: orderType,
          status: "pending",
          total_amount: total,
          tax_amount: tax,
          cashier_id: user?.id,
          customer_id: selectedCustomer?.id || null,
          table_id: orderType === "dine_in" ? selectedTable : null,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Update table status if dine-in
      if (orderType === "dine_in" && selectedTable) {
        await supabase
          .from("restaurant_tables")
          .update({ status: "occupied", current_order_id: order.id })
          .eq("id", selectedTable);
      }

      // Create order items
      const { error: itemsError } = await supabase.from("order_items").insert(
        orderItems.map((item) => ({
          order_id: order.id,
          menu_item_id: item.menu_item_id || null,
          combo_id: item.combo_id || null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
          kds_status: "pending" as const,
        }))
      );

      if (itemsError) throw itemsError;

      // Create payment
      const { error: paymentError } = await supabase.from("payments").insert({
        order_id: order.id,
        payment_method: paymentMethod,
        amount: total,
        status: "completed",
        transaction_id: paymentMethod === "easypaisa" ? `EP${Date.now()}` : null,
      });

      if (paymentError) throw paymentError;

      // Update customer loyalty points
      if (selectedCustomer) {
        const newPoints = selectedCustomer.loyalty_points + pointsEarned;
        const newTotalSpent = Number(selectedCustomer.total_spent) + total;
        const newVisitCount = selectedCustomer.visit_count + 1;

        // Determine tier based on total spent
        let tier = "bronze";
        if (newTotalSpent >= 50000) tier = "platinum";
        else if (newTotalSpent >= 25000) tier = "gold";
        else if (newTotalSpent >= 10000) tier = "silver";

        await supabase
          .from("customers")
          .update({
            loyalty_points: newPoints,
            total_spent: newTotalSpent,
            visit_count: newVisitCount,
            loyalty_tier: tier,
          })
          .eq("id", selectedCustomer.id);

        // Create loyalty transaction
        await supabase.from("loyalty_transactions").insert({
          customer_id: selectedCustomer.id,
          order_id: order.id,
          points_change: pointsEarned,
          transaction_type: "earned",
          description: `Earned ${pointsEarned} points from order #${order.order_number}`,
        });

        toast.success(`Customer earned ${pointsEarned} points!`);
      }

      // Update order status to preparing and set KDS start time
      await supabase
        .from("orders")
        .update({ status: "preparing", kds_started_at: new Date().toISOString() })
        .eq("id", order.id);

      setLastOrder({
        orderNumber: order.order_number,
        orderType: order.order_type,
        items: orderItems,
        subtotal,
        tax,
        total,
        paymentMethod,
        cashierName: profile?.full_name,
        customerName: selectedCustomer?.name,
      });

      toast.success(`Order #${order.order_number} placed successfully!`);
      setOrderItems([]);
      setCheckoutOpen(false);
      setSelectedCustomer(null);
      setCustomerPhone("");
      setSelectedTable("");

      // Auto print receipt
      setTimeout(() => {
        handlePrint();
      }, 500);
    } catch (error: any) {
      toast.error(error.message || "Failed to place order");
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Tablet-Optimized Header */}
      <header className="bg-gradient-to-r from-primary via-accent to-secondary p-3 md:p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="bg-white rounded-full p-1.5 md:p-2">
              <User className="w-5 h-5 md:w-6 md:h-6 text-primary" />
            </div>
            <div className="text-primary-foreground">
              <p className="text-xs md:text-sm font-medium">{profile?.full_name || "Cashier"}</p>
              <p className="text-[10px] md:text-xs opacity-90 truncate max-w-[150px]">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger className="w-[140px] md:w-[180px] bg-white/10 border-white/20 text-primary-foreground">
                <Store className="w-4 h-4 mr-1" />
                <SelectValue placeholder="Branch" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.branch_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <NotificationCenter />
            <Button
              variant="secondary"
              size="sm"
              onClick={signOut}
              className="gap-1 md:gap-2"
            >
              <LogOut className="w-3 h-3 md:w-4 md:h-4" />
              <span className="hidden md:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Menu Grid */}
        <div className="flex-1 overflow-hidden flex flex-col bg-muted/30">
          <div className="p-2 md:p-4 space-y-2 md:space-y-4 overflow-auto">
            <VoiceOrdering onItemDetected={handleVoiceItemDetected} />
            <PushNotifications />
            <SmartRecommendations onSelectItem={handleItemSelect} />
            <MenuGrid onItemSelect={handleItemSelect} />
          </div>
        </div>

        {/* Order Panel */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l max-h-[40vh] lg:max-h-none">
          <OrderPanel
            items={orderItems}
            onRemoveItem={handleRemoveItem}
            onCheckout={handleCheckout}
            onClearOrder={handleClearOrder}
          />
        </div>
      </div>

      {/* Checkout Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Complete Order</DialogTitle>
            <DialogDescription>
              Select order type and payment method
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label>Customer Lookup (Optional)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Phone number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && lookupCustomer()}
                />
                <Button onClick={lookupCustomer} variant="outline" size="icon">
                  <Search className="w-4 h-4" />
                </Button>
              </div>
              {selectedCustomer && (
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{selectedCustomer.name}</p>
                      <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                    </div>
                    <Badge className="bg-yellow-500">
                      {selectedCustomer.loyalty_points} pts
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="outline">{selectedCustomer.loyalty_tier}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {selectedCustomer.visit_count} visits
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Label>Order Type</Label>
              <RadioGroup value={orderType} onValueChange={(v: any) => setOrderType(v)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="dine_in" id="dine_in" />
                  <Label htmlFor="dine_in" className="cursor-pointer">Dine In</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="takeaway" id="takeaway" />
                  <Label htmlFor="takeaway" className="cursor-pointer">Takeaway</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="drive_thru" id="drive_thru" />
                  <Label htmlFor="drive_thru" className="cursor-pointer">Drive Thru</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="delivery" id="delivery" />
                  <Label htmlFor="delivery" className="cursor-pointer">Delivery</Label>
                </div>
              </RadioGroup>
            </div>

            {orderType === "dine_in" && (
              <div className="space-y-3">
                <Label>Select Table</Label>
                <Select value={selectedTable} onValueChange={setSelectedTable}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables?.map((table) => (
                      <SelectItem key={table.id} value={table.id}>
                        Table #{table.table_number} ({table.seats} seats)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-3">
              <Label>Payment Method</Label>
              <RadioGroup value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="cash" id="cash" />
                  <Label htmlFor="cash" className="cursor-pointer">Cash</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="easypaisa" id="easypaisa" />
                  <Label htmlFor="easypaisa" className="cursor-pointer">Easypaisa (Dummy)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="card" id="card" />
                  <Label htmlFor="card" className="cursor-pointer">Card</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setCheckoutOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={confirmCheckout} className="flex-1">
              Confirm Order
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hidden Receipt for Printing */}
      {lastOrder && (
        <ReceiptPrint
          ref={receiptRef}
          orderNumber={lastOrder.orderNumber}
          orderType={lastOrder.orderType}
          items={lastOrder.items}
          subtotal={lastOrder.subtotal}
          tax={lastOrder.tax}
          total={lastOrder.total}
          paymentMethod={lastOrder.paymentMethod}
          cashierName={lastOrder.cashierName}
          customerName={lastOrder.customerName}
        />
      )}
    </div>
  );
};

export default POS;
