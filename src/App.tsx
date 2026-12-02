import { Provider, useSelector } from "react-redux";
import { ConfigProvider } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";

import { store, type RootState } from "@/store/store";
import { ThemeProvider } from "@/providers/theme-provider";
import { CapabilityProvider } from "@/authorization/capability-provider";
import { CapabilityRoute } from "@/authorization/capability-route";
import { AdminRoute } from "@/lib/admin-route";
import { ProtectedRoute } from "@/lib/protected-routes";
import { paths } from "@/config/paths";
import AuthLayout from "@/layouts/auth-layout";
import DashboardLayout from "@/layouts/dashboard-layout";
import LoginPage from "@/pages/auth-login";
import HomePage from "@/pages/home";
import AnalyticsPage from "@/pages/analytics";
import AllLeads from "@/pages/all-leads";
import LeadDetails from "@/pages/lead-details";
import OnboardingPage from "@/pages/onboarding";
import ConfigurationPanelPage from "@/pages/configuration-panel";
import RoleManagementPage from "@/pages/role-management";
import IncentiveConfigPage from "@/pages/incentive-config";
import IncentivePayoutsPage from "@/pages/incentive-payouts";
import IncentiveReportsPage from "@/pages/incentive-reports";
import AuditLogPage from "@/pages/audit-log";
import LeadRulesPage from "@/pages/lead-rules";
import SettingsPage from "@/pages/settings";
import AeDashboardPage from "@/features/accounts-executive/ae-dashboard";
import AeIncentiveConfigPage from "@/features/accounts-executive/ae-incentive-config-page";
import AePayoutsPage from "@/features/accounts-executive/ae-payouts-page";
import AeSettlementsPage from "@/features/accounts-executive/ae-settlements-page";
import TlSaPerformancePage from "@/features/team-lead/tl-sa-performance-page";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const AppShell = () => (
  <ProtectedRoute>
    <CapabilityProvider>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </CapabilityProvider>
  </ProtectedRoute>
);

const HomeEntry = () => {
  const roleName = useSelector((s: RootState) => s.user.data?.role_name);
  if (roleName === "Accounts Executive") {
    return <AeDashboardPage />;
  }
  if (roleName === "Team Lead") {
    return <TlSaPerformancePage />;
  }
  return (
    <CapabilityRoute screen="dashboard">
      <HomePage />
    </CapabilityRoute>
  );
};

const IncentiveConfigEntry = () => {
  const roleName = useSelector((s: RootState) => s.user.data?.role_name);
  if (roleName === "Accounts Executive") {
    return <AeIncentiveConfigPage />;
  }
  return (
    <CapabilityRoute screen="incentive-config" forceEnforcement>
      <IncentiveConfigPage />
    </CapabilityRoute>
  );
};

const IncentivePayoutsEntry = () => {
  const roleName = useSelector((s: RootState) => s.user.data?.role_name);
  if (roleName === "Accounts Executive") {
    return <AePayoutsPage />;
  }
  return (
    <CapabilityRoute screen="incentive-payouts" forceEnforcement>
      <IncentivePayoutsPage />
    </CapabilityRoute>
  );
};

export default function App() {
  return (
    <ConfigProvider theme={{ token: { fontFamily: '"Noto Sans", sans-serif' } }}>
    <ThemeProvider defaultTheme="light">
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <Routes>
              <Route element={<AuthLayout />}>
                <Route path={paths.auth.login.path} element={<LoginPage />} />
              </Route>

              <Route element={<AppShell />}>
                <Route path={paths.app.home.path} element={<HomeEntry />} />
                <Route
                  path={paths.app.analytics.path}
                  element={
                    <CapabilityRoute screen="analytics">
                      <AnalyticsPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.allLeads.path}
                  element={
                    <CapabilityRoute screen="leads">
                      <AllLeads />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.leadDetails.path}
                  element={
                    <CapabilityRoute screen="leads">
                      <LeadDetails />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.onboarding.path}
                  element={
                    <CapabilityRoute screen="onboarding">
                      <OnboardingPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.configuration.path}
                  element={<ConfigurationPanelPage />}
                />
                <Route
                  path={paths.app.roleManagement.path}
                  element={
                    <CapabilityRoute screen="role-management" forceEnforcement>
                      <RoleManagementPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.incentiveConfig.path}
                  element={<IncentiveConfigEntry />}
                />
                <Route
                  path={paths.app.incentivePayouts.path}
                  element={<IncentivePayoutsEntry />}
                />
                <Route
                  path="/incentives/settlements"
                  element={
                    <CapabilityRoute screen="incentive-payouts" forceEnforcement>
                      <AeSettlementsPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.incentiveReports.path}
                  element={
                    <CapabilityRoute screen="incentive-reports" forceEnforcement>
                      <IncentiveReportsPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.auditLog.path}
                  element={
                    <CapabilityRoute screen="audit-log" forceEnforcement>
                      <AuditLogPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.leadRules.path}
                  element={
                    <CapabilityRoute screen="lead-rules" forceEnforcement>
                      <LeadRulesPage />
                    </CapabilityRoute>
                  }
                />
                <Route
                  path={paths.app.settings.path}
                  element={
                    <AdminRoute>
                      <SettingsPage />
                    </AdminRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to={paths.app.home.path} replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </QueryClientProvider>
      </Provider>
    </ThemeProvider>
    </ConfigProvider>
  );
}
