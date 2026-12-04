/**
 * v2.1.2 — shared stock valuation.
 *
 * Plain goods are valued as units on hand × the highest retail price.
 * Services and edibles are not stock: they contribute once at their highest
 * price so the figure is not artificially zero.
 *
 * Cartons/packs are the special case: every whole carton is converted to
 * pieces, and the whole stock is valued at the owner's MAXIMUM PRICE PER PIECE.
 * This is essential for accurate valuation, so the Inventory form requires it.
 * Older catalogues without a maximum piece price still derive one from the
 * carton price / pieces per carton, so a full carton ties to its box price
 * until the owner edits the item and supplies the real piece maximum.
 */
import { isPackProduct, isUncountedKind, Product, totalPieces } from '../types';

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

/** Current stock-on-hand value. Cartons/packs are valued in PIECES. */
export const productStockValue = (p: Product): number => {
  const price = unitRetailPrice(p);

  if (isUncountedKind(p)) return roundMoney(price);

  if (isPackProduct(p)) {
    // 25 cartons of 6 + 5 loose pieces = 155 pieces, each at the maximum
    // per-piece price. Never value the boxes separately from their pieces.
    return roundMoney(positive(totalPieces(p)) * effectivePieceRetailPrice(p));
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
    const perCarton = Math.max(1, positive(product.piecesPerCarton));
    const addedPieces =
      positive(cartonsAdded) * perCarton + positive(loosePiecesAdded);
    return roundMoney(addedPieces * effectivePieceRetailPrice(product));
  }
  return roundMoney(positive(cartonsAdded) * price);
};
