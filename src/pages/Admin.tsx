import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Shield } from "lucide-react";
import { FeedbackDashboard } from "@/components/manager/FeedbackDashboard";
import { EmailReports } from "@/components/manager/EmailReports";
import { CurrencySettings } from "@/components/manager/CurrencySettings";
import { BranchManagement } from "@/components/manager/BranchManagement";
import { EmployeeManagement } from "@/components/manager/EmployeeManagement";
import { EmployeeAnalytics } from "@/components/manager/EmployeeAnalytics";
import { TaxReports } from "@/components/manager/TaxReports";
import { ModernKPIDashboard } from "@/components/manager/ModernKPIDashboard";
import { FinancialReports } from "@/components/manager/FinancialReports";
import { SecurityMonitoring } from "@/components/manager/SecurityMonitoring";
import { TwoFactorAuth } from "@/components/manager/TwoFactorAuth";
import { DataRetention } from "@/components/manager/DataRetention";
import { UserRolesManagement } from "@/components/manager/UserRolesManagement";
import { CategoriesCRUD } from "@/components/manager/CategoriesCRUD";
import { RoleChangeAuditTrail } from "@/components/manager/RoleChangeAuditTrail";
import { PermissionsMatrix } from "@/components/manager/PermissionsMatrix";
import { SEOMetadataManager } from "@/components/manager/SEOMetadataManager";
import { SetupWizard } from "@/components/SetupWizard";
import { useState, useEffect } from "react";

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  const { data: branches } = useQuery({
    queryKey: ["branches-count"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id", { count: "exact" });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (user && branches !== undefined && branches.length === 0) {
      setShowSetupWizard(true);
    }
  }, [user, branches]);

  const { data: hasAdminRole, isLoading: roleLoading } = useQuery({
    queryKey: ["admin-role", user?.id],
    queryFn: async () => {
      if (!user) {
        console.log("Admin: No user found");
        return false;
      }
      console.log("Admin: Checking role for user:", user.id);
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      console.log("Admin: Role check result:", data, error);
      return data;
    },
    enabled: !!user,
  });

  const isLoading = authLoading || roleLoading;

  console.log("Admin render:", { user: user?.id, hasAdminRole, isLoading, authLoading, roleLoading });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    console.log("Admin: No user, redirecting to /auth");
    return <Navigate to="/auth" replace />;
  }

  if (!hasAdminRole) {
    console.log("Admin: User has no admin role, redirecting to /");
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <SetupWizard 
        open={showSetupWizard} 
        onComplete={() => setShowSetupWizard(false)} 
      />
      
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
        <div className="relative border-b bg-gradient-primary overflow-hidden">
          <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
          <div className="container relative mx-auto px-4 py-8">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-glow">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Admin Control Panel</h1>
                <p className="text-white/90 mt-1">System-wide configuration and management</p>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          <Tabs defaultValue="kpi" className="w-full space-y-6">
            <TabsList className="inline-flex h-auto w-full flex-wrap gap-2 bg-card/50 backdrop-blur-sm p-2 rounded-2xl border shadow-lg">
              <TabsTrigger value="kpi">KPI Dashboard</TabsTrigger>
              <TabsTrigger value="user-roles">User Roles</TabsTrigger>
              <TabsTrigger value="permissions">Permissions</TabsTrigger>
              <TabsTrigger value="audit">Audit Trail</TabsTrigger>
              <TabsTrigger value="financial">Financial</TabsTrigger>
              <TabsTrigger value="tax">Tax Reports</TabsTrigger>
              <TabsTrigger value="feedback">Customer Feedback</TabsTrigger>
              <TabsTrigger value="email-reports">Email Reports</TabsTrigger>
              <TabsTrigger value="currency">Multi-Currency</TabsTrigger>
              <TabsTrigger value="branches">Branches</TabsTrigger>
              <TabsTrigger value="employees">Employees</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="seo">SEO Manager</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="2fa">2FA</TabsTrigger>
              <TabsTrigger value="retention">Data Retention</TabsTrigger>
            </TabsList>

            <TabsContent value="kpi" className="space-y-6">
              <ModernKPIDashboard />
            </TabsContent>

            <TabsContent value="user-roles">
              <UserRolesManagement />
            </TabsContent>

            <TabsContent value="permissions">
              <PermissionsMatrix />
            </TabsContent>

            <TabsContent value="audit">
              <RoleChangeAuditTrail />
            </TabsContent>

            <TabsContent value="financial">
              <FinancialReports />
            </TabsContent>

            <TabsContent value="tax">
              <TaxReports />
            </TabsContent>

            <TabsContent value="feedback">
              <FeedbackDashboard />
            </TabsContent>

            <TabsContent value="email-reports">
              <EmailReports />
            </TabsContent>

            <TabsContent value="currency">
              <CurrencySettings />
            </TabsContent>

            <TabsContent value="branches">
              <BranchManagement />
            </TabsContent>

            <TabsContent value="employees">
              <EmployeeManagement />
            </TabsContent>

            <TabsContent value="performance">
              <EmployeeAnalytics />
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

            <TabsContent value="categories">
              <CategoriesCRUD />
            </TabsContent>

            <TabsContent value="seo">
              <SEOMetadataManager />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
