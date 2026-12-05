import React from 'react';
import {
  ArrowLeftRight,
  Check,
  Clock3,
  NotebookPen,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  X,
} from 'lucide-react';
import { Capability, DayBookEntry, Expenditure, Product } from '../types';
import {
  addDayBookEntry,
  approveDayBookEntry,
  deleteDayBookEntry,
  loadDayBook,
  saveDayBook,
} from '../utils/storage';
import { formatMoney, getCurrencyCode } from '../utils/currency';

type Kind = 'sale' | 'expense';

const CATEGORIES: Expenditure['category'][] = [
  'Cold Room & Power',
  'Transport & Freight',
  'Salaries & Staff',
  'Packaging & Bags',
  'Maintenance',
  'Miscellaneous',
];

const METHODS = ['Cash', 'Transfer', 'POS/Card', 'Credit'];

interface Props {
  products: Product[];
  currentUser: string;
  currentUserRole: string;
  capabilities: Capability[];
  onDataReset: () => void;
}

export const DayBook: React.FC<Props> = ({
  products,
  currentUser,
  currentUserRole,
  capabilities,
  onDataReset,
}) => {
  const [entries, setEntries] = React.useState<DayBookEntry[]>(() => loadDayBook());
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [kind, setKind] = React.useState<Kind>('sale');
  const [productId, setProductId] = React.useState('');
  const [quantity, setQuantity] = React.useState('1');
  const [rate, setRate] = React.useState('');
  const [customerName, setCustomerName] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState('Cash');
  const [expenseCategory, setExpenseCategory] = React.useState<Expenditure['category']>('Miscellaneous');
  const [description, setDescription] = React.useState('');
  const [note, setNote] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'draft' | 'approved'>('all');

  const currency = getCurrencyCode();
  const isAdmin = currentUserRole === 'System Admin' || capabilities.includes('admin');
  const canApprove = isAdmin;

  const refresh = () => {
    setEntries(loadDayBook());
    onDataReset();
  };

  const nowStamp = () => {
    const d = new Date();
    return {
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      time: d.toTimeString().slice(0, 8),
      timestamp: d.getTime(),
    };
  };

  const openNew = () => {
    setEditing(null);
    setKind('sale');
    setProductId(products[0]?.id || '');
    setQuantity('1');
    setRate('');
    setCustomerName('');
    setPaymentMethod('Cash');
    setExpenseCategory('Miscellaneous');
    setDescription('');
    setNote('');
    setFormOpen(true);
  };

  const openEdit = (entry: DayBookEntry) => {
    if (entry.status === 'approved') return;
    setEditing(entry.id);
    setKind(entry.kind);
    setProductId(entry.productId || '');
    setQuantity(String(entry.quantity ?? 1));
    setRate(String(entry.rate ?? ''));
    setCustomerName(entry.customerName || '');
    setPaymentMethod(entry.paymentMethod || 'Cash');
    setExpenseCategory(entry.expenseCategory || 'Miscellaneous');
    setDescription(entry.description || '');
    setNote(entry.note || '');
    setFormOpen(true);
  };

  const saveEntry = () => {
    const stamp = nowStamp();
    const product = products.find((p) => p.id === productId);
    const qty = Math.max(1, Math.trunc(Number(quantity) || 1));
    const price = Math.max(0, Number(rate) || 0);
    const existing = entries.find((e) => e.id === editing);
    const amount = kind === 'sale' ? qty * price : Math.max(0, Number(rate) || 0);
    const entry: DayBookEntry = {
      id: existing?.id || `day-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      kind,
      status: 'draft',
      // Date and time are assigned once and never changed by the edit form.
      date: existing?.date || stamp.date,
      time: existing?.time || stamp.time,
      timestamp: existing?.timestamp || stamp.timestamp,
      productId: kind === 'sale' ? productId : undefined,
      barcode: kind === 'sale' ? product?.barcode : undefined,
      productName: kind === 'sale' ? product?.name : undefined,
      quantity: kind === 'sale' ? qty : undefined,
      rate: price,
      amount,
      paymentMethod: kind === 'sale' ? (paymentMethod as DayBookEntry['paymentMethod']) : undefined,
      customerName: kind === 'sale' ? customerName || undefined : undefined,
      expenseCategory: kind === 'expense' ? expenseCategory : undefined,
      description: kind === 'expense' ? description || undefined : undefined,
      note: note || undefined,
    };
    if (existing) saveDayBook(entries.map((e) => (e.id === existing.id ? entry : e)));
    else addDayBookEntry(entry);
    setFormOpen(false);
    refresh();
  };

  const handleApprove = async (entry: DayBookEntry) => {
    if (!canApprove) return;
    await approveDayBookEntry(entry.id, currentUser, currentUserRole as any);
    refresh();
  };

  const visible = entries.filter((e) => filter === 'all' || e.status === filter);
  const drafts = entries.filter((e) => e.status === 'draft').length;

  return (
    <div className="h-full overflow-y-auto p-4 lg:p-6 bg-[var(--bg-app)]">
      <header className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <NotebookPen className="w-5 h-5" /> Day Book
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Write down what happened, then let the Admin approve it into real records.
          </p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-lg bg-[var(--accent-color)] text-white text-sm font-black flex items-center gap-2 hover:opacity-90"
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </header>

      <div className="mb-4 flex gap-2 text-xs">
        {(['all', 'draft', 'approved'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg font-bold capitalize border ${
              filter === f
                ? 'bg-[var(--accent-color)] text-white border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-color)]'
            }`}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto text-[var(--text-muted)] font-semibold">{drafts} awaiting approval</span>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center gap-2 text-[11px] font-bold text-[var(--text-muted)]">
          <Clock3 className="w-3.5 h-3.5" /> Date and time are fixed once an entry is written.
        </div>
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-muted)]">
            No entries yet. Tap <strong>Add Entry</strong> to write one.
          </div>
        ) : (
          <ul>
            {visible.map((entry) => (
              <li
                key={entry.id}
                className="border-b border-[var(--border-color)] last:border-0 px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-[var(--bg-hover)]"
              >
                <button onClick={() => openEdit(entry)} className="text-left flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    {entry.kind === 'sale' ? (
                      <ReceiptText className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ArrowLeftRight className="w-4 h-4 text-rose-400" />
                    )}
                    <span className="font-black text-[var(--text-primary)]">
                      {entry.kind === 'sale'
                        ? `${entry.productName || 'Product'} × ${entry.quantity || 0}`
                        : entry.description || 'Expense'}
                    </span>
                    {entry.status === 'approved' ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600/20 text-emerald-400 text-[10px] font-black">
                        APPROVED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1">
                    {entry.date} {entry.time} · {entry.kind === 'sale' ? entry.paymentMethod : entry.expenseCategory}
                    {entry.note ? ` · ${entry.note}` : ''}
                  </div>
                </button>
                <span className="font-black text-[var(--text-primary)]">{formatMoney(entry.amount, currency)}</span>
                {entry.status === 'draft' && (
                  <>
                    <button
                      onClick={() => openEdit(entry)}
                      title="Edit details"
                      className="p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {canApprove && (
                      <button
                        onClick={() => void handleApprove(entry)}
                        title="Approve into a real record"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    <button
                      onClick={() => {
                        deleteDayBookEntry(entry.id);
                        refresh();
                      }}
                      title="Delete draft"
                      className="p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-[var(--text-primary)] flex items-center gap-2">
                <NotebookPen className="w-4 h-4" /> {editing ? 'Edit' : 'New'} Day Book entry
              </h2>
              <button onClick={() => setFormOpen(false)} className="text-[var(--text-muted)]"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mb-4">
              Date and time are recorded automatically and cannot be changed.
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="col-span-2">
                <span className="block text-[11px] text-[var(--text-secondary)] mb-1">What did you do?</span>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as Kind)}
                  className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]"
                >
                  <option value="sale">Sale</option>
                  <option value="expense">Expense</option>
                </select>
              </label>
              {kind === 'sale' ? (
                <>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Product</span>
                    <select
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]"
                    >
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.barcode || 'no barcode'})</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Quantity</span>
                    <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Price / unit</span>
                    <input type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Payment method</span>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                      {METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Customer (optional)</span>
                    <input value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                </>
              ) : (
                <>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Expense type</span>
                    <select value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value as Expenditure['category'])}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Description</span>
                    <input value={description} onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Amount</span>
                    <input type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                </>
              )}
              <label className="col-span-2">
                <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Note (optional)</span>
                <input value={note} onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border border-[var(--border-color)] text-sm font-bold text-[var(--text-secondary)]">Cancel</button>
              <button onClick={saveEntry} className="px-4 py-2 rounded-lg bg-[var(--accent-color)] text-white text-sm font-black">Save Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
