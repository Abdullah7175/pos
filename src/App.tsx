import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import POS from "./pages/POS";
import KDS from "./pages/KDS";
import Manager from "./pages/Manager";
import Admin from "./pages/Admin";
import CustomerDisplay from "./pages/CustomerDisplay";
import CustomerApp from "./pages/CustomerApp";
import MenuBoard from "./pages/MenuBoard";
import QROrdering from "./pages/QROrdering";
import TimeClock from "./pages/TimeClock";
import PayrollDashboard from "./pages/PayrollDashboard";
import SupportPortal from "./pages/SupportPortal";
import AnalyticsHub from "./pages/AnalyticsHub";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/kds" element={<KDS />} />
            <Route path="/manager" element={<Manager />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/display" element={<CustomerDisplay />} />
            <Route path="/customer" element={<CustomerApp />} />
            <Route path="/menu-board" element={<MenuBoard />} />
            <Route path="/qr-order" element={<QROrdering />} />
            <Route path="/time-clock" element={<TimeClock />} />
            <Route path="/hr/payroll" element={<PayrollDashboard />} />
            <Route path="/support-portal" element={<SupportPortal />} />
            <Route path="/analytics-hub" element={<AnalyticsHub />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
