import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Zap,
  Plus,
  Trash2,
  Search,
  Loader2,
  Save,
  ArrowLeft,
  Building2,
  Package,
  AlertCircle,
  ChevronDown,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PageHeader } from '@/components/layout/PageHeader';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────

interface MedicineSearchResult {
  _id?: string;
  medicineId?: string;
  medicineName: string;
  genericName?: string;
  category?: string;
  composition?: string;
  purchaseUnit?: string;
  saleUnit?: string;
  looseUnit?: string;
  packFormula?: string;
  conversionFactor?: number;
  allowLooseSale?: boolean;
}

interface OrderItemDraft {
  key: string; // local unique key for React
  medicineId: string;
  medicineName: string;
  genericName: string;
  category: string;
  composition: string;
  purchaseUnit: string;
  saleUnit: string;
  looseUnit: string;
  packFormula: string;
  conversionFactor: number;
  allowLooseSale: boolean;
  orderedQuantity: number;
  currentStock: number;
  estimatedUnitPrice: number;
  receivedQuantity: number;
}

interface SupplierOption {
  supplierId: string;
  supplierName: string;
  contactPerson: string;
  phone: string;
  email: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function uid() {
  return Math.random().toString(36).slice(2);
}

function formatCurrency(v: number) {
  return `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function blankItem(): OrderItemDraft {
  return {
    key: uid(),
    medicineId: '',
    medicineName: '',
    genericName: '',
    category: '',
    composition: '',
    purchaseUnit: 'STRIP',
    saleUnit: 'STRIP',
    looseUnit: 'TABLET',
    packFormula: '1*10',
    conversionFactor: 1,
    allowLooseSale: false,
    orderedQuantity: 1,
    currentStock: 0,
    estimatedUnitPrice: 0,
    receivedQuantity: 0,
  };
}

// ── Medicine Search Combobox ───────────────────────────────────────────────

function MedicineSearchCell({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (med: MedicineSearchResult) => void;
}) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<MedicineSearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipSearch = useRef(true);
  const activeRequest = useRef(0);

  useEffect(() => {
    if (value !== query) {
      skipSearch.current = true;
      setQuery(value);
    }
  }, [value]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (skipSearch.current) {
      skipSearch.current = false;
      return;
    }
    
    if (query.length < 2) { 
      setResults([]); 
      setOpen(false); 
      return; 
    }
    
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      const requestId = ++activeRequest.current;
      try {
        const res = await pharmacyApi.searchMedicines(query);
        if (activeRequest.current !== requestId) return;
        
        const list: MedicineSearchResult[] = Array.isArray(res) ? res : ((res as any)?.data || []);
        setResults(list.slice(0, 10));
        setOpen(list.length > 0);
      } catch {
        if (activeRequest.current !== requestId) return;
        setResults([]);
      } finally {
        if (activeRequest.current === requestId) {
          setLoading(false);
        }
      }
    }, 300);
  }, [query]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
        <Input
          value={query}
          onChange={(e) => {
            skipSearch.current = false;
            setQuery(e.target.value);
          }}
          placeholder="Search medicine..."
          className="pl-7 pr-8 h-8 text-xs border-slate-200 focus-visible:ring-teal-500"
        />
        {loading && <Loader2 size={13} className="absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1 w-[320px] bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <ScrollArea className="max-h-52">
            {results.map((med, i) => (
              <button
                key={i}
                className="w-full text-left px-3 py-2.5 hover:bg-teal-50 transition-colors border-b border-slate-50 last:border-0"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(med);
                  skipSearch.current = true;
                  activeRequest.current++;
                  setLoading(false);
                  setQuery(med.medicineName);
                  setOpen(false);
                }}
              >
                <p className="text-xs font-semibold text-slate-800 truncate">{med.medicineName}</p>
                {med.genericName && (
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{med.genericName}</p>
                )}
                {med.category && (
                  <Badge variant="outline" className="text-[9px] px-1 py-0 bg-blue-50 text-blue-600 border-blue-200 mt-1">
                    {med.category}
                  </Badge>
                )}
              </button>
            ))}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}

// ── Main Form Component ────────────────────────────────────────────────────

export default function AutoOrderForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  // Form state
  const [supplierId, setSupplierId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierContact, setSupplierContact] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<OrderItemDraft[]>([blankItem()]);
  const [status, setStatus] = useState('DRAFT');

  // Supplier list
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);

  // Original order data (stored when editing) to preserve server fields in payload
  const [originalOrder, setOriginalOrder] = useState<any>(null);
  // Page state
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  // Load suppliers
  useEffect(() => {
    setSuppliersLoading(true);
    pharmacyApi.getSuppliers().then((list: any[]) => {
      const mapped: SupplierOption[] = list.map((s) => ({
        supplierId: s.supplierId || s._id,
        supplierName: s.supplierName || s.name,
        contactPerson: s.contactPerson || '',
        phone: s.phone || '',
        email: s.email || '',
      }));
      setSuppliers(mapped);
    }).catch(() => {}).finally(() => setSuppliersLoading(false));
  }, []);

  // Load order if editing
  useEffect(() => {
    if (!isEdit || !id) return;
    setPageLoading(true);
    pharmacyApi.getAutoOrderById(id).then((order: any) => {
      if (!order) return;
      setOriginalOrder(order); // preserve all server fields for verify payload
      setSupplierId(order.supplier?.supplierId || '');
      setSupplierName(order.supplier?.supplierName || '');
      setSupplierContact(order.supplier?.contactPerson || '');
      setSupplierPhone(order.supplier?.phone || '');
      setSupplierEmail(order.supplier?.email || '');
      setNotes(order.notes || '');
      setStatus(order.status || 'DRAFT');
      const loadedItems: OrderItemDraft[] = (order.items || []).map((item: any) => ({
        key: uid(),
        medicineId: item.medicineId || '',
        medicineName: item.medicine?.medicineName || '',
        genericName: item.medicine?.genericName || '',
        category: item.medicine?.category || '',
        composition: item.medicine?.composition || '',
        purchaseUnit: item.purchaseUnit || item.medicine?.purchaseUnit || 'STRIP',
        saleUnit: item.saleUnit || item.medicine?.saleUnit || 'STRIP',
        looseUnit: item.looseUnit || item.medicine?.looseUnit || 'TABLET',
        packFormula: item.packFormula || item.medicine?.packFormula || '1*10',
        conversionFactor: item.conversionFactor ?? 1,
        allowLooseSale: item.allowLooseSale ?? false,
        orderedQuantity: item.orderedQuantity ?? 1,
        currentStock: item.currentStock ?? 0,
        estimatedUnitPrice: item.estimatedUnitPrice ?? 0,
        receivedQuantity: item.receivedQuantity ?? 0,
      }));
      setItems(loadedItems.length > 0 ? loadedItems : [blankItem()]);
    }).catch(() => {
      toast.error('Failed to load order details');
    }).finally(() => setPageLoading(false));
  }, [id, isEdit]);

  // When supplier is selected from dropdown, fill contact info
  const handleSupplierSelect = (selectedId: string) => {
    setSupplierId(selectedId);
    const s = suppliers.find((x) => x.supplierId === selectedId);
    if (s) {
      setSupplierName(s.supplierName);
      setSupplierContact(s.contactPerson);
      setSupplierPhone(s.phone);
      setSupplierEmail(s.email);
    }
  };

  // Item operations
  const addItem = () => setItems((prev) => [...prev, blankItem()]);

  const removeItem = (key: string) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  const updateItem = <K extends keyof OrderItemDraft>(key: string, field: K, value: OrderItemDraft[K]) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, [field]: value } : i)));

  const handleMedicineSelect = (itemKey: string, med: MedicineSearchResult) => {
    setItems((prev) =>
      prev.map((i) =>
        i.key === itemKey
          ? {
              ...i,
              medicineId: med.medicineId || med._id || '',
              medicineName: med.medicineName,
              genericName: med.genericName || '',
              category: med.category || '',
              composition: med.composition || '',
              purchaseUnit: med.purchaseUnit || 'STRIP',
              saleUnit: med.saleUnit || 'STRIP',
              looseUnit: med.looseUnit || 'TABLET',
              packFormula: med.packFormula || '1*10',
              conversionFactor: med.conversionFactor ?? 1,
              allowLooseSale: med.allowLooseSale ?? false,
            }
          : i
      )
    );
  };

  const totalValue = items.reduce((sum, i) => sum + i.orderedQuantity * i.estimatedUnitPrice, 0);

  const validate = () => {
    if (!supplierId && !supplierName.trim()) {
      toast.error('Please select or enter a supplier');
      return false;
    }
    const invalid = items.find((i) => !i.medicineId && !i.medicineName.trim());
    if (invalid) {
      toast.error('All items must have a medicine selected');
      return false;
    }
    const zeroQty = items.find((i) => i.orderedQuantity <= 0);
    if (zeroQty) {
      toast.error('All items must have a quantity greater than 0');
      return false;
    }
    return true;
  };

  const buildPayload = () => {
    const itemsPayload = items.map((i) => ({
      medicineId: i.medicineId,
      medicine: {
        medicineName: i.medicineName,
        genericName: i.genericName,
        category: i.category,
        composition: i.composition,
        purchaseUnit: i.purchaseUnit,
        saleUnit: i.saleUnit,
        looseUnit: i.looseUnit,
        packFormula: i.packFormula,
        conversionFactor: i.conversionFactor,
        allowLooseSale: i.allowLooseSale,
      },
      orderedQuantity: i.orderedQuantity,
      currentStock: i.currentStock,
      purchaseUnit: i.purchaseUnit,
      saleUnit: i.saleUnit,
      looseUnit: i.looseUnit,
      packFormula: i.packFormula,
      conversionFactor: i.conversionFactor,
      allowLooseSale: i.allowLooseSale,
      estimatedUnitPrice: i.estimatedUnitPrice,
      receivedQuantity: i.receivedQuantity,
    }));

    const base = {
      source: originalOrder?.source ?? 'AUTO_REORDER',
      supplier: {
        supplierId,
        supplierName,
        contactPerson: supplierContact,
        phone: supplierPhone,
        email: supplierEmail,
      },
      notes,
      status,
      items: itemsPayload,
      itemCount: items.length,
    };

    // When editing, merge back all original server fields so the payload mirrors
    // the GET /pharmacy/auto-orders/:id response shape exactly
    if (isEdit && originalOrder) {
      return {
        _id: originalOrder._id,
        orderId: originalOrder.orderId,
        facilityId: originalOrder.facilityId,
        orderDate: originalOrder.orderDate,
        createdBy: originalOrder.createdBy,
        createdByName: originalOrder.createdByName,
        createdAt: originalOrder.createdAt,
        updatedAt: originalOrder.updatedAt,
        ...(originalOrder.stockOrderId ? { stockOrderId: originalOrder.stockOrderId } : {}),
        ...(originalOrder.verifiedAt   ? { verifiedAt: originalOrder.verifiedAt }     : {}),
        ...(originalOrder.verifiedBy   ? { verifiedBy: originalOrder.verifiedBy }     : {}),
        ...(originalOrder.verifiedByName ? { verifiedByName: originalOrder.verifiedByName } : {}),
        ...base,
      };
    }

    return base;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = buildPayload();
      if (isEdit && id) {
        // PUT update first, then PUT verify — both use the same mirrored payload
        await pharmacyApi.updateAutoOrder(id, payload);
        await pharmacyApi.verifyAutoOrder(id, payload);
        toast.success('Auto order saved and verified successfully');
      } else {
        await pharmacyApi.createAutoOrder(payload);
        toast.success('Auto order created successfully');
      }
      navigate('/pharmacy/auto-orders');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save order');
    } finally {
      setSaving(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-teal-600" />
          <p className="text-sm text-slate-500">Loading order...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16 animate-in fade-in duration-500">
      <PageHeader
        title={isEdit ? `Edit Auto Order` : 'New Auto Order'}
        description={
          isEdit
            ? 'Modify quantities, items, or supplier details for this auto-generated order'
            : 'Manually create a new auto-reorder purchase order'
        }
        titleIcon={<Zap size={22} className="text-teal-600" />}
        onBack={() => navigate('/pharmacy/auto-orders')}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/pharmacy/auto-orders')}
              className="gap-2 border-slate-200 text-slate-700"
            >
              <ArrowLeft size={14} />
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="gap-2 bg-teal-600 hover:bg-teal-700 text-white"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Saving...' : isEdit ? 'Save & Verify' : 'Save Order'}
            </Button>
          </div>
        }
      />

      <div className="space-y-6">

        {/* Supplier & Order Details */}
        <Card className="border-slate-200/60 shadow-sm">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-800">
              <Building2 size={15} className="text-teal-600" />
              Supplier & Order Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

              {/* Supplier dropdown */}
              <div className="lg:col-span-1">
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">
                  Select Supplier <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={supplierId}
                  onValueChange={handleSupplierSelect}
                  disabled={suppliersLoading}
                >
                  <SelectTrigger className="h-9 text-sm border-slate-200 focus:ring-teal-500 bg-white">
                    {suppliersLoading
                      ? <span className="flex items-center gap-2 text-slate-400"><Loader2 size={13} className="animate-spin" />Loading...</span>
                      : <SelectValue placeholder="Choose a supplier..." />
                    }
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.supplierId} value={s.supplierId}>
                        {s.supplierName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Supplier name (manual fallback) */}
              <div>
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">Supplier Name</Label>
                <Input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="e.g. Cipla Pharmaceuticals"
                  className="h-9 text-sm border-slate-200 focus-visible:ring-teal-500"
                />
              </div>

              {/* Contact person */}
              <div>
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">Contact Person</Label>
                <Input
                  value={supplierContact}
                  onChange={(e) => setSupplierContact(e.target.value)}
                  placeholder="Contact name"
                  className="h-9 text-sm border-slate-200 focus-visible:ring-teal-500"
                />
              </div>

              {/* Phone */}
              <div>
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">Phone</Label>
                <Input
                  value={supplierPhone}
                  onChange={(e) => setSupplierPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="h-9 text-sm border-slate-200 focus-visible:ring-teal-500"
                />
              </div>

              {/* Email */}
              <div>
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">Email</Label>
                <Input
                  value={supplierEmail}
                  onChange={(e) => setSupplierEmail(e.target.value)}
                  placeholder="supplier@example.com"
                  className="h-9 text-sm border-slate-200 focus-visible:ring-teal-500"
                />
              </div>

              {/* Notes — full width */}
              <div className="lg:col-span-3">
                <Label className="text-xs font-semibold text-slate-600 mb-1.5 block">Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Auto-generated purchase order based on low stock threshold."
                  className="text-sm border-slate-200 focus-visible:ring-teal-500 resize-none"
                  rows={2}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items Table */}
        <Card className="border-slate-200/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2 text-slate-800">
                <Package size={15} className="text-teal-600" />
                Order Items
                <Badge className="bg-teal-600 text-white text-[10px] px-1.5 py-0 ml-1">{items.length}</Badge>
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={addItem}
                className="h-8 text-xs gap-1.5 border-teal-200 text-teal-700 hover:bg-teal-50"
              >
                <Plus size={13} />
                Add Item
              </Button>
            </div>
          </CardHeader>

          <div className="overflow-x-auto min-h-[320px] pb-10">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-56">Medicine</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-24">Category</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-24">Unit</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-28">Curr. Stock</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-28">Ordered Qty <span className="text-red-400">*</span></th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-32">Unit Price (₹)</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider w-28">Total</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.key} className="hover:bg-slate-50/40 transition-colors">
                    {/* Medicine search */}
                    <td className="px-4 py-3 align-top">
                      <MedicineSearchCell
                        value={item.medicineName}
                        onSelect={(med) => handleMedicineSelect(item.key, med)}
                      />
                      {item.genericName && (
                        <p className="text-[10px] text-slate-400 mt-1 truncate max-w-[200px]">{item.genericName}</p>
                      )}
                      {!item.medicineId && item.medicineName && (
                        <p className="flex items-center gap-1 text-[10px] text-amber-600 mt-1">
                          <AlertCircle size={10} /> Select from search results
                        </p>
                      )}
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3 align-top">
                      {item.category ? (
                        <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                          {item.category}
                        </Badge>
                      ) : (
                        <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>

                    {/* Unit */}
                    <td className="px-4 py-3 align-top text-xs text-slate-600">
                      {item.purchaseUnit || '—'}
                    </td>

                    {/* Current Stock */}
                    <td className="px-4 py-3 align-top">
                      <Input
                        type="number"
                        min={0}
                        value={item.currentStock}
                        onChange={(e) => updateItem(item.key, 'currentStock', Number(e.target.value))}
                        className="h-8 w-20 text-xs text-right border-slate-200 focus-visible:ring-teal-500 ml-auto"
                      />
                    </td>

                    {/* Ordered Qty */}
                    <td className="px-4 py-3 align-top">
                      <Input
                        type="number"
                        min={1}
                        value={item.orderedQuantity}
                        onChange={(e) => updateItem(item.key, 'orderedQuantity', Math.max(1, Number(e.target.value)))}
                        className="h-8 w-20 text-xs text-right border-slate-200 focus-visible:ring-teal-500 ml-auto font-semibold"
                      />
                    </td>

                    {/* Unit Price */}
                    <td className="px-4 py-3 align-top">
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={item.estimatedUnitPrice}
                        onChange={(e) => updateItem(item.key, 'estimatedUnitPrice', Number(e.target.value))}
                        className="h-8 w-24 text-xs text-right border-slate-200 focus-visible:ring-teal-500 ml-auto"
                      />
                    </td>

                    {/* Total */}
                    <td className="px-4 py-3 align-top text-right">
                      <span className="text-xs font-semibold text-slate-700">
                        {formatCurrency(item.orderedQuantity * item.estimatedUnitPrice)}
                      </span>
                    </td>

                    {/* Remove */}
                    <td className="px-4 py-3 align-top">
                      <button
                        onClick={() => removeItem(item.key)}
                        disabled={items.length === 1}
                        className="text-slate-300 hover:text-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer total */}
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                onClick={addItem}
                className="h-8 text-xs gap-1.5 border-dashed border-slate-300 text-slate-600 hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50"
              >
                <Plus size={13} />
                Add another item
              </Button>
              <span className="text-xs text-slate-400">{items.length} item{items.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 font-medium">Total Estimated Value</span>
              <span className="text-lg font-bold text-teal-700">{formatCurrency(totalValue)}</span>
            </div>
          </div>
        </Card>

        {/* Save bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            variant="outline"
            onClick={() => navigate('/pharmacy/auto-orders')}
            className="border-slate-200 text-slate-700"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 bg-teal-600 hover:bg-teal-700 text-white min-w-[130px]"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Saving...' : isEdit ? 'Save & Verify' : 'Create Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}
