import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { BarChart3, Download, TrendingUp, DollarSign, Package, Users } from "lucide-react";
import { format, subDays } from "date-fns";

export default function AnalyticsHub() {
  const { user, loading: authLoading } = useAuth();
  const [dateRange, setDateRange] = useState(7);

  const { data: hasAccess, isLoading: roleLoading } = useQuery({
    queryKey: ["analytics-access", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "manager",
      });
      return data || false;
    },
    enabled: !!user,
  });

  const { data: salesData } = useQuery({
    queryKey: ["sales-analytics", dateRange],
    queryFn: async () => {
      const startDate = subDays(new Date(), dateRange);
      const { data, error } = await supabase
        .from("orders")
        .select("created_at, total_amount, status, order_type")
        .gte("created_at", startDate.toISOString())
        .eq("status", "completed");

      if (error) throw error;

      const dailySales = data?.reduce((acc: any, order) => {
        const date = format(new Date(order.created_at), "MMM dd");
        if (!acc[date]) {
          acc[date] = { date, revenue: 0, orders: 0 };
        }
        acc[date].revenue += Number(order.total_amount);
        acc[date].orders += 1;
        return acc;
      }, {});

      return Object.values(dailySales || {});
    },
    enabled: !!user && hasAccess,
  });

  const { data: inventoryData } = useQuery({
    queryKey: ["inventory-analytics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("name, current_stock, min_stock_alert, cost_per_unit");

      if (error) throw error;

      return data?.map((item) => ({
        name: item.name.length > 15 ? item.name.substring(0, 15) + "..." : item.name,
        stock: Number(item.current_stock),
        value: Number(item.current_stock) * Number(item.cost_per_unit),
        status: Number(item.current_stock) <= Number(item.min_stock_alert) ? "Low" : "OK",
      }));
    },
    enabled: !!user && hasAccess,
  });

  const { data: orderTypeData } = useQuery({
    queryKey: ["order-type-analytics", dateRange],
    queryFn: async () => {
      const startDate = subDays(new Date(), dateRange);
      const { data, error } = await supabase
        .from("orders")
        .select("order_type, total_amount")
        .gte("created_at", startDate.toISOString())
        .eq("status", "completed");

      if (error) throw error;

      const typeData = data?.reduce((acc: any, order) => {
        const type = order.order_type;
        if (!acc[type]) {
          acc[type] = { name: type, value: 0, count: 0 };
        }
        acc[type].value += Number(order.total_amount);
        acc[type].count += 1;
        return acc;
      }, {});

      return Object.values(typeData || {});
    },
    enabled: !!user && hasAccess,
  });

  const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];

  if (authLoading || roleLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user || !hasAccess) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="relative border-b bg-gradient-primary overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="container relative mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-glow">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Analytics Intelligence Hub</h1>
                <p className="text-white/90 mt-1">Centralized business intelligence and reporting</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
              <Button variant="secondary" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          {[7, 14, 30, 90].map((days) => (
            <Button
              key={days}
              variant={dateRange === days ? "default" : "outline"}
              size="sm"
              onClick={() => setDateRange(days)}
            >
              Last {days} Days
            </Button>
          ))}
        </div>

        <Tabs defaultValue="sales" className="space-y-6">
          <TabsList className="inline-flex h-auto w-full flex-wrap gap-2 bg-card/50 backdrop-blur-sm p-2 rounded-2xl border shadow-lg">
            <TabsTrigger value="sales">Sales Analytics</TabsTrigger>
            <TabsTrigger value="inventory">Inventory Reports</TabsTrigger>
            <TabsTrigger value="staff">Staff Performance</TabsTrigger>
            <TabsTrigger value="financial">Financial Overview</TabsTrigger>
          </TabsList>

          <TabsContent value="sales" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={salesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Order Distribution by Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={orderTypeData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => `${entry.name}: ${entry.count}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {orderTypeData?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Daily Orders Count</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={salesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="orders" fill="hsl(var(--chart-2))" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="inventory" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Inventory Stock Levels</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={inventoryData?.slice(0, 15)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="stock" fill="hsl(var(--chart-3))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-3">
              {inventoryData?.filter((item) => item.status === "Low").slice(0, 6).map((item, index) => (
                <Card key={index} className="border-destructive">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-destructive">Low Stock Alert</div>
                        <div className="font-bold mt-1">{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.stock} units remaining</div>
                      </div>
                      <Package className="h-8 w-8 text-destructive" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="staff">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4" />
                  <p>Staff performance analytics will be displayed here.</p>
                  <p className="text-sm">Track sales per employee, attendance, and productivity metrics.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="financial">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12 text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-4" />
                  <p>Financial reports and P&L statements will be displayed here.</p>
                  <p className="text-sm">View revenue, expenses, profit margins, and tax summaries.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
