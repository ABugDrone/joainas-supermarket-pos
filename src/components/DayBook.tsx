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
import { Capability, Customer, DayBookEntry, DayBookItem, Expenditure, Product } from '../types';
import {
  addDayBookEntry,
  approveDayBookEntry,
  deleteDayBookEntry,
  loadDayBook,
  saveDayBook,
} from '../utils/storage';
import { formatMoney, getCurrencyCode } from '../utils/currency';
import { CreditContractModal } from './CreditContractModal';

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

interface DraftItem {
  key: string;
  productId: string;
  quantity: string;
  rate: string;
}

interface CreditDetails {
  partPayment: number;
  settlementDate: string;
}

interface Props {
  products: Product[];
  customers: Customer[];
  currentUser: string;
  currentUserRole: string;
  capabilities: Capability[];
  onDataReset: () => void;
}

const makeItem = (product?: Product): DraftItem => ({
  key: `line-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
  productId: product?.id || '',
  quantity: '1',
  rate: product ? String(product.retailPrice || 0) : '',
});

export const DayBook: React.FC<Props> = ({
  products,
  customers,
  currentUser,
  currentUserRole,
  capabilities,
  onDataReset,
}) => {
  const [entries, setEntries] = React.useState<DayBookEntry[]>(() => loadDayBook());
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [kind, setKind] = React.useState<Kind>('sale');
  const [draftItems, setDraftItems] = React.useState<DraftItem[]>([makeItem(products[0])]);
  const [saleDate, setSaleDate] = React.useState('');
  const [saleTime, setSaleTime] = React.useState('');
  const [customerId, setCustomerId] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState('Cash');
  const [expenseCategory, setExpenseCategory] = React.useState<Expenditure['category']>('Miscellaneous');
  const [description, setDescription] = React.useState('');
  const [note, setNote] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'draft' | 'approved'>('all');
  const [creditModalOpen, setCreditModalOpen] = React.useState(false);

  const currency = getCurrencyCode();
  const isAdmin = currentUserRole === 'System Admin' || capabilities.includes('admin');
  const canApprove = isAdmin;

  const refresh = () => {
    setEntries(loadDayBook());
    onDataReset();
  };

  const currentStamp = () => {
    const d = new Date();
    return {
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      time: d.toTimeString().slice(0, 8),
      timestamp: d.getTime(),
    };
  };

  const resolveStamp = (existing?: DayBookEntry) => {
    const now = currentStamp();
    if (existing) {
      return {
        date: existing.date || now.date,
        time: existing.time || now.time,
        timestamp: Number(existing.timestamp) || now.timestamp,
      };
    }
    if (kind !== 'sale' || (!saleDate && !saleTime)) return now;
    const date = saleDate || now.date;
    const time = saleTime ? `${saleTime.slice(0, 5)}:00` : now.time;
    const parsed = new Date(`${date}T${time}`).getTime();
    return {
      date,
      time,
      timestamp: Number.isFinite(parsed) ? parsed : now.timestamp,
    };
  };

  const openNew = () => {
    setEditing(null);
    setKind('sale');
    setDraftItems([makeItem(products[0])]);
    setSaleDate('');
    setSaleTime('');
    setCustomerId('');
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
    const source = entry.items?.length
      ? entry.items
      : [{
          productId: entry.productId || '',
          quantity: entry.quantity || 1,
          rate: entry.rate || 0,
          amount: entry.amount,
        }];
    setDraftItems(source.map((line) => ({
      key: makeItem().key,
      productId: line.productId,
      quantity: String(line.quantity || 1),
      rate: String(line.rate || 0),
    })));
    setSaleDate(entry.kind === 'sale' ? entry.date || '' : '');
    setSaleTime(entry.kind === 'sale' ? (entry.time || '').slice(0, 5) : '');
    setCustomerId(entry.customerId || '');
    setPaymentMethod(entry.paymentMethod || 'Cash');
    setExpenseCategory(entry.expenseCategory || 'Miscellaneous');
    setDescription(entry.description || '');
    setNote(entry.note || '');
    setFormOpen(true);
  };

  const buildLines = (): DayBookItem[] => draftItems.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    const qty = Math.max(1, Math.trunc(Number(line.quantity) || 1));
    const rate = Math.max(0, Number(line.rate) || 0);
    return {
      productId: line.productId,
      barcode: product?.barcode,
      productName: product?.name || 'Unknown item',
      quantity: qty,
      rate,
      amount: qty * rate,
    };
  });

  const serialNote = (lines: DayBookItem[], total: number) =>
    [
      ...lines.map((line, index) =>
        `${index + 1}. ${line.productName} × ${line.quantity} @ ${formatMoney(line.rate, currency)} = ${formatMoney(line.amount, currency)}`
      ),
      `TOTAL: ${formatMoney(total, currency)}`,
    ].join('\n');

  const saveEntry = (credit?: CreditDetails) => {
    const stamp = resolveStamp(entries.find((e) => e.id === editing));
    const existing = entries.find((e) => e.id === editing);
    const lines = kind === 'sale' ? buildLines() : [];
    if (kind === 'sale' && lines.length === 0) {
      window.alert('Add at least one inventory item before saving this sale.');
      return;
    }
    if (kind === 'sale' && lines.some((line) => !line.productId)) {
      window.alert('Choose an inventory item for every line before saving.');
      return;
    }
    if (kind === 'sale' && paymentMethod === 'Credit' && !credit) {
      setCreditModalOpen(true);
      return;
    }
    if (kind === 'sale' && paymentMethod === 'Credit' && !customerId) {
      window.alert('Choose the customer before saving a credit sale.');
      setCreditModalOpen(false);
      return;
    }

    const saleTotal = lines.reduce((sum, line) => sum + line.amount, 0);
    const amount = kind === 'sale' ? saleTotal : Math.max(0, Number(draftItems[0]?.rate) || 0);
    const entry: DayBookEntry = {
      id: existing?.id || `day-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      kind,
      status: 'draft',
      date: stamp.date,
      time: stamp.time,
      timestamp: stamp.timestamp,
      items: kind === 'sale' ? lines : undefined,
      productId: kind === 'sale' ? lines[0]?.productId : undefined,
      barcode: kind === 'sale' ? lines[0]?.barcode : undefined,
      productName: kind === 'sale' ? lines[0]?.productName : undefined,
      quantity: kind === 'sale' ? lines.reduce((sum, line) => sum + line.quantity, 0) : undefined,
      rate: kind === 'sale' ? lines[0]?.rate : amount,
      amount,
      paymentMethod: kind === 'sale' ? (paymentMethod as DayBookEntry['paymentMethod']) : undefined,
      customerId: kind === 'sale' && paymentMethod === 'Credit' ? customerId : undefined,
      customerName: kind === 'sale' ? (customers.find((c) => c.id === customerId)?.fullName || undefined) : undefined,
      partPayment: kind === 'sale' && paymentMethod === 'Credit' ? credit?.partPayment : undefined,
      settlementDate: kind === 'sale' && paymentMethod === 'Credit' ? credit?.settlementDate : undefined,
      expenseCategory: kind === 'expense' ? expenseCategory : undefined,
      description: kind === 'expense' ? description || undefined : undefined,
      note: kind === 'sale' ? serialNote(lines, saleTotal) : note || undefined,
    };
    if (existing) saveDayBook(entries.map((e) => (e.id === existing.id ? entry : e)));
    else addDayBookEntry(entry);
    setFormOpen(false);
    setCreditModalOpen(false);
    refresh();
  };

  const handleApprove = async (entry: DayBookEntry) => {
    if (!canApprove) return;
    await approveDayBookEntry(entry.id, currentUser, currentUserRole as any);
    refresh();
  };

  const visible = entries.filter((e) => filter === 'all' || e.status === filter);
  const drafts = entries.filter((e) => e.status === 'draft').length;
  const draftTotal = kind === 'sale'
    ? buildLines().reduce((sum, line) => sum + line.amount, 0)
    : Math.max(0, Number(draftItems[0]?.rate) || 0);

  const updateDraftItem = (key: string, patch: Partial<DraftItem>) => {
    setDraftItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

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
        <button onClick={openNew} className="px-4 py-2 rounded-lg bg-[var(--accent-color)] text-white text-sm font-black flex items-center gap-2 hover:opacity-90">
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
          <Clock3 className="w-3.5 h-3.5" /> The written date and time are kept after approval. Sales can be backdated here.
        </div>
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-muted)]">
            No entries yet. Tap <strong>Add Entry</strong> to write one.
          </div>
        ) : (
          <ul>
            {visible.map((entry) => (
              <li key={entry.id} className="border-b border-[var(--border-color)] last:border-0 px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-[var(--bg-hover)]">
                <button onClick={() => openEdit(entry)} className="text-left flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    {entry.kind === 'sale' ? <ReceiptText className="w-4 h-4 text-emerald-400" /> : <ArrowLeftRight className="w-4 h-4 text-rose-400" />}
                    <span className="font-black text-[var(--text-primary)]">
                      {entry.kind === 'sale'
                        ? `${entry.items?.length || 1} sale line(s) — ${formatMoney(entry.amount, currency)}`
                        : entry.description || 'Expense'}
                    </span>
                    {entry.status === 'approved' ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600/20 text-emerald-400 text-[10px] font-black">APPROVED</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black">DRAFT</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1">
                    {entry.date} {entry.time} · {entry.kind === 'sale' ? entry.paymentMethod : entry.expenseCategory}
                  </div>
                  {entry.note && <div className="mt-1 text-[10px] text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">{entry.note}</div>}
                </button>
                <span className="font-black text-[var(--text-primary)]">{formatMoney(entry.amount, currency)}</span>
                {entry.status === 'draft' && (
                  <>
                    <button onClick={() => openEdit(entry)} title="Edit details" className="p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)]"><Pencil className="w-3.5 h-3.5" /></button>
                    {canApprove && (
                      <button onClick={() => void handleApprove(entry)} title="Approve into a real record" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    <button onClick={() => { deleteDayBookEntry(entry.id); refresh(); }} title="Delete draft" className="p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-color)] text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-2xl p-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-[var(--text-primary)] flex items-center gap-2">
                <NotebookPen className="w-4 h-4" /> {editing ? 'Edit' : 'New'} Day Book entry
              </h2>
              <button onClick={() => setFormOpen(false)} className="text-[var(--text-muted)]"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mb-4">
              Sales can be backdated by choosing the original date and time. Leave both blank for now.
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="col-span-2">
                <span className="block text-[11px] text-[var(--text-secondary)] mb-1">What did you do?</span>
                <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                  <option value="sale">Sale</option>
                  <option value="expense">Expense</option>
                </select>
              </label>

              {kind === 'sale' ? (
                <>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Sale date (optional)</span>
                    <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Sale time (optional)</span>
                    <input type="time" value={saleTime} onChange={(e) => setSaleTime(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>

                  <div className="col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[var(--text-secondary)] font-bold">Inventory items</span>
                      <button type="button" onClick={() => setDraftItems((prev) => [...prev, makeItem(products[0])])} className="px-2.5 py-1 rounded-lg bg-[var(--accent-color)] text-white text-[11px] font-black flex items-center gap-1">
                        <Plus className="w-3 h-3" /> Add item
                      </button>
                    </div>
                    {draftItems.map((line, index) => (
                      <div key={line.key} className="grid grid-cols-[1fr_70px_90px_32px] gap-2 items-end rounded-xl border border-[var(--border-color)] p-2">
                        <label>
                          <span className="block text-[10px] text-[var(--text-muted)] mb-1">{index + 1}. Item</span>
                          <select value={line.productId} onChange={(e) => {
                            const product = products.find((p) => p.id === e.target.value);
                            updateDraftItem(line.key, { productId: e.target.value, rate: product ? String(product.retailPrice || 0) : line.rate });
                          }} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-2 py-1.5 text-[var(--text-primary)]">
                            <option value="">Choose item</option>
                            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </label>
                        <label>
                          <span className="block text-[10px] text-[var(--text-muted)] mb-1">Qty</span>
                          <input type="number" min="1" value={line.quantity} onChange={(e) => updateDraftItem(line.key, { quantity: e.target.value })} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-2 py-1.5 text-[var(--text-primary)]" />
                        </label>
                        <label>
                          <span className="block text-[10px] text-[var(--text-muted)] mb-1">Price</span>
                          <input type="number" min="0" value={line.rate} onChange={(e) => updateDraftItem(line.key, { rate: e.target.value })} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-2 py-1.5 text-[var(--text-primary)]" />
                        </label>
                        <button type="button" onClick={() => setDraftItems((prev) => prev.filter((item) => item.key !== line.key))} title="Remove item" className="p-2 rounded-lg text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                    <div className="text-right text-xs font-black text-[var(--text-primary)]">Total: {formatMoney(draftTotal, currency)}</div>
                  </div>

                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Payment method</span>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                      {METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Customer</span>
                    <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                      <option value="">Walk-in / no customer</option>
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Expense type</span>
                    <select value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value as Expenditure['category'])} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]">
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Description</span>
                    <input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Amount</span>
                    <input type="number" min="0" value={draftItems[0]?.rate || ''} onChange={(e) => setDraftItems([{ ...makeItem(), key: 'expense-amount', productId: '', rate: e.target.value }])} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                  <label className="col-span-2">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-1">Note (optional)</span>
                    <input value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[var(--text-primary)]" />
                  </label>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border border-[var(--border-color)] text-sm font-bold text-[var(--text-secondary)]">Cancel</button>
              <button onClick={() => saveEntry()} className="px-4 py-2 rounded-lg bg-[var(--accent-color)] text-white text-sm font-black">Save Entry</button>
            </div>
          </div>
        </div>
      )}

      {creditModalOpen && (
        <CreditContractModal
          customerName={customers.find((c) => c.id === customerId)?.fullName || 'Customer'}
          total={draftTotal}
          onClose={() => setCreditModalOpen(false)}
          onConfirm={(partPayment, settlementDate) => saveEntry({ partPayment, settlementDate })}
        />
      )}
    </div>
  );
};
