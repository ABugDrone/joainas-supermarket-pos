import React from 'react';
import { loadPrinterConfig } from '../utils/storage';
import { formatMoney } from '../utils/currency';
import { BRAND_EXPANSION, BRANDED_NAME_LINE } from '../config/edition';
import { LedgerView, LedgerRow } from '../utils/ledger';

interface LedgerPaperProps {
  view: LedgerView;
  id?: string;
  periodLabel: string;
  currency?: string;
}

const formatDisplayDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00`);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

const rowClass = (row: LedgerRow): string => {
  switch (row.kind) {
    case 'opening':
      return 'bg-gray-100 font-bold border-y border-gray-400';
    case 'close':
      return 'font-black border-t border-gray-500';
    case 'total':
      return 'bg-gray-100 font-black border-y-2 border-black';
    case 'brought-down':
      return 'font-black border-b-2 border-black';
    default:
      return 'border-b border-gray-300';
  }
};

/** Traditional four-column ledger sheet with the Financial Statement head/foot. */
export const LedgerPaper: React.FC<LedgerPaperProps> = ({ view, id, periodLabel, currency }) => {
  let businessName = '';
  let businessAddress = '';
  let businessPhone = '';
  let logoSrc = '/logo.png';
  try {
    const cfg = loadPrinterConfig();
    if (cfg) {
      businessName = cfg.businessName || cfg.storeName || businessName;
      businessAddress = cfg.address || '';
      businessPhone = cfg.phone || '';
      logoSrc = cfg.logoDataUrl || '/logo.png';
    }
  } catch {}

  const money = (n: number) => (n ? formatMoney(n, currency) : '');

  return (
    <div
      id={id}
      data-paper="a4"
      className="bg-white text-black mx-auto"
      style={{
        width: '210mm',
        minHeight: '297mm',
        fontFamily: "'Segoe UI', Arial, Helvetica, sans-serif",
        padding: '18mm 16mm',
        boxSizing: 'border-box',
      }}
    >
      {/* Letterhead — identical source to FinancialStatementPaper */}
      <div className="text-center border-b-2 border-black pb-4 mb-6">
        <img
          src={logoSrc}
          alt="Business logo"
          className="mx-auto mb-2 block"
          style={{ width: '28mm', maxHeight: '28mm', objectFit: 'contain' }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
        <h1 className="text-2xl font-black tracking-tight text-black">
          {businessName || BRANDED_NAME_LINE}
        </h1>
        <p className="text-[11px] font-bold text-gray-800 uppercase tracking-wider mt-1">
          {BRAND_EXPANSION}
        </p>
        <p className="text-[11px] font-bold text-gray-800 uppercase tracking-wider mt-1">
          Sales Journal — Stock &amp; Sales Account
        </p>
        <p className="text-[11px] text-gray-700 mt-1">
          {view.mode === 'daily' ? 'For the Day' : 'For the Period'}: <strong>{periodLabel}</strong>
        </p>
        <p className="text-[10px] text-gray-600 mt-1">
          Books opened {formatDisplayDate(view.bookOpenedDate)} · Balance carried forward daily
        </p>
        {businessAddress && <p className="text-[10px] text-gray-600 mt-1.5">{businessAddress}</p>}
        {businessPhone && <p className="text-[10px] text-gray-600">Tel: {businessPhone}</p>}
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-4 gap-2 mb-5 text-[10px]">
        <div className="border border-gray-400 p-2">
          <div className="font-bold uppercase text-gray-700">Opening Stock</div>
          <div className="font-black">{money(view.opening)}</div>
        </div>
        <div className="border border-gray-400 p-2">
          <div className="font-bold uppercase text-gray-700">Added Stock</div>
          <div className="font-black">{money(view.restockTotal)}</div>
        </div>
        <div className="border border-gray-400 p-2">
          <div className="font-bold uppercase text-gray-700">Total Sales</div>
          <div className="font-black">{money(view.salesTotal)}</div>
        </div>
        <div className="border-2 border-black p-2">
          <div className="font-bold uppercase text-gray-700">Balance c/d</div>
          <div className="font-black">{money(view.closing)}</div>
        </div>
      </div>

      {/* Four columns only: Date | Items | Debit | Credit */}
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="border-y-2 border-black bg-gray-100 text-left">
            <th className="py-2 px-2 w-[19%] uppercase">Date</th>
            <th className="py-2 px-2 uppercase">Items</th>
            <th className="py-2 px-2 w-[21%] text-right uppercase">Debit</th>
            <th className="py-2 px-2 w-[21%] text-right uppercase">Credit</th>
          </tr>
        </thead>
        <tbody>
          {view.rows.map((row, idx) => (
            <React.Fragment key={`${row.kind}-${idx}`}>
              <tr className={rowClass(row)}>
                <td className="py-1.5 px-2 align-top whitespace-nowrap">{row.date}</td>
                <td className="py-1.5 px-2 align-top">{row.item}</td>
                <td className="py-1.5 px-2 text-right align-top font-bold">{money(row.debit)}</td>
                <td className="py-1.5 px-2 text-right align-top font-bold">{money(row.credit)}</td>
              </tr>
              {row.note && (
                <tr className="border-b border-gray-200">
                  <td />
                  <td className="py-0.5 px-2 italic text-[9px] text-gray-600">{row.note}</td>
                  <td /><td />
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      <p className="text-[10px] text-gray-600 mt-5">
        Opening stock is valued at retail price. Sales are net of all discounts and split into
        Cash, POS/Card, Transfer and Credit. Balance c/d (Value of Stock − Total Sales) becomes
        Balance b/d for the next 24 hours until another inventory addition.
      </p>

      {/* Same footer as the Financial Statement */}
      <div className="mt-10 pt-6 border-t border-dashed border-gray-400 flex justify-between text-[11px] text-gray-800">
        <div>
          <p className="font-bold">Audited By:</p>
          <p className="mt-8 border-t border-dashed border-gray-600 pt-1 w-56">Store Manager / Accountant Signature</p>
        </div>
        <div className="text-right">
          <p className="font-bold">Software Developer Verification:</p>
          <p className="mt-1 font-semibold">NerryLinks Global Service Store</p>
          <p>dronebugtechnologies@gmail.com</p>
        </div>
      </div>
      <p className="text-center text-[9px] text-gray-600 mt-8">
        Copyright of DroneBug Technologies &amp; Services. All rights reserved 2026 (Contact: +2347035716349)
      </p>
    </div>
  );
};
