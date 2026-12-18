/**
 * v2.1.2 — Reports Ledger calculations.
 *
 * Pure, side-effect free. The ledger is a traditional stock account book:
 *   Debit  = opening stock value + each inventory addition
 *   Credit = sales by Cash / POS-Card / Transfer / Credit + closing balance
 *   Value of Stock - Total Sales = Balance c/d, carried to the next 24 hours
 *
 * Sales are credited at their NET total (after discounts). Split payments are
 * divided by the cash/transfer amounts the cashier entered. Sales older than
 * the baseline creation timestamp stay in the previous books.
 */
import { Expenditure, LedgerBaseline, Product, SaleRecord, StockMovement } from '../types';
import { isCountedSale, isPackProduct } from '../types';
import {
  effectivePieceRetailPrice,
  pieceRetailPrice,
  productStockValue,
  roundMoney,
  stockAdditionValue,
  stockValueAtRetail,
  unitRetailPrice,
} from './stockValuation';

// Existing callers import these from the ledger module; keep that surface.
export {
  effectivePieceRetailPrice,
  pieceRetailPrice,
  productStockValue,
  roundMoney,
  stockAdditionValue,
  stockValueAtRetail,
  unitRetailPrice,
};

export const toISODate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parseISODate = (iso: string): Date => new Date(`${iso}T00:00:00`);

export const addDays = (iso: string, days: number): string => {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Human label shown in the Ledger header and on the A4 sheet. */
export function formatLedgerPeriod(mode: LedgerMode, from: string, to: string): string {
  if (mode === 'daily') {
    const d = parseISODate(from);
    return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  if (mode === 'monthly') {
    const d = parseISODate(from);
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }
  if (mode === 'weekly') return `Week of ${from} to ${to}`;
  return `${from} to ${to}`;
}

/** Positive stock delta between two product snapshots, or null if none. */
export function diffStockAddition(
  before: Product,
  after: Product
): { cartonsAdded: number; loosePiecesAdded: number; value: number } | null {
  const cartonsDelta = Number(after.stockQty || 0) - Number(before.stockQty || 0);
  const looseDelta =
    Number(after.loosePieces || 0) - Number(before.loosePieces || 0);
  const cartonsAdded = Math.max(0, cartonsDelta);
  const loosePiecesAdded = Math.max(0, looseDelta);
  if (cartonsAdded <= 0 && loosePiecesAdded <= 0) return null;
  return {
    cartonsAdded,
    loosePiecesAdded,
    value: stockAdditionValue(after, cartonsAdded, loosePiecesAdded),
  };
}

/** Full initial stock of a newly created product, or null if empty. */
export function newProductStock(
  product: Product
): { cartonsAdded: number; loosePiecesAdded: number; value: number } | null {
  const cartonsAdded = Math.max(0, Number(product.stockQty || 0));
  const loosePiecesAdded = isPackProduct(product)
    ? Math.max(0, Number(product.loosePieces || 0))
    : 0;
  if (cartonsAdded <= 0 && loosePiecesAdded <= 0) return null;
  return {
    cartonsAdded,
    loosePiecesAdded,
    value: stockAdditionValue(product, cartonsAdded, loosePiecesAdded),
  };
}

// ============================================================
// SALES — payment split
// ============================================================

export interface SaleSplit {
  cash: number;
  posCard: number;
  transfer: number;
  credit: number;
  total: number;
}

export const PAYMENT_LABELS: ReadonlyArray<{ key: keyof Omit<SaleSplit, 'total'>; label: string }> = [
  { key: 'cash', label: 'Sales by Cash' },
  { key: 'posCard', label: 'Sales by POS/Card' },
  { key: 'transfer', label: 'Sales by Transfer' },
  { key: 'credit', label: 'Sales by Credit' },
];

export const emptySplit = (): SaleSplit => ({
  cash: 0,
  posCard: 0,
  transfer: 0,
  credit: 0,
  total: 0,
});

/** Split one NET sale across the four credit columns. */
export function classifySalePayments(sale: SaleRecord): SaleSplit {
  const net = roundMoney(Math.max(0, Number(sale.totalAmount || 0)));
  const method = String(sale.paymentMethod || '');
  const out = emptySplit();

  const isCredit =
    method === 'Store Credit / Account' ||
    sale.paymentMode === 'credit' ||
    (Number(sale.advancePayment || 0) <= 0 && Number(sale.balanceDue || 0) > 0);

  if (isCredit) {
    out.credit = net;
  } else if (method === 'Cash + Transfer' || method === 'Split Payment') {
    const enteredCash = Math.max(0, Number(sale.cashAmount || 0));
    const enteredTransfer = Math.max(0, Number(sale.transferAmount || 0));
    const enteredTotal = enteredCash + enteredTransfer;
    if (enteredTotal > 0) {
      // Scale to the authoritative net total so over/under-payment still ties.
      const cash = roundMoney((enteredCash / enteredTotal) * net);
      out.cash = cash;
      out.transfer = roundMoney(net - cash);
    } else {
      out.cash = net;
    }
  } else if (method === 'POS/Card' || method === 'POS Transfer') {
    out.posCard = net;
  } else if (method === 'Transfer') {
    out.transfer = net;
  } else {
    // 'Cash', unknown legacy values and missing methods default to Cash.
    out.cash = net;
  }
  out.total = roundMoney(out.cash + out.posCard + out.transfer + out.credit);
  return out;
}

export function sumSplits(sales: SaleRecord[]): SaleSplit {
  const out = emptySplit();
  for (const sale of sales) {
    const s = classifySalePayments(sale);
    out.cash += s.cash;
    out.posCard += s.posCard;
    out.transfer += s.transfer;
    out.credit += s.credit;
  }
  out.cash = roundMoney(out.cash);
  out.posCard = roundMoney(out.posCard);
  out.transfer = roundMoney(out.transfer);
  out.credit = roundMoney(out.credit);
  out.total = roundMoney(out.cash + out.posCard + out.transfer + out.credit);
  return out;
}

// ============================================================
// DAY CHAIN — balance carried into the next 24 hours
// ============================================================

export interface LedgerDay {
  date: string;
  opening: number;
  restocks: StockMovement[];
  sales: SaleRecord[];
  restockTotal: number;
  salesTotal: number;
  split: SaleSplit;
  closing: number;
  firstSaleTimestamp: number;
}

export interface BuildChainArgs {
  baseline: LedgerBaseline;
  sales: SaleRecord[];
  movements: StockMovement[];
  /** Last day to compute (inclusive). */
  endDate: string;
}

const saleTimestamp = (s: SaleRecord): number => {
  const ts = Number(s.timestamp || 0);
  if (ts > 0) return ts;
  const parsed = Date.parse(`${s.date}T${s.time || '00:00:00'}`);
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Sales recorded before the books opened belong to the old books. */
export const isLedgerSale = (sale: SaleRecord, baseline: LedgerBaseline): boolean => {
  // v2.3.1 — a crossed-off credit receipt stays for evidence but must not be
  // counted again. Its settlement replacement carries the same sale value.
  if (!isCountedSale(sale)) return false;
  return saleTimestamp(sale) >= baseline.createdAt;
};

/**
 * Build one day block per calendar day from baseline.date to endDate.
 * Days with no activity still carry the previous balance forward.
 */
export function buildDayChain({ baseline, sales, movements, endDate }: BuildChainArgs): LedgerDay[] {
  const start = parseISODate(baseline.date);
  const end = parseISODate(endDate);
  const span = Math.min(3650, Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000)));

  const ledgerSales = (sales || []).filter((s) => isLedgerSale(s, baseline));
  const ledgerMoves = (movements || []).filter((m) => Number(m.timestamp || 0) >= baseline.createdAt);
  const byDate = new Map<string, { sales: SaleRecord[]; moves: StockMovement[] }>();
  const bucket = (date: string) => {
    let b = byDate.get(date);
    if (!b) {
      b = { sales: [], moves: [] };
      byDate.set(date, b);
    }
    return b;
  };
  ledgerSales.forEach((s) => bucket(s.date).sales.push(s));
  ledgerMoves.forEach((m) => bucket(m.date).moves.push(m));

  const days: LedgerDay[] = [];
  let carried = roundMoney(baseline.value);
  for (let i = 0; i <= span; i++) {
    const date = addDays(baseline.date, i);
    const b = byDate.get(date) || { sales: [], moves: [] };
    const restocks = [...b.moves].sort((a, z) => a.timestamp - z.timestamp);
    const salesForDay = [...b.sales].sort((a, z) => saleTimestamp(a) - saleTimestamp(z));
    const restockTotal = roundMoney(restocks.reduce((s, m) => s + Number(m.value || 0), 0));
    const split = sumSplits(salesForDay);
    const salesTotal = split.total;
    const closing = roundMoney(carried + restockTotal - salesTotal);
    const firstSaleTimestamp = salesForDay.length ? saleTimestamp(salesForDay[0]) : Number.POSITIVE_INFINITY;
    days.push({
      date,
      opening: roundMoney(carried),
      restocks,
      sales: salesForDay,
      restockTotal,
      salesTotal,
      split,
      closing,
      firstSaleTimestamp,
    });
    carried = closing;
  }
  return days;
}

// ============================================================
// VIEW — traditional four-column notebook rows
// ============================================================

export type LedgerRowKind =
  | 'opening'
  | 'restock'
  | 'sale'
  | 'expense'
  | 'close'
  | 'total'
  | 'brought-down';

export interface LedgerRow {
  date: string;
  item: string;
  debit: number;
  credit: number;
  kind: LedgerRowKind;
  note?: string;
}

export type LedgerMode = 'daily' | 'weekly' | 'monthly' | 'interval';

export interface LedgerView {
  mode: LedgerMode;
  from: string;
  to: string;
  effectiveFrom: string;
  bookOpenedDate: string;
  rows: LedgerRow[];
  debitTotal: number;
  creditTotal: number;
  opening: number;
  restockTotal: number;
  salesTotal: number;
  expenseTotal: number;
  split: SaleSplit;
  closing: number;
  broughtDownDate: string;
  hasEvents: boolean;
  daysCovered: number;
}

export interface BuildLedgerViewArgs {
  mode: LedgerMode;
  from: string;
  to: string;
  baseline: LedgerBaseline;
  sales: SaleRecord[];
  movements: StockMovement[];
  expenses?: Expenditure[];
  today: string;
}

const restockLabel = (m: StockMovement): string => {
  const qty: string[] = [];
  if (m.cartonsAdded > 0) qty.push(`${m.cartonsAdded} ${m.unit || 'unit(s)'}`);
  if (m.loosePiecesAdded > 0) qty.push(`${m.loosePiecesAdded} loose pcs`);
  return `Added Stock — ${m.productName}${qty.length ? ` (${qty.join(' + ')})` : ''}`;
};

const restockRow = (m: StockMovement): LedgerRow => ({
  date: m.date,
  item: restockLabel(m),
  debit: roundMoney(m.value),
  credit: 0,
  kind: 'restock',
  note: m.movementType === 'NEW_PRODUCT' ? 'New product opening stock' : undefined,
});

const saleRows = (split: SaleSplit, date: string): LedgerRow[] =>
  PAYMENT_LABELS.filter((p) => split[p.key] > 0).map((p) => ({
    date,
    item: p.label,
    debit: 0,
    credit: roundMoney(split[p.key]),
    kind: 'sale' as const,
  }));

const expenseRows = (expenses: Expenditure[]): LedgerRow[] =>
  expenses.map((e) => ({
    date: e.date,
    item: `Day Book Expense — ${e.description}`,
    debit: 0,
    credit: roundMoney(Math.max(0, Number(e.amount) || 0)),
    kind: 'expense' as const,
  }));

/**
 * Balance c/d closes the book; Balance b/d opens the next 24 hours.
 * A negative balance is shown on the opposite side so both columns still
 * add up to the same total.
 */
const closingRows = (closing: number, date: string, nextDate: string): LedgerRow[] => {
  const magnitude = roundMoney(Math.abs(closing));
  const isDebitBalance = closing >= 0;
  return [
    {
      date,
      item: 'Balance c/d (Closing Balance)',
      debit: isDebitBalance ? 0 : magnitude,
      credit: isDebitBalance ? magnitude : 0,
      kind: 'close',
      note: isDebitBalance ? undefined : 'Overdrawn — sales exceeded stock value',
    },
    {
      date,
      item: 'TOTAL',
      debit: 0,
      credit: 0,
      kind: 'total',
    },
    {
      date: nextDate,
      item: 'Balance b/d (Brought Down)',
      debit: isDebitBalance ? magnitude : 0,
      credit: isDebitBalance ? 0 : magnitude,
      kind: 'brought-down',
      note: 'Opens the next 24 hours',
    },
  ];
};

export function buildLedgerView({
  mode,
  from,
  to,
  baseline,
  sales,
  movements,
  expenses = [],
  today,
}: BuildLedgerViewArgs): LedgerView {
  const safeFrom = from <= to ? from : to;
  const safeTo = from <= to ? to : from;
  const effectiveFrom = safeFrom < baseline.date ? baseline.date : safeFrom;
  const lastDay = safeTo > today ? today : safeTo;

  const chain = buildDayChain({ baseline, sales, movements, endDate: lastDay });
  const inRange = chain.filter((d) => d.date >= effectiveFrom && d.date <= lastDay);
  const effectiveDays = inRange.length ? inRange : chain.slice(-1);
  const first = effectiveDays[0];
  const last = effectiveDays[effectiveDays.length - 1];
  const broughtDownDate = addDays(last.date, 1);

  const opening = first.opening;
  const restockTotal = roundMoney(effectiveDays.reduce((s, d) => s + d.restockTotal, 0));
  const split = emptySplit();
  for (const d of effectiveDays) {
    split.cash += d.split.cash;
    split.posCard += d.split.posCard;
    split.transfer += d.split.transfer;
    split.credit += d.split.credit;
  }
  split.cash = roundMoney(split.cash);
  split.posCard = roundMoney(split.posCard);
  split.transfer = roundMoney(split.transfer);
  split.credit = roundMoney(split.credit);
  split.total = roundMoney(split.cash + split.posCard + split.transfer + split.credit);
  const inRangeExpenses = expenses.filter((e) => e.date >= effectiveFrom && e.date <= lastDay);
  const expenseTotal = roundMoney(inRangeExpenses.reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0));
  const closing = roundMoney(opening + restockTotal - split.total - expenseTotal);
  const hasEvents = effectiveDays.some((d) => d.restocks.length > 0 || d.sales.length > 0) || inRangeExpenses.length > 0;

  let eventRows: LedgerRow[];
  if (mode === 'daily') {
    // Chronological: restocks made BEFORE the first sale sit directly under
    // the opening stock; restocks made AFTER a sale follow that day's sales.
    const early = first.restocks.filter((m) => m.timestamp < first.firstSaleTimestamp);
    const late = first.restocks.filter((m) => m.timestamp >= first.firstSaleTimestamp);
    eventRows = [
      ...early.map(restockRow),
      ...saleRows(first.split, first.date),
      ...late.map(restockRow),
      ...expenseRows(inRangeExpenses),
    ];
  } else {
    // Weekly / monthly / interval = ONE combined ledger: one opening, all
    // dated stock additions, one set of sales totals, one closing balance.
    const allRestocks = effectiveDays
      .flatMap((d) => d.restocks)
      .sort((a, z) => a.timestamp - z.timestamp);
    eventRows = [
      ...allRestocks.map(restockRow),
      ...saleRows(split, last.date),
      ...expenseRows(inRangeExpenses),
    ];
  }

  const openingRow: LedgerRow = {
    date: first.date,
    item: 'Opening Stock — Maximum Stock Value',
    debit: roundMoney(opening),
    credit: 0,
    kind: 'opening',
    note: 'Stock on hand valued at retail price',
  };
  const bodyRows = [openingRow, ...eventRows];
  const tail = closingRows(closing, last.date, broughtDownDate);

  // Fill the TOTAL row with the sum of everything above it, including the
  // Balance c/d row, so debit === credit as a real double entry does.
  const debitBeforeTotal = roundMoney(
    bodyRows.reduce((s, r) => s + r.debit, 0) + tail[0].debit
  );
  const creditBeforeTotal = roundMoney(
    bodyRows.reduce((s, r) => s + r.credit, 0) + tail[0].credit
  );
  const totalRow: LedgerRow = {
    date: last.date,
    item: 'TOTAL',
    debit: debitBeforeTotal,
    credit: creditBeforeTotal,
    kind: 'total',
  };

  // v2.3.1 — the business ledger keeps stock on the Credit side and sales or
  // expenses on the Debit side. Reverse every prepared row, including the
  // closing and brought-down lines, so the rule applies uniformly.
  const reversedRows = [...bodyRows, tail[0], totalRow, tail[2]].map((row) => ({
    ...row,
    debit: row.credit,
    credit: row.debit,
  }));

  return {
    mode,
    from: safeFrom,
    to: safeTo,
    effectiveFrom,
    bookOpenedDate: baseline.date,
    rows: reversedRows,
    debitTotal: creditBeforeTotal,
    creditTotal: debitBeforeTotal,
    opening,
    restockTotal,
    salesTotal: split.total,
    expenseTotal,
    split,
    closing,
    broughtDownDate,
    hasEvents,
    daysCovered: effectiveDays.length,
  };
}

/** CSV rows for the four-column ledger (header + data + blank line). */
export function ledgerCsvRows(view: LedgerView): string[][] {
  const rows: string[][] = [['Date', 'Items', 'Debit', 'Credit']];
  for (const r of view.rows) {
    rows.push([
      r.date,
      r.item,
      r.debit ? r.debit.toFixed(2) : '',
      r.credit ? r.credit.toFixed(2) : '',
    ]);
    if (r.note) rows.push(['', r.note, '', '']);
  }
  return rows;
}
