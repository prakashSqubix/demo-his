import { useEffect, useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { TenantProvider } from "./contexts/TenantContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { ThemeProvider } from "./components/ThemeProvider";
import { ScrollToTop } from "./components/layout/ScrollToTop";
import { HomeRedirect } from "./components/layout/HomeRedirect";
import { VoiceNavigationProvider } from "./contexts/VoiceNavigationContext";
import { getRuntimePerformanceProfile } from "./hooks/useRuntimePerformance";
import Index from "./pages/Index";
import Unauthorized from "./pages/Unauthorized";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TermsAndConditions from "./pages/TermsAndConditions";
import PrivacyPolicy from "./pages/PrivacyPolicy";

import PatientSearch from "./pages/emr/PatientVisitList";
import PatientEMR from "./pages/emr/PatientEMR";

import PharmacyDashboard from "@/pages/pharmacy/PharmacyDashboard";
import InventoryManagement from "@/pages/pharmacy/Inventory";
import Suppliers from "@/pages/pharmacy/Suppliers";
import StockOrders from "@/pages/pharmacy/StockOrders";
import StockEntry from "@/pages/pharmacy/StockEntry";
import RackManagement from "@/pages/pharmacy/RackManagement";
import ExpiredMedicines from "@/pages/pharmacy/ExpiredMedicines";
import ExpiryReports from "@/pages/pharmacy/ExpiryReports";
import SupplierCatalogue from "@/pages/pharmacy/SupplierCatalogue";
import MedicineMaster from "@/pages/pharmacy/MedicineMaster";
import DispensingQueue from "@/pages/pharmacy/DispensingQueue";
import CartOrders from "@/pages/pharmacy/CartOrders";
import CreateCartOrder from "@/pages/pharmacy/CreateCartOrder";
import PharmacyBilling from "@/pages/pharmacy/PharmacyBilling";
import PharmacyLedger from "@/pages/pharmacy/PharmacyLedger";
import PharmacySales from "@/pages/pharmacy/PharmacySales";
import PharmacyExchange from "@/pages/pharmacy/PharmacyExchange";
import SalesReturnCreate from "@/pages/pharmacy/SalesReturnCreate";
import ReturnVerification from "@/pages/pharmacy/ReturnVerification";
import CreditNoteDetails from "@/pages/pharmacy/CreditNoteDetails";
import AutoOrders from "@/pages/pharmacy/AutoOrders";
import AutoOrderForm from "@/pages/pharmacy/AutoOrderForm";

import { AppLayout } from "@/components/layout/AppLayout";

const runtimePerformance = getRuntimePerformanceProfile();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: runtimePerformance.prefersLiteMode ? 2 * 60 * 1000 : 30 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: !runtimePerformance.prefersLiteMode,
      retry: runtimePerformance.slowNetwork ? 1 : 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 4000),
    },
  },
});
const Router = window.electronApi?.isElectron ? HashRouter : BrowserRouter;

function SessionQuerySync() {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const previousSessionRef = useRef<{
    tenantId?: number;
    facilityId?: number;
    roleId?: string;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      previousSessionRef.current = null;
      return;
    }

    const currentSession = {
      tenantId: user.selectedTenantId,
      facilityId: user.selectedFacilityId,
      roleId: user.selectedRoleId,
    };

    const previousSession = previousSessionRef.current;
    previousSessionRef.current = currentSession;

    if (!previousSession) {
      return;
    }

    const sessionChanged =
      previousSession.tenantId !== currentSession.tenantId ||
      previousSession.facilityId !== currentSession.facilityId ||
      previousSession.roleId !== currentSession.roleId;

    if (!sessionChanged) {
      return;
    }

    queryClient.invalidateQueries(undefined, {
      cancelRefetch: false,
    });
  }, [
    isAuthenticated,
    queryClient,
    user,
    user?.selectedFacilityId,
    user?.selectedRoleId,
    user?.selectedTenantId,
  ]);

  return null;
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
    <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TenantProvider>
        <TooltipProvider>
          <SessionQuerySync />
          <Toaster />
          <Sonner />
          <Router>
            <ScrollToTop />
            <VoiceNavigationProvider>
              <Routes>
                {/* <Route path="/" element={<Index />} /> */}
                <Route path="/" element={<Navigate to="/auth" replace />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute>
                      <Onboarding />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/home"
                  element={
                    <ProtectedRoute>
                      <HomeRedirect />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'DASHBOARD', access: 'READ' }}>
                      <AppLayout>
                        <div>Dashboard Placeholder</div>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />

                {/* EMR Routes */}
                <Route
                  path="/emr"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'EMR', access: 'READ' }}>
                      <AppLayout>
                        <PatientSearch />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/emr/:visitId"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'EMR', access: 'READ' }}>
                      <AppLayout>
                        <PatientEMR />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/patient-search"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'PATIENTS', access: 'READ' }}>
                      <AppLayout>
                        <PatientSearch />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Pharmacy Routes */}
                <Route
                  path="/pharmacy"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <PharmacyDashboard />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/inventory"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <InventoryManagement />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/suppliers"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <Suppliers />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/suppliers/:supplierId/catalogue"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <SupplierCatalogue />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/orders"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <StockOrders />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/stock-entry"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <StockEntry />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/racks"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <RackManagement />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/inventory/expired"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <ExpiredMedicines />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/reports/expiry"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <ExpiryReports />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/medicines"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <MedicineMaster />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/cart-orders"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <CartOrders />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/cart-orders/create"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <CreateCartOrder />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/cart-orders/:id/edit"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <CreateCartOrder />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/cart-orders/:id"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <CartOrders />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/dispensing-queue"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <DispensingQueue />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/billing"
                  element={
                    <ProtectedRoute >
                      <AppLayout>
                        <PharmacyBilling />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/ledger"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'INVENTORY', access: 'READ' }}>
                      <AppLayout>
                        <PharmacyLedger />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/sales"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'READ' }}>
                      <AppLayout>
                        <PharmacySales />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/sales/return/create"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'WRITE' }}>
                      <AppLayout>
                        <SalesReturnCreate />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/sales/return/:returnId/verify"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'WRITE' }}>
                      <AppLayout>
                        <ReturnVerification />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/credit-notes/:cnId"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'READ' }}>
                      <AppLayout>
                        <CreditNoteDetails />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/exchange"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'READ' }}>
                      <AppLayout>
                        <PharmacyExchange />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/auto-orders"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'READ' }}>
                      <AppLayout>
                        <AutoOrders />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/auto-orders/new"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'WRITE' }}>
                      <AppLayout>
                        <AutoOrderForm />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/pharmacy/auto-orders/:id/edit"
                  element={
                    <ProtectedRoute requiredPermission={{ module: 'BILLING', access: 'WRITE' }}>
                      <AppLayout>
                        <AutoOrderForm />
                      </AppLayout>
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<HomeRedirect />} />
              </Routes>
            </VoiceNavigationProvider>
          </Router>
        </TooltipProvider>
      </TenantProvider>
    </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
