import React from 'react';
import {
  ArrowLeftRight,
  History,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import { Business, InventoryTransfer, Product, UserRole, formatStock, isPackProduct, totalPieces } from '../types';
import { formatMoney, getCurrencyCode } from '../utils/currency';
import { todayLocal } from '../utils/storage';

interface TransferInventoryProps {
  businesses: Business[];
  activeBusinessId: string;
  products: Product[];
  transfers: InventoryTransfer[];
  currentUser: string;
  currentUserRole: UserRole;
  onTransfer: (input: {
    toBusinessId: string;
    productId: string;
    cartons: number;
    loosePieces: number;
    mode: 'PARTIAL' | 'FULL' | 'ALL_PRODUCTS';
    note: string;
    recordedBy: string;
  }) => Promise<void>;
}

type Tab = 'new' | 'history';

/** F4 — move pieces, a full product's stock, or the whole inventory to another business. */
export const TransferInventory: React.FC<TransferInventoryProps> = ({
  businesses,
  activeBusinessId,
  products,
  transfers,
  currentUser,
  currentUserRole,
  onTransfer,
}) => {
  const currency = getCurrencyCode();
  const [tab, setTab] = React.useState<Tab>('new');
  const [toBusinessId, setToBusinessId] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [cartons, setCartons] = React.useState(0);
  const [loosePieces, setLoosePieces] = React.useState(0);
  const [note, setNote] = React.useState('');
  const [mode, setMode] = React.useState<'PARTIAL' | 'FULL' | 'ALL_PRODUCTS'>('PARTIAL');
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const destinations = businesses.filter((b) => b.id !== activeBusinessId);
  const activeName = businesses.find((b) => b.id === activeBusinessId)?.name || 'this business';
  const product = products.find((p) => p.id === productId) || null;
  const isPack = product ? isPackProduct(product) : false;

  const availableCartons = product ? Math.max(0, Number(product.stockQty || 0)) : 0;
  const availableLoose = product && isPack ? Math.max(0, Number(product.loosePieces || 0)) : 0;

  React.useEffect(() => {
    if (!destinations.some((b) => b.id === toBusinessId)) setToBusinessId(destinations[0]?.id || '');
  }, [destinations.map((d) => d.id).join('|'), toBusinessId]);

  const handleProductChange = (id: string) => {
    setProductId(id);
    setCartons(0);
    setLoosePieces(0);
    setError('');
    setSuccess('');
  };

  const submit = async () => {
    setError('');
    setSuccess('');
    if (!toBusinessId) {
      setError('Add another business before transferring stock.');
      return;
    }
    if (mode !== 'ALL_PRODUCTS' && !productId) {
      setError('Choose a product to transfer.');
      return;
    }
    setSaving(true);
    try {
      await onTransfer({
        toBusinessId,
        productId: mode === 'ALL_PRODUCTS' ? '*' : productId,
        cartons: Number(cartons || 0),
        loosePieces: Number(loosePieces || 0),
        mode,
        note,
        recordedBy: currentUser,
      });
      setSuccess('Stock transferred successfully.');
      setProductId('');
      setCartons(0);
      setLoosePieces(0);
      setNote('');
      setMode('PARTIAL');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not transfer stock.');
    } finally {
      setSaving(false);
    }
  };

  const filteredHistory = transfers.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [t.productName, t.fromBusinessName, t.toBusinessName, t.note, t.date, t.recordedBy]
      .some((value) => String(value || '').toLowerCase().includes(q));
  });

  const inputClass =
    'mt-1 w-full rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500';

  return (
    <div className="p-4 md:p-6 max-w-[1500px] mx-auto space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <ArrowLeftRight className="w-6 h-6 text-cyan-400" /> Transfer Inventory
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Move stock from <strong className="text-slate-200">{activeName}</strong> to another business.
            Transfers do not create sales or money entries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('new')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black border transition ${
              tab === 'new'
                ? 'bg-cyan-600 text-white border-cyan-500'
                : 'bg-[#0d1117] text-slate-400 border-[#30363d] hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" /> New Transfer
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black border transition ${
              tab === 'history'
                ? 'bg-cyan-600 text-white border-cyan-500'
                : 'bg-[#0d1117] text-slate-400 border-[#30363d] hover:text-white'
            }`}
          >
            <History className="w-4 h-4" /> Transfer History
          </button>
        </div>
      </div>

      {tab === 'new' ? (
        <div className="rounded-2xl border border-[#30363d] bg-[#0d1117] p-5 max-w-3xl">
          {destinations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#30363d] p-8 text-center text-sm text-slate-400">
              Add a second business from the Dashboard, then you can transfer stock here.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400">From business</label>
                  <input
                    readOnly
                    value={activeName}
                    className={`${inputClass} text-slate-400 cursor-default`}
                  />
                </div>
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-slate-400">To business *</span>
                  <select value={toBusinessId} onChange={(e) => setToBusinessId(e.target.value)} className={inputClass}>
                    {destinations.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div>
                <span className="text-[10px] font-black uppercase text-slate-400">What to transfer</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {([
                    ['PARTIAL', 'Pieces / quantity'],
                    ['FULL', 'Full stock of one product'],
                    ['ALL_PRODUCTS', 'Entire inventory'],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => { setMode(value); setError(''); setSuccess(''); }}
                      className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition ${
                        mode === value
                          ? 'bg-cyan-700 border-cyan-500 text-white'
                          : 'bg-[#161b22] border-[#30363d] text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {mode !== 'ALL_PRODUCTS' && (
                <>
                  <label className="block">
                    <span className="text-[10px] font-black uppercase text-slate-400">Product *</span>
                    <select value={productId} onChange={(e) => handleProductChange(e.target.value)} className={inputClass}>
                      <option value="">Select a product…</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {formatStock(p)} in stock
                        </option>
                      ))}
                    </select>
                  </label>
                  {product && (
                    <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3 text-[11px] text-slate-300">
                      <div className="flex items-center gap-2 font-bold">
                        <Package className="w-4 h-4 text-cyan-400" /> {product.name}
                      </div>
                      <div className="mt-1 text-slate-400">
                        Available: {formatStock(product)} · {totalPieces(product)} sellable piece(s)
                        {isPack && ` · ${product.piecesPerCarton} pcs per ${product.unit}`}
                      </div>
                    </div>
                  )}
                  {mode === 'PARTIAL' && product && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className="block">
                        <span className="text-[10px] font-black uppercase text-slate-400">
                          {isPack ? `Cartons / ${product.unit}s` : 'Units'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={availableCartons}
                          value={cartons}
                          onChange={(e) => setCartons(Math.max(0, Number(e.target.value)))}
                          className={inputClass}
                        />
                        <span className="text-[10px] text-slate-500">Available: {availableCartons}</span>
                      </label>
                      {isPack && (
                        <label className="block">
                          <span className="text-[10px] font-black uppercase text-slate-400">Loose pieces</span>
                          <input
                            type="number"
                            min={0}
                            max={availableLoose}
                            value={loosePieces}
                            onChange={(e) => setLoosePieces(Math.max(0, Number(e.target.value)))}
                            className={inputClass}
                          />
                          <span className="text-[10px] text-slate-500">Available: {availableLoose}</span>
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}

              <label className="block">
                <span className="text-[10px] font-black uppercase text-slate-400">Note (optional)</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Opening stock for the new shop"
                />
              </label>

              {error && <div className="text-xs font-bold text-red-400">{error}</div>}
              {success && <div className="text-xs font-bold text-emerald-400">{success}</div>}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[10px] text-slate-500">
                  Recorded in Transfer History and the Audit Trail · {todayLocal()} · {currentUser} ({currentUserRole})
                </span>
                <button
                  disabled={saving}
                  onClick={() => void submit()}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-black"
                >
                  {saving ? 'Transferring…' : 'Transfer Stock'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#30363d] bg-[#0d1117] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-wider">Transfer History</h2>
              <p className="text-[10px] text-slate-500 mt-1">{transfers.length} transfer record(s)</p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search transfers"
                className="pl-9 pr-3 py-2 rounded-xl border border-[#30363d] bg-[#161b22] text-xs text-white outline-none focus:border-cyan-500 w-56"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-[#30363d]">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">From → To</th>
                  <th className="py-2 pr-3">Quantity</th>
                  <th className="py-2 pr-3 text-right">Value</th>
                  <th className="py-2 pr-3">Recorded by</th>
                  <th className="py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No transfers recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((t) => (
                    <tr key={t.id} className="border-b border-[#21262d] hover:bg-[#161b22] align-top">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-300">
                        {t.date}
                        <div className="text-[9px] text-slate-500">{t.time}</div>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-white">{t.productName}</td>
                      <td className="py-2.5 pr-3 text-slate-300">
                        {t.fromBusinessName} <span className="text-cyan-400">→</span> {t.toBusinessName}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap">
                        {t.cartons > 0 ? `${t.cartons} ${t.unit || 'unit(s)'}` : ''}
                        {t.cartons > 0 && t.loosePieces > 0 ? ' + ' : ''}
                        {t.loosePieces > 0 ? `${t.loosePieces} pcs` : ''}
                        <div className="text-[9px] text-slate-500">{t.totalPieces} pcs total</div>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold text-white">{formatMoney(t.value, currency)}</td>
                      <td className="py-2.5 pr-3 text-slate-400">{t.recordedBy}</td>
                      <td className="py-2.5 text-slate-400">{t.note || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
