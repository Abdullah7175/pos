import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock } from "lucide-react";
import { LiveChat } from "@/components/chat/LiveChat";

export default function CustomerDisplay() {
  const { data: orders = [], refetch } = useQuery({
    queryKey: ["customer-display-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items (
            *,
            menu_items (name),
            combos (name)
          )
        `)
        .in("status", ["preparing", "ready"])
        .order("created_at", { ascending: false })
        .limit(12);

      if (error) throw error;
      return data || [];
    },
    refetchInterval: 3000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("customer-display")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  const preparingOrders = orders.filter((o) => o.status === "preparing");
  const readyOrders = orders.filter((o) => o.status === "ready");

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-8">
      <header className="text-center mb-12">
        <h1 className="text-6xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-2">
          Order Status Display
        </h1>
        <p className="text-2xl text-muted-foreground">Track your order in real-time</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Clock className="h-8 w-8 text-warning" />
            <h2 className="text-4xl font-bold text-foreground">Preparing</h2>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              {preparingOrders.length}
            </Badge>
          </div>
          <div className="space-y-4">
            {preparingOrders.map((order) => (
              <Card
                key={order.id}
                className="p-6 bg-gradient-to-br from-warning/10 to-warning/5 border-warning/30 animate-pulse"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="text-5xl font-bold text-warning">
                    #{order.order_number}
                  </div>
                  <Badge variant="outline" className="text-lg px-4 py-1 border-warning text-warning">
                    {order.order_type.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
                <div className="text-muted-foreground text-lg">
                  {order.order_items?.length || 0} items • {order.customer_name || "Guest"}
                </div>
              </Card>
            ))}
            {preparingOrders.length === 0 && (
              <Card className="p-12 text-center border-dashed">
                <Clock className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-2xl text-muted-foreground">No orders preparing</p>
              </Card>
            )}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <CheckCircle className="h-8 w-8 text-success" />
            <h2 className="text-4xl font-bold text-foreground">Ready for Pickup</h2>
            <Badge variant="default" className="text-lg px-3 py-1 bg-success">
              {readyOrders.length}
            </Badge>
          </div>
          <div className="space-y-4">
            {readyOrders.map((order) => (
              <Card
                key={order.id}
                className="p-6 bg-gradient-to-br from-success/20 to-success/10 border-success/50 shadow-lg shadow-success/20 animate-in slide-in-from-right-8 duration-500"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="text-5xl font-bold text-success animate-bounce">
                    #{order.order_number}
                  </div>
                  <Badge className="text-lg px-4 py-1 bg-success">
                    {order.order_type.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
                <div className="text-foreground font-medium text-xl">
                  {order.order_items?.length || 0} items • {order.customer_name || "Guest"}
                </div>
                <div className="mt-3 text-success font-semibold text-lg">
                  ✓ Ready to collect
                </div>
              </Card>
            ))}
            {readyOrders.length === 0 && (
              <Card className="p-12 text-center border-dashed">
                <CheckCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-2xl text-muted-foreground">No orders ready</p>
              </Card>
            )}
          </div>
        </section>
      </div>

      {readyOrders.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-success text-success-foreground py-4 overflow-hidden">
          <div className="animate-marquee whitespace-nowrap">
            <span className="text-3xl font-bold mx-8">
              🎉 ORDERS READY: {readyOrders.map((o) => `#${o.order_number}`).join(" • ")} 🎉
            </span>
            <span className="text-3xl font-bold mx-8">
              🎉 ORDERS READY: {readyOrders.map((o) => `#${o.order_number}`).join(" • ")} 🎉
            </span>
          </div>
        </div>
      )}

      {/* Live Chat Support */}
      <LiveChat senderType="customer" />
    </div>
  );
}
