import {
  ANNUAL_CONFIRM_MONTH,
  CHRISTMAS_END,
  CHRISTMAS_START,
  RAMADAN_YEARS,
  SEASONAL_SOURCE,
} from '../config/seasonalDates';

export type SeasonalTone = 'christmas' | 'ramadan' | 'sallah';

export interface SeasonalMessage {
  id: string;
  tone: SeasonalTone;
  start: string;
  end: string;
  lead: string;
  message: string;
  trail: string;
  source: string;
}

const dayMs = 24 * 60 * 60 * 1000;

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const buildWindows = (): SeasonalMessage[] => {
  const windows: SeasonalMessage[] = [];
  RAMADAN_YEARS.forEach((year, index) => {
    windows.push({
      id: `ramadan-${index}`,
      tone: 'ramadan',
      start: addDays(year.ramadanStart, -3),
      end: addDays(year.eidAlFitr, 3),
      lead: '🌙⭐🕌',
      message:
        'A warm Ramadan wish from Dronebug Technologies and Services. May your days be peaceful, your business flourish and your kindness return to you.',
      trail: '🕌⭐🌙',
      source: SEASONAL_SOURCE,
    });
    windows.push({
      id: `sallah-${index}`,
      tone: 'sallah',
      start: addDays(year.eidAlAdha, -3),
      end: addDays(year.eidAlAdha, 3),
      lead: '🌙⭐🕌',
      message:
        'Happy Sallah from Dronebug Technologies and Services. May your celebration be joyful, your home full of peace and your business grow steadily.',
      trail: '🕌⭐🌙',
      source: SEASONAL_SOURCE,
    });
  });
  return windows;
};

export const SEASONAL_WINDOWS: readonly SeasonalMessage[] = buildWindows();

export const CHRISTMAS_MESSAGE: SeasonalMessage = {
  id: 'yuletide',
  tone: 'christmas',
  start: CHRISTMAS_START,
  end: CHRISTMAS_END,
  lead: '🎅❄️🎄',
  message:
    'A warm yuletide wish from Dronebug Technologies and Services. May your shop be busy, your customers happy and your home filled with cheer.',
  trail: '🎄❄️🎅',
  source: 'Observed annually from the second week of December through 3 January.',
};

const isoDay = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const md = (date: Date): string => isoDay(date).slice(5);

function isWithin(day: string, start: string, end: string): boolean {
  if (start.length === 5) {
    const current = day.slice(5);
    return start <= end
      ? current >= start && current <= end
      : current >= start || current <= end;
  }
  return day >= start && day <= end;
}

export function getActiveSeasonalMessage(now: Date = new Date()): SeasonalMessage | null {
  const day = isoDay(now);
  if (isWithin(day, CHRISTMAS_START, CHRISTMAS_END)) return CHRISTMAS_MESSAGE;
  return SEASONAL_WINDOWS.find((window) => isWithin(day, window.start, window.end)) || null;
}

export function isAnnualConfirmationDue(now: Date = new Date()): boolean {
  return now.getMonth() + 1 === ANNUAL_CONFIRM_MONTH;
}
