import React from 'react';
import { BookOpen, Printer, FileDown, Calendar, CalendarRange, Info } from 'lucide-react';
import {
  Expenditure,
  LedgerBaseline,
  Product,
  SaleRecord,
  StockMovement,
  UserRole,
} from '../types';
import {
  LedgerMode,
  addDays,
  buildLedgerView,
  formatLedgerPeriod,
  ledgerCsvRows,
  toISODate,
} from '../utils/ledger';
import { ensureLedgerBaseline } from '../utils/stockMovements';
import {
  pickExportSavePath,
  recordAuditLog,
  writeBinaryFile,
} from '../utils/storage';
import { formatMoney } from '../utils/currency';
import { useCurrency } from '../hooks/useCurrency';
import { useToast } from './Toast';
import { LedgerPaper } from './LedgerPaper';
import { LedgerModal } from './LedgerModal';

interface LedgerReportProps {
  sales: SaleRecord[];
  expenditures: Expenditure[];
  products: Product[];
  stockMovements: StockMovement[];
  baseline: LedgerBaseline | null;
  currentUser: string;
  currentUserRole: UserRole;
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const monthRange = (month: number, year: number) => ({
  from: `${year}-${String(month + 1).padStart(2, '0')}-01`,
  to: toISODate(new Date(year, month + 1, 0)),
});

const weekRange = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  const mondayOffset = (d.getDay() + 6) % 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { from: toISODate(monday), to: toISODate(sunday) };
};

const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;

type QuickFilterId = 'today' | 'yesterday' | 'last7' | 'thisMonth' | 'custom';

export const LedgerReport: React.FC<LedgerReportProps> = ({
  sales,
  expenditures,
  products,
  stockMovements,
  baseline,
  currentUser,
  currentUserRole,
}) => {
  const { showToast } = useToast();
  const currency = useCurrency();
  const today = React.useMemo(() => toISODate(new Date()), []);

  const [mode, setMode] = React.useState<LedgerMode>('daily');
  const [selectedDate, setSelectedDate] = React.useState<string>(today);
  const [selectedMonth, setSelectedMonth] = React.useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = React.useState<number>(new Date().getFullYear());
  const [fromDate, setFromDate] = React.useState<string>(() => addDays(today, -30));
  const [toDate, setToDate] = React.useState<string>(today);
  const [isPrintOpen, setIsPrintOpen] = React.useState(false);

  const bookBaseline = React.useMemo(
    () => baseline || ensureLedgerBaseline(products),
    [baseline, products]
  );

  const range = React.useMemo(() => {
    if (mode === 'daily') return { from: selectedDate, to: selectedDate };
    if (mode === 'weekly') return weekRange(selectedDate);
    if (mode === 'monthly') return monthRange(selectedMonth, selectedYear);
    return { from: fromDate, to: toDate };
  }, [mode, selectedDate, selectedMonth, selectedYear, fromDate, toDate]);

  const periodLabel = React.useMemo(
    () => formatLedgerPeriod(mode, range.from, range.to),
    [mode, range]
  );

  const view = React.useMemo(
    () =>
      buildLedgerView({
        mode,
        from: range.from,
        to: range.to,
        baseline: bookBaseline,
        sales,
        movements: stockMovements,
        expenses: expenditures,
        today,
      }),
    [mode, range, bookBaseline, sales, stockMovements, expenditures, today]
  );

  const yesterday = React.useMemo(() => addDays(today, -1), [today]);
  const last7From = React.useMemo(() => addDays(today, -6), [today]);
  const activeQuick: QuickFilterId =
    mode === 'daily' && selectedDate === today
      ? 'today'
      : mode === 'daily' && selectedDate === yesterday
        ? 'yesterday'
        : mode === 'interval' && fromDate === last7From && toDate === today
          ? 'last7'
          : mode === 'monthly' &&
              selectedYear === Number(today.slice(0, 4)) &&
              selectedMonth === Number(today.slice(5, 7)) - 1
            ? 'thisMonth'
            : 'custom';

  const quickFilters: Array<{ id: QuickFilterId; label: string; apply: () => void }> = [
    {
      id: 'today',
      label: 'Today',
      apply: () => {
        setMode('daily');
        setSelectedDate(today);
      },
    },
    {
      id: 'yesterday',
      label: 'Yesterday',
      apply: () => {
        setMode('daily');
        setSelectedDate(yesterday);
      },
    },
    {
      id: 'last7',
      label: 'Last 7 Days',
      apply: () => {
        setFromDate(last7From);
        setToDate(today);
        setMode('interval');
      },
    },
    {
      id: 'thisMonth',
      label: 'This Month',
      apply: () => {
        setSelectedYear(Number(today.slice(0, 4)));
        setSelectedMonth(Number(today.slice(5, 7)) - 1);
        setMode('monthly');
      },
    },
    {
      id: 'custom',
      label: 'Custom',
      apply: () => setMode('interval'),
    },
  ];

  const handleExportCsv = async () => {
    const rows = ledgerCsvRows(view);
    const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const fileName = `Sales_Journal_${mode}_${view.from}_to_${view.to}.csv`;
    try {
      const path = await pickExportSavePath(fileName, 'csv', 'Save Sales Journal CSV');
      if (!path) return;
      await writeBinaryFile(path, new TextEncoder().encode(csv));
      recordAuditLog(
        currentUser,
        currentUserRole,
        'Exported Sales Journal',
        `Exported ${periodLabel} as CSV (closing balance ${formatMoney(view.closing, currency.code)}).`
      );
      showToast('Sales Journal CSV saved.', 'success');
    } catch (e) {
      console.error('Sales Journal CSV export failed', e);
      showToast('Failed to save sales journal CSV.', 'error');
    }
  };

  const handlePrint = () => {
    recordAuditLog(
      currentUser,
      currentUserRole,
      'Printed Sales Journal',
      `Opened A4 sales journal preview for ${periodLabel} (closing balance ${formatMoney(view.closing, currency.code)}).`
    );
    setIsPrintOpen(true);
  };

  const presetBtn =
    'px-2.5 py-1.5 rounded-lg bg-[#0d1117] border border-[#30363d] text-[10px] font-bold text-slate-300 hover:bg-[#21262d] hover:text-cyan-300 transition';
  const money = (n: number) => formatMoney(n, currency.code);

  return (
    <div className="p-4 md:p-6 bg-[#0c0e12] min-h-[calc(100vh-140px)] space-y-6 font-sans text-[#e2e8f0]">
      {/* Header & period selector — same shape as Financial Record */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 bg-[#161b22] p-5 rounded-2xl border border-[#30363d] shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-cyan-400" />
            Sales Journal — Stock &amp; Sales Account
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Traditional double-entry notebook. {periodLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0d1117] p-1 rounded-xl border border-[#30363d]">
            {([
              ['daily', 'Daily', Calendar],
              ['weekly', 'Weekly', Calendar],
              ['monthly', 'Monthly', Calendar],
              ['interval', 'Date Interval', CalendarRange],
            ] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                onClick={() => setMode(value)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition ${
                  mode === value ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 inline-block mr-1" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Date controls */}
      <div className="bg-[#161b22] p-4 rounded-2xl border border-[#30363d] shadow-sm flex flex-wrap items-center gap-4">
        <div className="w-full flex flex-wrap items-center gap-2 pb-3 border-b border-[#30363d]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Quick filters
          </span>
          {quickFilters.map((filter) => (
            <button
              key={filter.id}
              onClick={filter.apply}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition ${
                activeQuick === filter.id
                  ? 'bg-cyan-600/15 border-cyan-500 text-cyan-300'
                  : 'bg-[#0d1117] border-[#30363d] text-slate-300 hover:text-white'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        {mode === 'daily' && (
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Calendar className="w-4 h-4 text-slate-500" /> Date
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none"
            />
          </label>
        )}
        {mode === 'weekly' && (
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Calendar className="w-4 h-4 text-slate-500" /> Week containing
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none"
            />
            <span className="text-cyan-400">{range.from} → {range.to}</span>
          </label>
        )}
        {mode === 'monthly' && (
          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none"
            >
              {months.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none"
            >
              {[today.slice(0, 4), String(Number(today.slice(0, 4)) - 1), String(Number(today.slice(0, 4)) - 2)].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        )}
        {mode === 'interval' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase">From</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none" />
            <span className="text-slate-500 font-black">→</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase">To</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
              className="bg-[#0d1117] text-white text-xs font-bold px-2 py-1.5 rounded-lg border border-[#30363d] outline-none" />
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => void handleExportCsv()} className={presetBtn}>
            <FileDown className="w-3.5 h-3.5 inline-block mr-1" /> CSV
          </button>
          <button
            onClick={handlePrint}
            className="py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 border border-cyan-500"
          >
            <Printer className="w-4 h-4" /> Print Journal
          </button>
        </div>
      </div>

      {view.effectiveFrom !== view.from && (
        <div className="flex items-center gap-2 text-[11px] text-amber-300 bg-[#161b22] border border-amber-700/50 rounded-xl px-4 py-3">
          <Info className="w-4 h-4" />
          Books opened on {view.bookOpenedDate}. Earlier dates are shown from that day forward.
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Opening Stock', view.opening, 'text-cyan-400'],
          ['Added Stock', view.restockTotal, 'text-emerald-400'],
          ['Total Sales', view.salesTotal, 'text-amber-400'],
          ['Balance c/d', view.closing, view.closing >= 0 ? 'text-cyan-400' : 'text-red-400'],
        ].map(([label, amount, cls]) => (
          <div key={String(label)} className="bg-[#161b22] p-4 rounded-2xl border border-[#30363d] shadow-sm">
            <span className="text-xs font-bold text-slate-400 uppercase block">{label}</span>
            <div className={`text-2xl font-black mt-1 ${cls}`}>{money(Number(amount))}</div>
          </div>
        ))}
      </div>

      {/* On-screen four-column sales journal paper */}
      <div className="bg-[#161b22] rounded-2xl border border-[#30363d] shadow-lg p-6 md:p-8 max-w-4xl mx-auto overflow-x-auto">
        <LedgerPaper view={view} periodLabel={periodLabel} currency={currency.code} />
      </div>

      <LedgerModal
        view={view}
        periodLabel={periodLabel}
        currency={currency.code}
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
      />
    </div>
  );
};
