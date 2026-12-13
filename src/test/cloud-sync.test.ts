import { beforeEach, describe, expect, test } from 'vitest';
import {
  BUSINESS_LIMIT_MESSAGE,
  MAX_BUSINESSES,
  canAddBusiness,
  createCloudPairing,
  consumeCloudPairing,
  mergeCloudRecords,
  normalizeNegativeStock,
  pruneCloudAudit,
  recordStamp,
  registerCloudDevice,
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

  test('an eleventh business is blocked with the plain upgrade message', () => {
    expect(canAddBusiness(9)).toBe(true);
    expect(canAddBusiness(10)).toBe(false);
    expect(MAX_BUSINESSES).toBe(10);
    expect(BUSINESS_LIMIT_MESSAGE).toContain('Contact admin');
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
