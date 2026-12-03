/**
 * v2.1.2 — shared stock valuation.
 *
 * Plain goods are valued as units on hand × the highest retail price.
 * Services and edibles are not stock: they contribute once at their highest
 * price so the figure is not artificially zero.
 *
 * Cartons/packs are the special case. A whole carton is valued at the carton
 * price exactly once (never carton price × pieces inside it). Loose pieces
 * use the owner's piece retail price when set; otherwise the piece price is
 * derived from the actual carton price / pieces per carton, so a full carton
 * always ties back to the price paid for it.
 */
import { isPackProduct, isUncountedKind, Product } from '../types';

export const roundMoney = (n: number): number =>
  Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;

const positive = (n: unknown): number => Math.max(0, Number(n) || 0);

/** Highest price of the WHOLE unit (carton price for pack products). */
export const unitRetailPrice = (p: Product): number => {
  const retail = Number(p.retailPrice || 0);
  return retail > 0 ? retail : Number(p.minPrice || 0);
};

/** Retail price of ONE loose piece, derived from the carton when not set. */
export const effectivePieceRetailPrice = (p: Product): number => {
  const explicit = Number(p.pieceRetailPrice || 0);
  if (explicit > 0) return explicit;
  const perCarton = positive(p.piecesPerCarton);
  const boxPrice = unitRetailPrice(p);
  return perCarton > 0 ? boxPrice / perCarton : boxPrice;
};

/** Backwards-compatible name used by the Sales Journal module. */
export const pieceRetailPrice = effectivePieceRetailPrice;

/** Current stock-on-hand value at retail price. */
export const productStockValue = (p: Product): number => {
  const price = unitRetailPrice(p);

  if (isUncountedKind(p)) return roundMoney(price);

  if (isPackProduct(p)) {
    const cartons = positive(p.stockQty);
    const loosePieces = positive(p.loosePieces);
    return roundMoney(
      cartons * price + loosePieces * effectivePieceRetailPrice(p)
    );
  }

  return roundMoney(positive(p.stockQty) * price);
};

export const stockValueAtRetail = (products: Product[]): number =>
  roundMoney((products || []).reduce((sum, p) => sum + productStockValue(p), 0));

/**
 * Value of stock added to a product.
 * For cartons/packs, `cartonsAdded` means whole boxes and `loosePiecesAdded`
 * means individual pieces. For plain products only `cartonsAdded` is used.
 */
export const stockAdditionValue = (
  product: Product,
  cartonsAdded: number,
  loosePiecesAdded: number
): number => {
  const price = unitRetailPrice(product);
  if (isPackProduct(product)) {
    return roundMoney(
      positive(cartonsAdded) * price +
        positive(loosePiecesAdded) * effectivePieceRetailPrice(product)
    );
  }
  return roundMoney(positive(cartonsAdded) * price);
};
