import React from 'react';
import { FileText, Printer, TrendingUp, DollarSign, ShoppingBag, Search, Lock, Eye } from 'lucide-react';
import { SaleRecord, UserRole, User, isCountedSale } from '../types';
import { formatNaira, recordAuditLog, todayLocal } from '../utils/storage';
import { useCurrency } from '../hooks/useCurrency';
import { formatMoney } from '../utils/currency';
import { formatSaleRate, isLegacySale } from '../utils/pricing';
import { buildSaleDisplay } from '../utils/saleLines';
import { saleFinancials } from '../utils/discounts';
import { can } from '../utils/permissions';
import { useToast } from './Toast';
import { SaleDetailModal } from './SaleDetailModal';

interface SalesRecordsProps {
  sales: SaleRecord[];
  currentUser: string;
  currentUserRole: UserRole;
  currentUserCapabilities: User['capabilities'];
  onReprintReceipt: (sale: SaleRecord) => void;
}

export const SalesRecords: React.FC<SalesRecordsProps> = ({
  sales,
  currentUser,
  currentUserRole,
  currentUserCapabilities,
  onReprintReceipt,
}) => {
  const { showToast } = useToast();
  const { symbol: curSym } = useCurrency();

  const [filterMode, setFilterMode] = React.useState<'today' | 'date' | 'range' | 'all'>('all');
  const [singleDate, setSingleDate] = React.useState<string>(todayLocal());
  const [fromDate, setFromDate] = React.useState<string>(todayLocal());
  const [toDate, setToDate] = React.useState<string>(todayLocal());
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedSale, setSelectedSale] = React.useState<SaleRecord | null>(null);
  const [page, setPage] = React.useState(1);
  const SALES_PAGE_SIZE = 100;

  const todayStr = todayLocal();

  // A cashier (or any non-admin) may only see the sales they attended to.
  // Admins and users with the admin capability can see every transaction.
  const isViewerAdmin = can({ capabilities: currentUserCapabilities }, 'admin');

  const filteredSales = React.useMemo(() => {
    return sales.filter((sale) => {
      if (!isViewerAdmin && sale.cashier !== currentUser) return false;

      if (filterMode === 'today' && sale.date !== todayStr) return false;
      if (filterMode === 'date' && sale.date !== singleDate) return false;
      if (filterMode === 'range') {
        if (sale.date < fromDate || sale.date > toDate) return false;
      }

      if (searchQuery.trim()) {
        let q = searchQuery.toLowerCase();
        let matchReceipt = sale.receiptNo.toLowerCase().includes(q);
        let matchCustomer = sale.customerName?.toLowerCase().includes(q);
        let matchItem = sale.items.some((i) => i.product.name.toLowerCase().includes(q));
        return matchReceipt || matchCustomer || matchItem;
      }

      return true;
    });
  }, [sales, isViewerAdmin, currentUser, filterMode, todayStr, singleDate, fromDate, toDate, searchQuery]);

  // Crossed-off evidence receipts remain visible in the table, but their
  // value belongs to the final settlement receipt. Only count live sales.
  const countedSales = React.useMemo(
    () => filteredSales.filter(isCountedSale),
    [filteredSales]
  );

  const totalRevenue = React.useMemo(() => {
    return countedSales.reduce((sum, s) => sum + s.totalAmount, 0);
  }, [countedSales]);

  // 100 rows per page: the whole history stays searchable, but the DOM never
  // renders thousands of receipt rows at once (the white-screen/stall cause).
  const totalPages = Math.max(1, Math.ceil(filteredSales.length / SALES_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSales = React.useMemo(
    () => filteredSales.slice((safePage - 1) * SALES_PAGE_SIZE, safePage * SALES_PAGE_SIZE),
    [filteredSales, safePage]
  );

  React.useEffect(() => {
    setPage(1);
  }, [filterMode, singleDate, fromDate, toDate, searchQuery]);

  const totalAdvancePaid = React.useMemo(() => {
    return countedSales.reduce((sum, s) => sum + s.advancePayment, 0);
  }, [countedSales]);

  const totalOutstanding = React.useMemo(() => {
    return countedSales.reduce((sum, s) => sum + s.balanceDue, 0);
  }, [countedSales]);

  const canAccessSale = (sale: SaleRecord): boolean =>
    isViewerAdmin || sale.cashier === currentUser;

  const handlePrintAction = (sale: SaleRecord) => {
    if (!canAccessSale(sale)) {
      showToast('This receipt belongs to another staff member. Only the cashier who served them (or the Admin) can reprint it.', 'error');
      return;
    }
    recordAuditLog(
      currentUser,
      currentUserRole,
      'Reprinted Thermal Receipt',
      `Reprinted receipt ${sale.receiptNo} for customer ${sale.customerName || 'General Customer'} (Total: ${formatNaira(sale.totalAmount)}).`
    );
    onReprintReceipt(sale);
    showToast(`Thermal receipt ${sale.receiptNo} opened for printing.`, 'info');
  };

  const handlePreviewSale = (sale: SaleRecord) => {
    if (!canAccessSale(sale)) {
      showToast('This receipt belongs to another staff member.', 'error');
      return;
    }
    recordAuditLog(
      currentUser,
      currentUserRole,
      'Previewed Sale Record',
      `Previewed receipt ${sale.receiptNo} (${sale.items.length} items, ${formatNaira(sale.totalAmount)}).`
    );
    setSelectedSale(sale);
  };

  return (
    <div className="p-4 md:p-6 bg-[#0c0e12] min-h-[calc(100vh-140px)] space-y-6 text-[#e2e8f0] font-sans">
      {/* Header & KPI Summary */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#161b22] p-5 rounded-2xl border border-[#30363d] shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            Sales Report & Daily Transaction Logs
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time track daily revenue, transaction receipts, pricing breakdown, and customer advances.
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-[#0d1117] p-1.5 rounded-xl border border-[#30363d]">
          <label className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition text-slate-200">
            <input
              type="radio"
              name="saleFilter"
              checked={filterMode === 'today'}
              onChange={() => setFilterMode('today')}
              className="accent-cyan-400"
            />
            Today
          </label>

          <label className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition text-slate-200">
            <input
              type="radio"
              name="saleFilter"
              checked={filterMode === 'date'}
              onChange={() => setFilterMode('date')}
              className="accent-cyan-400"
            />
            Select Date
          </label>

          <label className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition text-slate-200">
            <input
              type="radio"
              name="saleFilter"
              checked={filterMode === 'range'}
              onChange={() => setFilterMode('range')}
              className="accent-cyan-400"
            />
            Date Range
          </label>

          <label className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition text-slate-200">
            <input
              type="radio"
              name="saleFilter"
              checked={filterMode === 'all'}
              onChange={() => setFilterMode('all')}
              className="accent-cyan-400"
            />
            All History
          </label>
        </div>
      </div>

      {/* Date Pickers if selected */}
      {filterMode === 'date' && (
        <div className="flex items-center gap-3 bg-[#161b22] p-3 rounded-xl border border-[#30363d]">
          <span className="text-xs font-bold text-slate-300">Choose Date:</span>
          <input
            type="date"
            value={singleDate}
            onChange={(e) => setSingleDate(e.target.value)}
            className="rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-500"
          />
        </div>
      )}

      {filterMode === 'range' && (
        <div className="flex items-center gap-3 bg-[#161b22] p-3 rounded-xl border border-[#30363d]">
          <span className="text-xs font-bold text-slate-300">From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-500"
          />
          <span className="text-xs font-bold text-slate-300">To:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-500"
          />
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#161b22] p-4 rounded-xl border border-[#30363d] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Total Sales Revenue</span>
            <div className="p-2 bg-cyan-950/60 text-cyan-400 border border-cyan-800/40 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-cyan-400 mt-2">
            {formatNaira(totalRevenue)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Filtered sales total</span>
        </div>

        <div className="bg-[#161b22] p-4 rounded-xl border border-[#30363d] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Total Cash / POS Collected</span>
            <div className="p-2 bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-2">
            {formatNaira(totalAdvancePaid)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Instant liquidity received</span>
        </div>

        <div className="bg-[#161b22] p-4 rounded-xl border border-[#30363d] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Total Transactions</span>
            <div className="p-2 bg-orange-950/60 text-orange-400 border border-orange-800/40 rounded-lg">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {countedSales.length} {countedSales.length === 1 ? 'Receipt' : 'Receipts'}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Sales counted in totals</span>
        </div>

        <div className="bg-[#161b22] p-4 rounded-xl border border-[#30363d] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase">Credit / Unpaid Due</span>
            <div className="p-2 bg-red-950/60 text-red-400 border border-red-800/40 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-red-400 mt-2">
            {formatNaira(totalOutstanding)}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Customer balance due</span>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-[#161b22] rounded-2xl border border-[#30363d] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#30363d] flex flex-col sm:flex-row items-center justify-between gap-3">
          <h3 className="font-bold text-sm text-white uppercase tracking-wider">
            Sales Report Breakdown
          </h3>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search receipt, item, customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#30363d] bg-[#0d1117] text-xs font-medium text-white focus:border-cyan-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#0d1117] text-slate-400 font-bold uppercase text-[10px] tracking-wide border-b border-[#30363d]">
                <th className="py-3 px-4">Receipt No & Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Product Breakdown</th>
                <th className="py-3 px-4 text-center">Qty</th>
                <th className="py-3 px-4 text-right">Rate ({curSym})</th>
                <th className="py-3 px-4 text-right">Total Amount ({curSym})</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363d]">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No sales records found matching selected filter.
                  </td>
                </tr>
              ) : (
                pagedSales.map((sale) => {
                  const display = buildSaleDisplay(sale.items, { code: sale.currency });
                  const fin = saleFinancials(sale);
                  return (
                  <tr
                    key={sale.id}
                    onClick={() => handlePreviewSale(sale)}
                    className={`transition font-medium text-slate-200 cursor-pointer ${canAccessSale(sale) ? 'hover:bg-[#21262d]' : 'opacity-60'}`}
                    title="Click to preview full sale details"
                  >
                    <td className="py-3 px-4 font-bold">
                      <span className={`block ${(sale as any).supersededBy ? 'text-slate-500 line-through' : 'text-cyan-400'}`}>{sale.receiptNo}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{sale.date} {sale.time}</span>
                      {(sale as any).supersededBy && (
                        <span className="mt-1 inline-flex w-fit items-center rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-emerald-300">
                          Settled — see {(sale as any).supersededBy}
                        </span>
                      )}
                      {(sale as any).isSettlementCopy && (
                        <span className="mt-1 inline-flex w-fit items-center rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-cyan-300">
                          Paid in full
                        </span>
                      )}
                      {sale.clockOverride && (
                        <span className="mt-1 inline-flex w-fit items-center rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-300">
                          Clock flag
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-white">{sale.customerName || 'General Customer'}</span>
                      <span className="block text-[10px] text-slate-400">{sale.paymentMethod}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        {display.lines.map((line, idx) => (
                          <div key={line.key} className="text-[11px] max-w-xs">
                            {display.hasGroups && idx === display.pieceStartIndex && (
                              <div className="mt-1 mb-0.5 border-t border-dashed border-slate-600 pt-1 text-[9px] font-black uppercase tracking-wider text-amber-300">Loose pieces</div>
                            )}
                            <span className="block truncate text-slate-300">{line.name}</span>
                            <span className={`block text-[9px] font-bold ${line.kind === 'box' ? 'text-cyan-300' : line.kind === 'piece' ? 'text-amber-300' : 'text-slate-400'}`}>
                              {line.detail}
                            </span>
                            {line.noteLines.map((note, ni) => (
                              <span key={ni} className="block text-[8px] font-medium leading-tight text-slate-500">{note}</span>
                            ))}
                            {line.discountNoteLines.map((note, ni) => (
                              <span key={ni} className="block text-[9px] font-bold leading-tight text-amber-400">{note}</span>
                            ))}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-white">
                      <span className="block text-[11px]">{display.unitSummary}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      <div className="flex flex-col items-end gap-0.5">
                        {display.lines.map((line) => {
                          const legacy = isLegacySale(sale.date) && line.kind === 'plain';
                          return (
                            <span key={line.key} className="text-[11px] whitespace-nowrap" title={legacy ? `Sold ${formatMoney(line.rate, sale.currency)}` : `${line.qtyLabel} at ${formatMoney(line.rate, sale.currency)} per ${line.unit}`}>
                              {legacy ? formatSaleRate(line.rate, line.rate, sale.date, sale.currency) : formatMoney(line.rate, sale.currency)}
                              {line.kind !== 'plain' && <span className="block text-[9px] text-slate-500">per {line.unit}</span>}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-black text-cyan-400 text-sm">
                      {formatMoney(sale.totalAmount, sale.currency)}
                      {fin.hasAnyDiscount && (
                        <span className="block text-[9px] font-bold text-amber-400">
                          − {formatMoney(fin.totalDiscount, sale.currency)} discount
                          {fin.billCouponCode ? ` · ${fin.billCouponCode}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handlePreviewSale(sale)}
                          className={`inline-flex items-center gap-1 py-1 px-2 rounded-md font-bold transition ${canAccessSale(sale) ? 'bg-[#21262d] border border-[#30363d] text-slate-300 hover:bg-[#2d333d] hover:text-white' : 'bg-[#21262d] border border-[#30363d] text-slate-500 cursor-not-allowed'}`}
                          title="Preview details"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </button>
                        {canAccessSale(sale) ? (
                          <button
                            onClick={() => handlePrintAction(sale)}
                            className="inline-flex items-center gap-1 py-1 px-2.5 rounded-md bg-cyan-950 border border-cyan-800/50 text-cyan-400 font-bold hover:bg-cyan-900/60 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print
                          </button>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-md bg-[#21262d] border border-[#30363d] text-slate-500 font-bold cursor-not-allowed"
                            title="This sale was served by another staff member."
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Locked
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-[#0d1117] px-4 py-2.5 border-t border-[#30363d] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-400">
            {filteredSales.length === 0
              ? 'No matching records'
              : `Showing ${(safePage - 1) * SALES_PAGE_SIZE + 1}–${Math.min(safePage * SALES_PAGE_SIZE, filteredSales.length)} of ${filteredSales.length} receipts`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="px-2.5 py-1 rounded-md border border-[#30363d] bg-[#21262d] text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-[11px] font-bold text-slate-300">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="px-2.5 py-1 rounded-md border border-[#30363d] bg-[#21262d] text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>

        <div className="bg-[#0d1117] p-4 border-t border-[#30363d] flex items-center justify-between">
          <span className="text-xs font-bold text-slate-400">
            Report Summary (Senior Citizen Storebox Records Engine) — Click any row to preview full details
          </span>
          <div className="text-lg font-black text-white">
            Total: <span className="text-cyan-400">{formatNaira(totalRevenue)}</span>
          </div>
        </div>
      </div>

      <SaleDetailModal sale={selectedSale} isOpen={!!selectedSale} onClose={() => setSelectedSale(null)} onReprint={handlePrintAction} />
    </div>
  );
};
