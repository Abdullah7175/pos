import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { OrdersOverview } from "@/components/manager/OrdersOverview";
import { InventoryManagement } from "@/components/manager/InventoryManagement";
import { MenuManagement } from "@/components/manager/MenuManagement";
import { ComboManagement } from "@/components/manager/ComboManagement";
import { AnalyticsDashboard } from "@/components/manager/AnalyticsDashboard";
import { EmployeeManagement } from "@/components/manager/EmployeeManagement";
import { TableManagement } from "@/components/manager/TableManagement";
import { LoyaltyManagement } from "@/components/manager/LoyaltyManagement";
import { BranchManagement } from "@/components/manager/BranchManagement";
import { BulkOrderManagement } from "@/components/manager/BulkOrderManagement";
import { AdvancedReports } from "@/components/manager/AdvancedReports";
import { PromotionManagement } from "@/components/manager/PromotionManagement";
import { FinancialReports } from "@/components/manager/FinancialReports";
import { EmployeeAnalytics } from "@/components/manager/EmployeeAnalytics";
import { RecipeManagement } from "@/components/manager/RecipeManagement";
import { SmartReordering } from "@/components/manager/SmartReordering";
import { FeedbackDashboard } from "@/components/manager/FeedbackDashboard";
import { KitchenAnalytics } from "@/components/manager/KitchenAnalytics";
import { ReservationManagement } from "@/components/manager/ReservationManagement";
import { DeliveryManagement } from "@/components/manager/DeliveryManagement";
import { QRCodeGenerator } from "@/components/manager/QRCodeGenerator";
import { SupplierManagement } from "@/components/manager/SupplierManagement";
import { ShiftScheduling } from "@/components/manager/ShiftScheduling";
import { TaxReports } from "@/components/manager/TaxReports";
import { KPIDashboard } from "@/components/manager/KPIDashboard";
import { ModernKPIDashboard } from "@/components/manager/ModernKPIDashboard";
import { SecurityMonitoring } from "@/components/manager/SecurityMonitoring";
import { TwoFactorAuth } from "@/components/manager/TwoFactorAuth";
import { DataRetention } from "@/components/manager/DataRetention";
import { UserRolesManagement } from "@/components/manager/UserRolesManagement";
import { CategoriesCRUD } from "@/components/manager/CategoriesCRUD";
import { AttendanceManagement } from "@/components/manager/AttendanceManagement";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, BarChart3 } from "lucide-react";

export default function Manager() {
  const { user, loading: authLoading } = useAuth();

  const { data: hasManagerRole, isLoading: roleLoading } = useQuery({
    queryKey: ["user-role", user?.id],
    queryFn: async () => {
      if (!user) {
        console.log("Manager: No user found");
        return false;
      }
      console.log("Manager: Checking role for user:", user.id);
      
      // Check if user has either manager or admin role
      const { data: isManager, error: managerError } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "manager",
      });
      
      const { data: isAdmin, error: adminError } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      
      const hasAccess = isManager || isAdmin;
      console.log("Manager: Role check result:", { isManager, isAdmin, hasAccess });
      return hasAccess;
    },
    enabled: !!user,
  });

  const isLoading = authLoading || roleLoading;

  console.log("Manager render:", { user: user?.id, hasManagerRole, isLoading, authLoading, roleLoading });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    console.log("Manager: No user, redirecting to /auth");
    return <Navigate to="/auth" replace />;
  }

  if (!hasManagerRole) {
    console.log("Manager: User has no manager role, redirecting to /");
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="relative border-b bg-gradient-primary overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="container relative mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Manager Dashboard</h1>
                <p className="text-white/90 mt-1">Operational control center</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" asChild>
                <a href="/hr/payroll">Payroll</a>
              </Button>
              <Button variant="secondary" asChild>
                <a href="/support-portal">Support</a>
              </Button>
              <Button variant="secondary" asChild>
                <a href="/analytics-hub">Analytics</a>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="kpi" className="w-full space-y-6">
          <TabsList className="inline-flex h-auto w-full flex-wrap gap-2 bg-card/50 backdrop-blur-sm p-2 rounded-2xl border shadow-lg">
            <TabsTrigger value="kpi">KPI Dashboard</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="tax">Tax Reports</TabsTrigger>
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
            <TabsTrigger value="kitchen">Kitchen</TabsTrigger>
            <TabsTrigger value="reservations">Reservations</TabsTrigger>
            <TabsTrigger value="delivery">Delivery</TabsTrigger>
            <TabsTrigger value="qr-codes">QR Codes</TabsTrigger>
            <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
            <TabsTrigger value="shifts">Shifts</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="reordering">Smart Reorder</TabsTrigger>
            <TabsTrigger value="recipes">Recipes</TabsTrigger>
            <TabsTrigger value="menu">Menu</TabsTrigger>
            <TabsTrigger value="combos">Combos</TabsTrigger>
            <TabsTrigger value="promotions">Promotions</TabsTrigger>
            <TabsTrigger value="employees">Employees</TabsTrigger>
            <TabsTrigger value="employee-analytics">Performance</TabsTrigger>
            <TabsTrigger value="tables">Tables</TabsTrigger>
            <TabsTrigger value="loyalty">Loyalty</TabsTrigger>
            <TabsTrigger value="branches">Branches</TabsTrigger>
            <TabsTrigger value="bulk-orders">Bulk Orders</TabsTrigger>
            <TabsTrigger value="user-roles">User Roles</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="2fa">2FA</TabsTrigger>
            <TabsTrigger value="retention">Data Retention</TabsTrigger>
          </TabsList>

          <TabsContent value="kpi" className="space-y-6">
            <ModernKPIDashboard />
          </TabsContent>

          <TabsContent value="analytics">
            <AnalyticsDashboard />
          </TabsContent>

          <TabsContent value="tax">
            <TaxReports />
          </TabsContent>

          <TabsContent value="kitchen">
            <KitchenAnalytics />
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationManagement />
          </TabsContent>

          <TabsContent value="delivery">
            <DeliveryManagement />
          </TabsContent>

          <TabsContent value="qr-codes">
            <QRCodeGenerator />
          </TabsContent>

          <TabsContent value="suppliers">
            <SupplierManagement />
          </TabsContent>

          <TabsContent value="shifts">
            <ShiftScheduling />
          </TabsContent>

          <TabsContent value="attendance">
            <AttendanceManagement />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersOverview />
          </TabsContent>

          <TabsContent value="inventory">
            <InventoryManagement />
          </TabsContent>

          <TabsContent value="menu">
            <MenuManagement />
          </TabsContent>

          <TabsContent value="combos">
            <ComboManagement />
          </TabsContent>

          <TabsContent value="employees">
            <EmployeeManagement />
          </TabsContent>

          <TabsContent value="tables">
            <TableManagement />
          </TabsContent>

          <TabsContent value="loyalty">
            <LoyaltyManagement />
          </TabsContent>

          <TabsContent value="reports">
            <AdvancedReports />
          </TabsContent>

          <TabsContent value="financial">
            <FinancialReports />
          </TabsContent>

          <TabsContent value="promotions">
            <PromotionManagement />
          </TabsContent>

          <TabsContent value="branches">
            <BranchManagement />
          </TabsContent>

          <TabsContent value="bulk-orders">
            <BulkOrderManagement />
          </TabsContent>

          <TabsContent value="employee-analytics">
            <EmployeeAnalytics />
          </TabsContent>

          <TabsContent value="recipes">
            <RecipeManagement />
          </TabsContent>

          <TabsContent value="reordering">
            <SmartReordering />
          </TabsContent>

          <TabsContent value="feedback">
            <FeedbackDashboard />
          </TabsContent>

          <TabsContent value="security">
            <SecurityMonitoring />
          </TabsContent>

          <TabsContent value="2fa">
            <TwoFactorAuth />
          </TabsContent>

          <TabsContent value="retention">
            <DataRetention />
          </TabsContent>

          <TabsContent value="user-roles">
            <UserRolesManagement />
          </TabsContent>

          <TabsContent value="categories">
            <CategoriesCRUD />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
