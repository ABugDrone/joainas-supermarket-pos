import { beforeAll, describe, expect, test } from 'vitest';
import { Product } from '../types';
import { getSavedTheme } from '../utils/theme';
import {
  addBusiness,
  getActiveBusinessId,
  getBusinessSummaries,
  initStorage,
  loadBusinesses,
  loadInventoryTransfers,
  loadProducts,
  resetBusinessData,
  saveProducts,
  setBusinessTheme,
  switchBusiness,
  transferStockToBusiness,
} from '../utils/storage';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p-pack',
  barcode: 'TEST-1',
  name: 'Test Carton Product',
  category: 'Products',
  unit: 'carton',
  costPrice: 8000,
  retailPrice: 10000,
  wholesalePrice: 9000,
  stockQty: 3,
  reorderLevel: 1,
  piecesPerCarton: 12,
  loosePieces: 4,
  pieceRetailPrice: 0,
  ...overrides,
});

describe('v2.1.2 multiple businesses', () => {
  beforeAll(async () => {
    await initStorage();
  });

  test('businesses keep separate records and transfers move stock between them', async () => {
    const first = loadBusinesses()[0];
    expect(first).toBeTruthy();
    expect(getActiveBusinessId()).toBe(first.id);

    const second = await addBusiness({
      name: 'Second Shop',
      createdBy: 'tester',
    });
    expect(loadBusinesses()).toHaveLength(2);

    expect(await switchBusiness(second.id)).toBe(true);
    expect(loadProducts()).toHaveLength(0);
    saveProducts([makeProduct()]);
    expect(loadProducts()[0].name).toBe('Test Carton Product');

    const summariesBefore = getBusinessSummaries();
    expect(summariesBefore.find((s) => s.id === second.id)?.productCount).toBe(1);
    expect(summariesBefore.find((s) => s.id === first.id)?.productCount).toBe(0);

    await transferStockToBusiness({
      toBusinessId: first.id,
      productId: 'p-pack',
      cartons: 1,
      loosePieces: 2,
      mode: 'PARTIAL',
      note: 'Opening stock',
      recordedBy: 'tester',
    });
    // The source business loses the transferred stock immediately.
    expect(loadProducts()[0].stockQty).toBe(2);
    expect(loadProducts()[0].loosePieces).toBe(2);
    expect(loadInventoryTransfers()).toHaveLength(1);

    expect(await switchBusiness(first.id)).toBe(true);
    const received = loadProducts().find((p) => p.id === 'p-pack');
    expect(received).toBeTruthy();
    expect(received?.stockQty).toBe(1);
    expect(received?.loosePieces).toBe(2);
    // The destination keeps the source pricing and pack settings.
    expect(received?.retailPrice).toBe(10000);
    expect(received?.piecesPerCarton).toBe(12);

    await resetBusinessData({ scope: 'active', full: false, categories: ['inventory'] });
    expect(loadProducts()).toHaveLength(0);
    // Resetting the active business did not touch the other business.
    expect(await switchBusiness(second.id)).toBe(true);
    expect(loadProducts()[0].stockQty).toBe(2);
  });

  test('each business can remember its own default theme', async () => {
    const [first, second] = loadBusinesses();

    await setBusinessTheme(first.id, 'royal-navy');
    await setBusinessTheme(second.id, 'SENIOR_CITIZEN-dark');

    expect(await switchBusiness(first.id)).toBe(true);
    expect(getSavedTheme()).toBe('royal-navy');

    expect(await switchBusiness(second.id)).toBe(true);
    expect(getSavedTheme()).toBe('SENIOR_CITIZEN-dark');

    // Clearing the choice makes the business follow the current theme again.
    await setBusinessTheme(second.id, null);
    expect(loadBusinesses().find((b) => b.id === second.id)?.themeId).toBeUndefined();
  });
});
