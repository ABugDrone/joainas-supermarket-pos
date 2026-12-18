import { describe, expect, test } from 'vitest';
import {
  buildDayChain,
  buildLedgerView,
  classifySalePayments,
  diffStockAddition,
  ledgerCsvRows,
  newProductStock,
  pieceRetailPrice,
  productStockValue,
  stockValueAtRetail,
} from '../utils/ledger';
import {
  LedgerBaseline,
  Product,
  SaleRecord,
  StockMovement,
  isCountedSale,
} from '../types';

const at = (localIso: string): number => Date.parse(localIso);

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  barcode: 'P1',
  name: 'Test Product',
  category: 'Products',
  kind: 'product',
  unit: 'piece',
  costPrice: 50,
  retailPrice: 100,
  wholesalePrice: 80,
  stockQty: 10,
  reorderLevel: 2,
  ...overrides,
});

const makeSale = (overrides: Partial<SaleRecord> = {}): SaleRecord => ({
  id: 's1',
  receiptNo: 'R-1',
  items: [],
  subtotal: 1000,
  totalAmount: 1000,
  advancePayment: 1000,
  balanceDue: 0,
  paymentMethod: 'Cash',
  priceType: 'retail',
  pointsEarned: 0,
  cashier: 'cashier',
  date: '2026-01-01',
  time: '12:00:00',
  timestamp: at('2026-01-01T12:00:00'),
  ...overrides,
});

const makeMovement = (overrides: Partial<StockMovement> = {}): StockMovement => ({
  id: 'm1',
  productId: 'p1',
  productName: 'Test Product',
  cartonsAdded: 1,
  loosePiecesAdded: 0,
  unit: 'carton',
  value: 1000,
  movementType: 'ADD_STOCK',
  recordedBy: 'admin',
  date: '2026-01-01',
  time: '09:00:00',
  timestamp: at('2026-01-01T09:00:00'),
  ...overrides,
});

const baseline: LedgerBaseline = {
  date: '2026-01-01',
  value: 10000,
  createdAt: 0,
};

describe('v2.1.2 ledger — stock valuation', () => {
  test('values current stock at retail price', () => {
    const plain = makeProduct({ stockQty: 3, retailPrice: 100 });
    expect(productStockValue(plain)).toBe(300);
    expect(stockValueAtRetail([plain])).toBe(300);
  });

  test('cartons use carton retail price and loose pieces use derived piece price', () => {
    const pack = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 2,
      loosePieces: 3,
      retailPrice: 10000,
    });
    expect(pieceRetailPrice(pack)).toBeCloseTo(10000 / 12, 8);
    expect(productStockValue(pack)).toBe(22500);
    expect(stockValueAtRetail([makeProduct({ stockQty: 3, retailPrice: 100 }), pack])).toBe(22800);
  });

  test('a stock addition is valued from the product being added to', () => {
    const before = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 1,
      loosePieces: 2,
      retailPrice: 10000,
    });
    const after = makeProduct({
      ...before,
      stockQty: 2,
      loosePieces: 7,
    });

    const delta = diffStockAddition(before, after);
    expect(delta).not.toBeNull();
    expect(delta?.cartonsAdded).toBe(1);
    expect(delta?.loosePiecesAdded).toBe(5);
    expect(delta?.value).toBeCloseTo(10000 + (5 * 10000) / 12, 2);
    expect(diffStockAddition(after, before)).toBeNull();

    const brandNew = newProductStock(after);
    expect(brandNew?.cartonsAdded).toBe(2);
    expect(brandNew?.loosePiecesAdded).toBe(7);
    expect(brandNew?.value).toBeCloseTo(20000 + (7 * 10000) / 12, 2);
  });
});

describe('v2.1.2 ledger — payment classification', () => {
  test('Cash, POS/Card, Transfer and Credit each post to their own column', () => {
    expect(classifySalePayments(makeSale({ totalAmount: 1000 }))).toMatchObject({
      cash: 1000,
      posCard: 0,
      transfer: 0,
      credit: 0,
      total: 1000,
    });

    expect(classifySalePayments(makeSale({
      paymentMethod: 'POS/Card',
      totalAmount: 2000,
      advancePayment: 2000,
    }))).toMatchObject({ cash: 0, posCard: 2000, transfer: 0, credit: 0, total: 2000 });

    expect(classifySalePayments(makeSale({
      paymentMethod: 'POS Transfer',
      totalAmount: 2500,
      advancePayment: 2500,
    }))).toMatchObject({ posCard: 2500, total: 2500 });

    expect(classifySalePayments(makeSale({
      paymentMethod: 'Transfer',
      totalAmount: 3000,
      advancePayment: 3000,
    }))).toMatchObject({ cash: 0, posCard: 0, transfer: 3000, credit: 0, total: 3000 });

    expect(classifySalePayments(makeSale({
      paymentMethod: 'Store Credit / Account',
      totalAmount: 4000,
      advancePayment: 0,
      balanceDue: 4000,
    }))).toMatchObject({ cash: 0, posCard: 0, transfer: 0, credit: 4000, total: 4000 });

    expect(classifySalePayments(makeSale({
      paymentMode: 'credit',
      totalAmount: 500,
      advancePayment: 0,
      balanceDue: 500,
    }))).toMatchObject({ credit: 500, total: 500 });
  });

  test('split payments are divided by the entered cash and transfer amounts', () => {
    const split = classifySalePayments(makeSale({
      paymentMethod: 'Cash + Transfer',
      subtotal: 1600,
      totalAmount: 1500,
      advancePayment: 1500,
      cashAmount: 1000,
      transferAmount: 500,
    }));
    expect(split).toMatchObject({ cash: 1000, transfer: 500, total: 1500 });

    const scaled = classifySalePayments(makeSale({
      paymentMethod: 'Split Payment',
      totalAmount: 1500,
      advancePayment: 1200,
      balanceDue: 300,
      cashAmount: 600,
      transferAmount: 600,
    }));
    expect(scaled.cash).toBeCloseTo(750, 2);
    expect(scaled.transfer).toBeCloseTo(750, 2);
    expect(scaled.total).toBe(1500);
  });
});

describe('v2.1.2 ledger — daily chain and balance carry', () => {
  test('closing balance opens the next 24 hours and stock additions debit that book', () => {
    const sales = [
      makeSale({
        id: 's1',
        totalAmount: 2500,
        subtotal: 2500,
        date: '2026-01-01',
        time: '10:00:00',
        timestamp: at('2026-01-01T10:00:00'),
      }),
      makeSale({
        id: 's2',
        paymentMethod: 'Transfer',
        totalAmount: 1000,
        subtotal: 1000,
        date: '2026-01-02',
        time: '11:00:00',
        timestamp: at('2026-01-02T11:00:00'),
      }),
    ];
    const movements = [
      makeMovement({
        id: 'm1',
        value: 5000,
        date: '2026-01-02',
        time: '09:00:00',
        timestamp: at('2026-01-02T09:00:00'),
      }),
    ];

    const days = buildDayChain({
      baseline,
      sales,
      movements,
      endDate: '2026-01-03',
    });

    expect(days).toHaveLength(3);
    expect(days[0].opening).toBe(10000);
    expect(days[0].closing).toBe(7500);
    expect(days[1].opening).toBe(7500);
    expect(days[1].restockTotal).toBe(5000);
    expect(days[1].salesTotal).toBe(1000);
    expect(days[1].closing).toBe(11500);
    expect(days[2].opening).toBe(11500);
    expect(days[2].closing).toBe(11500);

    const second = buildLedgerView({
      mode: 'daily',
      from: '2026-01-02',
      to: '2026-01-02',
      baseline,
      sales,
      movements,
      today: '2026-01-03',
    });
    expect(second.opening).toBe(7500);
    expect(second.closing).toBe(11500);
    expect(second.broughtDownDate).toBe('2026-01-03');

    const third = buildLedgerView({
      mode: 'daily',
      from: '2026-01-03',
      to: '2026-01-03',
      baseline,
      sales,
      movements,
      today: '2026-01-03',
    });
    expect(third.opening).toBe(11500);
  });

  test('sales before the baseline stay in the old books', () => {
    const openedAt = at('2026-01-01T00:00:00');
    const openingBooks: LedgerBaseline = { ...baseline, createdAt: openedAt };
    const oldSale = makeSale({
      id: 'old',
      timestamp: openedAt - 1,
      totalAmount: 9999,
    });
    const days = buildDayChain({
      baseline: openingBooks,
      sales: [oldSale],
      movements: [],
      endDate: '2026-01-01',
    });
    expect(days[0].sales).toHaveLength(0);
    expect(days[0].closing).toBe(10000);
  });
});

describe('v2.1.2 ledger — four-column notebook rows', () => {
  test('restocks before the first sale sit under opening; later restocks follow the sale', () => {
    const sales = [
      makeSale({
        date: '2026-01-01',
        time: '12:00:00',
        timestamp: at('2026-01-01T12:00:00'),
        totalAmount: 1000,
        advancePayment: 1000,
      }),
    ];
    const movements = [
      makeMovement({
        id: 'early',
        productName: 'Early Restock',
        value: 2000,
        date: '2026-01-01',
        time: '09:00:00',
        timestamp: at('2026-01-01T09:00:00'),
      }),
      makeMovement({
        id: 'late',
        productName: 'Late Restock',
        value: 3000,
        date: '2026-01-01',
        time: '15:00:00',
        timestamp: at('2026-01-01T15:00:00'),
      }),
    ];

    const view = buildLedgerView({
      mode: 'daily',
      from: '2026-01-01',
      to: '2026-01-01',
      baseline,
      sales,
      movements,
      today: '2026-01-01',
    });

    expect(view.rows.map((row) => row.kind)).toEqual([
      'opening',
      'restock',
      'sale',
      'restock',
      'close',
      'total',
      'brought-down',
    ]);
    expect(view.rows[1].item).toContain('Early Restock');
    expect(view.rows[3].item).toContain('Late Restock');
    expect(view.restockTotal).toBe(5000);
    expect(view.closing).toBe(14000);
    expect(view.debitTotal).toBe(view.creditTotal);

    const noSales = buildLedgerView({
      mode: 'daily',
      from: '2026-01-01',
      to: '2026-01-01',
      baseline,
      sales: [],
      movements,
      today: '2026-01-01',
    });
    expect(noSales.rows.slice(0, 3).map((row) => row.kind)).toEqual([
      'opening',
      'restock',
      'restock',
    ]);
  });

  test('negative balance closes on the credit side and opens the next day as debit', () => {
    const sales = [makeSale({
      paymentMethod: 'Store Credit / Account',
      totalAmount: 1500,
      advancePayment: 0,
      balanceDue: 1500,
    })];
    const view = buildLedgerView({
      mode: 'daily',
      from: '2026-01-01',
      to: '2026-01-01',
      baseline: { date: '2026-01-01', value: 1000, createdAt: 0 },
      sales,
      movements: [],
      today: '2026-01-01',
    });

    expect(view.closing).toBe(-500);
    const close = view.rows.find((row) => row.kind === 'close');
    const broughtDown = view.rows.find((row) => row.kind === 'brought-down');
    const total = view.rows.find((row) => row.kind === 'total');
    expect(close?.debit).toBe(0);
    expect(close?.credit).toBe(500);
    expect(broughtDown?.debit).toBe(500);
    expect(broughtDown?.credit).toBe(0);
    expect(total?.debit).toBe(1500);
    expect(total?.credit).toBe(1500);
  });

  test('CSV export keeps exactly the four ledger columns', () => {
    const view = buildLedgerView({
      mode: 'daily',
      from: '2026-01-01',
      to: '2026-01-01',
      baseline,
      sales: [makeSale({ totalAmount: 1500, subtotal: 1500, advancePayment: 1500 })],
      movements: [],
      today: '2026-01-01',
    });
    const rows = ledgerCsvRows(view);
    expect(rows[0]).toEqual(['Date', 'Items', 'Debit', 'Credit']);
    expect(rows.every((row) => row.length === 4)).toBe(true);
    const cashRow = rows.find((row) => row[1] === 'Sales by Cash');
    expect(cashRow?.[2]).toBe('1500.00');
  });
});

describe('v2.1.2 ledger — weekly, monthly and interval views', () => {
  const sales = [
    makeSale({
      id: 's1',
      date: '2026-01-01',
      time: '10:00:00',
      timestamp: at('2026-01-01T10:00:00'),
      totalAmount: 1000,
      advancePayment: 1000,
      paymentMethod: 'Cash',
    }),
    makeSale({
      id: 's2',
      date: '2026-01-02',
      time: '10:00:00',
      timestamp: at('2026-01-02T10:00:00'),
      totalAmount: 2000,
      advancePayment: 2000,
      paymentMethod: 'POS/Card',
    }),
    makeSale({
      id: 's3',
      date: '2026-01-03',
      time: '10:00:00',
      timestamp: at('2026-01-03T10:00:00'),
      totalAmount: 3000,
      advancePayment: 3000,
      paymentMethod: 'Transfer',
    }),
  ];
  const movements = [
    makeMovement({
      id: 'm1',
      productName: 'Stock on Jan 1',
      value: 2000,
      date: '2026-01-01',
      timestamp: at('2026-01-01T09:00:00'),
    }),
    makeMovement({
      id: 'm2',
      productName: 'Stock on Jan 3',
      value: 3000,
      date: '2026-01-03',
      timestamp: at('2026-01-03T09:00:00'),
    }),
  ];

  test('weekly and monthly views combine all sales into one ledger with one balance', () => {
    const weekly = buildLedgerView({
      mode: 'weekly',
      from: '2026-01-01',
      to: '2026-01-07',
      baseline,
      sales,
      movements,
      today: '2026-01-07',
    });
    expect(weekly.daysCovered).toBe(7);
    expect(weekly.opening).toBe(10000);
    expect(weekly.restockTotal).toBe(5000);
    expect(weekly.salesTotal).toBe(6000);
    expect(weekly.closing).toBe(9000);
    expect(weekly.split).toMatchObject({
      cash: 1000,
      posCard: 2000,
      transfer: 3000,
      credit: 0,
      total: 6000,
    });
    expect(weekly.rows.filter((row) => row.kind === 'opening')).toHaveLength(1);
    expect(weekly.rows.filter((row) => row.kind === 'close')).toHaveLength(1);
    expect(weekly.rows.filter((row) => row.kind === 'brought-down')).toHaveLength(1);
    expect(weekly.rows.filter((row) => row.kind === 'restock').map((row) => row.item)).toEqual([
      'Added Stock — Stock on Jan 1 (1 carton)',
      'Added Stock — Stock on Jan 3 (1 carton)',
    ]);

    const monthly = buildLedgerView({
      mode: 'monthly',
      from: '2026-01-01',
      to: '2026-01-31',
      baseline,
      sales,
      movements,
      today: '2026-01-07',
    });
    expect(monthly.daysCovered).toBe(7);
    expect(monthly.closing).toBe(9000);
    expect(monthly.rows.filter((row) => row.kind === 'sale')).toHaveLength(3);
  });

  test('interval view opens with the balance carried forward from before the range', () => {
    const interval = buildLedgerView({
      mode: 'interval',
      from: '2026-01-02',
      to: '2026-01-03',
      baseline,
      sales,
      movements,
      today: '2026-01-03',
    });
    expect(interval.daysCovered).toBe(2);
    expect(interval.opening).toBe(11000);
    expect(interval.restockTotal).toBe(3000);
    expect(interval.salesTotal).toBe(5000);
    expect(interval.closing).toBe(9000);
    expect(interval.split).toMatchObject({ posCard: 2000, transfer: 3000, total: 5000 });
  });

  test('settled evidence receipts stay on file but are counted only once', () => {
    const original = makeSale({
      id: 's-old',
      receiptNo: 'R-1',
      date: '2026-01-01',
      timestamp: at('2026-01-01T12:00:00'),
      supersededBy: 'R-2',
    });
    const settlement = makeSale({
      id: 's-final',
      receiptNo: 'R-2',
      date: '2026-01-01',
      timestamp: at('2026-01-01T14:00:00'),
      isSettlementCopy: true,
    });

    expect(isCountedSale(original)).toBe(false);
    expect(isCountedSale(settlement)).toBe(true);

    const journal = buildLedgerView({
      mode: 'daily',
      from: '2026-01-01',
      to: '2026-01-01',
      baseline,
      sales: [original, settlement],
      movements: [],
      today: '2026-01-01',
    });
    expect(journal.salesTotal).toBe(1000);
    expect(journal.rows.filter((row) => row.kind === 'sale')).toHaveLength(1);
  });
});
