import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Clock, Users, FileText, Download, Check, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function PayrollDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState("current");

  const { data: hasAccess, isLoading: roleLoading } = useQuery({
    queryKey: ["payroll-access", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      return data || false;
    },
    enabled: !!user,
  });

  const { data: payrolls, isLoading: payrollsLoading } = useQuery({
    queryKey: ["payrolls", selectedPeriod],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payrolls")
        .select(`
          *,
          profiles!payrolls_employee_id_fkey(full_name, employee_id)
        `)
        .order("period_end", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
    enabled: !!user && hasAccess,
  });

  const { data: stats } = useQuery({
    queryKey: ["payroll-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payrolls")
        .select("status, net_pay, total_hours, employee_id");

      if (error) throw error;

      const totalPending = data
        ?.filter((p) => p.status === "draft")
        .reduce((sum, p) => sum + (Number(p.net_pay) || 0), 0);

      const totalPaid = data
        ?.filter((p) => p.status === "paid")
        .reduce((sum, p) => sum + (Number(p.net_pay) || 0), 0);

      const totalHours = data?.reduce((sum, p) => sum + (Number(p.total_hours) || 0), 0);

      return {
        totalPending: totalPending || 0,
        totalPaid: totalPaid || 0,
        totalHours: totalHours || 0,
        employeeCount: new Set(data?.map((p) => p.employee_id)).size,
      };
    },
    enabled: !!user && hasAccess,
  });

  const handleApprovePayroll = async (id: string) => {
    const { error } = await supabase
      .from("payrolls")
      .update({ status: "approved" })
      .eq("id", id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Payroll approved successfully" });
      window.location.reload();
    }
  };

  const handleMarkPaid = async (id: string) => {
    const { error } = await supabase
      .from("payrolls")
      .update({ status: "paid", payment_date: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Payroll marked as paid" });
      window.location.reload();
    }
  };

  const handleGeneratePayroll = async () => {
    const periodStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd");
    const periodEnd = format(new Date(), "yyyy-MM-dd");
    
    try {
      const { data, error } = await supabase.functions.invoke("generate-payroll", {
        body: { periodStart, periodEnd, hourlyRate: 300 }
      });
      
      if (error) throw error;
      
      toast({ 
        title: "Success", 
        description: `Generated ${data.count} payroll records` 
      });
      window.location.reload();
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  };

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
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-glow">
              <DollarSign className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Payroll Management</h1>
              <p className="text-white/90 mt-1">Automated salary calculations and payment tracking</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-4 mb-6">
          <Card className="bg-gradient-to-br from-chart-1 to-chart-1/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-white">Pending Payroll</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">
                Rs. {stats?.totalPending.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-chart-2 to-chart-2/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-white">Total Paid</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">
                Rs. {stats?.totalPaid.toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-chart-3 to-chart-3/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-white">Total Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white flex items-center gap-2">
                <Clock className="h-6 w-6" />
                {stats?.totalHours.toFixed(0)}h
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-chart-4 to-chart-4/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-white">Employees</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white flex items-center gap-2">
                <Users className="h-6 w-6" />
                {stats?.employeeCount || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Payroll Records</CardTitle>
              <Button onClick={async () => {
                const periodStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd");
                const periodEnd = format(new Date(), "yyyy-MM-dd");
                
                const { data, error } = await supabase.functions.invoke("generate-payroll", {
                  body: { periodStart, periodEnd, hourlyRate: 300 }
                });
                
                 if (error) {
                  toast({ title: "Error", description: error.message, variant: "destructive" });
                } else {
                  toast({ title: "Success", description: `Generated ${data.count} payroll records` });
                  window.location.reload();
                }
              }}>
                <FileText className="mr-2 h-4 w-4" />
                Generate Payroll
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {payrollsLoading ? (
                <div>Loading...</div>
              ) : payrolls && payrolls.length > 0 ? (
                payrolls.map((payroll: any) => (
                  <div key={payroll.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-semibold">{payroll.profiles?.full_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(payroll.period_start), "MMM d")} -{" "}
                        {format(new Date(payroll.period_end), "MMM d, yyyy")}
                      </div>
                      <div className="text-sm mt-1">
                        {payroll.total_hours}h @ Rs. {payroll.hourly_rate}/hr
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-bold text-lg">Rs. {payroll.net_pay.toLocaleString()}</div>
                        <Badge
                          variant={
                            payroll.status === "paid"
                              ? "default"
                              : payroll.status === "approved"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {payroll.status}
                        </Badge>
                      </div>
                      {payroll.status === "draft" && (
                        <Button size="sm" onClick={() => handleApprovePayroll(payroll.id)}>
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      {payroll.status === "approved" && (
                        <Button size="sm" onClick={() => handleMarkPaid(payroll.id)}>
                          <DollarSign className="h-4 w-4" />
                        </Button>
                      )}
                      <Button size="sm" variant="outline">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No payroll records found. Generate payroll based on attendance data.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
