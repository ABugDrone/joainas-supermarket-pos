import React from 'react';
import { Package, Plus, Search, AlertTriangle, Edit3, Trash2, FolderPlus, PackagePlus } from 'lucide-react';
import { Product, UserRole, Category, PriceTier, GOODS_UNITS, SERVICE_UNITS, EDIBLE_UNITS, isUncountedKind, isPackUnit, isPackProduct, totalPieces, formatStock, isLowStock } from '../types';
import { formatNaira, recordAuditLog, loadCategories, saveCategories } from '../utils/storage';
import { stockValueAtRetail } from '../utils/stockValuation';
import { formatMoney } from '../utils/currency';
import { formatRange, formatPiecePriceDetail, hasPiecePricing } from '../utils/pricing';
import { useCurrency } from '../hooks/useCurrency';
import { InventoryDraft } from '../utils/workspace';
import { useToast } from './Toast';
import { NumberInput } from './NumberInput';
import { StockAdjustModal } from './StockAdjustModal';

interface InventoryModuleProps {
  products: Product[];
  categories?: Category[];
  currentUser: string;
  currentUserRole: UserRole;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  // Per-user workspace continuity: restore this account's unsent draft.
  initialDraft?: InventoryDraft | null;
  onDraftChange?: (d: InventoryDraft) => void;
}

export const InventoryModule: React.FC<InventoryModuleProps> = ({
  products,
  categories: categoriesProp,
  currentUser,
  currentUserRole,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  initialDraft,
  onDraftChange,
}) => {
  const { showToast } = useToast();
  const { symbol: curSym } = useCurrency();

  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('All');
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);
  const [restockProduct, setRestockProduct] = React.useState<Product | null>(null);

  const [storeCategories, setStoreCategories] = React.useState<Category[]>(
    () => categoriesProp ?? loadCategories()
  );
  React.useEffect(() => {
    if (categoriesProp) setStoreCategories(categoriesProp);
  }, [categoriesProp]);

  // Form states (declared before workspace effects that reference them).
  const [formData, setFormData] = React.useState<Partial<Product>>({
    barcode: '',
    name: '',
    category: 'Groceries',
    unit: 'pack',
    costPrice: 0,
    retailPrice: 0,
    minPrice: 0,
    wholesalePrice: 0,
    priceTiers: [],
    stockQty: 0,
    reorderLevel: 1,
    piecesPerCarton: 0,
    loosePieces: 0,
    pieceCostPrice: 0,
    pieceMinPrice: 0,
    pieceRetailPrice: 0,
    piecePriceTiers: [],
  });

  // Restore this account's unsent inventory draft once per mount.
  const draftAppliedRef = React.useRef(false);
  React.useEffect(() => {
    if (draftAppliedRef.current || !initialDraft) return;
    draftAppliedRef.current = true;
    const d = initialDraft;
    if (d.formData) {
      setFormData((prev) => ({ ...prev, ...d.formData }));
    }
    if (d.modalOpen) {
      if (d.editingProductId) {
        // Editing draft re-attaches when the product still exists; the
        // submit path falls back to add-mode if it vanished.
        setEditingProduct({ id: d.editingProductId } as Product);
      }
      setIsModalOpen(true);
      showToast('Your unsent inventory draft was restored.', 'success');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Report draft changes up so logout/sleep can snapshot them.
  React.useEffect(() => {
    if (!onDraftChange) return;
    onDraftChange({
      modalOpen: isModalOpen,
      editingProductId: editingProduct?.id ?? null,
      formData: {
        barcode: formData.barcode,
        name: formData.name,
        category: formData.category,
        unit: formData.unit,
        costPrice: formData.costPrice,
        retailPrice: formData.retailPrice,
        minPrice: formData.minPrice,
        wholesalePrice: formData.wholesalePrice,
        priceTiers: formData.priceTiers as PriceTier[] | undefined,
        stockQty: formData.stockQty,
        reorderLevel: formData.reorderLevel,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, isModalOpen, editingProduct]);

  const categoryNames = React.useMemo(() => {
    const list = ['All', ...storeCategories.map((c) => c.name)];
    products.forEach((p) => {
      if (p.category && !list.includes(p.category)) {
        list.push(p.category);
      }
    });
    return Array.from(new Set(list));
  }, [storeCategories, products]);

  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      let matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      let matchQuery =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.includes(searchQuery) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  // 100 rows per page — search still spans the whole catalog, but the DOM
  // never renders a 1000+ row table in one go.
  const INVENTORY_PAGE_SIZE = 100;
  const [page, setPage] = React.useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / INVENTORY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = React.useMemo(
    () => filteredProducts.slice((safePage - 1) * INVENTORY_PAGE_SIZE, safePage * INVENTORY_PAGE_SIZE),
    [filteredProducts, safePage]
  );

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedCategory]);

  const lowStockCount = React.useMemo(() => {
    return products.filter((p) => isLowStock(p)).length;
  }, [products]);

  // v2.1.2 — one shared valuation rule for inventory, dashboard and journal.
  // Whole cartons count once at the carton price; loose pieces use the piece
  // price (or carton price ÷ pieces per carton when none was entered).
  const totalInventoryValue = React.useMemo(
    () => stockValueAtRetail(products),
    [products]
  );

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      barcode: `200${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      category: storeCategories[0]?.name || 'Groceries',
      unit: 'pack',
      costPrice: 0,
      retailPrice: 0,
      minPrice: 0,
      wholesalePrice: 0,
      priceTiers: [],
      stockQty: 10,
      reorderLevel: 1, // v2.0.8 — default low alert at 1 carton/pack
      piecesPerCarton: 12,
      loosePieces: 0,
      pieceCostPrice: 0,
      pieceMinPrice: 0,
      pieceRetailPrice: 0,
      piecePriceTiers: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    // Preserve an explicit min; never invent one from the max.
    setFormData({
      ...p,
      minPrice: p.minPrice && p.minPrice > 0 ? p.minPrice : 0,
      priceTiers: p.priceTiers ? [...p.priceTiers] : [],
      pieceCostPrice: p.pieceCostPrice || 0,
      pieceMinPrice: p.pieceMinPrice || 0,
      pieceRetailPrice: p.pieceRetailPrice || 0,
      piecePriceTiers: p.piecePriceTiers ? [...p.piecePriceTiers] : [],
    });
    setIsModalOpen(true);
  };

  const addTier = () => {
    const tiers = (formData.priceTiers as PriceTier[]) || [];
    const next: PriceTier = {
      id: `tier-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      minQty: tiers.length > 0 ? (tiers[tiers.length-1].maxQty ? (tiers[tiers.length-1].maxQty as number)+1 : tiers[tiers.length-1].minQty + 10) : 1,
      maxQty: null,
      ceiling: formData.retailPrice || 0,
    };
    setFormData({ ...formData, priceTiers: [...tiers, next] });
  };

  const updateTier = (idx: number, patch: Partial<PriceTier>) => {
    const tiers = [...((formData.priceTiers as PriceTier[]) || [])];
    tiers[idx] = { ...tiers[idx], ...patch };
    setFormData({ ...formData, priceTiers: tiers });
  };

  const removeTier = (idx: number) => {
    const tiers = [...((formData.priceTiers as PriceTier[]) || [])];
    tiers.splice(idx,1);
    setFormData({ ...formData, priceTiers: tiers });
  };

  // v2.0.8 — independent quantity tiers for ONE loose piece.
  const addPieceTier = () => {
    const tiers = (formData.piecePriceTiers as PriceTier[]) || [];
    const next: PriceTier = {
      id: `piece-tier-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      minQty: tiers.length > 0 ? (tiers[tiers.length-1].maxQty ? (tiers[tiers.length-1].maxQty as number)+1 : tiers[tiers.length-1].minQty + 10) : 1,
      maxQty: null,
      ceiling: formData.pieceRetailPrice || 0,
    };
    setFormData({ ...formData, piecePriceTiers: [...tiers, next] });
  };
  const updatePieceTier = (idx: number, patch: Partial<PriceTier>) => {
    const tiers = [...((formData.piecePriceTiers as PriceTier[]) || [])];
    tiers[idx] = { ...tiers[idx], ...patch };
    setFormData({ ...formData, piecePriceTiers: tiers });
  };
  const removePieceTier = (idx: number) => {
    const tiers = [...((formData.piecePriceTiers as PriceTier[]) || [])];
    tiers.splice(idx,1);
    setFormData({ ...formData, piecePriceTiers: tiers });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.barcode) return;
    const minP = formData.minPrice ?? 0;
    const maxP = formData.retailPrice ?? 0;
    if (maxP <= 0 && minP <= 0) {
      showToast('Set a Max Selling Price, a Min Selling Price, or both.', 'error');
      return;
    }
    if (minP > 0 && maxP > 0 && minP > maxP) {
      showToast('Min Selling Price cannot exceed Max Selling Price.', 'error');
      return;
    }
    const tiers = (formData.priceTiers as PriceTier[]) || [];
    for (let i=0;i<tiers.length;i++) {
      const t = tiers[i];
      if (!t.minQty || t.minQty < 1) { showToast(`Tier ${i+1}: Min Qty must be at least 1.`, 'error'); return; }
      if (t.maxQty !== null && t.maxQty !== undefined && t.maxQty < t.minQty) { showToast(`Tier ${i+1}: Max Qty cannot be less than Min Qty.`, 'error'); return; }
      if (!t.ceiling || t.ceiling <= 0) { showToast(`Tier ${i+1}: Max Price must be greater than 0.`, 'error'); return; }
      if (t.ceiling > maxP && maxP > 0) { showToast(`Tier ${i+1}: Max Price cannot exceed overall Max Selling Price (${formatMoney(maxP)}).`, 'error'); return; }
      if (t.floor !== undefined && t.floor !== null && t.floor > t.ceiling) { showToast(`Tier ${i+1}: Min Price cannot exceed Max Price.`, 'error'); return; }
    }
    // check overlapping qty
    for (let i=0;i<tiers.length;i++) {
      for (let j=i+1;j<tiers.length;j++) {
        const a = tiers[i], b = tiers[j];
        const aMax = a.maxQty === null || a.maxQty === undefined ? Infinity : a.maxQty;
        const bMax = b.maxQty === null || b.maxQty === undefined ? Infinity : b.maxQty;
        const overlap = !(aMax < b.minQty || bMax < a.minQty);
        if (overlap) { showToast(`Tier ${i+1} and Tier ${j+1} quantity ranges overlap.`, 'error'); return; }
      }
    }
    const sortedTiers = [...tiers].sort((a,b)=>a.minQty-b.minQty);

    // v2.0.8 — per-piece tiers form a separate ladder from the carton tiers.
    const pieceTiers = (formData.piecePriceTiers as PriceTier[]) || [];
    for (let i=0;i<pieceTiers.length;i++) {
      const t = pieceTiers[i];
      if (!t.minQty || t.minQty < 1) { showToast(`Piece tier ${i+1}: Min Qty must be at least 1.`, 'error'); return; }
      if (t.maxQty !== null && t.maxQty !== undefined && t.maxQty < t.minQty) { showToast(`Piece tier ${i+1}: Max Qty cannot be less than Min Qty.`, 'error'); return; }
      if (!t.ceiling || t.ceiling <= 0) { showToast(`Piece tier ${i+1}: Max Price must be greater than 0.`, 'error'); return; }
    }
    for (let i=0;i<pieceTiers.length;i++) {
      for (let j=i+1;j<pieceTiers.length;j++) {
        const a = pieceTiers[i], b = pieceTiers[j];
        const aMax = a.maxQty === null || a.maxQty === undefined ? Infinity : a.maxQty;
        const bMax = b.maxQty === null || b.maxQty === undefined ? Infinity : b.maxQty;
        if (!(aMax < b.minQty || bMax < a.minQty)) { showToast(`Piece tier ${i+1} and ${j+1} quantity ranges overlap.`, 'error'); return; }
      }
    }
    const sortedPieceTiers = [...pieceTiers].sort((a,b)=>a.minQty-b.minQty);

    // v2.0.8 — carton/pack accounts need a positive pieces-per-carton value.
    const isPack = isPackUnit(formData.unit);
    const perCarton = Math.max(0, Math.trunc(Number((formData as any).piecesPerCarton) || 0));
    if (isPack && perCarton < 1) {
      showToast('Pieces per carton/pack must be at least 1 for a carton/pack unit.', 'error');
      return;
    }
    // Stock value is calculated in pieces, so the maximum per-piece price is
    // mandatory for any carton/pack item. Legacy items keep a derived rate
    // until they are edited, but new/edited items must supply the real value.
    if (isPack && Math.max(0, Number((formData as any).pieceRetailPrice) || 0) <= 0) {
      showToast('Enter the Maximum price per piece for carton/pack items.', 'error');
      return;
    }
    const loose = isPack ? Math.max(0, Math.trunc(Number((formData as any).loosePieces) || 0)) : 0;

    const payload: Product = {
      // If the restored editing stub no longer matches a live product,
      // fall back to add-mode instead of silently updating nothing.
      id: editingProduct && products.some((p) => p.id === editingProduct.id)
        ? editingProduct.id
        : `prod-${Date.now()}`,
      barcode: formData.barcode as string,
      name: formData.name as string,
      category: formData.category as string,
      // Persist the kind explicitly so services/edibles keep their treatment
      // even when they sit in a custom sub-category (not just the roots).
      // An explicit kind always wins over the category name (legacy backups
      // may contain Products that live in a category called "Services").
      kind: (formData as any).kind === 'service' || (formData as any).kind === 'edible' || (formData as any).kind === 'product'
        ? (formData as any).kind
        : ((formData.category || '').toLowerCase() === 'services'
          ? 'service'
          : ((formData.category || '').toLowerCase() === 'edibles' ? 'edible' : 'product')),
      unit: formData.unit as any,
      costPrice: formData.costPrice ?? 0,
      retailPrice: maxP,
      wholesalePrice: formData.wholesalePrice && formData.wholesalePrice > 0 ? formData.wholesalePrice : maxP > 0 ? maxP : minP,
      minPrice: minP > 0 ? minP : undefined,
      priceTiers: sortedTiers.length ? sortedTiers : undefined,
      stockQty: formData.stockQty ?? 0,
      reorderLevel: formData.reorderLevel ?? 1,
      piecesPerCarton: isPack ? perCarton : 0,
      loosePieces: isPack ? loose : 0,
      pieceCostPrice: isPack ? Math.max(0, Number((formData as any).pieceCostPrice) || 0) : 0,
      pieceMinPrice: isPack && Number((formData as any).pieceMinPrice) > 0
        ? Number((formData as any).pieceMinPrice)
        : undefined,
      pieceRetailPrice: isPack ? Math.max(0, Number((formData as any).pieceRetailPrice) || 0) : 0,
      piecePriceTiers: isPack && sortedPieceTiers.length ? sortedPieceTiers : undefined,
    };

    const isUpdate = !!editingProduct && products.some((p) => p.id === payload.id);

    // The Edibles root row must exist for pills, grid colors and Admin to see
    // it — create it once the first time anything lands in that category.
    if ((payload.category || '').toLowerCase() === 'edibles' && !storeCategories.some((c) => c.name.toLowerCase() === 'edibles')) {
      const edibleCat: Category = {
        id: 'cat-edibles',
        name: 'Edibles',
        color: '#f59e0b',
        description: 'Food & servings sold per plate — treated like services',
        kind: 'edible',
        parentRoot: 'Edibles',
        createdAt: new Date().toISOString().split('T')[0],
      };
      const nextCats = [...storeCategories, edibleCat];
      setStoreCategories(nextCats);
      saveCategories(nextCats);
    }

    if (isUpdate) {
      onUpdateProduct(payload);
      recordAuditLog(
        currentUser,
        currentUserRole,
        'Updated Inventory Item',
        `Updated details/pricing for item "${payload.name}" (Barcode: ${payload.barcode}) — Max ${formatMoney(payload.retailPrice)}${payload.minPrice ? `, Min ${formatMoney(payload.minPrice)}`:''}${sortedTiers.length?`, ${sortedTiers.length} quantity tiers`:''}.`
      );
      showToast(`Updated product "${payload.name}" catalog details.`, 'success');
    } else {
      onAddProduct(payload);
      recordAuditLog(
        currentUser,
        currentUserRole,
        'Added New Inventory Stock',
        `Added new catalog item "${payload.name}" (${payload.category}) with Max ${formatMoney(payload.retailPrice)}${payload.minPrice?` / Min ${formatMoney(payload.minPrice)}`:''} and stock ${payload.stockQty} ${payload.unit}.`
      );
      showToast(`New product "${payload.name}" added to stock inventory.`, 'success');
    }
    setIsModalOpen(false);
  };

  const handleDeleteWithAudit = (id: string, name: string) => {
    onDeleteProduct(id);
    recordAuditLog(
      currentUser,
      currentUserRole,
      'Deleted Inventory Item',
      `Removed product "${name}" (ID: ${id}) from store catalog.`
    );
    showToast(`Deleted product "${name}" from store catalog.`, 'info');
  };

  const renderPriceRange = (prod: Product) => {
    const cartonLadder = (prod.priceTiers && prod.priceTiers.length > 0)
      ? <span className="inline-flex flex-col items-end gap-0.5">
          <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40 text-cyan-300 text-[10px] font-black">{prod.priceTiers.length} tiers</span>
          <span className="text-[10px] text-slate-500">Max {formatMoney(prod.retailPrice || prod.minPrice || 0)}</span>
        </span>
      : <span className="text-cyan-400 font-extrabold">{formatRange(prod)}</span>;
    if (!isPackProduct(prod)) return cartonLadder;
    const pieceDetail = formatPiecePriceDetail(prod);
    return (
      <span className="inline-flex flex-col items-end gap-0.5">
        {cartonLadder}
        <span
          className="text-[9px] leading-tight text-cyan-300/90 font-semibold text-right max-w-[190px]"
          title={`Per loose piece${hasPiecePricing(prod) ? '' : ' (derived from carton price)'}: ${pieceDetail}`}
        >
          {pieceDetail || 'Per piece: not set'}
        </span>
      </span>
    );
  };

  const handleRestockSave = (newQty: number, added: number, looseAdded: number = 0) => {
    if (!restockProduct) return;
    const before = restockProduct.stockQty;
    const updated = {
      ...restockProduct,
      stockQty: newQty,
      loosePieces: isPackProduct(restockProduct)
        ? Math.max(0, restockProduct.loosePieces || 0) + Math.max(0, looseAdded)
        : restockProduct.loosePieces,
    };
    onUpdateProduct(updated);
    recordAuditLog(
      currentUser,
      currentUserRole,
      'Added Inventory Stock',
      `Added ${added} ${restockProduct.unit}${looseAdded > 0 ? ` + ${looseAdded} loose pieces` : ''} to "${restockProduct.name}" — stock ${before} → ${newQty}.`
    );
    showToast(`Stock for "${restockProduct.name}" updated to ${formatStock(updated)}.`, 'success');
    setRestockProduct(null);
  };

  return (
    <div className="p-4 md:p-6 bg-[#0c0e12] min-h-[calc(100vh-140px)] space-y-6 text-[#e2e8f0]">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#161b22] p-5 rounded-2xl border border-[#30363d] shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Package className="w-6 h-6 text-cyan-400" />
            Inventory Stock & Product Catalog
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Set price ranges for each product — the selling price entered at checkout must stay within the preset max.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#0d1117] border border-[#30363d] px-3.5 py-1.5 rounded-xl text-right" title="Products: units in stock × highest price. Services: highest price × 1 (uncounted).">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Stock Asset Value</span>
            <span className="text-sm font-black text-cyan-400">{formatNaira(totalInventoryValue)}</span>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-cyan-900/30 transition flex items-center gap-2 border border-cyan-500"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </button>
        </div>
      </div>

      {lowStockCount > 0 && (
        <div className="flex items-center justify-between bg-amber-950/30 border border-amber-500/40 p-3 rounded-xl text-amber-200 text-xs font-bold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Low Stock Alert: {lowStockCount} items are running below reorder threshold!</span>
          </div>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="text-amber-300 underline font-black text-[11px]"
          >
            View Low Stock
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#161b22] p-4 rounded-xl border border-[#30363d] shadow-sm">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {categoryNames.map((cat) => {
            const catColor =
              cat === 'All'
                ? undefined
                : storeCategories.find((c) => c.name.toLowerCase() === cat.toLowerCase())?.color;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition border flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'bg-cyan-600 text-white border-cyan-500 shadow-md shadow-cyan-900/30'
                    : 'bg-[#0d1117] text-slate-300 border-[#30363d] hover:bg-[#21262d]'
                }`}
              >
                {catColor && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: catColor }}
                  ></span>
                )}
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search catalog or barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#30363d] bg-[#0d1117] text-xs font-medium text-white focus:border-cyan-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-[#161b22] rounded-2xl border border-[#30363d] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#0d1117] text-slate-400 font-bold uppercase text-[10px] tracking-wide border-b border-[#30363d]">
                <th className="py-3 px-4">Barcode</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Cost ({curSym})</th>
                <th className="py-3 px-4 text-right">Selling Price Range</th>
                <th className="py-3 px-4 text-center">Stock Level</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363d]">
              {pagedProducts.map((prod) => {
                const isNegative = totalPieces(prod) < 0;
                const isLow = !isNegative && isLowStock(prod);
                return (
                  <tr
                    key={prod.id}
                    className="hover:bg-slate-800/40 transition font-medium text-slate-200"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-400">{prod.barcode}</td>
                    <td className="py-3 px-4 font-bold text-white">
                      {prod.name}
                      <span className="block text-[10px] text-slate-400 font-normal">Unit: {prod.unit}</span>
                      {isPackProduct(prod) && (
                        <span className="block text-[10px] text-cyan-400 font-normal">
                          {prod.piecesPerCarton} pcs/{prod.unit} · {totalPieces(prod)} pcs total
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-[#0d1117] border border-[#30363d] text-[10px] font-bold text-slate-300">
                        {prod.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400">{prod.costPrice.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right">
                      {renderPriceRange(prod)}
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${
                          isNegative
                            ? 'bg-red-900/80 border border-red-400 text-red-200 font-black'
                            : isLow
                              ? 'bg-red-950/60 border border-red-500/40 text-red-400 font-black'
                              : 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-400'
                        }`}
                      >
                        {isPackProduct(prod) ? formatStock(prod) : `${prod.stockQty} ${prod.unit}`} {isNegative ? 'OWED' : isLow && '⚠️'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center space-x-2">
                      <button
                        onClick={() => setRestockProduct(prod)}
                        className="p-1 text-emerald-400 hover:bg-emerald-950/50 rounded transition"
                        title="Add Stock"
                      >
                        <PackagePlus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(prod)}
                        className="p-1 text-cyan-400 hover:bg-cyan-950/50 rounded transition"
                        title="Edit Product"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteWithAudit(prod.id, prod.name)}
                        className="p-1 text-red-400 hover:bg-red-950/50 rounded transition"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-[#0d1117] px-4 py-2.5 border-t border-[#30363d] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-400">
            {filteredProducts.length === 0
              ? 'No matching items'
              : `Showing ${(safePage - 1) * INVENTORY_PAGE_SIZE + 1}–${Math.min(safePage * INVENTORY_PAGE_SIZE, filteredProducts.length)} of ${filteredProducts.length} items`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="px-2.5 py-1 rounded-md border border-[#30363d] bg-[#21262d] text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-[11px] font-bold text-slate-300">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="px-2.5 py-1 rounded-md border border-[#30363d] bg-[#21262d] text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#161b22] border border-[#30363d] rounded-2xl shadow-2xl p-6 text-slate-200 my-8 overflow-y-auto max-h-[92vh]">
            <h3 className="font-bold text-lg text-white mb-4 border-b pb-2 border-[#30363d]">
              {editingProduct ? 'Edit Product Details' : 'Add New Inventory Product'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-bold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Barcode:</label>
                  <input
                    type="text"
                    required
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    className="w-full rounded border border-[#30363d] px-2.5 py-1.5 bg-[#0d1117] text-white font-mono font-bold outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">Category:</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full rounded border border-[#30363d] px-2.5 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500 font-bold"
                    >
                      {categoryNames.filter((c) => c !== 'All').map((cat) => (
                        <option key={cat} value={cat} className="bg-[#161b22]">
                          {cat}
                        </option>
                      ))}
                    </select>
                    <span
                      className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                      style={{
                        backgroundColor:
                          storeCategories.find(
                            (c) => c.name.toLowerCase() === (formData.category || '').toLowerCase()
                          )?.color || '#6366f1',
                      }}
                      title="Category color"
                    ></span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Product Name:</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded border border-[#30363d] px-2.5 py-1.5 bg-[#0d1117] text-white text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Cost Price ({curSym}) <span className="text-slate-500 font-normal normal-case">(optional)</span>:</label>
                  <NumberInput
                    placeholder="0"
                    value={formData.costPrice ?? 0}
                    onValueChange={(n) => setFormData({ ...formData, costPrice: n })}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Min Selling Price ({curSym}) <span className="text-slate-500 font-normal">(optional)</span>:</label>
                  <NumberInput
                    placeholder="0 — lowest allowed"
                    value={formData.minPrice ?? 0}
                    onValueChange={(n) => setFormData({ ...formData, minPrice: Math.max(0,n) })}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-emerald-400 font-bold outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Max Selling Price ({curSym}) <span className="text-rose-400">*</span>:</label>
                  <NumberInput
                    required
                    placeholder="0"
                    value={formData.retailPrice ?? 0}
                    onValueChange={(n) => setFormData({ ...formData, retailPrice: n })}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-cyan-400 font-extrabold outline-none focus:border-cyan-500"
                  />
                  <span className="text-[10px] text-slate-500 font-normal">Price at checkout cannot exceed this.</span>
                </div>
              </div>

              {/* Quantity Price Tiers */}
              <div className="bg-[#0d1117] border border-[#30363d] rounded-xl p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-slate-200 font-black text-xs">Quantity Price Tiers <span className="text-slate-500 font-normal">(optional)</span></span>
                    <p className="text-[11px] text-slate-500 font-normal">Example: 1 pc → Max {formatMoney(1500)} | 10 pcs → Max {formatMoney(1000)} | 100 pcs → Max {formatMoney(500)}. Selling price must stay within tier max.</p>
                  </div>
                  <button type="button" onClick={addTier} className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-black flex items-center gap-1.5 border border-cyan-500"><Plus className="w-3.5 h-3.5"/> Add Tier</button>
                </div>
                {(!formData.priceTiers || (formData.priceTiers as PriceTier[]).length===0) ? (
                  <div className="text-[11px] text-slate-500 bg-[#161b22] border border-dashed border-[#30363d] rounded-lg p-3 text-center">No tiers — single range mode. Add tiers to set different max prices by quantity (e.g. wholesale vs retail).</div>
                ) : (
                  <div className="space-y-2">
                    {(formData.priceTiers as PriceTier[]).map((tier, idx)=>(
                      <div key={tier.id} className="grid grid-cols-12 gap-2 items-end bg-[#161b22] border border-[#30363d] rounded-lg p-2">
                        <div className="col-span-3">
                          <label className="block text-[10px] text-slate-400 mb-1">Min Qty</label>
                          <NumberInput integer min={1} value={tier.minQty} onValueChange={(n)=>updateTier(idx,{minQty: Math.max(1, Math.trunc(n))})} className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white text-xs outline-none focus:border-cyan-500"/>
                        </div>
                        <div className="col-span-3">
                          <label className="block text-[10px] text-slate-400 mb-1">Max Qty (blank=∞)</label>
                          <input type="text" placeholder="∞" value={tier.maxQty===null||tier.maxQty===undefined?'':String(tier.maxQty)} onChange={(e)=>{
                            const v=e.target.value.trim();
                            if(v==='') updateTier(idx,{maxQty:null});
                            else { const num=Number(v); if(!isNaN(num)) updateTier(idx,{maxQty: Math.max(tier.minQty, Math.trunc(num))}); }
                          }} className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white text-xs outline-none focus:border-cyan-500"/>
                        </div>
                        <div className="col-span-4">
                          <label className="block text-[10px] text-slate-400 mb-1">Max Price for tier ({curSym})</label>
                          <NumberInput value={tier.ceiling} onValueChange={(n)=>updateTier(idx,{ceiling: Math.max(0,n)})} className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-cyan-300 text-xs font-bold outline-none focus:border-cyan-500"/>
                        </div>
                        <div className="col-span-2 flex justify-end">
                          <button type="button" onClick={()=>removeTier(idx)} className="p-2 rounded-lg bg-red-950/40 border border-red-800/40 text-red-400 hover:bg-red-900/60"><Trash2 className="w-4 h-4"/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Type:</label>
                  <select
                    value={(formData as any).kind || ((formData.category || '').toLowerCase() === 'services' ? 'service' : (formData.category || '').toLowerCase() === 'edibles' ? 'edible' : 'product')}
                    onChange={(e) => {
                      const kind = e.target.value as 'product' | 'service' | 'edible';
                      const defUnit = kind === 'service' ? 'job' : kind === 'edible' ? 'plate' : 'piece';
                      setFormData({ ...formData, kind, unit: defUnit as any, category: kind === 'service' ? 'Services' : kind === 'edible' ? 'Edibles' : (formData.category === 'Services' || formData.category === 'Edibles' ? 'Products' : formData.category), stockQty: kind === 'edible' ? 1 : formData.stockQty } as any);
                    }}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                  >
                    <option value="product" className="bg-[#161b22]">Product (stock-tracked)</option>
                    <option value="service" className="bg-[#161b22]">Service (never out of stock)</option>
                    <option value="edible" className="bg-[#161b22]">Edible (per plate, never out of stock)</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-300 mb-1">Unit Type:</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => {
                      const u = e.target.value as any;
                      const becomingPack = isPackUnit(u);
                      const wasPack = isPackUnit(formData.unit);
                      setFormData({
                        ...formData,
                        unit: u,
                        piecesPerCarton: becomingPack ? ((formData as any).piecesPerCarton || 12) : 0,
                        loosePieces: becomingPack ? ((formData as any).loosePieces || 0) : 0,
                        // v2.0.8 — default low alert at 1 carton/pack
                        reorderLevel: becomingPack && !wasPack ? 1 : formData.reorderLevel,
                      } as any);
                    }}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                  >
                    <optgroup label="Goods">
                      {GOODS_UNITS.map((u) => (<option key={u} value={u} className="bg-[#161b22]">{u}</option>))}
                    </optgroup>
                    <optgroup label="Services">
                      {SERVICE_UNITS.map((u) => (<option key={u} value={u} className="bg-[#161b22]">{u}</option>))}
                    </optgroup>
                    <optgroup label="Edibles">
                      {EDIBLE_UNITS.map((u) => (<option key={u} value={u} className="bg-[#161b22]">{u}</option>))}
                    </optgroup>
                  </select>
                </div>
              </div>

              {isPackUnit(formData.unit) && (
                <div className="rounded border border-cyan-800/60 bg-cyan-950/20 p-3">
                  <p className="text-cyan-300 text-[11px] font-bold uppercase tracking-wide mb-2">
                    Carton / Pack breakdown
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 mb-1 text-xs">
                        Pieces per {formData.unit}:
                      </label>
                      <NumberInput
                        required
                        integer
                        placeholder="12"
                        value={(formData as any).piecesPerCarton || 0}
                        onValueChange={(n) => setFormData({ ...formData, piecesPerCarton: Math.max(1, Math.trunc(n)) } as any)}
                        className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                      />
                      <span className="block text-[10px] text-slate-400 mt-1">
                        How many individual pieces one {formData.unit} contains (1, 2, 4, 6, 12, 24…).
                      </span>
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1 text-xs">
                        Loose pieces (not in a full {formData.unit}):
                      </label>
                      <NumberInput
                        integer
                        placeholder="0"
                        value={(formData as any).loosePieces || 0}
                        onValueChange={(n) => setFormData({ ...formData, loosePieces: Math.max(0, Math.trunc(n)) } as any)}
                        className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                      />
                      <span className="block text-[10px] text-cyan-400 mt-1 font-bold">
                        = {formatStock({ ...(formData as Product), piecesPerCarton: (formData as any).piecesPerCarton || 0, loosePieces: (formData as any).loosePieces || 0 })}
                        {' '}in stock ({totalPieces({ ...(formData as Product), stockQty: formData.stockQty || 0, piecesPerCarton: (formData as any).piecesPerCarton || 0, loosePieces: (formData as any).loosePieces || 0 })} pcs total)
                      </span>
                    </div>
                  </div>

                  {/* v2.0.8 — second price ladder: ONE loose piece */}
                  <div className="mt-3 pt-3 border-t border-cyan-900/60 space-y-2">
                    <p className="text-cyan-300 text-[11px] font-bold uppercase tracking-wide">
                      Per-piece price range <span className="text-slate-500 font-normal normal-case">(one loose piece)</span>
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-slate-300 mb-1 text-[11px]">Cost / piece ({curSym})</label>
                        <NumberInput
                          placeholder="0"
                          value={(formData as any).pieceCostPrice || 0}
                          onValueChange={(n) => setFormData({ ...formData, pieceCostPrice: Math.max(0, n) } as any)}
                          className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1 text-[11px]">Min / piece ({curSym})</label>
                        <NumberInput
                          placeholder="0"
                          value={(formData as any).pieceMinPrice || 0}
                          onValueChange={(n) => setFormData({ ...formData, pieceMinPrice: Math.max(0, n) } as any)}
                          className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-emerald-400 font-bold outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1 text-[11px]">Max / piece ({curSym}) <span className="text-rose-400">*</span></label>
                        <NumberInput
                          placeholder="0"
                          value={(formData as any).pieceRetailPrice || 0}
                          onValueChange={(n) => setFormData({ ...formData, pieceRetailPrice: Math.max(0, n) } as any)}
                          className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-cyan-400 font-extrabold outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>
                    <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-2 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300 font-bold text-[11px]">Piece quantity tiers <span className="text-slate-500 font-normal">(optional)</span></span>
                        <button type="button" onClick={addPieceTier} className="px-2 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-white text-[10px] font-black flex items-center gap-1"><Plus className="w-3 h-3"/> Add Tier</button>
                      </div>
                      {((formData.piecePriceTiers as PriceTier[]) || []).length === 0 ? (
                        <p className="text-[10px] text-slate-500 text-center py-1">No piece tiers — single piece price range.</p>
                      ) : (
                        ((formData.piecePriceTiers as PriceTier[]) || []).map((tier, idx) => (
                          <div key={tier.id} className="grid grid-cols-12 gap-2 items-end bg-[#161b22] border border-[#30363d] rounded p-1.5">
                            <div className="col-span-3">
                              <label className="block text-[10px] text-slate-400 mb-1">Min pcs</label>
                              <NumberInput integer min={1} value={tier.minQty} onValueChange={(n)=>updatePieceTier(idx,{minQty: Math.max(1, Math.trunc(n))})} className="w-full rounded border border-[#30363d] px-1.5 py-1 bg-[#0d1117] text-white text-[11px] outline-none"/>
                            </div>
                            <div className="col-span-3">
                              <label className="block text-[10px] text-slate-400 mb-1">Max pcs</label>
                              <input type="text" placeholder="∞" value={tier.maxQty===null||tier.maxQty===undefined?'':String(tier.maxQty)} onChange={(e)=>{
                                const v=e.target.value.trim();
                                if(v==='') updatePieceTier(idx,{maxQty:null});
                                else { const num=Number(v); if(!isNaN(num)) updatePieceTier(idx,{maxQty: Math.max(tier.minQty, Math.trunc(num))}); }
                              }} className="w-full rounded border border-[#30363d] px-1.5 py-1 bg-[#0d1117] text-white text-[11px] outline-none"/>
                            </div>
                            <div className="col-span-4">
                              <label className="block text-[10px] text-slate-400 mb-1">Max / piece ({curSym})</label>
                              <NumberInput value={tier.ceiling} onValueChange={(n)=>updatePieceTier(idx,{ceiling: Math.max(0,n)})} className="w-full rounded border border-[#30363d] px-1.5 py-1 bg-[#0d1117] text-cyan-300 text-[11px] font-bold outline-none"/>
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <button type="button" onClick={()=>removePieceTier(idx)} className="p-1.5 rounded bg-red-950/40 border border-red-800/40 text-red-400"><Trash2 className="w-3.5 h-3.5"/></button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 leading-snug">
                      Required: enter the maximum price of ONE piece. All cartons are converted to pieces and valued at this rate.
                      Older items without it use carton price ÷ {formData.piecesPerCarton || 1} pieces until edited.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Stock Quantity:{isPackUnit(formData.unit) ? ` (${formData.unit}s)` : ''}{isUncountedKind({ kind: (formData as any).kind, category: formData.category }) ? ' (services & edibles: uncounted)' : ''}</label>
                  <NumberInput
                    required
                    integer
                    placeholder="0"
                    value={formData.stockQty ?? 0}
                    onValueChange={(n) => setFormData({ ...formData, stockQty: Math.trunc(n) })}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    Low-stock alert level:{isPackUnit(formData.unit) ? ` (${formData.unit}s — default 1)` : ''}
                  </label>
                  <NumberInput
                    required
                    integer
                    placeholder={isPackUnit(formData.unit) ? '1' : '5'}
                    value={formData.reorderLevel ?? (isPackUnit(formData.unit) ? 1 : 5)}
                    onValueChange={(n) => setFormData({ ...formData, reorderLevel: Math.max(0, Math.trunc(n)) })}
                    className="w-full rounded border border-[#30363d] px-2 py-1.5 bg-[#0d1117] text-white outline-none focus:border-cyan-500"
                  />
                  {isPackUnit(formData.unit) && (
                    <span className="block text-[10px] text-slate-400 mt-1">
                      Alert fires when stock falls to {formData.reorderLevel ?? 1} {formData.unit}(s) or less.
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30363d]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 bg-[#21262d] border border-[#30363d] text-slate-300 font-bold rounded-lg text-xs hover:bg-[#30363d] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-6 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg text-xs shadow-md border border-cyan-500 transition"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <StockAdjustModal
        product={restockProduct}
        onClose={() => setRestockProduct(null)}
        onSave={handleRestockSave}
      />
    </div>
  );
};
