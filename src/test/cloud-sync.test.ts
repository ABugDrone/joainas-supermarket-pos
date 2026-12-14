import { beforeEach, describe, expect, test } from 'vitest';
import {
  BUSINESS_LIMIT_MESSAGE,
  MAX_BUSINESSES,
  buildCloudSnapshot,
  canAddBusiness,
  canShowPairing,
  completeDeviceChange,
  createCloudPairing,
  consumeCloudPairing,
  currentBundleTier,
  hasPairedDevice,
  isBusinessCountWithinTier,
  loadCloudDeviceRecords,
  mergeCloudRecords,
  normalizeNegativeStock,
  pruneCloudAudit,
  recordStamp,
  registerCloudDevice,
  requestDeviceChange,
  saveCloudDevices,
  tierBusinessLimit,
  tierForBusinessCount,
} from '../utils/cloudSync';
import { getActiveSeasonalMessage } from '../utils/seasonalMessages';

beforeEach(() => {
  localStorage.clear();
});

describe('cloud sync tiers', () => {
  test('the three business tiers are recognised', () => {
    expect(tierForBusinessCount(1)?.id).toBe('one');
    expect(tierForBusinessCount(5)?.id).toBe('small');
    expect(tierForBusinessCount(10)?.id).toBe('medium');
    expect(tierForBusinessCount(11)).toBeNull();
  });

  test('each bundle tier is a hard business-row limit', () => {
    expect(tierBusinessLimit('one')).toBe(1);
    expect(tierBusinessLimit('small')).toBe(5);
    expect(tierBusinessLimit('medium')).toBe(10);
    expect(MAX_BUSINESSES).toBe(10);
    expect(BUSINESS_LIMIT_MESSAGE).toContain('Contact admin');
  });

  test('a 2 to 5 bundle refuses a sixth business row', () => {
    expect(currentBundleTier()).toBe('small');
    expect(canAddBusiness(4, 'small')).toBe(true);
    expect(canAddBusiness(5, 'small')).toBe(false);
    expect(isBusinessCountWithinTier(5, 'small')).toBe(true);
    expect(isBusinessCountWithinTier(6, 'small')).toBe(false);
  });
});

describe('merge without overwriting', () => {
  test('a newer record replaces one row and keeps all other records', () => {
    const local = [
      { id: 'p1', name: 'Local rice', timestamp: 100 },
      { id: 'p2', name: 'Local beans', timestamp: 100 },
    ];
    const remote = [
      { id: 'p1', name: 'Phone rice', timestamp: 200 },
      { id: 'p3', name: 'Phone oil', timestamp: 200 },
    ];
    const merged = mergeCloudRecords(local, remote);
    expect(merged).toHaveLength(3);
    expect(merged.find((p) => p.id === 'p1')?.name).toBe('Phone rice');
    expect(merged.find((p) => p.id === 'p2')?.name).toBe('Local beans');
    expect(merged.find((p) => p.id === 'p3')?.name).toBe('Phone oil');
  });

  test('equal timestamps keep the local record, so a repeated send changes nothing', () => {
    const local = [{ id: 's1', receiptNo: 'LOCAL', timestamp: 500 }];
    const remote = [{ id: 's1', receiptNo: 'PHONE', timestamp: 500 }];
    expect(mergeCloudRecords(local, remote)[0].receiptNo).toBe('LOCAL');
    expect(recordStamp(local[0])).toBe(500);
  });

  test('a cloud deletion removes only that record', () => {
    const local = [{ id: 'e1', timestamp: 100 }, { id: 'e2', timestamp: 100 }];
    const remote = [{ id: 'e1', cloudDeleted: true, timestamp: 200 }];
    expect(mergeCloudRecords(local, remote).map((r) => r.id)).toEqual(['e2']);
  });

  test('merged history is ordered by date, oldest first', () => {
    const local = [{ id: 's2', timestamp: 300 }, { id: 's1', timestamp: 100 }];
    const remote = [{ id: 's3', timestamp: 200 }];
    expect(mergeCloudRecords(local, remote).map((r) => r.id)).toEqual(['s1', 's3', 's2']);
  });
});

describe('negative stock and audit retention', () => {
  test('an offline sale can leave stock below zero and asks for attention', () => {
    const product = normalizeNegativeStock({ id: 'p1', stockQty: -3 });
    expect(product.stockQty).toBe(-3);
    expect((product as any).cloudNeedsStockAttention).toBe(true);
  });

  test('only the cloud audit copy is older than 30 days', () => {
    const now = Date.now();
    const logs = [
      { id: 'old', timestamp: now - 31 * 24 * 60 * 60 * 1000 },
      { id: 'new', timestamp: now - 1000 },
    ];
    expect(pruneCloudAudit(logs).map((l) => l.id)).toEqual(['new']);
  });

  test('a snapshot keeps every record type but prunes only cloud audit history', () => {
    const now = Date.now();
    const snapshot = buildCloudSnapshot({
      businessId: 'shop-1',
      businesses: [{ id: 'shop-1', timestamp: 100 }],
      sales: [
        { id: 's2', timestamp: 300 },
        { id: 's1', timestamp: 200 },
        { id: 's0', timestamp: 100 },
      ],
      products: [{ id: 'p1', timestamp: 200 }],
      customers: [{ id: 'c1', timestamp: 200 }],
      debtEntries: [{ id: 'd1', timestamp: 200 }],
      expenditures: [{ id: 'x1', timestamp: 200 }],
      users: [{ id: 'u1', timestamp: 200 }],
      auditLogs: [
        { id: 'old', timestamp: now - 31 * 24 * 60 * 60 * 1000 },
        { id: 'new', timestamp: now - 1000 },
      ],
      transfers: [{ id: 't1', timestamp: 200 }],
      dayBook: [{ id: 'b1', timestamp: 200 }],
      revision: 1,
    });

    expect(snapshot.records.business[0].bundleTier).toBe('small');
    expect(snapshot.records.business[0].branchId).toBeTruthy();
    expect(snapshot.records.sale.map((sale) => sale.id)).toEqual(['s0', 's1', 's2']);
    expect(snapshot.records.audit.map((log) => log.id)).toEqual(['new']);
    expect(Object.keys(snapshot.records).sort()).toEqual([
      'audit',
      'business',
      'customer',
      'daybook',
      'debt',
      'device',
      'expense',
      'product',
      'sale',
      'transfer',
      'user',
    ]);
  });
});

describe('trusted devices and pairing', () => {
  test('only two admin devices can connect', () => {
    expect(
      registerCloudDevice({ id: 'pc', label: 'This computer', kind: 'computer' }).ok
    ).toBe(true);
    expect(
      registerCloudDevice({ id: 'phone', label: 'Phone', kind: 'paired' }).ok
    ).toBe(true);
    const third = registerCloudDevice({ id: 'other', label: 'Other', kind: 'paired' });
    expect(third.ok).toBe(false);
    expect(third.message).toContain('Contact admin');
  });

  test('a connected phone hides new pairing until admin requests a device change', () => {
    saveCloudDevices([{ id: 'pc', label: 'This computer', kind: 'computer', registeredAt: 100 }]);
    expect(canShowPairing()).toBe(true);
    registerCloudDevice({ id: 'phone-1', label: 'Phone', kind: 'paired' });
    expect(hasPairedDevice()).toBe(true);
    expect(canShowPairing()).toBe(false);

    const records = loadCloudDeviceRecords();
    expect(records.some((record) => record.id === 'phone-1')).toBe(true);

    const afterRequest = requestDeviceChange();
    expect(hasPairedDevice(afterRequest)).toBe(false);
    expect(canShowPairing(afterRequest)).toBe(true);
    expect(loadCloudDeviceRecords().some((record) => record.cloudDeleted === true)).toBe(true);

    const replacement = registerCloudDevice({ id: 'phone-2', label: 'New phone', kind: 'paired' });
    completeDeviceChange(replacement.devices);
    expect(hasPairedDevice()).toBe(true);
    expect(canShowPairing()).toBe(false);
  });

  test('a pairing code carries the business name without a visible address', () => {
    const pairing = createCloudPairing('Test Shop', 'Phone');
    expect(consumeCloudPairing(pairing.token)?.businessName).toBe('Test Shop');
    expect(consumeCloudPairing('wrong-token')).toBeNull();
  });
});

describe('seasonal greetings', () => {
  test('yuletide runs from 8 December to 3 January', () => {
    expect(getActiveSeasonalMessage(new Date('2026-12-08T10:00:00'))?.tone).toBe('christmas');
    expect(getActiveSeasonalMessage(new Date('2027-01-03T10:00:00'))?.tone).toBe('christmas');
    expect(getActiveSeasonalMessage(new Date('2027-01-04T10:00:00'))).toBeNull();
  });

  test('ramadan greeting starts three days early and ends three days after Eid', () => {
    expect(getActiveSeasonalMessage(new Date('2027-02-05T10:00:00'))?.tone).toBe('ramadan');
    expect(getActiveSeasonalMessage(new Date('2027-03-12T10:00:00'))?.tone).toBe('ramadan');
  });

  test('sallah greeting uses the moon, star and mosque marks', () => {
    const sallah = getActiveSeasonalMessage(new Date('2027-05-16T10:00:00'));
    expect(sallah?.tone).toBe('sallah');
    expect(sallah?.lead).toContain('🌙');
    expect(sallah?.trail).toContain('🕌');
  });
});
