// Confirmed calculated Islamic dates for the next ten years.
// Source: Fiqh Council of North America Islamic Calendar 1440-1467 AH,
// cross-checked against timeanddate listings for 2026-2030. Local moon
// sighting can move a date by one day, so these are refreshed yearly.

export const SEASONAL_SOURCE =
  'Fiqh Council of North America calculated calendar, confirmed annually before each new year.';

export interface RamadanYear {
  ramadanStart: string;
  eidAlFitr: string;
  eidAlAdha: string;
}

export const RAMADAN_YEARS: readonly RamadanYear[] = [
  { ramadanStart: '2026-02-18', eidAlFitr: '2026-03-20', eidAlAdha: '2026-05-27' },
  { ramadanStart: '2027-02-08', eidAlFitr: '2027-03-09', eidAlAdha: '2027-05-16' },
  { ramadanStart: '2028-01-28', eidAlFitr: '2028-02-26', eidAlAdha: '2028-05-05' },
  { ramadanStart: '2029-01-16', eidAlFitr: '2029-02-14', eidAlAdha: '2029-04-24' },
  { ramadanStart: '2030-01-05', eidAlFitr: '2030-02-04', eidAlAdha: '2030-04-13' },
  { ramadanStart: '2030-12-26', eidAlFitr: '2031-01-24', eidAlAdha: '2031-04-02' },
  { ramadanStart: '2031-12-15', eidAlFitr: '2032-01-14', eidAlAdha: '2032-03-22' },
  { ramadanStart: '2032-12-04', eidAlFitr: '2033-01-02', eidAlAdha: '2033-03-11' },
  { ramadanStart: '2033-11-23', eidAlFitr: '2033-12-23', eidAlAdha: '2034-03-01' },
  { ramadanStart: '2034-11-12', eidAlFitr: '2034-12-12', eidAlAdha: '2035-02-18' },
  { ramadanStart: '2035-11-01', eidAlFitr: '2035-12-01', eidAlAdha: '2036-02-07' },
  { ramadanStart: '2036-10-20', eidAlFitr: '2036-11-19', eidAlAdha: '2037-01-26' },
];

export const CHRISTMAS_START = '12-08';
export const CHRISTMAS_END = '01-03';
export const ANNUAL_CONFIRM_MONTH = 10;
