import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

describe('v2.1.2 — carton/pack stock valuation in pieces', () => {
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

  test('the maximum per-piece price values EVERY piece, including cartons', () => {
    const box = makeProduct({
      unit: 'carton',
      piecesPerCarton: 12,
      stockQty: 1,
      loosePieces: 2,
      retailPrice: 10000,
      pieceRetailPrice: 1000,
    });

    expect(effectivePieceRetailPrice(box)).toBe(1000);
    // 1 carton × 12 + 2 loose = 14 pieces at the N1,000 maximum.
    expect(productStockValue(box)).toBe(14000);
  });

  test('25 cartons of 6 plus 5 loose pieces at N5,000 each is N775,000', () => {
    const plus = makeProduct({
      unit: 'carton',
      piecesPerCarton: 6,
      stockQty: 25,
      loosePieces: 5,
      retailPrice: 45000,
      minPrice: 30000,
      pieceRetailPrice: 5000,
    });

    expect(plus.retailPrice).toBe(45000);
    expect(productStockValue(plus)).toBe(775000);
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

  test('stock additions use total pieces at the maximum per-piece price', () => {
    const box = makeProduct({
      unit: 'carton',
      piecesPerCarton: 6,
      stockQty: 25,
      loosePieces: 5,
      retailPrice: 45000,
      pieceRetailPrice: 5000,
    });

    // One added carton (6 pieces) plus three loose pieces = 9 × N5,000.
    expect(stockAdditionValue(box, 1, 3)).toBe(45000);
  });

  test('the inventory form requires a maximum price per piece for cartons', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/components/InventoryModule.tsx'),
      'utf8'
    );
    expect(source).toContain('Enter the Maximum price per piece for carton/pack items.');
    expect(source).toContain('Max / piece ({curSym}) <span className="text-rose-400">*</span>');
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
