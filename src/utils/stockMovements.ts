/**
 * v2.1.2 — persisted stock-addition events and the Ledger opening baseline.
 *
 * Writes are synchronous to localStorage (so the Ledger updates instantly)
 * and mirrored to SQLite immediately plus at session boundaries. Nothing in
 * this module touches products, sales, customers or users.
 */
import { LedgerBaseline, Product, StockMovement } from '../types';
import {
  dbDeleteSetting,
  dbGetSetting,
  dbLoadStockMovements,
  dbSaveStockMovements,
  dbSetSetting,
} from './db';
import { toISODate } from './ledger';
import { stockValueAtRetail } from './stockValuation';

const MOVEMENTS_KEY = 'senior_citizen_accessories_stock_movements_v1';
const BASELINE_KEY = 'senior_citizen_accessories_ledger_baseline_v1';
export const LEDGER_BASELINE_DB_KEY = 'ledger_baseline_v2_1_1';

let cache: StockMovement[] = [];
let baselineCache: LedgerBaseline | null = null;

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save ${key} to localStorage`, e);
  }
}

export const loadStockMovements = (): StockMovement[] => cache;
export const loadLedgerBaseline = (): LedgerBaseline | null => baselineCache;

/**
 * Called once from initStorage after SQLite has been read. Merges DB rows with
 * any local rows that were written just before a crash, then restores the
 * opening baseline from app_settings when localStorage has lost it.
 */
export function hydrateStockMovements(
  dbRows: StockMovement[],
  baselineRaw: string | null
): void {
  const local = lsGet<StockMovement[]>(MOVEMENTS_KEY, []);
  const merged = new Map<string, StockMovement>();
  [...(Array.isArray(local) ? local : []), ...(dbRows || [])].forEach((m) => {
    if (m && m.id) merged.set(m.id, m);
  });
  cache = [...merged.values()].sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
  if (cache.length > (dbRows || []).length) {
    void dbSaveStockMovements(cache).catch(() => {});
  }
  lsSet(MOVEMENTS_KEY, cache);

  let b = lsGet<LedgerBaseline | null>(BASELINE_KEY, null);
  if (!b && baselineRaw) {
    try {
      b = JSON.parse(baselineRaw) as LedgerBaseline;
    } catch {
      b = null;
    }
  }
  if (b && typeof b.value === 'number' && Number.isFinite(b.value) && /^\d{4}-\d{2}-\d{2}$/.test(b.date)) {
    baselineCache = b;
    lsSet(BASELINE_KEY, b);
    if (!baselineRaw) void dbSetSetting(LEDGER_BASELINE_DB_KEY, JSON.stringify(b)).catch(() => {});
  }
}

/**
 * v2.1.2 business switching: replace the whole movement/baseline state with
 * the opening business's saved copy. The localStorage mirror is deliberately
 * overwritten so rows from the previous business cannot leak into the new one.
 */
export function replaceStockState(movements: StockMovement[], baseline: LedgerBaseline | null): void {
  cache = [...(Array.isArray(movements) ? movements : [])].sort(
    (a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0)
  );
  baselineCache = baseline && typeof baseline.value === 'number' ? baseline : null;
  lsSet(MOVEMENTS_KEY, cache);
  lsSet(BASELINE_KEY, baselineCache);
  if (isTauriWriteEnabled()) {
    void dbSaveStockMovements(cache).catch(() => {});
    if (baselineCache) void dbSetSetting(LEDGER_BASELINE_DB_KEY, JSON.stringify(baselineCache)).catch(() => {});
    else void dbDeleteSetting(LEDGER_BASELINE_DB_KEY).catch(() => {});
  }
}

function isTauriWriteEnabled(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export type StockMovementInput = Omit<StockMovement, 'id' | 'date' | 'time' | 'timestamp'>;

/** Append one inventory addition and persist it everywhere. */
export function recordStockMovement(input: StockMovementInput): StockMovement {
  const now = new Date();
  const movement: StockMovement = {
    ...input,
    id: `sm-${now.getTime()}-${Math.floor(Math.random() * 10000)}`,
    date: toISODate(now),
    time: now.toTimeString().split(' ')[0],
    timestamp: now.getTime(),
  };
  cache = [...cache, movement];
  lsSet(MOVEMENTS_KEY, cache);
  void dbSaveStockMovements([movement]).catch(() => {});
  return movement;
}

/** Adopt movements that came from a backup file (never duplicates). */
export function adoptStockMovements(rows: unknown): number {
  if (!Array.isArray(rows)) return 0;
  const merged = new Map(cache.map((m) => [m.id, m]));
  let added = 0;
  rows.forEach((r) => {
    const m = r as StockMovement;
    if (m && m.id && !merged.has(m.id)) {
      merged.set(m.id, m);
      added += 1;
    }
  });
  if (added > 0) {
    cache = [...merged.values()].sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
    lsSet(MOVEMENTS_KEY, cache);
    void dbSaveStockMovements(cache).catch(() => {});
  }
  return added;
}

export function clearStockMovements(): void {
  cache = [];
  baselineCache = null;
  lsSet(MOVEMENTS_KEY, []);
  lsSet(BASELINE_KEY, null);
}

export async function wipeStockMovementsFromDb(): Promise<void> {
  try {
    await dbDeleteSetting(LEDGER_BASELINE_DB_KEY);
  } catch {}
}

/** Snapshot the opening stock value once, at first v2.1.2 launch. */
export function ensureLedgerBaseline(products: Product[]): LedgerBaseline {
  if (baselineCache) return baselineCache;
  const now = new Date();
  const baseline: LedgerBaseline = {
    date: toISODate(now),
    value: stockValueAtRetail(products || []),
    createdAt: now.getTime(),
  };
  baselineCache = baseline;
  lsSet(BASELINE_KEY, baseline);
  void dbSetSetting(LEDGER_BASELINE_DB_KEY, JSON.stringify(baseline)).catch(() => {});
  return baseline;
}

/** Session-boundary durability net. */
export async function flushStockMovementsToDb(): Promise<void> {
  await dbSaveStockMovements(cache);
}

/** Async loaders used by initStorage. */
export async function readStockMovementsFromDb(): Promise<StockMovement[]> {
  try {
    return await dbLoadStockMovements();
  } catch {
    return [];
  }
}

export async function readLedgerBaselineFromDb(): Promise<string | null> {
  try {
    return await dbGetSetting(LEDGER_BASELINE_DB_KEY);
  } catch {
    return null;
  }
}
