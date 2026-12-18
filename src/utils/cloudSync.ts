import { CLOUD_CONFIG, isCloudConfigured } from '../config/cloudSync';

export type CloudKind =
  | 'business'
  | 'sale'
  | 'product'
  | 'customer'
  | 'debt'
  | 'expense'
  | 'user'
  | 'audit'
  | 'transfer'
  | 'daybook'
  | 'device';

export type CloudTierId = 'one' | 'small' | 'medium';

export interface CloudTier {
  id: CloudTierId;
  label: string;
  min: number;
  max: number;
}

export const CLOUD_TIERS: readonly CloudTier[] = [
  { id: 'one', label: 'One business', min: 1, max: 1 },
  { id: 'small', label: 'Two to five businesses', min: 2, max: 5 },
  { id: 'medium', label: 'Six to ten businesses', min: 6, max: 10 },
];

export const MAX_BUSINESSES = 10;

export const TIER_BUSINESS_LIMIT: Record<CloudTierId, number> = {
  one: 1,
  small: 5,
  medium: 10,
};

export function tierForBusinessCount(count: number): CloudTier | null {
  const safe = Math.max(0, Math.floor(Number(count) || 0));
  return CLOUD_TIERS.find((tier) => safe >= tier.min && safe <= tier.max) || null;
}

export function tierById(id: string): CloudTier {
  const found = CLOUD_TIERS.find((tier) => tier.id === id);
  return found || CLOUD_TIERS[0];
}

export function normaliseTierId(value: string): CloudTierId {
  return CLOUD_TIERS.some((tier) => tier.id === value) ? (value as CloudTierId) : 'one';
}

export function currentBundleTier(): CloudTierId {
  return normaliseTierId(CLOUD_CONFIG.bundleTier);
}

export function tierBusinessLimit(tierId: CloudTierId = currentBundleTier()): number {
  return TIER_BUSINESS_LIMIT[tierId];
}

export function isBusinessCountWithinTier(
  count: number,
  tierId: CloudTierId = currentBundleTier()
): boolean {
  const safe = Math.max(0, Math.floor(Number(count) || 0));
  return safe > 0 && safe <= tierBusinessLimit(tierId);
}

export function canAddBusiness(count: number, tierId: CloudTierId = currentBundleTier()): boolean {
  return Math.max(0, Math.floor(Number(count) || 0)) < tierBusinessLimit(tierId);
}

export const BUSINESS_LIMIT_MESSAGE =
  'This plan has reached its business limit. Contact admin to upgrade your version before adding another business.';

export interface CloudChange {
  id: string;
  businessId: string;
  kind: CloudKind;
  recordId: string;
  stamp: number;
  payload: Record<string, any>;
  attempts?: number;
}

export interface CloudSnapshot {
  businessId: string;
  ownerEmail: string;
  tierId: CloudTierId | 'none';
  revision: number;
  updatedAt: number;
  records: Record<CloudKind, Array<Record<string, any>>>;
}

const OUTBOX_KEY = 'senior-citizen_cloud_outbox_v2';
const DEVICES_KEY = 'senior-citizen_cloud_devices_v2';
const DEVICE_RECORDS_KEY = 'senior-citizen_cloud_device_records_v2';
const PAIRING_KEY = 'senior-citizen_cloud_pairing_v2';
const ENABLED_KEY = 'senior-citizen_cloud_enabled_v2';
const VERIFIED_KEY = 'senior-citizen_cloud_verified_v2';
const DEVICE_CHANGE_KEY = 'senior-citizen_cloud_device_change_v2';

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; sync simply pauses.
  }
};

export const isCloudSyncEnabled = (): boolean => readJson<boolean>(ENABLED_KEY, false);
export const setCloudSyncEnabled = (enabled: boolean): void => writeJson(ENABLED_KEY, enabled);

export const isCloudSyncVerified = (): boolean => readJson<boolean>(VERIFIED_KEY, false);
export const setCloudSyncVerified = (verified: boolean): void =>
  writeJson(VERIFIED_KEY, verified);

export const isDeviceChangeRequested = (): boolean => readJson<boolean>(DEVICE_CHANGE_KEY, false);
export const setDeviceChangeRequested = (requested: boolean): void =>
  writeJson(DEVICE_CHANGE_KEY, requested);

export const loadCloudOutbox = (): CloudChange[] => readJson<CloudChange[]>(OUTBOX_KEY, []);
export const saveCloudOutbox = (changes: CloudChange[]): void =>
  writeJson(OUTBOX_KEY, changes.slice(-500));

export function enqueueCloudChange(change: Omit<CloudChange, 'attempts'>): void {
  const current = loadCloudOutbox();
  if (current.some((item) => item.id === change.id)) return;
  writeJson(OUTBOX_KEY, [...current, { ...change, attempts: 0 }].slice(-500));
}

export function clearCloudOutbox(ids?: string[]): void {
  if (!ids || ids.length === 0) {
    writeJson(OUTBOX_KEY, []);
    return;
  }
  const remove = new Set(ids);
  writeJson(
    OUTBOX_KEY,
    loadCloudOutbox().filter((item) => !remove.has(item.id))
  );
}

export interface CloudDevice {
  id: string;
  label: string;
  kind: 'computer' | 'paired';
  registeredAt: number;
}

export const loadCloudDevices = (): CloudDevice[] => readJson<CloudDevice[]>(DEVICES_KEY, []);

export const loadCloudDeviceRecords = (): Array<Record<string, any>> =>
  readJson<Array<Record<string, any>>>(DEVICE_RECORDS_KEY, []);

export const saveCloudDeviceRecords = (records: Array<Record<string, any>>): void =>
  writeJson(DEVICE_RECORDS_KEY, records);

export const saveCloudDevices = (devices: CloudDevice[]): void => {
  writeJson(DEVICES_KEY, devices);
  const ids = new Set(devices.map((device) => device.id));
  const kept = loadCloudDeviceRecords().filter((record) => !ids.has(String(record.id)));
  const active = devices.map((device) => ({
    ...device,
    timestamp: device.registeredAt,
    cloudDeleted: false,
  }));
  saveCloudDeviceRecords([...kept, ...active]);
};

export const hasPairedDevice = (devices: CloudDevice[] = loadCloudDevices()): boolean =>
  devices.some((device) => device.kind === 'paired');

export const canShowPairing = (devices: CloudDevice[] = loadCloudDevices()): boolean =>
  !hasPairedDevice(devices) || isDeviceChangeRequested();

/**
 * Admin clears a lost phone. The computer stays connected. A deletion record is
 * written into the synced device history so other branches stop offering a new
 * connection until this admin action has been taken.
 */
export function requestDeviceChange(): CloudDevice[] {
  const current = loadCloudDevices();
  const computers = current.filter((device) => device.kind === 'computer');
  if (!computers.length) {
    computers.push({
      id: 'this-computer',
      label: 'This computer',
      kind: 'computer',
      registeredAt: Date.now(),
    });
  }
  const now = Date.now();
  const removed = current
    .filter((device) => device.kind === 'paired')
    .map((device) => ({ ...device, timestamp: now, cloudDeleted: true }));
  const kept = loadCloudDeviceRecords().filter(
    (record) => !removed.some((item) => item.id === record.id)
  );
  saveCloudDeviceRecords([...kept, ...removed]);
  writeJson(DEVICES_KEY, computers);
  setDeviceChangeRequested(true);
  setCloudSyncVerified(false);
  return computers;
}

export function completeDeviceChange(devices: CloudDevice[]): void {
  setDeviceChangeRequested(false);
  setCloudSyncVerified(false);
  saveCloudDevices(devices);
}

export function registerCloudDevice(input: Omit<CloudDevice, 'registeredAt'>): {
  ok: boolean;
  devices: CloudDevice[];
  message: string;
} {
  const devices = loadCloudDevices();
  if (devices.some((d) => d.id === input.id)) {
    return { ok: true, devices, message: 'This device is already connected.' };
  }
  if (devices.length >= CLOUD_CONFIG.maxAdminDevices) {
    return {
      ok: false,
      devices,
      message: 'Contact admin to connect another device.',
    };
  }
  const next = [...devices, { ...input, registeredAt: Date.now() }];
  saveCloudDevices(next);
  return { ok: true, devices: next, message: 'Device connected.' };
}

export interface CloudPairing {
  token: string;
  businessName: string;
  deviceLabel: string;
  createdAt: number;
}

export function createCloudPairing(businessName: string, deviceLabel: string): CloudPairing {
  const pairing: CloudPairing = {
    token: `pair-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    businessName: businessName.trim() || 'Senior Citizen Storebox',
    deviceLabel,
    createdAt: Date.now(),
  };
  writeJson(PAIRING_KEY, pairing);
  return pairing;
}

export function consumeCloudPairing(token: string): CloudPairing | null {
  const pairing = readJson<CloudPairing | null>(PAIRING_KEY, null);
  if (!pairing || pairing.token !== token) return null;
  if (Date.now() - pairing.createdAt > 15 * 60 * 1000) return null;
  return pairing;
}

/** Audit history is kept in full on the device; only the cloud copy is pruned. */
export function pruneCloudAudit<T extends { timestamp?: number }>(logs: T[]): T[] {
  const cutoff = Date.now() - CLOUD_CONFIG.auditRetentionDays * 24 * 60 * 60 * 1000;
  return logs.filter((log) => typeof log.timestamp !== 'number' || log.timestamp >= cutoff);
}

export function recordStamp(record: Record<string, any>): number {
  const candidates = [record.updatedAt, record.timestamp, record.createdAt];
  for (const value of candidates) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const parsed = Date.parse(value);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  if (record.date && record.time) {
    const parsed = Date.parse(`${record.date}T${record.time}`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

/** Oldest record first. Used for full-history sync on every device. */
export function sortByRecordDate<T extends Record<string, any>>(records: T[]): T[] {
  return [...records].sort((a, b) => recordStamp(a) - recordStamp(b));
}

export const EMPTY_CLOUD_RECORDS = (): Record<CloudKind, Array<Record<string, any>>> => ({
  business: [],
  sale: [],
  product: [],
  customer: [],
  debt: [],
  expense: [],
  user: [],
  audit: [],
  transfer: [],
  daybook: [],
  device: [],
});

export interface CloudSnapshotInput {
  businessId: string;
  ownerEmail?: string;
  businesses: Record<string, any>[];
  sales: Record<string, any>[];
  products: Record<string, any>[];
  customers: Record<string, any>[];
  debtEntries: Record<string, any>[];
  expenditures: Record<string, any>[];
  users: Record<string, any>[];
  auditLogs: Record<string, any>[];
  transfers: Record<string, any>[];
  dayBook?: Record<string, any>[];
  devices?: Record<string, any>[];
  revision: number;
}

export function buildCloudSnapshot(input: CloudSnapshotInput): CloudSnapshot {
  const tier = tierForBusinessCount(input.businesses.length);
  const bundleTier = currentBundleTier();
  const resolvedTier = tier && TIER_BUSINESS_LIMIT[tier.id] <= tierBusinessLimit(bundleTier)
    ? tier
    : tierById(bundleTier);
  return {
    businessId: input.businessId,
    ownerEmail: input.ownerEmail || CLOUD_CONFIG.ownerEmail,
    tierId: resolvedTier.id,
    revision: input.revision,
    updatedAt: Date.now(),
    // Every record type is sent in full, oldest to newest. Only audit history
    // is shortened in the cloud copy; the device copy stays complete.
    records: {
      business: sortByRecordDate(input.businesses).map((business) => ({
        ...business,
        bundleTier: bundleTier,
        branchId: CLOUD_CONFIG.branchId,
        branchLabel: CLOUD_CONFIG.branchLabel,
      })),
      sale: sortByRecordDate(input.sales),
      product: sortByRecordDate(input.products),
      customer: sortByRecordDate(input.customers),
      debt: sortByRecordDate(input.debtEntries),
      expense: sortByRecordDate(input.expenditures),
      user: sortByRecordDate(input.users),
      audit: sortByRecordDate(pruneCloudAudit(input.auditLogs)),
      transfer: sortByRecordDate(input.transfers),
      daybook: sortByRecordDate(input.dayBook || []),
      device: sortByRecordDate(input.devices || loadCloudDeviceRecords()),
    },
  };
}

/**
 * Merge without replacing the other device's work. A record already on this
 * device is kept when stamps tie; a newer record replaces only that one row.
 */
export function mergeCloudRecords<T extends Record<string, any>>(
  local: T[],
  remote: Array<Record<string, any>>
): T[] {
  const byId = new Map<string, T>();
  local.forEach((record) => {
    if (record && typeof record.id === 'string') byId.set(record.id, record);
  });
  remote.forEach((record) => {
    if (!record || typeof record.id !== 'string') return;
    const existing = byId.get(record.id);
    if (record.cloudDeleted === true) {
      if (!existing || recordStamp(record) > recordStamp(existing)) byId.delete(record.id);
      return;
    }
    if (!existing) {
      byId.set(record.id, record as T);
      return;
    }
    if (recordStamp(record) > recordStamp(existing)) byId.set(record.id, record as T);
  });
  return sortByRecordDate(Array.from(byId.values()));
}

export function mergeCloudSnapshot<T extends Record<string, any>>(
  local: Record<CloudKind, T[]>,
  remote: CloudSnapshot
): Record<CloudKind, T[]> {
  const out = { ...local } as Record<CloudKind, T[]>;
  (Object.keys(remote.records) as CloudKind[]).forEach((kind) => {
    out[kind] = mergeCloudRecords(local[kind] || [], remote.records[kind] || []);
  });
  return out;
}

export type CloudResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

const cloudHeaders = (): Record<string, string> => ({
  apikey: CLOUD_CONFIG.cloudKey,
  Authorization: `Bearer ${CLOUD_CONFIG.cloudKey}`,
  'Content-Type': 'application/json',
});

export async function pushCloudSnapshot(snapshot: CloudSnapshot): Promise<CloudResult<number>> {
  if (!isCloudConfigured()) {
    return { ok: false, message: 'Cloud Sync is not set up yet. Your records are safe on this device.' };
  }
  if (!isBusinessCountWithinTier(snapshot.records.business.length, currentBundleTier())) {
    return { ok: false, message: BUSINESS_LIMIT_MESSAGE };
  }
  try {
    const response = await fetch(
      `${CLOUD_CONFIG.cloudBase}/rest/v1/rpc/merge_business_snapshot`,
      {
        method: 'POST',
        headers: cloudHeaders(),
        body: JSON.stringify({
          p_owner_email: snapshot.ownerEmail,
          p_business_id: snapshot.businessId,
          p_tier_id: snapshot.tierId,
          p_revision: snapshot.revision,
          p_data: snapshot.records,
        }),
      }
    );
    if (!response.ok) {
      return { ok: false, message: 'Cloud Sync could not send right now. It will try again.' };
    }
    return { ok: true, data: snapshot.revision };
  } catch {
    return { ok: false, message: 'Cloud Sync could not reach the internet. It will try again.' };
  }
}

export async function pullCloudSnapshot(businessId: string): Promise<CloudResult<CloudSnapshot | null>> {
  if (!isCloudConfigured()) {
    return { ok: false, message: 'Cloud Sync is not set up yet. Your records are safe on this device.' };
  }
  try {
    const query = new URLSearchParams({
      owner_email: `eq.${CLOUD_CONFIG.ownerEmail}`,
      business_id: `eq.${businessId}`,
      select: 'data,revision,updated_at',
      limit: '1',
    });
    const response = await fetch(
      `${CLOUD_CONFIG.cloudBase}/rest/v1/businesses?${query.toString()}`,
      { headers: cloudHeaders() }
    );
    if (!response.ok) {
      return { ok: false, message: 'Cloud Sync could not receive right now. It will try again.' };
    }
    const rows = (await response.json()) as Array<{ data: any; revision: number; updated_at: string }>;
    if (!rows.length || !rows[0].data) return { ok: true, data: null };
    const row = rows[0];
    return {
      ok: true,
      data: {
        businessId,
        ownerEmail: CLOUD_CONFIG.ownerEmail,
        tierId: row.data.tierId || 'one',
        revision: row.revision || 0,
        updatedAt: Date.parse(row.updated_at) || 0,
        records: { ...EMPTY_CLOUD_RECORDS(), ...(row.data.records || {}) },
      },
    };
  } catch {
    return { ok: false, message: 'Cloud Sync could not reach the internet. It will try again.' };
  }
}

export function normalizeNegativeStock<T extends Record<string, any>>(product: T): T {
  const stock = Number(product.stockQty || 0);
  return {
    ...product,
    stockQty: stock,
    cloudNeedsStockAttention: stock < 0 ? true : product.cloudNeedsStockAttention === true,
  };
}
