// Annual confirmation helper. Run each October (or from a scheduled job):
//   node scripts/refresh-seasonal-dates.mjs
// It fetches the source calendar and checks the bundled dates are still present.

import { readFile } from 'node:fs/promises';

const encoded = (process.env.HIDDEN_SEASONAL_CALENDAR || '').trim();
const SOURCE = encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
const FILE = new URL('../src/config/seasonalDates.ts', import.meta.url);

if (!SOURCE) {
  console.error('Seasonal calendar address is not configured.');
  process.exit(1);
}

const text = await readFile(FILE, 'utf8');
const dates = [...new Set(text.match(/\d{4}-\d{2}-\d{2}/g) || [])];

const response = await fetch(SOURCE);
if (!response.ok) {
  console.error(`Could not confirm the calendar (status ${response.status}).`);
  process.exit(1);
}
const html = await response.text();
const normalised = html.replace(/\s+/g, ' ');

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
let missing = 0;
for (const iso of dates) {
  const [year, month, day] = iso.split('-').map(Number);
  const written = `${monthNames[month - 1]} ${String(day).padStart(2, '0')}, ${year}`;
  if (!normalised.includes(written)) {
    console.warn(`Needs review: ${iso} (${written})`);
    missing += 1;
  }
}
if (missing === 0) console.log(`Confirmed ${dates.length} seasonal dates.`);
else console.warn(`${missing} of ${dates.length} dates need manual review from moon sighting.`);
