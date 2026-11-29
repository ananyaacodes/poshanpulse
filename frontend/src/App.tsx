import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { I18nProvider } from "@/context/I18nContext";
import { SyncProvider } from "@/context/SyncContext";
import { ToastProvider } from "@/context/ToastContext";
import { AppShell } from "@/layouts/AppShell";
import { AlertsFollowUpsPage } from "@/pages/AlertsFollowUpsPage";
import { AnemiaScreeningPage } from "@/pages/AnemiaScreeningPage";
import { ChildProfilePage } from "@/pages/ChildProfilePage";
import { ChildrenDirectoryPage } from "@/pages/ChildrenDirectoryPage";
import { CommunityInsightsPage } from "@/pages/CommunityInsightsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { GrowthMonitoringPage } from "@/pages/GrowthMonitoringPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { NutritionIntelligencePage } from "@/pages/NutritionIntelligencePage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SettingsPage } from "@/pages/SettingsPage";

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
            <BrowserRouter>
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
                  <Route path="alerts" element={<AlertsFollowUpsPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="community" element={<CommunityInsightsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </SyncProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
