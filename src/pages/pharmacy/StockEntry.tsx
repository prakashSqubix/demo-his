import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Inbox,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  ShieldCheck,
  PackageCheck,
  FileText,
  ShoppingCart,
  Layout,
  CheckCircle,
  Eye,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Hash,
  TrendingUp,
  Box,
  Layers,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Supplier, Medicine, StockEntry, StockEntryItem, Rack, BatchInfo, StockOrder, PHARMACY_UNIT_HIERARCHY } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useNavigate } from 'react-router-dom';

const calculateEffectiveConversionFactor = (purchaseUnit: string, saleUnit: string, defaultFactor: number) => {
  const pu = purchaseUnit?.toUpperCase();
  const su = saleUnit?.toUpperCase();
  if (pu === su) return 1;
  const isPurchaseUnitParent = pu && su && 
    (PHARMACY_UNIT_HIERARCHY[pu]?.level || 0) < (PHARMACY_UNIT_HIERARCHY[su]?.level || 99);
  return isPurchaseUnitParent ? (defaultFactor || 1) : 1;
};

const StockEntryPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<StockEntry[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [racks, setRacks] = useState<Rack[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<StockEntry | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // Search states
  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState<Medicine[]>([]);

  // New Entry State
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [entryItems, setEntryItems] = useState<StockEntryItem[]>([]);
  const [pendingOrders, setPendingOrders] = useState<StockOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [entryType, setEntryType] = useState<'PURCHASE' | 'RETURN' | 'OPENING_STOCK'>('PURCHASE');
  
  const [searchingMedicines, setSearchingMedicines] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 20
  });

  const fetchEntries = async (page = 1, limit = 20) => {
    setLoading(true);
    try {
      const entriesRes = await pharmacyApi.getStockEntries({ page, limit });
      setEntries(entriesRes.data || []);
      if (entriesRes.pagination) {
        setPagination(entriesRes.pagination);
      }
    } catch (error) {
      toast.error('Failed to fetch stock entries');
    } finally {
      setLoading(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [suppliersRes, racksRes, ordersRes] = await Promise.all([
        pharmacyApi.getSuppliers({ isActive: true }),
        pharmacyApi.getRacks(),
        pharmacyApi.getOrders({ status: 'CREATED' })
      ]);
      setSuppliers(suppliersRes);
      setRacks(racksRes);
      setPendingOrders(ordersRes.data || []);
      await fetchEntries();
    } catch (error) {
      toast.error('Failed to fetch initial data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (medicineSearch.length > 2) {
        setSearchingMedicines(true);
        try {
          const results = await pharmacyApi.searchMedicines(medicineSearch);
          setMedicineResults(results);
        } catch (error) {
          console.error('Medicine search failed');
        } finally {
          setSearchingMedicines(false);
        }
      } else {
        setMedicineResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [medicineSearch]);

  const addMedicineToEntry = (med: Medicine) => {
    if (entryItems.find(item => item.medicine.medicineName === med.medicineName)) {
      toast.error('Medicine already added');
      return;
    }
    setEntryItems([...entryItems, {
      medicine: {
        medicineId: med._id || med.id,
        medicineName: med.medicineName,
        genericName: med.genericName,
        composition: med.composition,
        category: med.category || 'TABLET',
        rackLocation: med.rackLocation || '',
        purchaseUnit: med.purchaseUnit || 'BOX',
        purchaseUnitSize: med.purchaseUnitSize || 1,
        stockUnit: med.saleUnit || med.stockUnit || 'Units',
        packFormula: med.packFormula,
        saleUnit: med.saleUnit,
        looseUnit: med.looseUnit,
        allowLooseSale: med.allowLooseSale
      },
      batches: [
        {
          batchNumber: '',
          expiryDate: '',
          receivedQtyPurchaseUnit: 1,
          bonusQtyPurchaseUnit: 0,
          purchaseUnit: med.purchaseUnit || 'BOX',
          conversionFactor: med.conversionFactor || med.purchaseUnitSize || 1,
          quantity: 1 * calculateEffectiveConversionFactor(
            med.purchaseUnit || 'BOX', 
            med.saleUnit || med.stockUnit || 'Units', 
            med.conversionFactor || med.purchaseUnitSize || 1
          ),
          unitPrice: 0,
          totalAmount: 0,
          mrp: 0,
          taxPercentage: 0,
          packFormula: med.packFormula,
          saleUnit: med.saleUnit || med.stockUnit || 'Units',
          looseUnit: med.looseUnit || med.stockUnit || 'Units',
          allowLooseSale: med.allowLooseSale
        }
      ]
    }]);
    setMedicineSearch('');
    setMedicineResults([]);
  };

  const handleOrderSelect = async (orderId: string) => {
    setSelectedOrderId(orderId);
    if (!orderId || orderId === 'none') {
      setEntryItems([]);
      return;
    }

    setLoading(true);
    try {
      const fullOrder = await pharmacyApi.getOrderById(orderId);
      
      const matchedSupplier = suppliers.find(s => 
        s._id === fullOrder.supplier?.supplierId || 
        s.supplierId === fullOrder.supplier?.supplierId ||
        s.supplierName === fullOrder.supplier?.supplierName
      );

      if (matchedSupplier) {
        setSelectedSupplierId(matchedSupplier._id!);
      }

      const itemsFromOrder: StockEntryItem[] = (fullOrder.items || []).map(item => {
        const med = item.medicine;
        const saleUnit = item.saleUnit || med?.saleUnit || med?.stockUnit || 'Units';
        const looseUnit = item.looseUnit || med?.looseUnit || saleUnit;
        const allowLooseSale = item.allowLooseSale !== undefined ? item.allowLooseSale : (med?.allowLooseSale || false);

        return {
          medicine: {
            medicineId: item.medicineId || med?.medicineId,
            medicineName: med?.medicineName || 'Unknown Medicine',
            genericName: med?.genericName,
            composition: med?.composition,
            category: (med as any)?.category || 'TABLET',
            rackLocation: (med as any)?.rackLocation || '',
            purchaseUnit: item.purchaseUnit || (med as any)?.purchaseUnit || 'BOX',
            purchaseUnitSize: item.purchaseUnitSize || (med as any)?.purchaseUnitSize || 1,
            stockUnit: saleUnit,
            packFormula: item.packFormula || med?.packFormula,
            saleUnit: saleUnit,
            looseUnit: looseUnit,
            allowLooseSale: allowLooseSale
          },
          batches: [
            {
              batchNumber: '',
              expiryDate: '',
              receivedQtyPurchaseUnit: item.orderedQuantity || 0,
              bonusQtyPurchaseUnit: 0,
              purchaseUnit: item.purchaseUnit || med.purchaseUnit || 'BOX',
              conversionFactor: item.conversionFactor || med.conversionFactor || 1,
              quantity: (item.orderedQuantity || 0) * calculateEffectiveConversionFactor(
                item.purchaseUnit || med.purchaseUnit || 'BOX',
                saleUnit,
                item.conversionFactor || med.conversionFactor || 1
              ),
              unitPrice: item.estimatedUnitPrice || 0,
              totalAmount: (item.orderedQuantity || 0) * (item.estimatedUnitPrice || 0),
              mrp: 0,
              taxPercentage: 0,
              packFormula: item.packFormula || med.packFormula,
              saleUnit: saleUnit,
              looseUnit: looseUnit,
              allowLooseSale: allowLooseSale
            }
          ]
        };
      });

      setEntryItems(itemsFromOrder);
      toast.success(`Loaded ${itemsFromOrder.length} items from Purchase Order`);
    } catch (error) {
      console.error('Failed to fetch order items:', error);
      toast.error('Failed to fetch order details');
    } finally {
      setLoading(false);
    }
  };

  const updateBatchField = (itemIndex: number, batchIndex: number, field: keyof BatchInfo, value: any) => {
    const newItems = [...entryItems];
    const batch = newItems[itemIndex].batches[batchIndex];
    (batch as any)[field] = value;

    if (field === 'packFormula' && value) {
      // Auto-calculate conversion factor from formula like "1*10" or "1x10"
      const parts = value.split(/[x*]/);
      if (parts.length === 2) {
        const factor = parseInt(parts[0]) * parseInt(parts[1]);
        if (!isNaN(factor)) {
          batch.conversionFactor = factor;
          batch.quantity = (batch.receivedQtyPurchaseUnit || 0) * factor;
        }
      }
    }
    if (field === 'receivedQtyPurchaseUnit' || field === 'bonusQtyPurchaseUnit' || field === 'conversionFactor' || field === 'packFormula') {
      const effectiveConversionFactor = calculateEffectiveConversionFactor(batch.purchaseUnit || 'BOX', batch.saleUnit || 'Units', batch.conversionFactor || 1);
      batch.quantity = ((batch.receivedQtyPurchaseUnit || 0) + (batch.bonusQtyPurchaseUnit || 0)) * effectiveConversionFactor;
    }
    
    if (field === 'receivedQtyPurchaseUnit' || field === 'unitPrice') {
      batch.totalAmount = (batch.receivedQtyPurchaseUnit || 0) * (batch.unitPrice || 0);
    }
    
    setEntryItems(newItems);
  };

  const updateRackLocation = (index: number, rackName: string) => {
    const newItems = [...entryItems];
    newItems[index].medicine.rackLocation = rackName;
    setEntryItems(newItems);
  };

  const removeItem = (index: number) => {
    const newItems = [...entryItems];
    newItems.splice(index, 1);
    setEntryItems(newItems);
  };

  const handleSubmit = async () => {
    const supplier = suppliers.find(s => s._id === selectedSupplierId);
    if (!supplier || !invoiceNumber || entryItems.length === 0) {
      toast.error('Please fill all required fields');
      return;
    }

    for (const item of entryItems) {
      for (const batch of item.batches) {
        if (!batch.batchNumber || !batch.expiryDate || batch.unitPrice <= 0) {
          toast.error(`Please complete details for ${item.medicine.medicineName}`);
          return;
        }
      }
    }

    const totalAmount = entryItems.reduce((acc, item) => 
      acc + item.batches.reduce((bAcc, b) => bAcc + b.totalAmount, 0), 0
    );

    try {
      await pharmacyApi.createStockEntry({
        invoiceNumber,
        invoiceDate,
        stockOrderId: selectedOrderId || invoiceNumber,
        entryType,
        supplier: {
          supplierId: supplier.supplierId || supplier._id!,
          supplierName: supplier.supplierName
        },
        items: entryItems.map(item => ({
          ...item,
          medicineId: item.medicine.medicineId,
          // Hoist first batch metadata to item level for fallback
          saleUnit: item.batches[0]?.saleUnit || item.medicine.saleUnit,
          looseUnit: item.batches[0]?.looseUnit || item.medicine.looseUnit,
          allowLooseSale: item.batches[0]?.allowLooseSale ?? item.medicine.allowLooseSale,
          packFormula: item.batches[0]?.packFormula || item.medicine.packFormula,
          conversionFactor: item.batches[0]?.conversionFactor || item.medicine.conversionFactor
        })),
        totalInvoiceAmount: parseFloat(totalAmount.toFixed(2)),
        netAmountPayable: parseFloat(totalAmount.toFixed(2)),
        notes
      });
      toast.success('Stock entry created. Don\'t forget to verify it.');
      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error('Failed to create stock entry');
    }
  };

  const handleVerify = async (id: string) => {
    try {
      await pharmacyApi.verifyStockEntry(id);
      toast.success('Stock verified and inventory updated');
      fetchData();
    } catch (error) {
      toast.error('Verification failed');
    }
  };

  const handleViewDetails = async (id: string) => {
    setLoadingDetails(true);
    setIsDetailsOpen(true);
    setViewingEntry(null);
    try {
      const detail = await pharmacyApi.getStockEntryById(id);
      setViewingEntry(detail);
    } catch (error) {
      toast.error('Failed to fetch entry details');
      setIsDetailsOpen(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const resetForm = () => {
    setSelectedSupplierId('');
    setSelectedOrderId('');
    setInvoiceNumber('');
    setEntryItems([]);
    setNotes('');
    setEntryType('PURCHASE');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return <Badge className="bg-green-100 text-green-800 border-green-200"><ShieldCheck size={12} className="mr-1" /> Verified</Badge>;
      case 'PENDING':
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200"><Clock size={12} className="mr-1" /> Pending</Badge>;
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <PageHeader 
          title={t('pharmacy.stockEntry.title')} 
          description="Record and verify incoming medicine stock" 
          onBack={() => navigate('/pharmacy')}
        />
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
              <Plus size={18} />
              {t('pharmacy.stockEntry.create')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[1000px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-2">
              <DialogTitle>{t('pharmacy.stockEntry.create')}</DialogTitle>
              <DialogDescription>
                Record stock from a supplier invoice.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
              <div className="grid grid-cols-1 gap-6">
                <div className="grid gap-2 p-4 bg-primary/5 border border-primary/20 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <ShoppingCart className="text-primary" size={18} />
                    <Label className="font-bold text-primary">Link to Purchase Order (Optional)</Label>
                  </div>
                  <Select value={selectedOrderId} onValueChange={handleOrderSelect}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select an existing purchase order to pre-fill items" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">-- No Order (Manual Entry) --</SelectItem>
                      {pendingOrders.map(order => (
                        <SelectItem key={order._id} value={order._id!}>
                          {order.orderId} - {order.supplier?.supplierName} ({new Date(order.orderDate!).toLocaleDateString()})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="grid gap-2">
                  <Label>Entry Type</Label>
                  <Select value={entryType} onValueChange={(v: any) => setEntryType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PURCHASE">Purchase</SelectItem>
                      <SelectItem value="RETURN">Return</SelectItem>
                      <SelectItem value="OPENING_STOCK">Opening Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Supplier</Label>
                  <Select value={selectedSupplierId} onValueChange={setSelectedSupplierId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map(s => (
                        <SelectItem key={s._id} value={s._id!}>{s.supplierName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Invoice / GRN Number</Label>
                  <Input 
                    placeholder="Enter invoice #" 
                    value={invoiceNumber} 
                    onChange={e => setInvoiceNumber(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Invoice Date</Label>
                  <Input 
                    type="date" 
                    value={invoiceDate} 
                    onChange={e => setInvoiceDate(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Notes</Label>
                  <Input 
                    placeholder="Quality checked, etc." 
                    value={notes} 
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="text-base font-semibold">Add Medicines to Invoice</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input 
                    className="pl-10 h-11 shadow-sm" 
                    placeholder="Search by medicine name or composition..."
                    value={medicineSearch}
                    onChange={e => setMedicineSearch(e.target.value)}
                  />
                  {searchingMedicines && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                    </div>
                  )}
                  
                  {medicineResults.length > 0 && (
                    <Card className="absolute top-full left-0 right-0 z-50 mt-1 shadow-2xl border-primary/20">
                      <ScrollArea className="max-h-[300px]">
                        <div className="p-1">
                          {medicineResults.map(med => (
                            <div 
                              key={med.id || med._id}
                              className="flex flex-col p-3 hover:bg-accent rounded-md cursor-pointer transition-colors border-b last:border-0"
                              onClick={() => addMedicineToEntry(med)}
                            >
                              <div className="flex justify-between items-center">
                                <span className="font-medium text-sm">{med.medicineName}</span>
                                <Badge variant="outline" className="text-[10px] uppercase">{med.category || 'TABLET'}</Badge>
                              </div>
                              <span className="text-xs text-muted-foreground line-clamp-1">{med.composition}</span>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </Card>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="text-base font-semibold">Invoice Items ({entryItems.length})</Label>
                </div>
                
                {entryItems.length === 0 ? (
                  <div className="h-32 flex flex-col items-center justify-center text-sm text-muted-foreground border-2 border-dashed rounded-xl bg-muted/20">
                    <Inbox className="mb-2 opacity-20" size={32} />
                    Search and select medicines to add them to this invoice.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {entryItems.map((item, itemIndex) => (
                      <Card key={itemIndex} className="overflow-hidden border-border/60 shadow-none bg-muted/10">
                        <CardHeader className="py-3 px-4 bg-muted/20 border-b flex flex-row items-center justify-between space-y-0">
                          <div className="flex flex-col flex-1">
                            <span className="font-semibold text-sm">{item.medicine.medicineName}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-muted-foreground line-clamp-1">{item.medicine.composition}</span>
                              {item.medicine.packFormula && (
                                <Badge variant="outline" className="text-[9px] h-4 bg-primary/5">{item.medicine.packFormula}</Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col items-end mr-2">
                              <Label className="text-[10px] text-muted-foreground mb-1 uppercase font-bold">Allocate to Rack</Label>
                              <Select 
                                value={item.medicine.rackLocation || "none"} 
                                onValueChange={(val) => updateRackLocation(itemIndex, val === "none" ? "" : val)}
                              >
                                <SelectTrigger className="h-8 w-40 text-xs bg-background">
                                  <div className="flex items-center gap-2">
                                    <Layout size={12} className="text-primary" />
                                    <SelectValue placeholder="Select Rack" />
                                  </div>
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">-- Unallocated --</SelectItem>
                                  {racks.map(rack => (
                                    <SelectItem key={rack._id} value={rack.rackName}>{rack.rackName}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(itemIndex)}>
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                          {item.batches.map((batch, batchIndex) => {
                            const effectiveConversionFactor = calculateEffectiveConversionFactor(batch.purchaseUnit || 'BOX', batch.saleUnit || 'Units', batch.conversionFactor || 1);
                            const totalBaseQty = ((batch.receivedQtyPurchaseUnit || 0) + (batch.bonusQtyPurchaseUnit || 0)) * effectiveConversionFactor;
                            const unitPricePerSale = effectiveConversionFactor > 0 ? (batch.unitPrice / effectiveConversionFactor) : batch.unitPrice;
                            const looseUnitMultiplier = parseInt(batch.packFormula?.split(/[x*]/)[1]) || 1;
                            
                            return (
                              <div key={batchIndex} className="space-y-6 border-b last:border-0 pb-8 pt-4">
                                {/* Row 1: Primary Batch & Logistics */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
                                  <div className="grid gap-2">
                                    <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-2">
                                      <Hash size={12} className="text-muted-foreground/60" /> BATCH NUMBER
                                    </Label>
                                    <Input 
                                      className="h-9 text-xs font-mono uppercase bg-background border-border/50" 
                                      placeholder="e.g. B2024-001" 
                                      value={batch.batchNumber} 
                                      onChange={e => updateBatchField(itemIndex, batchIndex, 'batchNumber', e.target.value.toUpperCase())} 
                                    />
                                  </div>
                                  <div className="grid gap-2">
                                    <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-2">
                                      <CalendarIcon size={12} className="text-muted-foreground/60" /> EXPIRY DATE
                                    </Label>
                                    <Input 
                                      type="date" 
                                      max="9999-12-31"
                                      className="h-9 text-xs bg-background border-border/50" 
                                      value={batch.expiryDate} 
                                      onChange={e => {
                                        let val = e.target.value;
                                        if (val && val.split('-')[0].length > 4) {
                                          const parts = val.split('-');
                                          parts[0] = parts[0].slice(0, 4);
                                          val = parts.join('-');
                                        }
                                        updateBatchField(itemIndex, batchIndex, 'expiryDate', val);
                                      }} 
                                    />
                                  </div>
                                  <div className="grid gap-2">
                                    <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-2">
                                      <Layout size={12} className="text-muted-foreground/60" /> RACK LOCATION
                                    </Label>
                                    <Select 
                                      value={item.medicine.rackLocation || "none"} 
                                      onValueChange={(val) => updateRackLocation(itemIndex, val === "none" ? "" : val)}
                                    >
                                      <SelectTrigger className="h-9 text-xs bg-background border-border/50">
                                        <SelectValue placeholder="Rack" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="none">-- Unallocated --</SelectItem>
                                        {racks.map(rack => (
                                          <SelectItem key={rack._id} value={rack.rackName}>{rack.rackName}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="grid gap-2">
                                    <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-2">
                                      <Box size={12} className="text-muted-foreground/60" /> PACK FORMULA
                                    </Label>
                                    <Input 
                                      className="h-9 text-xs font-mono bg-background border-border/50" 
                                      placeholder="1*10" 
                                      value={batch.packFormula} 
                                      onChange={e => updateBatchField(itemIndex, batchIndex, 'packFormula', e.target.value)} 
                                    />
                                  </div>
                                </div>

                                {/* Row 2: Procurement & Inventory Logic */}
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-4 rounded-lg border bg-muted/20 border-border/40">
                                  <div className="grid gap-2 pr-4 border-r border-border/50">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Quantity Inward</Label>
                                    <div className="flex items-center gap-3">
                                      <Input 
                                        type="number" 
                                        className="h-10 w-24 text-base font-semibold text-center bg-background" 
                                        value={batch.receivedQtyPurchaseUnit} 
                                        onChange={e => updateBatchField(itemIndex, batchIndex, 'receivedQtyPurchaseUnit', parseInt(e.target.value) || 0)} 
                                      />
                                      <div className="flex flex-col">
                                        <span className="text-[11px] font-bold uppercase">{batch.purchaseUnit || 'BOX'}</span>
                                        <span className="text-[9px] text-muted-foreground uppercase italic">Purchased In</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid gap-2 px-4 border-r border-border/50">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Conversion Ratio</Label>
                                    <div className="flex items-center gap-3">
                                      <Input 
                                        type="number" 
                                        className="h-10 w-20 text-base font-semibold text-center bg-background border-primary/20" 
                                        value={batch.conversionFactor} 
                                        onChange={e => updateBatchField(itemIndex, batchIndex, 'conversionFactor', parseInt(e.target.value) || 0)} 
                                      />
                                      <div className="flex flex-col">
                                        <span className="text-[10px] font-bold">1 {batch.purchaseUnit} = {batch.conversionFactor} {batch.purchaseUnit === batch.saleUnit ? batch.looseUnit : batch.saleUnit}s</span>
                                        <span className="text-[9px] text-muted-foreground italic uppercase">Ratio Factor</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid gap-2 px-4 border-r border-border/50">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Bonus Inward</Label>
                                    <div className="flex items-center gap-3">
                                      <Input 
                                        type="number" 
                                        className="h-10 w-20 text-base font-semibold text-center bg-background border-green-200" 
                                        value={batch.bonusQtyPurchaseUnit} 
                                        onChange={e => updateBatchField(itemIndex, batchIndex, 'bonusQtyPurchaseUnit', parseFloat(e.target.value) || 0)} 
                                      />
                                      <div className="flex flex-col">
                                        <span className="text-[11px] font-bold uppercase">{batch.purchaseUnit || 'BOX'}</span>
                                        <span className="text-[9px] text-muted-foreground uppercase italic text-green-600">Free Bonus</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid gap-2 px-4 border-r border-border/50">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Inventory Impact</Label>
                                    <div className="flex flex-col justify-center">
                                      <div className="flex items-baseline gap-1.5">
                                        <span className="text-xl font-bold text-primary">+{totalBaseQty}</span>
                                        <span className="text-[10px] font-bold uppercase">{batch.saleUnit}s</span>
                                      </div>
                                      {batch.allowLooseSale && (
                                        <div className="text-[9px] font-medium text-muted-foreground italic">
                                          ({totalBaseQty * looseUnitMultiplier} {batch.looseUnit}s Total)
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="grid gap-2 pl-4">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Financial Value</Label>
                                    <div className="flex flex-col justify-center">
                                      <div className="text-xl font-bold text-foreground">
                                        ₹{batch.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                      </div>
                                      <div className="text-[9px] text-muted-foreground uppercase italic font-medium">
                                        Subtotal Amount
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Row 3: Commercial & Unit Details */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                  <div className="grid gap-2">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase">Unit Purchase Price</Label>
                                    <div className="space-y-2">
                                      <div className="flex items-center gap-2">
                                        <div className="relative flex-1">
                                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
                                          <Input 
                                            type="number" 
                                            className="h-9 pl-6 text-sm font-semibold bg-background" 
                                            value={batch.unitPrice} 
                                            onChange={e => updateBatchField(itemIndex, batchIndex, 'unitPrice', parseFloat(e.target.value) || 0)} 
                                          />
                                        </div>
                                        <Badge variant="outline" className="h-9 px-3 text-[10px] uppercase bg-muted/30 border-border/50 text-foreground">
                                          /{batch.purchaseUnit}
                                        </Badge>
                                      </div>
                                      <div className="text-[10px] text-muted-foreground font-medium px-1 flex items-center gap-1">
                                        <TrendingUp size={10} className="text-primary/60" />
                                        <span>Landed: </span>
                                        <span className="font-bold text-foreground">₹{unitPricePerSale.toFixed(2)} / {batch.saleUnit}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid gap-2">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase">Selling Price (MRP)</Label>
                                    <div className="space-y-2">
                                      <div className="flex items-center gap-2">
                                        <div className="relative flex-1">
                                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
                                          <Input 
                                            type="number" 
                                            className="h-9 pl-6 text-sm font-semibold bg-background border-primary/10" 
                                            value={batch.mrp} 
                                            onChange={e => updateBatchField(itemIndex, batchIndex, 'mrp', parseFloat(e.target.value) || 0)} 
                                          />
                                        </div>
                                        <Badge variant="outline" className="h-9 px-3 text-[10px] uppercase bg-primary/5 border-primary/20 text-primary font-bold">
                                          /{batch.saleUnit}
                                        </Badge>
                                      </div>
                                      <div className="text-[10px] font-medium text-muted-foreground px-1">
                                        Profit: <span className={batch.unitPrice > 0 && (batch.mrp * effectiveConversionFactor > batch.unitPrice) ? 'text-green-600 font-bold' : 'text-orange-600 font-bold'}>
                                          {batch.unitPrice > 0 ? (((batch.mrp * effectiveConversionFactor - batch.unitPrice) / batch.unitPrice) * 100).toFixed(1) : 0}%
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid gap-2">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase">GST Assessment</Label>
                                    <div className="flex items-center gap-2">
                                      <div className="relative flex-1">
                                        <Input 
                                          type="number" 
                                          className="h-9 pr-7 text-sm font-semibold bg-background" 
                                          value={batch.taxPercentage} 
                                          onChange={e => updateBatchField(itemIndex, batchIndex, 'taxPercentage', parseFloat(e.target.value) || 0)} 
                                        />
                                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground">%</span>
                                      </div>
                                      <div className="h-9 px-3 flex items-center text-[11px] font-bold border rounded-md bg-muted/10 border-border/50">
                                        ₹{((batch.totalAmount * (batch.taxPercentage || 0)) / (100 + (batch.taxPercentage || 0))).toFixed(2)}
                                      </div>
                                    </div>
                                    <span className="text-[9px] text-muted-foreground uppercase font-medium italic px-1 tracking-tight">Included Tax Value</span>
                                  </div>

                                  <div className="grid gap-2">
                                    <Label className="text-[10px] font-bold text-muted-foreground uppercase">Inventory Units</Label>
                                    <div className="grid gap-2">
                                      <div className="flex items-center justify-between h-9 px-3 rounded-md bg-muted/40 border border-border/40">
                                        <div className="flex flex-col">
                                          <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">Primary</span>
                                          <span className="text-[10px] font-bold uppercase">{batch.saleUnit || 'Units'}</span>
                                        </div>
                                        <div className="w-px h-5 bg-border/50" />
                                        <div className="flex items-center gap-2">
                                          <span className="text-[8px] text-muted-foreground uppercase font-bold text-right leading-none">Loose<br/>Sale</span>
                                          <Badge 
                                            variant="outline" 
                                            className={`h-5 text-[9px] font-bold border-none px-1.5 ${batch.allowLooseSale ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}
                                          >
                                            {batch.allowLooseSale ? 'YES' : 'NO'}
                                          </Badge>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground px-1 italic">
                                        <AlertCircle size={10} className="text-muted-foreground/60" />
                                        <span>1 {batch.saleUnit} = {looseUnitMultiplier} {batch.looseUnit}s</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-6 pt-2 bg-muted/30 border-t">
              <div className="flex-1 flex items-center text-sm font-medium text-primary">
                Total Invoice Value: ₹{entryItems.reduce((acc, item) => acc + item.batches.reduce((bAcc, b) => bAcc + b.totalAmount, 0), 0).toFixed(2)}
              </div>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={entryItems.length === 0}>Save Stock Entry</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4 border-b">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input className="pl-10" placeholder="Search stock entries..." />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchEntries(1)}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Badge variant="outline" className="h-9 px-3 gap-1.5 font-normal">
                <Clock size={14} className="text-yellow-500" />
                Pending Verification
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/20">
                    <TableHead>Invoice / GRN</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                          Loading entries...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        No stock entries found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry) => (
                      <TableRow key={entry._id}>
                        <TableCell>
                          <div className="font-medium">{entry.medicineOrderId || entry.invoiceNumber}</div>
                        </TableCell>
                        <TableCell>{entry.supplier?.supplierName}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                            <CalendarIcon size={14} />
                            {entry.invoiceDate ? new Date(entry.invoiceDate).toLocaleDateString() : '-'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono bg-primary/5">
                            {entry.itemCount || 0} Meds
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-primary">₹{(entry.totalInvoiceAmount || 0).toLocaleString()}</div>
                        </TableCell>
                        <TableCell>{getStatusBadge(entry.status || (entry.isVerified ? 'VERIFIED' : 'PENDING'))}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {!entry.isVerified && entry.status !== 'VERIFIED' && (
                              <Button 
                                variant="secondary" 
                                size="sm" 
                                className="gap-1.5 bg-green-600 text-white hover:bg-green-700 h-8"
                                onClick={() => handleVerify(entry._id!)}
                              >
                                <PackageCheck size={14} />
                                Verify
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-foreground/70 hover:text-primary hover:bg-primary/10"
                              onClick={() => handleViewDetails(entry._id!)}
                            >
                              <Eye size={16} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Pagination UI */}
              {!loading && pagination.totalItems > 0 && (
                <div className="flex items-center justify-between px-6 py-4 border-t bg-muted/10">
                  <div className="text-xs text-muted-foreground">
                    Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} entries
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 w-8 p-0" 
                      onClick={() => fetchEntries(pagination.currentPage - 1)}
                      disabled={pagination.currentPage === 1}
                    >
                      <ChevronLeft size={16} />
                    </Button>
                    <div className="text-xs font-medium">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 w-8 p-0" 
                      onClick={() => fetchEntries(pagination.currentPage + 1)}
                      disabled={pagination.currentPage === pagination.totalPages}
                    >
                      <ChevronRight size={16} />
                    </Button>
                  </div>
                </div>
              )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="text-primary" size={20} />
              Stock Entry Details
            </DialogTitle>
            <DialogDescription>
              Detailed view of the received stock and invoice information.
            </DialogDescription>
          </DialogHeader>

          {loadingDetails ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground font-medium">Fetching detailed stock data...</p>
            </div>
          ) : viewingEntry && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/30 p-4 rounded-xl border">
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Invoice #</p>
                  <p className="text-sm font-semibold">{viewingEntry.invoiceNumber}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Supplier</p>
                  <p className="text-sm font-semibold">{viewingEntry.supplier?.supplierName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Date</p>
                  <p className="text-sm font-semibold">{viewingEntry.invoiceDate ? new Date(viewingEntry.invoiceDate).toLocaleDateString() : '-'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Status</p>
                  <Badge variant={viewingEntry.isVerified ? "default" : "secondary"}>
                    {viewingEntry.isVerified ? 'Verified' : 'Pending'}
                  </Badge>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <PackageCheck size={16} className="text-primary" />
                  Received Items
                </h4>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Medicine</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Expiry</TableHead>
                        <TableHead>Packing</TableHead>
                        <TableHead>Rack</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewingEntry.items?.map((item, i) => (
                        <React.Fragment key={i}>
                          {item.batches.map((batch, bi) => (
                            <TableRow key={`${i}-${bi}`}>
                              <TableCell className="font-medium text-xs">
                                {bi === 0 ? item.medicine.medicineName : ''}
                              </TableCell>
                              <TableCell className="text-xs">{batch.batchNumber}</TableCell>
                              <TableCell className="text-xs">{batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : '-'}</TableCell>
                              <TableCell className="text-xs font-mono">{batch.packFormula || item.medicine.packFormula || '-'}</TableCell>
                              <TableCell className="text-xs">
                                <Badge variant="outline" className="text-[10px] bg-primary/5 border-primary/20">
                                  {item.medicine.rackLocation || 'N/A'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right text-xs">
                                {batch.receivedQtyPurchaseUnit} {batch.bonusQtyPurchaseUnit ? `+ ${batch.bonusQtyPurchaseUnit} Bonus ` : ''}{item.medicine.purchaseUnit}
                              </TableCell>
                              <TableCell className="text-right text-xs">₹{(batch.unitPrice || 0).toFixed(2)}</TableCell>
                              <TableCell className="text-right text-xs font-bold">₹{(batch.totalAmount || 0).toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                        </React.Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <div className="text-right space-y-1">
                  <p className="text-xs text-muted-foreground">Total Invoice Value</p>
                  <p className="text-2xl font-bold text-primary">
                    ₹{(viewingEntry.totalValue || viewingEntry.totalInvoiceAmount || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setIsDetailsOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockEntryPage;
