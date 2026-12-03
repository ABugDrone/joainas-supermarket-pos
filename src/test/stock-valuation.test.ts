import { describe, expect, test } from 'vitest';
import {
  effectivePieceRetailPrice,
  productStockValue,
  stockAdditionValue,
  stockValueAtRetail,
} from '../utils/stockValuation';
import { pieceRetailPrice as ledgerPiecePrice } from '../utils/ledger';
import { Product } from '../types';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  barcode: 'P1',
  name: 'Product X',
  category: 'Products',
  kind: 'product',
  unit: 'piece',
  costPrice: 6000,
  retailPrice: 100,
  wholesalePrice: 80,
  stockQty: 3,
  reorderLevel: 1,
  ...overrides,
});

describe('v2.1.2 — carton/pack stock valuation', () => {
  test('a N10,000 carton of 12 values at N10,000, never N120,000', () => {
    const box = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 1,
      loosePieces: 0,
      retailPrice: 10000,
    });

    expect(effectivePieceRetailPrice(box)).toBeCloseTo(10000 / 12, 8);
    expect(productStockValue(box)).toBe(10000);
    expect(ledgerPiecePrice(box)).toBeCloseTo(833.33333333, 8);
  });

  test('loose pieces use the derived rate when no piece price is entered', () => {
    const box = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 0,
      loosePieces: 12,
      retailPrice: 10000,
    });

    // 12 × (10,000 / 12) ties exactly back to one full carton.
    expect(productStockValue(box)).toBe(10000);
  });

  test('an explicit piece price values loose pieces at that maximum', () => {
    const box = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 1,
      loosePieces: 2,
      retailPrice: 10000,
      pieceRetailPrice: 1000,
    });

    expect(effectivePieceRetailPrice(box)).toBe(1000);
    // One carton is still 10,000; the two loose pieces are 1,000 each.
    expect(productStockValue(box)).toBe(12000);
  });

  test('whole cartons and loose pieces are added independently', () => {
    const box = makeProduct({
      unit: 'pack',
      piecesPerCarton: 12,
      stockQty: 1,
      loosePieces: 3,
      retailPrice: 10000,
    });

    expect(stockAdditionValue(box, 1, 3)).toBeCloseTo(10000 + 3 * (10000 / 12), 2);
  });

  test('plain goods and uncounted items keep their own rules', () => {
    const plain = makeProduct({ stockQty: 3, retailPrice: 100 });
    const service = makeProduct({
      kind: 'service',
      category: 'Services',
      unit: 'job',
      stockQty: 50,
      retailPrice: 500,
    });

    expect(productStockValue(plain)).toBe(300);
    expect(productStockValue(service)).toBe(500);
    expect(stockValueAtRetail([plain, service])).toBe(800);
  });
});
