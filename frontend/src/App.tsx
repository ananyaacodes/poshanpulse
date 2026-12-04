import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { I18nProvider } from "@/context/I18nContext";
import { SyncProvider } from "@/context/SyncContext";
import { ToastProvider } from "@/context/ToastContext";
import { AppShell } from "@/layouts/AppShell";

// Lazy-loaded page components (named exports → default via .then wrapper)
const AlertsFollowUpsPage = React.lazy(() =>
  import("@/pages/AlertsFollowUpsPage").then((m) => ({ default: m.AlertsFollowUpsPage }))
);
const AnemiaScreeningPage = React.lazy(() =>
  import("@/pages/AnemiaScreeningPage").then((m) => ({ default: m.AnemiaScreeningPage }))
);
const ChildProfilePage = React.lazy(() =>
  import("@/pages/ChildProfilePage").then((m) => ({ default: m.ChildProfilePage }))
);
const ChildrenDirectoryPage = React.lazy(() =>
  import("@/pages/ChildrenDirectoryPage").then((m) => ({ default: m.ChildrenDirectoryPage }))
);
const CommunityInsightsPage = React.lazy(() =>
  import("@/pages/CommunityInsightsPage").then((m) => ({ default: m.CommunityInsightsPage }))
);
const DashboardPage = React.lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const GrowthMonitoringPage = React.lazy(() =>
  import("@/pages/GrowthMonitoringPage").then((m) => ({ default: m.GrowthMonitoringPage }))
);
const LandingPage = React.lazy(() =>
  import("@/pages/LandingPage").then((m) => ({ default: m.LandingPage }))
);
const LoginPage = React.lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const MCPCardPage = React.lazy(() =>
  import("@/pages/MCPCardPage").then((m) => ({ default: m.MCPCardPage }))
);
const NutritionIntelligencePage = React.lazy(() =>
  import("@/pages/NutritionIntelligencePage").then((m) => ({ default: m.NutritionIntelligencePage }))
);
const ReportsPage = React.lazy(() =>
  import("@/pages/ReportsPage").then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = React.lazy(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const TeacherDashboardPage = React.lazy(() =>
  import("@/pages/TeacherDashboardPage").then((m) => ({ default: m.TeacherDashboardPage }))
);

/** Full-screen loading fallback shown while lazy chunks are fetched */
function PageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F8FAFC]">
      <svg
        className="h-10 w-10 animate-spin text-[#0D9488]"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="text-sm font-semibold tracking-wide text-[#0D9488]">
        Loading POSHANPULSE...
      </span>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm font-medium text-slate-600">
        Loading POSHANPULSE...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <SyncProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL}>
              <React.Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route
                    path="/app"
                    element={
                      <ProtectedRoute>
                        <AppShell />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/app/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="children" element={<ChildrenDirectoryPage />} />
                    <Route path="children/:id" element={<ChildProfilePage />} />
                    <Route path="growth" element={<GrowthMonitoringPage />} />
                    <Route path="nutrition" element={<NutritionIntelligencePage />} />
                    <Route path="anemia" element={<AnemiaScreeningPage />} />
                    <Route path="mcp-card" element={<MCPCardPage />} />
                    <Route path="alerts" element={<AlertsFollowUpsPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="community" element={<CommunityInsightsPage />} />
                    <Route path="teacher" element={<TeacherDashboardPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </React.Suspense>
            </BrowserRouter>
          </SyncProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
