import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  Tag,
  Edit2,
  Trash2,
  X,
  Layers,
  LayoutGrid,
  List,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import SearchableSelect from './SearchableSelect';

export default function ItemsServices({
  items = [],
  tenant,
  categories = [],
  onSaveItem = () => { },
  onDeleteItem = () => { },
  isSaving = false,
  onNavigateToCategories = () => { },
  onItemsRefresh = () => { },
  addToast = () => { }
}) {
  const currency = tenant?.currency || '₹';
  const isShortCodeFirst = tenant?.search_priority === 'short_code';

  const [searchTerm, setSearchTerm] = useState('');
  const [codeSearchTerm, setCodeSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [recentlyAddedItem, setRecentlyAddedItem] = useState(null);
  const nameInputRef = useRef(null);
  const skuInputRef = useRef(null);
  const nameSearchInputRef = useRef(null);
  const codeSearchInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isShortCodeFirst) {
        codeSearchInputRef.current?.focus();
      } else {
        nameSearchInputRef.current?.focus();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isShortCodeFirst]);
  const categoryTriggerRef = useRef(null);
  const priceInputRef = useRef(null);
  const unitInputRef = useRef(null);
  const stockInputRef = useRef(null);
  const alertInputRef = useRef(null);
  const descInputRef = useRef(null);

  useEffect(() => {
    if (isModalOpen) {
      setTimeout(() => nameInputRef.current?.focus(), 80);
    }
  }, [isModalOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isModalOpen) {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const [formData, setFormData] = useState({
    name: '',
    short_name: '',
    category: 'General',
    price: '',
    unit: 'Pcs',
    stock_quantity: 10,
    min_stock_alert: 5,
    description: '',
    is_active: true
  });

  // Category option lists
  const categoryOptions = useMemo(() => {
    const raw = Array.isArray(categories) ? categories : (categories?.categories || categories?.data || []);
    const list = raw.map((c) => (typeof c === 'string' ? c : c?.name)).filter(Boolean);
    return list.length > 0 ? list : ['General', 'Groceries', 'Apparel', 'FMCG', 'Stationery'];
  }, [categories]);

  const itemList = useMemo(() => {
    if (Array.isArray(items)) return items;
    if (Array.isArray(items?.items)) return items.items;
    if (Array.isArray(items?.data)) return items.data;
    return [];
  }, [items]);

  // Status & Pagination states
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'inactive'
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  // Status counts (Total, Active, Inactive)
  const statusCounts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    itemList.forEach((it) => {
      if (it.is_active !== false) {
        active++;
      } else {
        inactive++;
      }
    });
    return {
      all: itemList.length,
      active,
      inactive
    };
  }, [itemList]);

  // Filter items
  const filteredItems = useMemo(() => {
    const nameTerm = searchTerm.toLowerCase().trim();
    const codeTerm = codeSearchTerm.toLowerCase().trim();

    return itemList.filter((it) => {
      const matchName =
        !nameTerm ||
        (it.name && it.name.toLowerCase().includes(nameTerm));

      const matchCode =
        !codeTerm ||
        (it.short_name && it.short_name.trim().toLowerCase() === codeTerm);

      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && it.is_active !== false) ||
        (statusFilter === 'inactive' && it.is_active === false);

      return matchName && matchCode && matchStatus;
    });
  }, [itemList, searchTerm, codeSearchTerm, statusFilter]);

  // Reset page when search, status or page size changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, codeSearchTerm, statusFilter, pageSize]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  const paginatedItems = useMemo(() => {
    if (pageSize >= 999999) return filteredItems;
    return filteredItems.slice(startIndex, endIndex);
  }, [filteredItems, startIndex, endIndex, pageSize]);

  // Quick toggle Active / Inactive status
  const handleToggleStatus = async (it) => {
    try {
      const newStatus = !(it.is_active !== false);
      const payload = {
        name: it.name,
        short_name: it.short_name || null,
        category: it.category || 'General',
        price: parseFloat(it.price) || 0,
        unit: it.unit || 'Pcs',
        stock_quantity: parseFloat(it.stock_quantity) || 0,
        min_stock_alert: parseFloat(it.min_stock_alert) || 5,
        description: it.description || null,
        is_active: newStatus
      };
      await onSaveItem(payload, it.id);
      addToast(`"${it.name}" marked as ${newStatus ? 'Active' : 'Inactive'}`, 'success');
      onItemsRefresh();
    } catch (err) {
      console.error(err);
      addToast('Failed to update product status', 'error');
    }
  };

  // Open Add modal
  const handleOpenAdd = () => {
    setEditingItem(null);
    setRecentlyAddedItem(null);
    const initialCategory = categoryOptions[0] || 'General';

    setFormData({
      name: '',
      short_name: '',
      category: initialCategory,
      price: '',
      unit: 'Pcs',
      stock_quantity: 10,
      min_stock_alert: 5,
      description: '',
      is_active: true
    });
    setIsModalOpen(true);
  };

  // Open Edit modal
  const handleOpenEdit = (it) => {
    setEditingItem(it);
    setRecentlyAddedItem(null);

    setFormData({
      name: it.name,
      short_name: it.short_name || '',
      category: it.category || 'General',
      price: it.price || '',
      unit: it.unit || 'Pcs',
      stock_quantity: it.stock_quantity ?? 0,
      min_stock_alert: it.min_stock_alert ?? 5,
      description: it.description || '',
      is_active: it.is_active ?? true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const normalizedShortName = formData.short_name.trim().toUpperCase();

    if (!trimmedName) {
      addToast('Product name is required', 'error');
      nameInputRef.current?.focus();
      return;
    }

    const duplicateName = itemList.some(
      (it) => it.id !== editingItem?.id && (it.name || '').trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicateName) {
      addToast('An item with this name already exists', 'error');
      nameInputRef.current?.focus();
      nameInputRef.current?.select?.();
      return;
    }

    if (normalizedShortName) {
      const duplicateShortName = itemList.some(
        (it) => it.id !== editingItem?.id && (it.short_name || '').trim().toUpperCase() === normalizedShortName
      );
      if (duplicateShortName) {
        addToast('An item with this short name / code already exists', 'error');
        skuInputRef.current?.focus();
        skuInputRef.current?.select?.();
        return;
      }
    }

    if (!formData.price || parseFloat(formData.price) < 0) {
      addToast('Please enter a valid price', 'error');
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        short_name: formData.short_name.trim() || null,
        category: formData.category || 'General',
        price: parseFloat(formData.price) || 0,
        unit: formData.unit || 'Pcs',
        stock_quantity: parseFloat(formData.stock_quantity) || 0,
        min_stock_alert: parseFloat(formData.min_stock_alert) || 5,
        description: formData.description.trim() || null,
        is_active: formData.is_active,
        type: 'general',
        purchase_price: null,
        image_url: null,
        gst_percent: 0,
        brand: null,
        hsn_sac: null,
        barcode: null
      };

      if (editingItem) {
        await onSaveItem(payload, editingItem.id);
        setIsModalOpen(false);
      } else {
        await onSaveItem(payload, null);
        // Do not close popup when adding new item; keep open for next entries
        setRecentlyAddedItem({
          name: payload.name,
          price: payload.price,
          unit: payload.unit,
          category: payload.category
        });
        // Clear input fields for next product (retaining category and unit for rapid entry)
        setFormData((prev) => ({
          ...prev,
          name: '',
          short_name: '',
          price: '',
          stock_quantity: 10,
          min_stock_alert: 5,
          description: ''
        }));
        setTimeout(() => {
          nameInputRef.current?.focus();
        }, 60);
      }
      onItemsRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">

      {/* Top Banner & Quick Toolbars */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200/90 p-5 rounded-3xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 shadow-xs">
            <Package className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Wholesale Items Catalog
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage wholesale merchandise, rates, units of measure and inventory stock levels
            </p>
          </div>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onNavigateToCategories}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer transition-all"
            title="Open Dedicated Category Manager"
          >
            <Layers className="w-4 h-4 text-purple-600" />
            <span>Manage Categories</span>
          </button>

          <button
            onClick={handleOpenAdd}
            data-add-new-btn="true"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-xs cursor-pointer transition-all hover:scale-[1.02]"
            title="Shortcut: Alt+N or F2"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Add New Item</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-amber-600/30 text-slate-950 rounded border border-amber-600/40">Alt+N</kbd>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {(() => {
            const nameField = (
              <div key="name-search" className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={nameSearchInputRef}
                  type="text"
                  placeholder="Search by item name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:bg-white focus:border-amber-400 outline-none transition-colors"
                />
              </div>
            );

            const codeField = (
              <div key="code-search" className="relative w-full sm:w-56">
                <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={codeSearchInputRef}
                  type="text"
                  placeholder="Search by item code..."
                  value={codeSearchTerm}
                  onChange={(e) => setCodeSearchTerm(e.target.value.toUpperCase())}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:bg-white focus:border-amber-400 outline-none transition-colors"
                />
              </div>
            );

            return isShortCodeFirst ? (
              <>
                {codeField}
                {nameField}
              </>
            ) : (
              <>
                {nameField}
                {codeField}
              </>
            );
          })()}

          {/* Status Filter (All, Active, Inactive) */}
          <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 font-black shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>All</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${statusFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {statusCounts.all}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'active'
                  ? 'bg-emerald-600 text-white font-black shadow-2xs'
                  : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Active</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${statusFilter === 'active' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                {statusCounts.active}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'inactive'
                  ? 'bg-slate-700 text-white font-black shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <XCircle className="w-3 h-3" />
              <span>Inactive</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${statusFilter === 'inactive' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {statusCounts.inactive}
              </span>
            </button>
          </div>
        </div>

        {/* Right side controls: Show Items Selector & View Mode Toggle */}
        <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
          {/* Show No of items selector */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-500 whitespace-nowrap">Show:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-amber-400 focus:bg-white cursor-pointer"
            >
              <option value={10}>10 items</option>
              <option value={25}>25 items</option>
              <option value={50}>50 items</option>
              <option value={100}>100 items</option>
              <option value={999999}>All items</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                viewMode === 'table' ? 'bg-white text-amber-700 shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                viewMode === 'grid' ? 'bg-white text-amber-700 shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Item Display: Table View */}
      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-mono tracking-wider border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="px-4 py-3.5 w-12 text-center">#</th>
                  <th className="px-4 py-3.5">Product & Code</th>
                  <th className="px-4 py-3.5">Rate</th>
                  <th className="px-4 py-3.5">Current Stock</th>
                  <th className="px-4 py-3.5 text-center w-28">Status</th>
                  <th className="px-4 py-3.5 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                      <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-600">No wholesale products found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting search filters or add a new item.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((it, idx) => {
                    const isLowStock = Number(it.stock_quantity || 0) <= Number(it.min_stock_alert || 0);
                    const isActive = it.is_active !== false;
                    return (
                      <tr key={it.id} className={`hover:bg-slate-50/70 transition-colors group ${!isActive ? 'bg-slate-50/50 opacity-80' : ''}`}>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-400">
                          {startIndex + idx + 1}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center font-black text-xs shrink-0">
                              {it.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-extrabold text-slate-900 text-sm">
                                {it.name}
                              </div>
                              {it.short_name && (
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                  SKU: <span className="font-bold text-slate-700">{it.short_name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-mono font-black text-slate-900 text-sm">
                            {currency}{Number(it.price || 0).toFixed(2)}
                            <span className="text-[10px] font-normal text-slate-500 font-sans ml-1">/ {it.unit || 'Pcs'}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono font-black text-xs px-2 py-0.5 rounded ${isLowStock
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                            >
                              {Number(it.stock_quantity || 0)} {it.unit || 'Pcs'}
                            </span>
                            {isLowStock && (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" title="Low stock warning" />
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(it)}
                            title={isActive ? 'Click to mark as Inactive' : 'Click to mark as Active'}
                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                              isActive
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 hover:border-emerald-300'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-300'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-slate-400" />
                                <span>Inactive</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEdit(it)}
                              title="Edit Product"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 cursor-pointer transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete product "${it.name}"?`)) {
                                  onDeleteItem(it.id);
                                }
                              }}
                              title="Delete Product"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {paginatedItems.map((it) => {
            const isActive = it.is_active !== false;
            return (
              <div
                key={it.id}
                className={`bg-white border rounded-3xl p-4 shadow-xs hover:shadow-md flex flex-col justify-between transition-all ${
                  !isActive ? 'border-slate-200 opacity-80 bg-slate-50/40' : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center font-black text-sm shrink-0">
                      {it.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(it)}
                        title={isActive ? 'Click to mark as Inactive' : 'Click to mark as Active'}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-300'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-2.5 h-2.5 text-slate-400" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm line-clamp-2 leading-snug">{it.name}</h3>
                    {it.short_name && (
                      <span className="font-mono text-[10px] text-slate-500 font-semibold mt-1 block">
                        Code: {it.short_name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500">Stock:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {it.stock_quantity} {it.unit || 'Pcs'}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Selling Rate</span>
                    <div className="font-mono font-black text-amber-700 text-base">
                      {currency}{Number(it.price || 0).toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(it)}
                      className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-amber-700 hover:bg-amber-100 cursor-pointer transition-colors"
                      title="Edit Product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete product "${it.name}"?`)) {
                          onDeleteItem(it.id);
                        }
                      }}
                      className="p-2 rounded-xl bg-slate-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                      title="Delete Product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      {filteredItems.length > 0 && (
        <div className="bg-white border border-slate-200/90 p-3.5 rounded-2xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          {/* Showing X to Y of Z items & Items per page */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-slate-600">
              Showing <span className="font-black text-slate-900">{filteredItems.length === 0 ? 0 : startIndex + 1}</span> to{' '}
              <span className="font-black text-slate-900">{Math.min(startIndex + pageSize, filteredItems.length)}</span> of{' '}
              <span className="font-black text-slate-900">{filteredItems.length}</span> items
            </span>

            <div className="h-4 w-[1px] bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Show:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-amber-400 focus:bg-white cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={999999}>All</option>
              </select>
              <span className="text-slate-500 font-medium">per page</span>
            </div>
          </div>

          {/* Page Buttons (shown when not "All" and totalPages > 1) */}
          {pageSize < 999999 && totalPages > 1 && (
            <div className="flex items-center gap-1">
              {/* First Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={validCurrentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors text-slate-600"
                title="First Page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>

              {/* Prev Page */}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validCurrentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors text-slate-600"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Page Numbers */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  if (totalPages <= 7) return true;
                  if (p === 1 || p === totalPages) return true;
                  return Math.abs(p - validCurrentPage) <= 1;
                })
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) {
                    acc.push('ellipsis-' + p);
                  }
                  acc.push(p);
                  return acc;
                }, [])
                .map((item) => {
                  if (typeof item === 'string') {
                    return (
                      <span key={item} className="px-1.5 text-slate-400 font-mono">
                        ...
                      </span>
                    );
                  }
                  const isCurrent = item === validCurrentPage;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCurrentPage(item)}
                      className={`min-w-8 h-8 px-2 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                        isCurrent
                          ? 'bg-amber-500 text-slate-950 shadow-xs'
                          : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}

              {/* Next Page */}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validCurrentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors text-slate-600"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Last Page */}
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={validCurrentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors text-slate-600"
                title="Last Page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/20 p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl max-h-[92vh] shadow-2xl overflow-hidden flex flex-col text-slate-800">

            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    {editingItem ? 'Edit Item' : 'Add New Item'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {editingItem
                      ? 'Update product details and selling rate'
                      : 'Popup stays open for continuous adding • Unblurred background'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                title="Close popup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Recently added item confirmation banner */}
            {recentlyAddedItem && !editingItem && (
              <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs animate-in fade-in">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold text-emerald-950 truncate">
                    Recently Added: <strong>{recentlyAddedItem.name}</strong>
                  </span>
                  <span className="font-mono font-bold text-amber-700 shrink-0">
                    ({currency}{Number(recentlyAddedItem.price).toFixed(2)} / {recentlyAddedItem.unit})
                  </span>
                </div>
                <span className="text-[11px] font-mono text-emerald-700 font-bold shrink-0 ml-2">
                  ✓ Listed in table behind
                </span>
              </div>
            )}

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">

              {/* Product Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  autoFocus
                  type="text"
                  required
                  placeholder="e.g. Basmati Rice 25kg Bag, A4 Paper Rim, Ball Pen Box"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      skuInputRef.current?.focus();
                      skuInputRef.current?.select?.();
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:bg-white focus:border-amber-400 outline-none"
                />
              </div>

              {/* Item Code / Short Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Item Short Name / Code</label>
                <input
                  ref={skuInputRef}
                  type="text"
                  placeholder="e.g. BR-25KG, PEN-BL-10 (Searched exclusively in Catalog & Ledger)"
                  value={formData.short_name}
                  onChange={(e) => setFormData({ ...formData, short_name: e.target.value.toUpperCase() })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      priceInputRef.current?.focus();
                      priceInputRef.current?.select?.();
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:bg-white focus:border-amber-400 outline-none"
                />
              </div>

              {/* Selling Rate (& Unit when editing existing item) */}
              <div className={`grid grid-cols-1 ${editingItem ? 'sm:grid-cols-2' : ''} gap-3.5`}>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rate ({currency}) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    ref={priceInputRef}
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (editingItem) {
                          unitInputRef.current?.focus();
                        } else {
                          stockInputRef.current?.focus();
                          stockInputRef.current?.select?.();
                        }
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-amber-700 text-xs font-mono font-black focus:bg-white focus:border-amber-400 outline-none"
                  />
                </div>

                {editingItem && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Unit of Measure</label>
                    <SearchableSelect
                      triggerRef={unitInputRef}
                      onSelectNext={() => {
                        stockInputRef.current?.focus();
                        stockInputRef.current?.select?.();
                      }}
                      options={[
                        { value: 'Pcs', label: 'Pcs (Pieces)' },
                        { value: 'Box', label: 'Box' },
                        { value: 'Ctn', label: 'Ctn (Carton)' },
                        { value: 'Pack', label: 'Pack' },
                        { value: 'Bag', label: 'Bag' },
                        { value: 'Dozen', label: 'Dozen' },
                        { value: 'Kg', label: 'Kg' },
                        { value: 'Quintal', label: 'Quintal' },
                        { value: 'Pair', label: 'Pair' },
                        { value: 'Set', label: 'Set' },
                        { value: 'Meter', label: 'Meter' },
                        { value: 'Roll', label: 'Roll' }
                      ]}
                      value={formData.unit || 'Pcs'}
                      onChange={(val) => setFormData({ ...formData, unit: val || 'Pcs' })}
                      placeholder="Select Unit"
                      searchPlaceholder="Search unit..."
                      theme="light"
                    />
                  </div>
                )}
              </div>

              {/* Stock Quantity & Alert Level */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Opening Stock Quantity</label>
                  <input
                    ref={stockInputRef}
                    type="number"
                    step="0.01"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: parseFloat(e.target.value) || 0 })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        alertInputRef.current?.focus();
                        alertInputRef.current?.select?.();
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono font-bold focus:bg-white focus:border-amber-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Low Stock Alert Level</label>
                  <input
                    ref={alertInputRef}
                    type="number"
                    step="0.01"
                    value={formData.min_stock_alert}
                    onChange={(e) => setFormData({ ...formData, min_stock_alert: parseFloat(e.target.value) || 0 })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        descInputRef.current?.focus();
                        descInputRef.current?.select?.();
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono font-bold focus:bg-white focus:border-amber-400 outline-none"
                  />
                </div>
              </div>

              {/* Description (Textbox instead of textarea so on Enter product save works) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description / Notes (Optional)</label>
                <input
                  ref={descInputRef}
                  type="text"
                  placeholder="Packaging specifications, bundle count, terms..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:bg-white focus:border-amber-400 outline-none"
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="item_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                />
                <label htmlFor="item_active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Product is Active (Available for sale in POS)
                </label>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer transition-colors"
                >
                  {editingItem ? 'Cancel' : 'Close (Esc)'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {isSaving
                      ? 'Saving...'
                      : editingItem
                        ? 'Update Product'
                        : '+ Save & Add Another'}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
