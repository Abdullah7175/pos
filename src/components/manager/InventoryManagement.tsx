import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Package } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export function InventoryManagement() {
  const [restockAmounts, setRestockAmounts] = useState<Record<string, number>>({});

  const { data: inventory, refetch } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("*")
        .order("name");

      if (error) throw error;
      return data;
    },
  });

  const lowStockItems = inventory?.filter(
    (item) => Number(item.current_stock) <= Number(item.min_stock_alert)
  ) || [];

  const handleRestock = async (itemId: string, amount: number) => {
    const item = inventory?.find((i) => i.id === itemId);
    if (!item || amount <= 0) return;

    const { error } = await supabase
      .from("inventory_components")
      .update({
        current_stock: Number(item.current_stock) + amount,
        last_restocked_at: new Date().toISOString(),
      })
      .eq("id", itemId);

    if (error) {
      toast.error("Failed to restock item");
    } else {
      toast.success("Item restocked successfully");
      setRestockAmounts({ ...restockAmounts, [itemId]: 0 });
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      {lowStockItems.length > 0 && (
        <Card className="border-amber-500 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              Low Stock Alerts ({lowStockItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Current: {Number(item.current_stock).toFixed(1)} {item.unit} / 
                      Min: {Number(item.min_stock_alert).toFixed(1)} {item.unit}
                    </p>
                  </div>
                  <Badge variant="destructive">Low Stock</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            All Inventory Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Min Alert</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Cost/Unit</TableHead>
                <TableHead>Restock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventory?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>
                    <span className={Number(item.current_stock) <= Number(item.min_stock_alert) ? "text-red-600 font-bold" : ""}>
                      {Number(item.current_stock).toFixed(1)}
                    </span>
                  </TableCell>
                  <TableCell>{Number(item.min_stock_alert).toFixed(1)}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>Rs. {Number(item.cost_per_unit).toFixed(2)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="Amount"
                        className="w-24"
                        value={restockAmounts[item.id] || ""}
                        onChange={(e) =>
                          setRestockAmounts({
                            ...restockAmounts,
                            [item.id]: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                      <Button
                        size="sm"
                        onClick={() => handleRestock(item.id, restockAmounts[item.id] || 0)}
                        disabled={!restockAmounts[item.id] || restockAmounts[item.id] <= 0}
                      >
                        Add
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
