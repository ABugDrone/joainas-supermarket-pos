import React from 'react';
import {
  ShoppingCart,
  Package,
  Users,
  FileText,
  DollarSign,
  Printer,
  ShieldCheck,
  LogOut,
  Wifi,
  WifiOff,
  Clock,
  Palette,
  FileSpreadsheet,
  Bell,
  BellRing,
  AlertTriangle,
  PackagePlus,
  BarChart3,
  Lock,
  LayoutDashboard,
  ArrowLeftRight,
  Building2,
  NotebookPen,
  CheckCircle2,
  X,
  ChevronDown,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { HeaderLogo } from './HeaderLogo';
import { SeasonalBanner } from './SeasonalBanner';
import { ClockFlashAlert } from './ClockFlashAlert';
import { playLowStockAlert } from '../utils/storage';
import { formatMoney } from '../utils/currency';
import { Capability, UserRole, Product, Customer, DebtEntry, Business, isLowStock, isPackProduct, formatStock } from '../types';
import type { ClockOverrideAlert } from '../utils/clockOverride';
import { useToast } from './Toast';
import {
  getSavedTheme,
  applyThemeToDocument,
  ThemeId,
  APP_THEMES,
  getSavedFontSize,
  applyFontSizeToDocument,
  FontSizeId,
  getSavedFontFamily,
  applyFontFamilyToDocument,
  FontFamilyId,
} from '../utils/theme';
import { ThemeSelectorModal } from './ThemeSelectorModal';
import { AccessLockedModal } from './AccessLockedModal';
import { BRAND_EXPANSION, EDITION, UPGRADE_PRICE_LINE } from '../config/edition';
import { CLOUD_SYNC_AVAILABLE } from '../config/cloudSync';

export type ShellTab =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'transfer'
  | 'customers'
  | 'sales'
  | 'expenses'
  | 'financials'
  | 'printer'
  | 'daybook'
  | 'analytics'
  | 'admin';

interface DesktopShellProps {
  activeTab: ShellTab;
  setActiveTab: (tab: ShellTab) => void;
  currentUser: string;
  currentUserRole: UserRole;
  currentUserCapabilities: Capability[];
  /** Editable business name from Hardware Config; used for the app chrome. */
  businessName?: string;
  businesses?: Business[];
  activeBusinessId?: string;
  onSwitchBusiness?: (id: string) => void;
  todaySalesTotal?: number;
  products: Product[];
  /** v2.0.8 customer debt reminders in the bell. */
  customers?: Customer[];
  debtEntries?: DebtEntry[];
  onSettleCustomerDebt?: (customerId: string, settled: boolean) => void;
  onNavigateCustomers?: () => void;
  onOpenLoginModal: () => void;
  onLogout?: () => void;
  onOpenDevModal: () => void;
  onCloudSync?: () => void;
  syncing?: boolean;
  /** v2.0.6 persistent FLASHALERT entries (empty for ADMIN sessions). */
  clockAlerts?: ClockOverrideAlert[];
  onVerifyClock?: () => void;
  children: React.ReactNode;
}

type TabId = ShellTab;

// The capability required to see each module. 'admin' capability implies all.
const NAV_CAPABILITY: Record<TabId, Capability> = {
  dashboard: 'sell',
  pos: 'sell',
  inventory: 'inventory',
  transfer: 'transfers',
  sales: 'view_sales',
  customers: 'customers',
  expenses: 'expenses',
  financials: 'view_reports',
  printer: 'printer_settings',
  daybook: 'daybook',
  analytics: 'admin',
  admin: 'admin',
};

const NAV_ITEMS: {
  id: TabId;
  icon: React.ElementType;
  label: string;
  shortcut: string;
  activeColor: string;
}[] = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', shortcut: 'F1', activeColor: 'bg-[var(--accent-color)] text-white' },
  { id: 'pos', icon: ShoppingCart, label: 'Sales', shortcut: 'F2', activeColor: 'bg-emerald-600 text-white' },
  { id: 'inventory', icon: Package, label: 'Inventory', shortcut: 'F3', activeColor: 'bg-amber-600 text-white' },
  { id: 'transfer', icon: ArrowLeftRight, label: 'Transfer Inventory', shortcut: 'F4', activeColor: 'bg-cyan-600 text-white' },
  { id: 'sales', icon: FileText, label: 'Sales Records', shortcut: 'F5', activeColor: 'bg-blue-600 text-white' },
  { id: 'customers', icon: Users, label: 'Customers', shortcut: 'F6', activeColor: 'bg-sky-600 text-white' },
  { id: 'expenses', icon: DollarSign, label: 'Expenses', shortcut: 'F7', activeColor: 'bg-rose-600 text-white' },
  { id: 'financials', icon: FileSpreadsheet, label: 'Reports', shortcut: 'F8', activeColor: 'bg-violet-600 text-white' },
  { id: 'printer', icon: Printer, label: 'Hardware Config', shortcut: 'F9', activeColor: 'bg-indigo-600 text-white' },
  { id: 'daybook', icon: NotebookPen, label: 'Day Book', shortcut: 'F10', activeColor: 'bg-teal-600 text-white' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics', shortcut: 'F11', activeColor: 'bg-fuchsia-600 text-white' },
  { id: 'admin', icon: ShieldCheck, label: 'Admin', shortcut: 'F12', activeColor: 'bg-slate-700 text-white' },
];

export const DesktopShell: React.FC<DesktopShellProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  currentUserRole,
  currentUserCapabilities,
  businessName,
  businesses = [],
  activeBusinessId,
  onSwitchBusiness,
  products,
  customers = [],
  debtEntries = [],
  onSettleCustomerDebt,
  onNavigateCustomers,
  onOpenLoginModal,
  onLogout,
  onOpenDevModal,
  onCloudSync,
  syncing = false,
  clockAlerts = [],
  onVerifyClock,
  children,
}) => {
  const { showToast } = useToast();
  const brandName = (businessName || '').trim() || EDITION.shortName;
  const [time, setTime] = React.useState<string>('');
  const [date, setDate] = React.useState<string>('');
  const [isOffline, setIsOffline] = React.useState<boolean>(!navigator.onLine);

  // Low-stock alert state: bell badge + dropdown + hourly reminder.
  const [isStockAlertOpen, setIsStockAlertOpen] = React.useState(false);
  const [isBusinessMenuOpen, setIsBusinessMenuOpen] = React.useState(false);
  const [lockedFeature, setLockedFeature] = React.useState('');
  const [importAlert, setImportAlert] = React.useState<{ sales: number; expenses: number; stockAdjusted: number; stockSkipped?: number } | null>(null);
  const lastStockAlertAtRef = React.useRef<number>(0);

  // Theme & Display State
  const [activeTheme, setActiveTheme] = React.useState<ThemeId>(() => getSavedTheme());
  const [activeFontSize, setActiveFontSize] = React.useState<FontSizeId>(() => getSavedFontSize());
  const [activeFontFamily, setActiveFontFamily] = React.useState<FontFamilyId>(() => getSavedFontFamily());
  const [isThemeModalOpen, setIsThemeModalOpen] = React.useState(false);

  // Products that are at or below their reorder level.
  const lowStockProducts = React.useMemo(
    () => products.filter((p) => isLowStock(p)),
    [products]
  );

  // v2.0.8 — customers whose settlement date is today or earlier and whose
  // debt is not yet settled. The reminder stays red until marked settled.
  const dueDebts = React.useMemo(() => {
    const today = new Date().toLocaleDateString('en-CA');
    const byCustomer = new Map<string, DebtEntry[]>();
    debtEntries.forEach((e) => {
      if (e.kind !== 'charge' || e.settled) return;
      const list = byCustomer.get(e.customerId) || [];
      list.push(e);
      byCustomer.set(e.customerId, list);
    });
    const out: Array<{ customer: Customer; amount: number; settlementDate?: string; entryCount: number }> = [];
    byCustomer.forEach((entries, cid) => {
      const customer = customers.find((c) => c.id === cid);
      if (!customer) return;
      const dates = entries
        .map((e) => e.settlementDate)
        .filter((d): d is string => !!d)
        .sort();
      const soonest = dates[0];
      // Reminder starts the day BEFORE the settlement date.
      if (soonest && soonest <= today && customer.balance > 0) {
        out.push({
          customer,
          amount: customer.balance,
          settlementDate: soonest,
          entryCount: entries.length,
        });
      }
    });
    return out.sort((a, b) => (a.settlementDate || '').localeCompare(b.settlementDate || ''));
  }, [customers, debtEntries]);

  const hasInventoryCapability = currentUserCapabilities.includes('inventory');

  // Notify the current user when products are about to deplete — once on
  // mount, then repeated every 1 hour until the stock is replenished.
  React.useEffect(() => {
    if (lowStockProducts.length === 0) {
      lastStockAlertAtRef.current = 0;
      return;
    }

    const notify = () => {
      const now = Date.now();
      if (now - lastStockAlertAtRef.current < 60 * 60 * 1000) return;
      lastStockAlertAtRef.current = now;

      playLowStockAlert();

      const top = lowStockProducts.slice(0, 3).map((p) => p.name).join(', ');
      const more = lowStockProducts.length - 3;
      showToast(
        `Low stock alert: ${lowStockProducts.length} product(s) about to deplete (${top}${
          more > 0 ? ` +${more} more` : ''
        }). Please add stock.`,
        'warning'
      );
    };

    // Fire immediately so the user is aware as soon as stock runs low.
    const initial = setTimeout(notify, 1200);
    // Repeat the reminder every hour while stock stays low.
    const hourly = setInterval(notify, 60 * 60 * 1000);

    return () => {
      clearTimeout(initial);
      clearInterval(hourly);
    };
  }, [lowStockProducts.length, showToast]);

  // Capability-based filtering: admin sees all; everyone else only the
  React.useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        | { sales: number; expenses: number; stockAdjusted: number; stockSkipped?: number }
        | undefined;
      setImportAlert(detail || { sales: 0, expenses: 0, stockAdjusted: 0 });
    };
    window.addEventListener('daily-pack-imported', handler);
    return () => window.removeEventListener('daily-pack-imported', handler);
  }, []);

  // modules their granted capabilities allow. Also treat System Admin role
  // as admin even if capabilities array was stale/empty (fixes blank panel
  // list after session heal).
  const isAdminRole = currentUserRole === 'System Admin';
  const caps = currentUserCapabilities || [];
  // Dashboard is the business picker, so every signed-in account can open it.
  // Its contents are still limited to assigned businesses and granted pages.
  const hasPageAccess = (id: TabId): boolean =>
    id === 'dashboard' ||
    isAdminRole ||
    caps.includes('admin') ||
    caps.includes(NAV_CAPABILITY[id]);
  const isPermissionLocked = (id: TabId): boolean => !hasPageAccess(id);
  const canManageBusinesses = isAdminRole || caps.includes('admin');
  const hasThemeAccess = canManageBusinesses || caps.includes('themes');

  const openThemeSettings = () => {
    if (!hasThemeAccess) {
      setLockedFeature('Themes & Display');
      return;
    }
    setIsThemeModalOpen(true);
  };
  const isEditionLocked = (id: TabId): boolean =>
    EDITION.isOpenSource && (id === 'financials' || id === 'analytics');

  // Every page stays visible. Pages the account cannot open carry a lock icon
  // and explain the reason instead of silently disappearing.
  const visibleItems = NAV_ITEMS;
  const accessibleTabs: TabId[] = NAV_ITEMS
    .filter((item) => hasPageAccess(item.id))
    .map((item) => item.id);
  const safeActiveTab: TabId = accessibleTabs.includes(activeTab)
    ? activeTab
    : accessibleTabs[0] || 'dashboard';

  React.useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  React.useEffect(() => {
    const syncTheme = () => setActiveTheme(getSavedTheme());
    window.addEventListener('business-theme-changed', syncTheme);
    return () => window.removeEventListener('business-theme-changed', syncTheme);
  }, []);

  React.useEffect(() => {
    applyFontSizeToDocument(activeFontSize);
  }, [activeFontSize]);

  React.useEffect(() => {
    applyFontFamilyToDocument(activeFontFamily);
  }, [activeFontFamily]);

  React.useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' }));
      setDate(now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Keyboard shortcut listener (F1-F12) — only for visible modules.
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const keyMap: Record<string, TabId> = {
        F1: 'dashboard', F2: 'pos', F3: 'inventory', F4: 'transfer',
        F5: 'sales', F6: 'customers', F7: 'expenses', F8: 'financials', F9: 'printer',
        F10: 'daybook', F11: 'analytics', F12: 'admin',
      };
      const target = keyMap[e.key];
      if (!target) return;
      e.preventDefault();
      if (!hasPageAccess(target)) {
        const item = NAV_ITEMS.find((i) => i.id === target);
        setLockedFeature(item?.label || target);
        return;
      }
      setActiveTab(target);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTab, isAdminRole, caps]);

  return (
    <div className="flex h-screen bg-[var(--bg-app)] text-[var(--text-primary)] font-sans select-none overflow-hidden">
      {/* ===== LEFT SIDEBAR ===== */}
      <aside className="w-[72px] lg:w-[240px] bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] flex flex-col items-center lg:items-stretch py-4 gap-1 shrink-0">
        {/* Logo at top of sidebar */}
        <div className="flex items-center justify-center lg:justify-start lg:px-4 py-3 mb-2 gap-2.5">
          <img
            src="/logo.png"
            alt={brandName}
            className="w-10 h-10 rounded-lg object-contain"
          />
          <div className="hidden lg:block leading-tight">
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-sm text-[var(--text-primary)]">{brandName}</span>
            </div>
            <div className="text-[9px] text-[var(--text-muted)] font-medium -mt-0.5 leading-tight max-w-[210px]">
              {BRAND_EXPANSION}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden lg:block h-px bg-[var(--border-color)] mx-4 mb-2" />

        {/* Navigation Items */}
        <nav className="flex flex-col gap-1 w-full px-2 lg:px-3 flex-1">
          {visibleItems.map(({ id, icon: Icon, label, shortcut, activeColor }) => {
            const isActive = safeActiveTab === id;
            const permissionLocked = isPermissionLocked(id);
            const editionLocked = isEditionLocked(id);
            const isLockedTab = permissionLocked || editionLocked;
            return (
              <button
                key={id}
                onClick={() => {
                  if (permissionLocked) {
                    setLockedFeature(label);
                    return;
                  }
                  setActiveTab(id);
                }}
                title={
                  permissionLocked
                    ? `${label} (Only Admin can access)`
                    : editionLocked
                      ? `${label} (Locked — get PRO or a customized version)`
                      : `${label} (${shortcut})`
                }
                className={`sidebar-nav-btn group flex items-center gap-3 px-3 lg:px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? `${activeColor} shadow-md`
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
                data-active={isActive ? 'true' : 'false'}
              >
                <span className="relative shrink-0">
                  <Icon
                    className={`w-5 h-5 ${
                      isActive ? 'text-white' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                    }`}
                  />
                  {isLockedTab && (
                    <Lock className="w-3 h-3 absolute -bottom-1 -right-1 text-amber-400 bg-black/60 rounded-full p-[1px]" />
                  )}
                </span>
                <span className="hidden lg:inline whitespace-nowrap">{label}</span>
                <span className={`hidden lg:inline ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-app)] text-[var(--text-muted)]'
                }`}>
                  {shortcut}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom - User Info & Settings */}
        <div className="hidden lg:block mx-3 mb-2 p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-orange)] flex items-center justify-center text-white text-xs font-bold shrink-0">
              {currentUser.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{currentUser}</div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">{currentUserRole}</div>
            </div>
          </div>
        </div>

        {/* Theme Settings Button */}
        <button
          onClick={openThemeSettings}
          className="flex items-center justify-center lg:justify-start gap-3 px-3 lg:px-4 py-3 mx-2 rounded-xl text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
          title={
            hasThemeAccess
              ? 'Themes & Display Settings'
              : 'Themes & Display Settings (Only Admin can access)'
          }
        >
          <span className="relative shrink-0">
            <Palette className="w-5 h-5 text-[var(--text-muted)]" />
            {!hasThemeAccess && (
              <Lock className="w-3 h-3 absolute -bottom-1 -right-1 text-amber-400 bg-black/60 rounded-full p-[1px]" />
            )}
          </span>
          <span className="hidden lg:inline">Display</span>
        </button>

        {/* Free-edition upgrade note */}
        {EDITION.isOpenSource && (
          <div className="hidden lg:block mx-3 mb-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2">
            <div className="text-[10px] font-black uppercase tracking-wide text-amber-300">
              Free / Open Source
            </div>
            <div className="text-[9px] leading-snug text-[var(--text-muted)]">
              PRO / customized: {UPGRADE_PRICE_LINE}
            </div>
          </div>
        )}

        {/* Logout Button */}
        {!EDITION.isOpenSource && (
          <button
            onClick={onLogout || onOpenLoginModal}
            className="flex items-center justify-center lg:justify-start gap-3 px-3 lg:px-4 py-3 mx-2 mb-2 rounded-xl text-sm font-semibold text-[var(--error)] hover:bg-[var(--error-bg)] transition"
            title="Log Out"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden lg:inline">Log Out</span>
          </button>
        )}
      </aside>

      {/* ===== MAIN CONTENT AREA ===== */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* v2.0.6: persistent FLASHALERT sits above every module/header. It
            survives logout and restart and has no dismiss control. */}
        {clockAlerts && clockAlerts.length > 0 && (
          <ClockFlashAlert alerts={clockAlerts} onVerify={onVerifyClock || (() => {})} />
        )}
        <SeasonalBanner />
        {/* Top Header Bar */}
        <header className="h-14 bg-[var(--bg-header)] border-b border-[var(--border-color)] flex items-center justify-between px-6 shrink-0">
          {/* Mobile Logo (visible only on small screens) */}
          <div className="flex items-center gap-2 lg:hidden">
            <img src="/logo.png" alt={brandName} className="w-8 h-8 rounded object-contain" />
            <span className="font-extrabold text-sm text-[var(--text-primary)]">{brandName}</span>
          </div>

          {/* Breadcrumb / Current Tab label */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-sm text-[var(--text-muted)]">Page:</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {visibleItems.find(n => n.id === safeActiveTab)?.label || 'Dashboard'}
            </span>
          </div>

          {/* Right side of header */}
          <div className="flex items-center gap-3">
            {CLOUD_SYNC_AVAILABLE && (
              <button
                onClick={onCloudSync}
                title="Update records on every device"
                aria-label="Update records on every device"
                className="flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-cyan-500 disabled:opacity-50"
                disabled={syncing}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{syncing ? 'Updating…' : 'Update now'}</span>
              </button>
            )}
            {/* Business switcher — the open business owns all visible records */}
            {businesses.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setIsBusinessMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-cyan-500"
                  title="Switch business"
                >
                  <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline max-w-[160px] truncate">
                    {businesses.find((b) => b.id === activeBusinessId)?.name || businesses[0].name}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
                </button>
                {isBusinessMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl z-50 overflow-hidden">
                    <div className="px-3 py-2 text-[10px] font-black uppercase tracking-wide text-[var(--text-muted)] border-b border-[var(--border-color)]">
                      Open a business
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {businesses.map((b) => (
                        <button
                          key={b.id}
                          onClick={() => {
                            setIsBusinessMenuOpen(false);
                            if (b.id !== activeBusinessId) onSwitchBusiness?.(b.id);
                          }}
                          className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between gap-2 hover:bg-[var(--bg-hover)] ${
                            b.id === activeBusinessId ? 'text-cyan-400 font-black' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          <span className="truncate">{b.name}</span>
                          {b.id === activeBusinessId && <span className="text-[9px] uppercase">Open</span>}
                        </button>
                      ))}
                    </div>
                    {canManageBusinesses && (
                      <button
                        onClick={() => {
                          setIsBusinessMenuOpen(false);
                          setActiveTab('dashboard');
                        }}
                        className="w-full px-3 py-2.5 text-xs font-bold text-cyan-400 border-t border-[var(--border-color)] hover:bg-[var(--bg-hover)] flex items-center gap-2"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Business
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Low stock + debt-due notification bell */}
            <div className="relative">
              {(() => {
                const alertCount = lowStockProducts.length + dueDebts.length;
                const hasAlert = alertCount > 0;
                return (
              <button
                onClick={() => setIsStockAlertOpen((v) => !v)}
                className={`relative p-2 rounded-lg border transition ${
                  hasAlert
                    ? 'bg-[var(--warning-bg)] border-[var(--warning)] text-[var(--warning)]'
                    : 'bg-[var(--bg-app)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title={
                  hasAlert
                    ? `${lowStockProducts.length} product(s) low on stock, ${dueDebts.length} debt reminder(s)`
                    : 'No alerts'
                }
              >
                {hasAlert ? (
                  <BellRing className="w-4 h-4 animate-pulse" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
                {hasAlert && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--error)] text-white text-[10px] font-bold flex items-center justify-center shadow">
                    {alertCount}
                  </span>
                )}
              </button>
              )})()}

              {isStockAlertOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden z-50 animate-fadeIn">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-app)]">
                    <span className="text-xs font-black uppercase tracking-wide text-[var(--text-primary)] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                      Alerts & Reminders
                    </span>
                    <button
                      onClick={() => setIsStockAlertOpen(false)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto">
                    {/* v2.0.8 debt collection reminders */}
                    {dueDebts.length > 0 && (
                      <div className="bg-[var(--error-bg)]/40 border-b border-[var(--border-color)]">
                        <div className="px-4 py-1.5 text-[10px] font-black uppercase tracking-wide text-[var(--error)]">
                          Debt collection reminders
                        </div>
                        {dueDebts.map((d) => (
                          <div
                            key={d.customer.id}
                            className="px-4 py-2.5 border-t border-[var(--error)]/20 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {d.customer.fullName}
                              </div>
                              <div className="text-[11px] text-[var(--error)] font-bold">
                                Owed: {formatMoney(d.amount)} · Settle by {d.settlementDate}
                              </div>
                            </div>
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                onClick={() => {
                                  setIsStockAlertOpen(false);
                                  if (onNavigateCustomers) onNavigateCustomers();
                                  else setActiveTab('customers');
                                }}
                                className="text-[10px] font-black uppercase px-2 py-1 rounded bg-[var(--accent-color)] text-white"
                              >
                                Collect
                              </button>
                              {onSettleCustomerDebt && (
                                <button
                                  onClick={() => onSettleCustomerDebt(d.customer.id, true)}
                                  className="text-[10px] font-bold px-2 py-1 rounded border border-[var(--error)] text-[var(--error)]"
                                  title="Mark this debt as settled"
                                >
                                  Settle
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="px-4 py-1.5 text-[10px] font-black uppercase tracking-wide text-[var(--text-muted)] border-b border-[var(--border-color)]">
                      Low stock
                    </div>
                    {lowStockProducts.length === 0 ? (
                      <div className="px-4 py-4 text-center text-sm text-[var(--text-muted)]">
                        All products are well stocked.
                      </div>
                    ) : (
                      lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          className="px-4 py-2.5 border-b border-[var(--border-color)] last:border-0 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              Left: <strong className="text-[var(--error)]">{isPackProduct(p) ? formatStock(p) : p.stockQty}</strong> / Alert at{' '}
                              {p.reorderLevel}{isPackProduct(p) ? ` ${p.unit}(s)` : ''}
                            </div>
                          </div>
                          <span className="shrink-0 text-[10px] font-black uppercase px-2 py-1 rounded bg-[var(--error-bg)] text-[var(--error)]">
                            Low
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {lowStockProducts.length > 0 && hasInventoryCapability && (
                    <button
                      onClick={() => {
                        setIsStockAlertOpen(false);
                        setActiveTab('inventory');
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--accent-color)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition"
                    >
                      <PackagePlus className="w-4 h-4" />
                      Restock in Inventory
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Online/Offline indicator */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              isOffline
                ? 'bg-[var(--warning-bg)] text-[var(--warning)]'
                : 'bg-[var(--success-bg)] text-[var(--success)]'
            }`}>
              {isOffline ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{isOffline ? 'Offline' : 'Online'}</span>
            </div>

            {/* User pill (mobile only) */}
            <div className="lg:hidden flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)]">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-orange)] flex items-center justify-center text-white text-[10px] font-bold">
                {currentUser.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)]">{currentUser}</span>
            </div>

            {/* Theme button (mobile only) */}
            <button
              onClick={openThemeSettings}
              className="lg:hidden p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
              title={hasThemeAccess ? 'Display Settings' : 'Display Settings (Only Admin can access)'}
            >
              <span className="relative block">
                <Palette className="w-4 h-4" />
                {!hasThemeAccess && (
                  <Lock className="w-2.5 h-2.5 absolute -bottom-1 -right-1 text-amber-400 bg-black/60 rounded-full p-[1px]" />
                )}
              </span>
            </button>

            {/* Clock */}
            <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-xs font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{date}</span>
              <span className="font-semibold text-[var(--text-secondary)]">{time}</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-[var(--bg-app)] p-4 lg:p-6">
          {importAlert && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-sm text-[var(--text-primary)]">
                <strong>Business pack imported — reports updated.</strong>{' '}
                {importAlert.sales} sale(s), {importAlert.expenses} expense(s), stock reduced on{' '}
                {importAlert.stockAdjusted} product(s)
                {importAlert.stockSkipped ? ` (${importAlert.stockSkipped} line(s) had no matching product)` : ''}.
                Sales Journal, Financial Records and Analytics now include the imported records.
              </div>
              <button onClick={() => setImportAlert(null)} className="text-[var(--text-muted)]"><X className="w-4 h-4" /></button>
            </div>
          )}
          {children}
        </main>

        {/* Bottom Status Bar */}
        <footer className="bg-[var(--bg-header)] border-t border-[var(--border-color)] px-6 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-4 text-[var(--text-muted)]">
            <span>{brandName} • Mobile Phone Accessories • Saved on this device</span>
            <button
              onClick={onOpenDevModal}
              className="text-[var(--accent-color)] hover:underline font-medium transition"
            >
              Tech Support
            </button>
          </div>
          <div className="text-[var(--text-muted)]">
            v{EDITION.version} {EDITION.editionLabel} • {brandName}
          </div>
        </footer>
      </div>

      {/* Display & Typography Settings Modal */}
      <ThemeSelectorModal
        isOpen={isThemeModalOpen}
        activeTheme={activeTheme}
        activeFontSize={activeFontSize}
        activeFontFamily={activeFontFamily}
        onSelectTheme={(newTheme) => setActiveTheme(newTheme)}
        onSelectFontSize={(newSize) => setActiveFontSize(newSize)}
        onSelectFontFamily={(newFamily) => setActiveFontFamily(newFamily)}
        onClose={() => setIsThemeModalOpen(false)}
      />

      <AccessLockedModal
        feature={lockedFeature}
        onClose={() => setLockedFeature('')}
      />
    </div>
  );
};
