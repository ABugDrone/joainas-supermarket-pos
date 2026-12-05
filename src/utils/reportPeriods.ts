/** v2.1.4 — date windows for offline business packs. All dates are LOCAL
 * YYYY-MM-DD strings, matching the dates stored on sales and expenses. */

export type DailyPackPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'all';

export const DAILY_PACK_PERIODS: Array<{ id: DailyPackPeriod; label: string }> = [
  { id: 'daily', label: 'Daily (today)' },
  { id: 'weekly', label: 'Weekly (last 7 days)' },
  { id: 'monthly', label: 'Monthly (this month)' },
  { id: 'quarterly', label: 'Quarterly (this quarter)' },
  { id: 'yearly', label: 'Yearly (this year)' },
  { id: 'all', label: 'All records' },
];

export interface PeriodWindow {
  period: DailyPackPeriod;
  label: string;
  from: string;
  to: string;
}

const day = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function dailyPackWindow(period: DailyPackPeriod, now = new Date()): PeriodWindow {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const label = DAILY_PACK_PERIODS.find((p) => p.id === period)?.label || 'All records';

  if (period === 'all') {
    return { period, label, from: '', to: day(today) };
  }
  if (period === 'weekly') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { period, label, from: day(start), to: day(today) };
  }
  if (period === 'monthly') {
    return {
      period, label,
      from: day(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: day(today),
    };
  }
  if (period === 'quarterly') {
    const firstMonth = Math.floor(now.getMonth() / 3) * 3;
    return {
      period, label,
      from: day(new Date(now.getFullYear(), firstMonth, 1)),
      to: day(today),
    };
  }
  if (period === 'yearly') {
    return { period, label, from: day(new Date(now.getFullYear(), 0, 1)), to: day(today) };
  }
  return { period: 'daily', label, from: day(today), to: day(today) };
}

/** Records with no saved date are kept so legacy rows are never dropped. */
export function inPeriod(date: string | undefined | null, window: PeriodWindow): boolean {
  const value = String(date || '').slice(0, 10);
  if (!value) return true;
  if (window.period === 'all') return true;
  return value >= window.from && value <= window.to;
}
