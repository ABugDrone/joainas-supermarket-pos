import { describe, expect, test } from 'vitest';
import type { DayBookEntry, Expenditure, Product, SaleRecord } from '../types';
import {
  buildDailyPackBytes,
  dailyPackFileName,
  dailyPackReceiptTag,
  normalizeImportTable,
  parseDailyPack,
  planSalesImport,
  type ExportPayload,
} from '../utils/exporters';
import { dailyPackWindow, inPeriod } from '../utils/reportPeriods';

const product = (id: string, barcode: string, name: string): Product => ({
  id,
  barcode,
  name,
  category: 'Groceries',
  kind: 'product',
  unit: 'piece',
  costPrice: 100,
  retailPrice: 2000,
  wholesalePrice: 1500,
  minPrice: 120,
  stockQty: 100,
  reorderLevel: 10,
});

const rice = product('p1', '111', 'Rice');
const beans = product('p2', '222', 'Beans');

const sales: SaleRecord[] = [
  {
    id: 'sale-1',
    receiptNo: 'RCP-0001',
    items: [
      { product: rice, quantity: 24, priceType: 'retail', rate: 2000, amount: 48000 },
      { product: beans, quantity: 6, priceType: 'retail', rate: 2500, amount: 15000 },
    ],
    subtotal: 63000,
    totalAmount: 63000,
    advancePayment: 63000,
    balanceDue: 0,
    paymentMethod: 'Cash',
    priceType: 'retail',
    pointsEarned: 0,
    cashier: 'shop-attendant',
    date: '2026-12-05',
    time: '10:30:00',
    timestamp: 1764930600000,
  },
  {
    id: 'sale-2',
    receiptNo: 'RCP-0002',
    items: [
      { product: rice, quantity: 10, priceType: 'retail', rate: 2000, amount: 20000 },
    ],
    subtotal: 20000,
    totalAmount: 20000,
    advancePayment: 20000,
    balanceDue: 0,
    paymentMethod: 'Transfer',
    priceType: 'retail',
    pointsEarned: 0,
    cashier: 'shop-attendant',
    date: '2026-12-05',
    time: '16:10:00',
    timestamp: 1764951000000,
  },
];

const expenditures: Expenditure[] = [
  {
    id: 'exp-1',
    date: '2026-12-05',
    description: 'Transport to market',
    category: 'Transport & Freight',
    amount: 5000,
    createdBy: 'shop-attendant',
  },
];

const dayBook: DayBookEntry[] = [
  {
    id: 'day-1',
    kind: 'sale',
    status: 'draft',
    date: '2026-12-05',
    time: '09:15:00',
    timestamp: 1764926100000,
    productId: 'p1',
    barcode: '111',
    productName: 'Rice',
    quantity: 2,
    rate: 2000,
    amount: 4000,
    paymentMethod: 'Cash',
  },
];

const payload: ExportPayload = {
  products: [rice, beans],
  sales,
  customers: [],
  expenditures,
  categories: [],
};

const stampedAt = new Date(2026, 11, 5, 14, 25, 30);

describe('v2.1.4 offline daily packs', () => {
  test('file name carries the business and an exact date/time stamp', () => {
    expect(dailyPackFileName('Shop A', stampedAt)).toBe('Shop_A_2026-12-05_142530.xlsx');
  });

  test('receipts are tagged per business so separate machines cannot collide', () => {
    expect(dailyPackReceiptTag('Shop A', 'biz-a')).not.toBe(dailyPackReceiptTag('Shop B', 'biz-b'));
    expect(dailyPackReceiptTag('Shop A', 'biz-a')).toContain('SHOPA');
  });

  test('the workbook is self-describing and keeps EVERY sale line', () => {
    const sheets = parseDailyPack(buildDailyPackBytes(payload, dayBook, 'Shop A', 'biz-a', stampedAt));
    expect(sheets.packInfo['Business']).toBe('Shop A');
    expect(sheets.packInfo['Business ID']).toBe('biz-a');
    expect(sheets.packInfo['Pack ID']).toContain('SHOPA');

    // 2 lines on RCP-0001 + 1 line on RCP-0002. Every row repeats its receipt.
    expect(sheets.sales).toHaveLength(4);
    const tag = dailyPackReceiptTag('Shop A', 'biz-a');
    expect(sheets.sales.slice(1).every((row) => row[0].startsWith(`${tag}/`))).toBe(true);

    const planned = planSalesImport(normalizeImportTable(sheets.sales), [], 'pack.xlsx');
    expect(planned.added).toBe(2);
    expect(planned.sales).toHaveLength(2);
    expect(planned.sales[0].items).toHaveLength(2);
    expect(planned.sales[0].totalAmount).toBe(63000);
    expect(planned.sales[0].advancePayment).toBe(63000);
    expect(planned.sales[0].balanceDue).toBe(0);

    // A cumulative pack from the next day must not re-add yesterday's sales.
    const nextDay = planSalesImport(normalizeImportTable(sheets.sales), planned.sales, 'next.xlsx');
    expect(nextDay.added).toBe(0);
    expect(nextDay.skipped).toBe(3); // all three flat lines, not two receipts
  });

  test('expense headers are Title Case in the workbook', () => {
    const sheets = parseDailyPack(buildDailyPackBytes(payload, dayBook, 'Shop A', 'biz-a', stampedAt));
    const table = normalizeImportTable(sheets.expenses);
    const lower = table.headers.map((h) => h.toLowerCase().trim());
    const amountIdx = lower.indexOf('amount');
    const descIdx = lower.indexOf('description');
    expect(amountIdx).toBeGreaterThanOrEqual(0);
    expect(descIdx).toBeGreaterThanOrEqual(0);
    expect(String(table.rows[0][amountIdx])).toContain('5000');
    expect(String(table.rows[0][descIdx])).toBe('Transport to market');
  });

  test('stock effects carry the exact pieces and the same tagged receipt', () => {
    const sheets = parseDailyPack(buildDailyPackBytes(payload, dayBook, 'Shop A', 'biz-a', stampedAt));
    const rows = sheets.stockEffects.slice(1);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => Number(r[6]))).toEqual([24, 6, 10]);
    const tag = dailyPackReceiptTag('Shop A', 'biz-a');
    expect(new Set(rows.map((r) => r[0]))).toEqual(
      new Set([`${tag}/RCP-0001`, `${tag}/RCP-0002`])
    );
  });

  test('the notebook travels with the pack and keeps its locked timestamp', () => {
    const sheets = parseDailyPack(buildDailyPackBytes(payload, dayBook, 'Shop A', 'biz-a', stampedAt));
    const headers = sheets.dayBook[0];
    const idIdx = headers.indexOf('ID');
    const timeIdx = headers.indexOf('Time');
    expect(String(sheets.dayBook[1][idIdx])).toBe('day-1');
    expect(String(sheets.dayBook[1][timeIdx])).toBe('09:15:00');
  });
});

describe('v2.1.4 pack periods', () => {
  test('daily / weekly / monthly / quarterly / yearly windows use local dates', () => {
    const now = new Date(2026, 11, 5, 13, 0, 0); // 5 December 2026
    expect(dailyPackWindow('daily', now)).toMatchObject({ from: '2026-12-05', to: '2026-12-05' });
    expect(dailyPackWindow('weekly', now)).toMatchObject({ from: '2026-11-29', to: '2026-12-05' });
    expect(dailyPackWindow('monthly', now)).toMatchObject({ from: '2026-12-01', to: '2026-12-05' });
    expect(dailyPackWindow('quarterly', now)).toMatchObject({ from: '2026-10-01', to: '2026-12-05' });
    expect(dailyPackWindow('yearly', now)).toMatchObject({ from: '2026-01-01', to: '2026-12-05' });

    const window = dailyPackWindow('monthly', now);
    expect(inPeriod('2026-12-01', window)).toBe(true);
    expect(inPeriod('2026-11-30', window)).toBe(false);
    expect(inPeriod(undefined, window)).toBe(true); // legacy rows are never dropped
  });

  test('a period pack contains only that span and records it in the workbook', () => {
    const olderSale: SaleRecord = {
      ...sales[0],
      id: 'sale-old',
      receiptNo: 'RCP-0001',
      date: '2026-11-20',
      time: '11:00:00',
    };
    const olderExpense: Expenditure = { ...expenditures[0], id: 'exp-old', date: '2026-11-20' };
    const olderEntry: DayBookEntry = { ...dayBook[0], id: 'day-old', date: '2026-11-20' };
    const mixed: ExportPayload = {
      ...payload,
      sales: [sales[0], olderSale],
      expenditures: [expenditures[0], olderExpense],
    };

    const daily = parseDailyPack(
      buildDailyPackBytes(mixed, [dayBook[0], olderEntry], 'Shop A', 'biz-a', stampedAt, 'daily')
    );
    expect(daily.packInfo['Period']).toContain('Daily');
    expect(daily.packInfo['From']).toBe('2026-12-05');
    expect(daily.sales).toHaveLength(3); // header + 2 lines of today's bill only
    expect(daily.expenses).toHaveLength(2);
    expect(daily.dayBook).toHaveLength(2);

    const monthly = parseDailyPack(
      buildDailyPackBytes(mixed, [dayBook[0], olderEntry], 'Shop A', 'biz-a', stampedAt, 'monthly')
    );
    expect(monthly.packInfo['Period']).toContain('Monthly');
    expect(monthly.sales).toHaveLength(3); // November is outside December

    const all = parseDailyPack(
      buildDailyPackBytes(mixed, [dayBook[0], olderEntry], 'Shop A', 'biz-a', stampedAt, 'all')
    );
    expect(all.sales).toHaveLength(5);
    expect(all.expenses).toHaveLength(3);
    expect(all.dayBook).toHaveLength(3);
  });

  test('the file name includes the chosen period and the exact stamp', () => {
    expect(dailyPackFileName('Shop A', stampedAt, 'Quarterly (this quarter)')).toBe(
      'Shop_A_Quarterly_this_quarter_2026-12-05_142530.xlsx'
    );
  });
});
