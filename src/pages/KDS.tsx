import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, Clock, Flame, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface Order {
  id: string;
  order_number: number;
  order_type: string;
  status: string;
  kds_started_at: string;
  created_at: string;
  branches?: {
    branch_name: string;
  };
  order_items: Array<{
    id: string;
    quantity: number;
    kds_status: string;
    special_instructions: string | null;
    menu_items: {
      name: string;
      prep_time_seconds: number;
    } | null;
    combos?: {
      name: string;
    } | null;
  }>;
}

const KDS = () => {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();

  const [selectedBranch, setSelectedBranch] = useState<string>("all");

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("*")
        .eq("active", true);
      if (error) throw error;
      return data;
    },
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["kds_orders", selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select(`
          *,
          branches(branch_name),
          order_items(
            *,
            menu_items(name, prep_time_seconds),
            combos(name)
          )
        `)
        .in("status", ["preparing", "ready"])
        .order("kds_started_at", { ascending: true });

      if (selectedBranch !== "all") {
        query = query.eq("branch_id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Order[];
    },
    refetchInterval: 5000,
  });

  useEffect(() => {
    // Subscribe to realtime updates
    const channel = supabase
      .channel("kds_updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "order_items",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const getElapsedTime = (startTime: string) => {
    const start = new Date(startTime).getTime();
    const now = Date.now();
    const elapsed = Math.floor((now - start) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const getTimeColor = (startTime: string, prepTime: number) => {
    const elapsed = (Date.now() - new Date(startTime).getTime()) / 1000;
    if (elapsed > prepTime * 1.5) return "text-destructive";
    if (elapsed > prepTime) return "text-warning";
    return "text-success";
  };

  const handleMarkReady = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: "ready" })
        .eq("id", orderId);

      if (error) throw error;

      toast.success("Order marked as ready!");
      queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to update order");
    }
  };

  const handleCompleteOrder = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", orderId);

      if (error) throw error;

      toast.success("Order completed!");
      queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
    } catch (error: any) {
      toast.error(error.message || "Failed to complete order");
    }
  };

  const getOrderTypeColor = (type: string) => {
    const colors = {
      dine_in: "bg-order-dinein",
      takeaway: "bg-order-takeaway",
      drive_thru: "bg-order-drivethru",
      delivery: "bg-order-delivery",
    };
    return colors[type as keyof typeof colors] || "bg-muted";
  };

  const preparingOrders = orders.filter((o) => o.status === "preparing");
  const readyOrders = orders.filter((o) => o.status === "ready");

  return (
    <div className="min-h-screen bg-gradient-to-br from-muted via-background to-muted/50">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary via-accent to-secondary p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-full p-2">
              <Flame className="w-6 h-6 text-primary" />
            </div>
            <div className="text-primary-foreground">
              <h1 className="text-xl font-bold">Kitchen Display System</h1>
              <p className="text-sm opacity-90">Real-time Order Management</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="px-3 py-2 rounded-lg bg-white/10 text-primary-foreground border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <option value="all">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.branch_name}
                </option>
              ))}
            </select>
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
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 overflow-hidden">
        {/* Preparing Column */}
        <div className="flex flex-col">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="w-6 h-6 text-kds-preparing" />
            <h2 className="text-2xl font-bold">Preparing ({preparingOrders.length})</h2>
          </div>
          <ScrollArea className="flex-1">
            <div className="space-y-4 pr-4">
              {preparingOrders.map((order) => (
                <Card key={order.id} className="p-6 border-2 border-kds-preparing shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge className="text-base bg-gradient-to-r from-primary to-accent text-primary-foreground">
                        Order #{order.order_number}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="capitalize border-2"
                      >
                        {order.order_type.replace("_", " ")}
                      </Badge>
                      {order.branches && (
                        <Badge variant="secondary" className="text-xs">
                          {order.branches.branch_name}
                        </Badge>
                      )}
                    </div>
                    <div
                      className={`text-3xl font-mono font-bold ${getTimeColor(
                        order.kds_started_at,
                        180
                      )}`}
                    >
                      {getElapsedTime(order.kds_started_at)}
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                          {item.quantity}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-lg">{item.menu_items?.name || item.combos?.name || "Item"}</p>
                          {item.special_instructions && (
                            <p className="text-sm text-muted-foreground italic">
                              {item.special_instructions}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button
                    className="w-full h-14 text-lg font-bold"
                    onClick={() => handleMarkReady(order.id)}
                  >
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    Mark as Ready
                  </Button>
                </Card>
              ))}
              {preparingOrders.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg">No orders being prepared</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Ready Column */}
        <div className="flex flex-col">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-kds-ready" />
            <h2 className="text-2xl font-bold">Ready ({readyOrders.length})</h2>
          </div>
          <ScrollArea className="flex-1">
            <div className="space-y-4 pr-4">
              {readyOrders.map((order) => (
                <Card key={order.id} className="p-6 border-2 border-kds-ready shadow-lg bg-success/5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="text-4xl font-bold text-success">
                        #{order.order_number}
                      </div>
                      <Badge className={getOrderTypeColor(order.order_type)}>
                        {order.order_type.replace("_", " ").toUpperCase()}
                      </Badge>
                    </div>
                    <CheckCircle2 className="w-10 h-10 text-success" />
                  </div>

                  <div className="space-y-3 mb-4">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-success-foreground flex items-center justify-center font-bold">
                          {item.quantity}
                        </div>
                        <p className="font-bold text-lg">{item.menu_items?.name}</p>
                      </div>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    className="w-full h-14 text-lg font-bold border-2 border-success text-success hover:bg-success hover:text-success-foreground"
                    onClick={() => handleCompleteOrder(order.id)}
                  >
                    Complete & Remove
                  </Button>
                </Card>
              ))}
              {readyOrders.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <CheckCircle2 className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg">No orders ready for pickup</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
};

export default KDS;
