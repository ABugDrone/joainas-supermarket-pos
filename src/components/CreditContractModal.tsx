import React from 'react';
import { FileText, X } from 'lucide-react';
import { NumberInput } from './NumberInput';
import { formatMoney, getCurrencyCode } from '../utils/currency';

interface Props {
  customerName: string;
  total: number;
  onConfirm: (partPayment: number, dueDate: string) => void;
  onClose: () => void;
}

export const CreditContractModal: React.FC<Props> = ({
  customerName,
  total,
  onConfirm,
  onClose,
}) => {
  const currency = getCurrencyCode();
  const [partPayment, setPartPayment] = React.useState(0);
  const [dueDate, setDueDate] = React.useState('');

  const amount = Math.max(0, Number(total) || 0);
  const paid = Math.max(0, Math.min(amount, Number(partPayment) || 0));
  const balance = Math.max(0, amount - paid);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onConfirm(paid, dueDate);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-primary)]">
              <FileText className="w-5 h-5" /> Customer credit contract
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Stock leaves now. Record what was paid and when the balance should be settled.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">Customer</span>
            <span className="font-bold text-[var(--text-primary)]">{customerName}</span>
          </div>
          <div className="mt-2 flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">Sale total</span>
            <span className="font-black text-[var(--text-primary)]">{formatMoney(amount, currency)}</span>
          </div>
          <div className="mt-1 flex justify-between gap-3">
            <span className="text-[var(--text-secondary)]">Balance after part payment</span>
            <span className="font-black text-amber-500">{formatMoney(balance, currency)}</span>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-[var(--text-secondary)]">
              Part payment now ({currency})
            </span>
            <NumberInput
              min={0}
              max={amount}
              value={partPayment}
              onValueChange={setPartPayment}
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)] outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-[var(--text-secondary)]">
              Settlement date (optional)
            </span>
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)] outline-none"
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm font-bold text-[var(--text-secondary)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-color)] px-4 py-2 text-sm font-black text-white"
          >
            Save contract
          </button>
        </div>
      </form>
    </div>
  );
};

