import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

export default function CustomerDisplay() {
  const { data: orders, refetch } = useQuery({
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
        .order("created_at", { ascending: true })
        .limit(12);

      if (error) throw error;
      return data;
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
        () => refetch()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  const preparingOrders = orders?.filter((o) => o.status === "preparing") || [];
  const readyOrders = orders?.filter((o) => o.status === "ready") || [];

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="mb-8 text-center">
        <h1 className="text-5xl font-bold text-primary mb-2">Order Status</h1>
        <p className="text-xl text-muted-foreground">Please wait for your order number</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-3xl font-bold text-amber-600 mb-4 flex items-center gap-2">
            <Clock className="h-8 w-8" />
            Preparing
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {preparingOrders.map((order) => (
              <Card key={order.id} className="p-6 bg-amber-50 border-amber-200">
                <div className="text-center">
                  <div className="text-4xl font-bold text-amber-700 mb-2">
                    #{order.order_number}
                  </div>
                  <Badge variant="secondary" className="bg-amber-200 text-amber-800">
                    {order.order_type.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold text-green-600 mb-4">Ready for Pickup</h2>
          <div className="grid grid-cols-2 gap-4">
            {readyOrders.map((order) => (
              <Card key={order.id} className="p-6 bg-green-50 border-green-200 animate-pulse">
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-700 mb-2">
                    #{order.order_number}
                  </div>
                  <Badge variant="secondary" className="bg-green-200 text-green-800">
                    {order.order_type.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
