import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { MenuGrid } from "@/components/pos/MenuGrid";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { Button } from "@/components/ui/button";
import { LogOut, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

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
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "easypaisa" | "card">("cash");
  const [orderType, setOrderType] = useState<"dine_in" | "takeaway" | "drive_thru" | "delivery">("dine_in");

  const handleItemSelect = (item: any) => {
    const isCombo = item.isCombo;
    const itemId = isCombo ? item.id : item.id;
    const existingItem = orderItems.find((oi) => 
      isCombo ? oi.combo_id === itemId : oi.menu_item_id === itemId
    );

    if (existingItem) {
      setOrderItems(
        orderItems.map((oi) =>
          oi.id === existingItem.id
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
      const subtotal = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
      const tax = subtotal * 0.16;
      const total = subtotal + tax;

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          order_type: orderType,
          status: "pending",
          total_amount: total,
          tax_amount: tax,
          cashier_id: user?.id,
        })
        .select()
        .single();

      if (orderError) throw orderError;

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

      // Update order status to preparing and set KDS start time
      await supabase
        .from("orders")
        .update({ status: "preparing", kds_started_at: new Date().toISOString() })
        .eq("id", order.id);

      toast.success(`Order #${order.order_number} placed successfully!`);
      setOrderItems([]);
      setCheckoutOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to place order");
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary via-accent to-secondary p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-full p-2">
              <User className="w-6 h-6 text-primary" />
            </div>
            <div className="text-primary-foreground">
              <p className="text-sm font-medium">Cashier</p>
              <p className="text-xs opacity-90">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={signOut}
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Menu Grid */}
        <div className="flex-1 overflow-hidden flex flex-col bg-muted/30">
          <MenuGrid onItemSelect={handleItemSelect} />
        </div>

        {/* Order Panel */}
        <div className="w-96 border-l">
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Order</DialogTitle>
            <DialogDescription>
              Select order type and payment method
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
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
    </div>
  );
};

export default POS;
