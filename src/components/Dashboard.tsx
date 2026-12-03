import React from 'react';
import {
  Building2,
  Plus,
  ShoppingCart,
  Package,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ArrowLeftRight,
  ReceiptText,
  X,
} from 'lucide-react';
import { Business, BusinessSummary, UserRole } from '../types';
import { getCurrencyCode, formatMoney } from '../utils/currency';
import { APP_THEMES } from '../utils/theme';

interface DashboardProps {
  businesses: Business[];
  summaries: BusinessSummary[];
  activeBusinessId: string;
  currentUser: string;
  currentUserRole: UserRole;
  showStockValues: boolean;
  onSwitchBusiness: (id: string) => void;
  onAddBusiness: (input: {
    name: string;
    address: string;
    phone: string;
    tagline: string;
    receiptHeaderNote: string;
    receiptFooterNote: string;
    themeId?: string;
  }) => Promise<void>;
  onSetBusinessTheme: (id: string, themeId: string | null) => Promise<void>;
  onNavigate: (tab: 'pos' | 'inventory' | 'transfer' | 'financials' | 'printer') => void;
  canNavigate: (tab: 'pos' | 'inventory' | 'transfer' | 'financials' | 'printer') => boolean;
  onMarkSetupStep: (step: string) => void;
}

const SETUP_STEPS: { id: string; title: string; detail: string; tab: 'inventory' | 'pos' | 'printer' | 'transfer' }[] = [
  { id: 'products', title: 'Add your products', detail: 'Create items, cartons and loose-piece prices.', tab: 'inventory' },
  { id: 'sale', title: 'Record a sale', detail: 'Sell from the POS and print a receipt.', tab: 'pos' },
  { id: 'receipt', title: 'Set your receipt details', detail: 'Add your address, phone and receipt note.', tab: 'printer' },
  { id: 'transfer', title: 'Move stock between businesses', detail: 'Send pieces or a full inventory to another business.', tab: 'transfer' },
];

/** F1 — the first page. One card per business plus combined totals. */
export const Dashboard: React.FC<DashboardProps> = ({
  businesses,
  summaries,
  activeBusinessId,
  currentUser,
  currentUserRole,
  showStockValues,
  onSwitchBusiness,
  onAddBusiness,
  onSetBusinessTheme,
  onNavigate,
  canNavigate,
  onMarkSetupStep,
}) => {
  const currency = getCurrencyCode();
  const [showAdd, setShowAdd] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [form, setForm] = React.useState({
    name: '',
    address: '',
    phone: '',
    tagline: '',
    receiptHeaderNote: '',
    receiptFooterNote: '',
    themeId: '',
  });

  const active = businesses.find((b) => b.id === activeBusinessId) || null;
  const activeSummary = summaries.find((s) => s.id === activeBusinessId) || null;
  const completed = new Set(active?.setupCompleted || []);
  const derivedDone = (id: string): boolean => {
    if (id === 'products') return (activeSummary?.productCount || 0) > 0;
    if (id === 'sale') return (activeSummary?.receiptCount || 0) > 0;
    if (id === 'receipt') return Boolean(active?.address && active?.phone);
    if (id === 'transfer') return completed.has(id);
    return completed.has(id);
  };

  const totals = summaries.reduce(
    (acc, s) => ({
      stock: acc.stock + s.stockValue,
      today: acc.today + s.salesTodayTotal,
      all: acc.all + s.totalSales,
      low: acc.low + s.lowStockCount,
      receipts: acc.receipts + s.receiptCount,
    }),
    { stock: 0, today: 0, all: 0, low: 0, receipts: 0 }
  );

  const handleAdd = async () => {
    if (!form.name.trim()) {
      setError('Enter a business name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAddBusiness(form);
      setForm({ name: '', address: '', phone: '', tagline: '', receiptHeaderNote: '', receiptFooterNote: '', themeId: '' });
      setShowAdd(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the business.');
    } finally {
      setSaving(false);
    }
  };

  const card = (label: string, value: string, Icon: React.ElementType, tone: string) => (
    <div className="bg-[#0d1117] border border-[#30363d] rounded-2xl p-4 flex items-start gap-3">
      <div className={`p-2.5 rounded-xl ${tone}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</div>
        <div className="text-xl font-black text-white truncate">{value}</div>
      </div>
    </div>
  );

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-[1500px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-cyan-400" /> Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {showStockValues
              ? 'All of your businesses in one place. Select a business to work in, or add another one.'
              : 'The businesses you are allowed to open. Select one to work in.'}
          </p>
        </div>
        {showStockValues && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black transition"
          >
            <Plus className="w-4 h-4" /> Add Business
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {showStockValues && card('Stock value — all businesses', formatMoney(totals.stock, currency), Package, 'bg-emerald-950 text-emerald-300')}
        {card('Sales today', formatMoney(totals.today, currency), Wallet, 'bg-cyan-950 text-cyan-300')}
        {card('All-time sales', formatMoney(totals.all, currency), ShoppingCart, 'bg-violet-950 text-violet-300')}
        {card('Low stock items', String(totals.low), AlertTriangle, 'bg-amber-950 text-amber-300')}
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-black text-white uppercase tracking-wider">Your Businesses</h2>
          <span className="text-[10px] font-bold text-slate-500">{summaries.length} business(es)</span>
        </div>
        {summaries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#30363d] p-10 text-center text-sm text-slate-400">
            {showStockValues
              ? 'No businesses yet. Add your first business to begin.'
              : 'No businesses are assigned to this account.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {summaries.map((s) => {
              const business = businesses.find((b) => b.id === s.id);
              return (
                <div
                  key={s.id}
                  className={`rounded-2xl border p-5 space-y-4 transition ${
                    s.isActive
                      ? 'border-cyan-500 bg-cyan-950/20 shadow-lg shadow-cyan-950/30'
                      : 'border-[#30363d] bg-[#0d1117] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-black text-white text-base truncate">{s.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {business?.address || 'No address set'}
                      </div>
                      {showStockValues && (
                        <select
                          value={business?.themeId || ''}
                          onChange={(e) => void onSetBusinessTheme(s.id, e.target.value || null)}
                          aria-label={`Default theme for ${s.name}`}
                          className="mt-2 w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-2 py-1 text-[10px] text-slate-300 outline-none focus:border-cyan-500"
                        >
                          <option value="">Use current default</option>
                          {APP_THEMES.map((theme) => (
                            <option key={theme.id} value={theme.id}>{theme.name}</option>
                          ))}
                        </select>
                      )}
                    </div>
                    {s.isActive && (
                      <span className="text-[9px] font-black px-2 py-1 rounded-full bg-cyan-600 text-white uppercase">
                        Open
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl bg-[#161b22] p-2.5">
                      <div className="text-slate-500 text-[9px] font-black uppercase">Sales today</div>
                      <div className="text-white font-bold">{formatMoney(s.salesTodayTotal, currency)}</div>
                    </div>
                    {showStockValues && (
                      <>
                        <div className="rounded-xl bg-[#161b22] p-2.5">
                          <div className="text-slate-500 text-[9px] font-black uppercase">Stock value</div>
                          <div className="text-white font-bold">{formatMoney(s.stockValue, currency)}</div>
                        </div>
                        <div className="rounded-xl bg-[#161b22] p-2.5">
                          <div className="text-slate-500 text-[9px] font-black uppercase">Products</div>
                          <div className="text-white font-bold">{s.productCount}</div>
                        </div>
                      </>
                    )}
                    <div className="rounded-xl bg-[#161b22] p-2.5">
                      <div className="text-slate-500 text-[9px] font-black uppercase">Receipts</div>
                      <div className="text-white font-bold">{s.receiptCount}</div>
                    </div>
                  </div>
                  {s.lowStockCount > 0 && (
                    <div className="text-[10px] font-bold text-amber-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> {s.lowStockCount} item(s) need restocking
                    </div>
                  )}
                  <button
                    disabled={s.isActive}
                    onClick={() => onSwitchBusiness(s.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition ${
                      s.isActive
                        ? 'bg-[#161b22] text-slate-500 cursor-default border border-[#30363d]'
                        : 'bg-cyan-700 hover:bg-cyan-600 text-white'
                    }`}
                  >
                    {s.isActive ? 'Currently open' : 'Open this business'} <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {active && (
        <section className="rounded-2xl border border-[#30363d] bg-[#0d1117] p-5">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-black text-white uppercase tracking-wider">Getting started with {active.name}</h2>
          </div>
          <p className="text-[11px] text-slate-400 mb-4">Four quick steps. Each one opens the page you need.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {SETUP_STEPS.filter((step) => canNavigate(step.tab)).map((step, index) => {
              const done = derivedDone(step.id);
              return (
                <button
                  key={step.id}
                  onClick={() => {
                    onNavigate(step.tab);
                    if (!done) onMarkSetupStep(step.id);
                  }}
                  className={`text-left rounded-xl border p-3 transition ${
                    done
                      ? 'border-emerald-800 bg-emerald-950/20'
                      : 'border-[#30363d] bg-[#161b22] hover:border-cyan-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black text-slate-500">STEP {index + 1}</span>
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <div className="text-xs font-bold text-white">{step.title}</div>
                  <div className="text-[10px] text-slate-400 mt-1 leading-relaxed">{step.detail}</div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {canNavigate('pos') && (
              <button onClick={() => onNavigate('pos')} className="px-3 py-2 rounded-lg bg-cyan-700 text-white text-[11px] font-bold flex items-center gap-1.5">
                <ReceiptText className="w-3.5 h-3.5" /> Go to Sales
              </button>
            )}
            {canNavigate('transfer') && (
              <button onClick={() => onNavigate('transfer')} className="px-3 py-2 rounded-lg bg-[#21262d] text-slate-200 text-[11px] font-bold flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Inventory
              </button>
            )}
          </div>
        </section>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#30363d] bg-[#161b22] text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#30363d] p-4">
              <h3 className="font-black text-sm text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" /> Add Business
              </h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[11px] text-slate-400">
                Each business keeps its own inventory, sales, customers, expenses and Sales Journal.
                Staff accounts and hardware settings stay shared.
              </p>
              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400">Business name *</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="e.g. Main Shop"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400">Address</span>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="Business address for receipts"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400">Phone</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="Phone or WhatsApp number"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400">Default theme</span>
                <select
                  value={form.themeId}
                  onChange={(e) => setForm({ ...form, themeId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                >
                  <option value="">Use current default</option>
                  {APP_THEMES.map((theme) => (
                    <option key={theme.id} value={theme.id}>{theme.name}</option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Applied whenever this business is opened.
                </span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-slate-400">Receipt heading</span>
                  <input
                    value={form.receiptHeaderNote}
                    onChange={(e) => setForm({ ...form, receiptHeaderNote: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-slate-400">Receipt footer</span>
                  <input
                    value={form.receiptFooterNote}
                    onChange={(e) => setForm({ ...form, receiptFooterNote: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500"
                  />
                </label>
              </div>
              {error && <div className="text-xs font-bold text-red-400">{error}</div>}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#30363d] bg-[#0d1117] text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  onClick={() => void handleAdd()}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-black"
                >
                  {saving ? 'Saving…' : 'Add Business'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="text-[10px] text-slate-600 text-right">
        Signed in as {currentUser} · {currentUserRole}
      </div>
    </div>
  );
};
