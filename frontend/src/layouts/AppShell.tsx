import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  BookHeart,
  Building2,
  ClipboardList,
  Droplets,
  FileBarChart2,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Syringe,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { PoshanLogo } from "@/components/Logo";
import { Button, StatusBadge } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGES, LanguageCode } from "@/i18n/translations";
import { useI18n } from "@/context/I18nContext";
import { useSync } from "@/context/SyncContext";
import { apiRequest } from "@/services/api";
import { NotificationItem } from "@/types";

class RouteErrorBoundary extends React.Component<
  { resetKey: string; children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { resetKey: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Unexpected error loading page." };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: "" });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-900">
          <p className="font-bold">Could not load this view</p>
          <p className="mt-1 text-xs text-rose-700">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { isOnline, simulatedOffline, setSimulatedOffline, syncState, pendingCount, syncNow } = useSync();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickSearch, setQuickSearch] = useState("");

  type NavItem = {
    to: string;
    label: string;
    icon: React.ElementType;
    roles?: string[];
  };

  const allNavItems: NavItem[] = [
    { to: "/app/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { to: "/app/children", label: t("nav.children"), icon: Users },
    { to: "/app/growth", label: t("nav.growth"), icon: Activity },
    { to: "/app/nutrition", label: t("nav.nutrition"), icon: BookHeart },
    { to: "/app/anemia", label: t("nav.anemia"), icon: Droplets },
    {
      to: "/app/mcp-card",
      label: t("nav.mcpCard"),
      icon: Syringe,
      roles: ["administrator", "anganwadi_worker", "healthcare_professional"],
    },
    { to: "/app/alerts", label: t("nav.alerts"), icon: ClipboardList },
    { to: "/app/reports", label: t("nav.reports"), icon: FileBarChart2 },
    { to: "/app/community", label: t("nav.community"), icon: BarChart3 },
    {
      to: "/app/teacher",
      label: "Class Overview",
      icon: GraduationCap,
      roles: ["administrator", "healthcare_professional", "school_staff"],
    },
    { to: "/app/settings", label: t("nav.settings"), icon: Settings },
  ];

  const navItems = allNavItems.filter(
    (item) => !item.roles || (user?.role && item.roles.includes(user.role))
  );


  const loadNotifications = () => {
    if (!isOnline) return;
    apiRequest<{ unread_count: number; items: NotificationItem[] }>("/notifications")
      .then((res) => {
        setNotifications(res.items);
        setUnreadCount(res.unread_count);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    loadNotifications();
  }, [location.pathname, isOnline]);

  const markRead = async (id: number) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PUT" });
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    navigate(`/app/children?search=${encodeURIComponent(quickSearch.trim())}`);
    setQuickSearch("");
  };

  const syncLabel =
    syncState === "offline"
      ? t("sync.offline")
      : syncState === "sync_pending"
        ? `${t("sync.pending")} (${pendingCount})`
        : syncState === "sync_completed"
          ? t("sync.completed")
          : syncState === "sync_failed"
            ? t("sync.failed")
            : t("sync.online");

  const syncTone =
    syncState === "offline"
      ? "amber"
      : syncState === "sync_pending"
        ? "sky"
        : syncState === "sync_failed"
          ? "coral"
          : "mint";

  const currentTitle =
    navItems.find((n) => location.pathname.startsWith(n.to))?.label || t("app.name");

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F2942]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#0F2942] text-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <PoshanLogo light />
        </div>

        <div className="mx-4 mt-4 rounded-xl border border-teal-400/25 bg-teal-500/10 px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
              {t("app.demoMode")}
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-200">
            {user?.centre_name || t("top.allCentres")}
          </p>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#0D9488] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-[11px] text-slate-400">
          <p className="leading-relaxed">{t("app.prototypeNotice")}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-[#0F2942] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <PoshanLogo light />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive ? "bg-[#0D9488] text-white" : "text-slate-300 hover:bg-white/10"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-[#0F2942] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <PoshanLogo compact />
              </div>
              <div className="hidden items-center gap-2 text-xs text-slate-600 sm:flex">
                <Building2 className="h-4 w-4 text-[#0D9488]" />
                <span className="font-semibold text-[#0F2942]">
                  {user?.centre_name || user?.institution_name || t("top.allCentres")}
                </span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                  {t("app.demoMode")}
                </span>
              </div>
            </div>

            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="hidden max-w-xs flex-1 md:flex">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder={t("top.searchPlaceholder")}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs focus:border-[#0D9488] focus:bg-white focus:outline-none"
                />
              </div>
            </form>

            {/* Right controls */}
            <div className="flex items-center gap-2">
              {/* Connectivity / Offline Sync Indicator */}
              <button
                type="button"
                onClick={() => {
                  if (pendingCount > 0 && isOnline) {
                    syncNow();
                  } else {
                    setSimulatedOffline(!simulatedOffline);
                  }
                }}
                title="Click to sync pending records or toggle Simulated Offline Mode for demo"
                className="flex items-center gap-1.5"
              >
                <StatusBadge tone={syncTone}>
                  {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  <span className="hidden sm:inline">{syncLabel}</span>
                  {pendingCount > 0 && isOnline && <RefreshCw className="ml-0.5 h-3 w-3" />}
                </StatusBadge>
              </button>

              {/* Language Selector */}
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                <Globe className="h-3.5 w-3.5 text-[#0D9488]" />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LanguageCode)}
                  aria-label="Language selector"
                  className="bg-transparent text-xs font-medium text-[#0F2942] focus:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  aria-label={t("top.notifications")}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E11D48] text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-[#0F2942]">{t("top.notifications")}</span>
                      <StatusBadge tone="sky">{t("top.simulatedBadge")}</StatusBadge>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={`cursor-pointer rounded-lg border p-2 text-xs transition ${
                              n.is_read ? "border-slate-100 bg-white text-slate-600" : "border-teal-200 bg-teal-50/50 text-[#0F2942]"
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 text-[11px] opacity-85">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile */}
              <div className="hidden items-center gap-2 border-l border-slate-200 pl-2 sm:flex">
                <div className="text-right leading-tight">
                  <div className="text-xs font-semibold text-[#0F2942]">{user?.full_name}</div>
                  <div className="text-[10px] font-medium text-[#0D9488]">{user?.role_display_name}</div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logout().then(() => navigate("/login"));
                  }}
                  title={t("top.logout")}
                >
                  <LogOut className="h-4 w-4 text-slate-500" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Offline / Simulated Offline Banner */}
        {!isOnline && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 lg:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{t("sync.offline")}:</strong> Viewing cached records from IndexedDB. New registrations, measurements, and follow-up updates are queued locally ({pendingCount} pending) and will NOT reach the server until synchronized.
              </span>
              {simulatedOffline && (
                <button
                  onClick={() => setSimulatedOffline(false)}
                  className="font-semibold underline hover:text-amber-950"
                >
                  Restore Online Connection
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 lg:px-6 lg:pb-8">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
            <span>{t("app.name")}</span>
            <span>/</span>
            <span className="font-medium text-[#0D9488]">{currentTitle}</span>
          </div>
          <RouteErrorBoundary resetKey={location.pathname}>
            <React.Suspense
              fallback={
                <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-[#0D9488]">
                  Loading module...
                </div>
              }
            >
              <Outlet />
            </React.Suspense>
          </RouteErrorBoundary>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-1.5 lg:hidden"
        aria-label="Mobile quick navigation"
      >
        {[
          { to: "/app/dashboard", label: "Home", icon: LayoutDashboard },
          { to: "/app/children", label: "Children", icon: Users },
          { to: "/app/growth", label: "Growth", icon: Activity },
          { to: "/app/nutrition", label: "Nutrition", icon: BookHeart },
          { to: "/app/alerts", label: "Alerts", icon: ClipboardList },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium ${
                  isActive ? "text-[#0D9488]" : "text-slate-500"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
