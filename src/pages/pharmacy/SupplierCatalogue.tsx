import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  Download, 
  Save, 
  AlertCircle, 
  CheckCircle2, 
  Search, 
  ArrowLeft,
  FileSpreadsheet,
  AlertTriangle,
  Loader2,
  X,
  History,
  MousePointer2,
  Package,
  RefreshCw,
  Link,
  Upload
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
  DialogHeader, 
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Supplier, Medicine, PharmacyUnit, SupplierCatalogueItem } from '@/types/pharmacy';
import { PageHeader } from '@/components/layout/PageHeader';
import { useTranslation } from 'react-i18next';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface GridRow extends Partial<SupplierCatalogueItem> {
  isValid?: boolean;
  errors?: Record<string, string>;
  isNew?: boolean;
  isModified?: boolean;
  pastedMedicineName?: string; // For data pasted from Excel that needs linking
}

const SupplierCatalogue = () => {
  const { supplierId } = useParams<{ supplierId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [rows, setRows] = useState<GridRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkLinking, setBulkLinking] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  // Modal State
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerResults, setPickerResults] = useState<Medicine[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  
  const unitRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize with an empty row
  const createEmptyRow = (isNew = true): GridRow => ({
    _id: `temp-${Math.random().toString(36).substr(2, 9)}`,
    supplierId: supplierId || '',
    medicineId: '',
    medicineName: '',
    purchaseUnit: PharmacyUnit.BOX,
    purchaseUnitSize: 1,
    lastPurchasePrice: 0,
    isNew,
    isValid: false,
    errors: {}
  });

  const fetchData = useCallback(async () => {
    if (!supplierId) return;
    setLoading(true);
    try {
      const [supplierRes, catalogueRes] = await Promise.all([
        pharmacyApi.getSupplierById(supplierId),
        pharmacyApi.getSupplierCatalogue(supplierId)
      ]);
      
      setSupplier(supplierRes);
      
      const existingRows: GridRow[] = catalogueRes.map(item => ({
        ...item,
        _id: item._id || `id-${Math.random().toString(36).substr(2, 9)}`,
        isValid: true,
        errors: {}
      }));
      
      setRows([...existingRows, createEmptyRow(true)]);
      setDeletedIds([]);
      setLastSaved(new Date());
    } catch (error) {
      toast.error('Failed to load catalogue data');
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Validation Logic
  const validateRow = (row: GridRow, allRows: GridRow[], currentIndex: number) => {
    const errors: Record<string, string> = {};
    if (!row.medicineId) errors.medicineId = 'Required';
    if (!row.purchaseUnit) errors.purchaseUnit = 'Required';
    if (!row.purchaseUnitSize || row.purchaseUnitSize <= 0) errors.purchaseUnitSize = 'Invalid size';
    if (row.lastPurchasePrice !== undefined && row.lastPurchasePrice < 0) errors.lastPurchasePrice = 'Invalid price';
    
    // Duplicate check
    const duplicate = allRows.find((r, idx) => 
      r.medicineId === row.medicineId && 
      row.medicineId !== '' && 
      idx !== currentIndex
    );
    if (duplicate) errors.medicineId = 'Duplicate';

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  };

  const updateRow = (index: number, updates: Partial<GridRow>) => {
    setIsDirty(true);
    setRows(prev => {
      const newRows = [...prev];
      const updatedRow = { ...newRows[index], ...updates };
      
      // Mark as modified if it's an existing item
      if (updatedRow._id && !updatedRow._id.startsWith('temp-')) {
        updatedRow.isModified = true;
      }
      
      // If it's the last row and it's being filled, add a new empty row
      const isLastRow = index === prev.length - 1;
      const isFillingLastRow = isLastRow && updatedRow.medicineId;
      
      const { isValid, errors } = validateRow(updatedRow, newRows, index);
      newRows[index] = { ...updatedRow, isValid, errors };
      
      if (isFillingLastRow) {
        newRows.push(createEmptyRow(true));
      }
      
      return newRows;
    });
  };

  const removeRow = (index: number) => {
    const rowToRemove = rows[index];
    
    // Track deleted IDs for existing items
    if (rowToRemove._id && !rowToRemove._id.startsWith('temp-')) {
      setDeletedIds(prev => [...prev, rowToRemove._id!]);
    }

    if (rows.length <= 1) {
      setRows([createEmptyRow(true)]);
      return;
    }
    setIsDirty(true);
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  // Medicine Picker Logic
  const openPicker = (index: number) => {
    setActiveRowIndex(index);
    const currentRow = rows[index];
    setPickerSearch(currentRow.pastedMedicineName || '');
    setPickerResults([]);
    setIsPickerOpen(true);
    
    // Trigger initial search if there's a pasted name
    if (currentRow.pastedMedicineName) {
      handlePickerSearch(currentRow.pastedMedicineName);
    }
  };

  const handlePickerSearch = async (query: string) => {
    setPickerSearch(query);
    if (query.length < 2) {
      setPickerResults([]);
      return;
    }
    setPickerLoading(true);
    try {
      const results = await pharmacyApi.searchMedicines(query);
      setPickerResults(results);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setPickerLoading(false);
    }
  };

  const selectMedicine = (med: Medicine) => {
    if (activeRowIndex === null) return;
    
    updateRow(activeRowIndex, {
      medicineId: med._id || med.id,
      medicineName: med.medicineName,
      purchaseUnit: (med.purchaseUnit || med.category || rows[activeRowIndex].purchaseUnit) as PharmacyUnit,
      purchaseUnitSize: med.purchaseUnitSize || 1,
    });
    
    setIsPickerOpen(false);
    
    // Auto focus purchase unit field
    setTimeout(() => {
      unitRefs.current[activeRowIndex]?.focus();
    }, 100);
  };

  // Handle Paste from Excel/CSV
  const processPasteData = useCallback((pasteData: string) => {
    const lines = pasteData.split(/\r?\n/).filter(line => line.trim() !== '');
    
    if (lines.length === 0) return;

    // Detect separator (tab or comma)
    const firstLine = lines[0];
    const separator = firstLine.includes('\t') ? '\t' : (firstLine.includes(',') ? ',' : null);
    
    if (!separator && lines.length === 1) return; // Single value paste, let browser handle it

    const newRows: GridRow[] = [];
    
    lines.forEach((line, index) => {
      // Skip header if it looks like one
      const lowerLine = line.toLowerCase();
      if (index === 0 && (lowerLine.includes('name') || lowerLine.includes('unit') || lowerLine.includes('price'))) {
        return;
      }

      const columns = line.split(separator || '\t').map(c => c.trim().replace(/^"|"$/g, ''));
      
      // Handle various column counts
      if (columns.length >= 4) {
        // Name, Unit, Size, Price
        newRows.push({
          ...createEmptyRow(true),
          pastedMedicineName: columns[0] || '',
          purchaseUnit: (columns[1]?.toUpperCase() as PharmacyUnit) || PharmacyUnit.BOX,
          purchaseUnitSize: parseInt(columns[2]) || 1,
          lastPurchasePrice: parseFloat(columns[3]) || 0,
        });
      } else if (columns.length === 3) {
        // Unit, Size, Price OR Name, Unit, Size
        const isThirdPrice = !isNaN(parseFloat(columns[2]));
        if (isThirdPrice) {
          newRows.push({
            ...createEmptyRow(true),
            purchaseUnit: (columns[0]?.toUpperCase() as PharmacyUnit) || PharmacyUnit.BOX,
            purchaseUnitSize: parseInt(columns[1]) || 1,
            lastPurchasePrice: parseFloat(columns[2]) || 0,
          });
        } else {
          newRows.push({
            ...createEmptyRow(true),
            pastedMedicineName: columns[0] || '',
            purchaseUnit: (columns[1]?.toUpperCase() as PharmacyUnit) || PharmacyUnit.BOX,
            purchaseUnitSize: parseInt(columns[2]) || 1,
            lastPurchasePrice: 0,
          });
        }
      } else if (columns.length === 2) {
        // Unit, Size
        newRows.push({
          ...createEmptyRow(true),
          purchaseUnit: (columns[0]?.toUpperCase() as PharmacyUnit) || PharmacyUnit.BOX,
          purchaseUnitSize: parseInt(columns[1]) || 1,
        });
      }
    });

    if (newRows.length > 0) {
      setRows(prev => {
        const currentValidRows = prev.filter(r => r.medicineId || r.pastedMedicineName);
        return [...currentValidRows, ...newRows, createEmptyRow(true)];
      });
      setIsDirty(true);
      
      const unlinkedCount = newRows.filter(r => r.pastedMedicineName && !r.medicineId).length;
      if (unlinkedCount > 0) {
        toast.success(`${newRows.length} rows pasted successfully. ${unlinkedCount} medicines require linking to Medicine Master.`, {
          duration: 5000,
          icon: <AlertTriangle className="text-amber-500" size={18} />
        });
      } else {
        toast.success(`${newRows.length} rows pasted successfully.`);
      }
    }
  }, [supplierId]);


  const handleSave = async () => {
    if (!supplierId) return;
    
    const allValidItems = rows.filter(r => r.medicineId && r.isValid);
    const hasInvalid = rows.some(r => r.medicineId && !r.isValid);
    
    if (hasInvalid) {
      toast.error('Please fix validation errors');
      return;
    }

    setSaving(true);
    try {
      const promises: Promise<any>[] = [];

      // 1. Handle Deletions
      deletedIds.forEach(id => {
        promises.push(pharmacyApi.deleteCatalogueItem(id));
      });

      // 2. Handle New Items (Bulk)
      const newItems = allValidItems.filter(r => !r._id || r._id.startsWith('temp-'));
      if (newItems.length > 0) {
        const bulkItems = newItems.map(item => ({
          medicineId: item.medicineId!,
          purchaseUnit: item.purchaseUnit!,
          purchaseUnitSize: item.purchaseUnitSize!,
          lastPurchasePrice: item.lastPurchasePrice || 0,
          // Add optional fields if they exist in the grid (currently they aren't in UI but could be added later)
          moq: item.moq,
          leadTime: item.leadTime,
          costPerUnit: item.costPerUnit,
          packFormula: item.packFormula,
          conversionFactor: item.conversionFactor,
          allowLooseSale: item.allowLooseSale
        }));
        
        promises.push(pharmacyApi.bulkCreateCatalogue(supplierId, bulkItems));
      }

      // 3. Handle Modifications
      const modifiedItems = allValidItems.filter(r => r._id && !r._id.startsWith('temp-') && r.isModified);
      modifiedItems.forEach(item => {
        promises.push(pharmacyApi.updateCatalogueItem(item._id!, {
          purchaseUnit: item.purchaseUnit,
          purchaseUnitSize: item.purchaseUnitSize,
          lastPurchasePrice: item.lastPurchasePrice
        }));
      });

      if (promises.length === 0) {
        toast.info('No changes to save');
        setSaving(false);
        return;
      }

      await Promise.all(promises);
      toast.success('Catalogue changes saved successfully');
      setIsDirty(false);
      setDeletedIds([]);
      setLastSaved(new Date());
      fetchData(); // Refresh to get latest IDs and reset modified flags
    } catch (error) {
      console.error('Save failed:', error);
      toast.error('Failed to save some changes. Please refresh and try again.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
      const pasteData = e.clipboardData?.getData('text') || '';
      
      // If we are in an input and it's NOT a bulk paste (multiple lines or tabs), let default handle it
      const isBulk = pasteData.includes('\t') || pasteData.includes('\n') || (pasteData.includes(',') && !isInput);
      
      if (isBulk) {
        e.preventDefault();
        processPasteData(pasteData);
      }
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [processPasteData]);

  const handleBulkLink = async () => {
    const unlinkedRows = rows.map((r, i) => ({ row: r, index: i })).filter(x => x.row.pastedMedicineName && !x.row.medicineId);
    
    if (unlinkedRows.length === 0) return;

    setBulkLinking(true);
    let linkedCount = 0;
    
    try {
      const newRows = [...rows];
      
      for (const item of unlinkedRows) {
        try {
          const results = await pharmacyApi.searchMedicines(item.row.pastedMedicineName!);
          const exactMatch = results.find(m => m.medicineName.toLowerCase() === item.row.pastedMedicineName!.toLowerCase());
          
          if (exactMatch) {
            const index = item.index;
            const updatedRow = {
              ...newRows[index],
              medicineId: exactMatch._id || exactMatch.id,
              medicineName: exactMatch.medicineName,
              purchaseUnit: (exactMatch.purchaseUnit || exactMatch.category || newRows[index].purchaseUnit) as PharmacyUnit,
              purchaseUnitSize: exactMatch.purchaseUnitSize || 1,
            };
            
            const { isValid, errors } = validateRow(updatedRow, newRows, index);
            newRows[index] = { ...updatedRow, isValid, errors };
            linkedCount++;
          }
        } catch (err) {
          console.error('Failed to search for', item.row.pastedMedicineName, err);
        }
      }

      const lastRow = newRows[newRows.length - 1];
      if (lastRow && lastRow.medicineId) {
        newRows.push(createEmptyRow(true));
      }

      setRows(newRows);
      
      if (linkedCount > 0) {
        setIsDirty(true);
      }
      
      const remaining = unlinkedRows.length - linkedCount;
      if (linkedCount > 0) {
        toast.success(`Successfully bulk linked ${linkedCount} medicines. ${remaining > 0 ? `${remaining} require manual linking.` : ''}`);
      } else {
        toast.info(`Could not auto-link any medicines. Please link manually.`);
      }
      
    } catch (error) {
      toast.error('Bulk linking failed');
    } finally {
      setBulkLinking(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        processPasteData(text);
      }
    };
    reader.readAsText(file);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    const csvContent = "Medicine Name,Purchase Unit,Unit Size,Purchase Price\nParacetamol 500mg,BOX,10,15.50\nAmoxicillin 250mg,STRIP,15,45.00\nVitamin C 1000mg,BOTTLE,30,120.00\nIbuprofen 400mg,BOX,10,25.00\nAspirin 75mg,STRIP,14,18.75\nCough Syrup 100ml,BOTTLE,1,65.00";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "supplier_catalogue_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div 
      className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500 max-w-[1400px] outline-none" 
      tabIndex={-1}
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-background/50 p-4 rounded-xl border backdrop-blur-sm sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate('/pharmacy/suppliers')}
            className="hover:bg-primary/10 hover:text-primary transition-all"
          >
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{supplier?.supplierName}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="font-mono text-[10px] uppercase">
                {supplier?.supplierCode || supplier?.supplierId}
              </Badge>
              <span className="text-muted-foreground text-sm">•</span>
              <span className="text-muted-foreground text-sm">Catalogue Management</span>
              {isDirty && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-amber-200 animate-pulse ml-2">
                  <AlertTriangle size={10} className="mr-1" /> Unsaved Changes
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {rows.some(r => r.pastedMedicineName && !r.medicineId) && (
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={handleBulkLink} 
              disabled={bulkLinking || saving}
              className="gap-2 shadow-sm min-w-[110px] bg-amber-100 text-amber-800 hover:bg-amber-200"
            >
              {bulkLinking ? <Loader2 size={16} className="animate-spin" /> : <Link size={16} />}
              Bulk Link
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fetchData()} 
            className="gap-2 shadow-sm min-w-[90px]"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
          <Button 
            variant="default" 
            size="sm" 
            onClick={handleSave} 
            disabled={!isDirty || saving}
            className="gap-2 shadow-lg shadow-primary/20 min-w-[120px]"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save All
          </Button>
          
          {lastSaved && (
            <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-muted-foreground ml-2">
              <History size={12} />
              Last saved: {lastSaved.toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border-none shadow-xl bg-card overflow-hidden">
          <CardHeader className="bg-muted/30 border-b py-4">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileSpreadsheet className="text-primary" size={20} />
                  Catalogue Grid
                </CardTitle>
                <CardDescription>
                  Simplified view for faster catalogue management.
                </CardDescription>
              </div>
              <div className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                {rows.filter(r => r.medicineId).length} Active Items
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-visible">
            <div className="overflow-visible">
              <Table className="border-collapse">
                <TableHeader>
                  <TableRow className="bg-muted/20 hover:bg-muted/20 border-b">
                    <TableHead className="w-[50px] text-center">#</TableHead>
                    <TableHead className="w-[400px]">Medicine</TableHead>
                    <TableHead className="w-[180px]">Purchase Unit</TableHead>
                    <TableHead className="w-[120px]">Unit Size</TableHead>
                    <TableHead className="w-[150px]">Purchase Price</TableHead>
                    <TableHead className="w-[60px] text-center"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => (
                    <TableRow 
                      key={row._id || idx} 
                      className={`group transition-colors hover:bg-primary/5 ${!row.isValid && row.medicineId ? 'bg-red-50/50' : ''}`}
                    >
                      <TableCell className="text-center text-[10px] font-mono text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      
                      {/* Medicine Selection */}
                      <TableCell className="p-2">
                        {row.medicineId ? (
                          <div className="flex items-center justify-between w-full h-10 px-3 bg-primary/5 rounded-lg border border-primary/20 hover:border-primary/40 transition-all group/med">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <Package size={16} className="text-primary/70 shrink-0" />
                              <div className="flex flex-col">
                                <span className="text-xs font-semibold truncate leading-none">{row.medicineName}</span>
                                <span className="text-[10px] text-muted-foreground mt-1">Linked to Master</span>
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover/med:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateRow(idx, { medicineId: '', medicineName: '', pastedMedicineName: '' });
                              }}
                            >
                              <X size={14} />
                            </Button>
                          </div>
                        ) : row.pastedMedicineName ? (
                          <button 
                            onClick={() => openPicker(idx)}
                            className="w-full h-10 px-3 flex items-center justify-between text-xs rounded-lg border-l-2 border-l-amber-500 border-amber-200/50 bg-amber-50/20 text-foreground hover:bg-amber-50 transition-all group/pasted"
                          >
                            <div className="flex flex-col items-start overflow-hidden">
                              <div className="flex items-center gap-1.5">
                                <AlertCircle size={10} className="text-amber-500 shrink-0" />
                                <span className="font-bold truncate w-full">{row.pastedMedicineName}</span>
                              </div>
                              <span className="text-[9px] text-amber-600 font-medium ml-4 uppercase tracking-wider">Needs Linking</span>
                            </div>
                            <MousePointer2 size={12} className="text-amber-400 opacity-0 group-hover/pasted:opacity-100 transition-opacity" />
                          </button>
                        ) : (
                          <button 
                            onClick={() => openPicker(idx)}
                            className={`w-full h-10 px-4 flex items-center justify-between text-xs rounded-lg border border-dashed transition-all hover:bg-muted/50 ${row.errors?.medicineId ? 'border-destructive/50 text-destructive' : 'border-muted-foreground/30 text-muted-foreground'}`}
                          >
                            <span className="flex items-center gap-2">
                              <MousePointer2 size={14} />
                              Click to select or paste from Excel (Ctrl+V)
                            </span>
                            {row.errors?.medicineId && <AlertCircle size={14} />}
                          </button>
                        )}
                      </TableCell>

                      {/* Purchase Unit */}
                      <TableCell className="p-2">
                        <Select 
                          value={row.purchaseUnit} 
                          onValueChange={(v) => updateRow(idx, { purchaseUnit: v as PharmacyUnit })}
                        >
                          <SelectTrigger 
                            ref={(el) => { if (el) unitRefs.current[idx] = el; }}
                            className="h-10 text-xs border-none shadow-none bg-transparent hover:bg-muted/30 focus:ring-1 focus:ring-primary/30"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.values(PharmacyUnit).map(unit => (
                              <SelectItem key={unit} value={unit} className="text-xs">{unit}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* Unit Size */}
                      <TableCell className="p-2">
                        <Input 
                          type="number"
                          value={row.purchaseUnitSize}
                          onChange={(e) => updateRow(idx, { purchaseUnitSize: parseInt(e.target.value) || 1 })}
                          className={`h-10 text-xs border-none shadow-none bg-transparent hover:bg-muted/30 focus-visible:ring-1 focus-visible:ring-primary/30 ${row.errors?.purchaseUnitSize ? 'text-red-500 font-bold' : ''}`}
                        />
                      </TableCell>

                      {/* Last Purchase Price */}
                      <TableCell className="p-2">
                        <div className="flex items-center gap-1 group/price h-10 px-2 rounded-lg hover:bg-muted/30 transition-colors">
                          <span className="text-muted-foreground text-[10px]">₹</span>
                          <Input 
                            type="number"
                            value={row.lastPurchasePrice}
                            onChange={(e) => updateRow(idx, { lastPurchasePrice: parseFloat(e.target.value) || 0 })}
                            className="h-full text-xs border-none shadow-none bg-transparent font-semibold text-primary focus-visible:ring-0"
                            placeholder="0.00"
                          />
                        </div>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-center p-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeRow(idx)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <div className="p-4 border-t bg-muted/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-[11px] text-muted-foreground">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-muted border font-sans">Tab</kbd> Move between cells
              </span>
              <span className="flex items-center gap-2">
                <FileSpreadsheet size={14} className="text-primary/70" />
                <span className="font-medium text-primary-foreground">Bulk Add from Excel:</span>
                <span>Copy rows and paste using <kbd className="px-1 py-0.5 rounded bg-muted border font-sans">Ctrl+V</kbd> / <kbd className="px-1 py-0.5 rounded bg-muted border font-sans">Cmd+V</kbd></span>
              </span>
              <span className="flex items-center gap-1.5 bg-primary/5 px-2 py-0.5 rounded border border-primary/10">
                <span className="opacity-60">Format:</span>
                <span className="font-bold underline decoration-primary/20">Medicine</span>
                <span className="opacity-30">|</span>
                <span className="font-bold underline decoration-primary/20">Unit</span>
                <span className="opacity-30">|</span>
                <span className="font-bold underline decoration-primary/20">Size</span>
                <span className="opacity-30">|</span>
                <span className="font-bold underline decoration-primary/20">Price</span>
              </span>
              <div className="flex items-center gap-2">
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                />
                <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2 border-primary/20 text-primary hover:bg-primary/10" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={12} />
                  Upload CSV
                </Button>
                <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2 border-primary/20 text-primary hover:bg-primary/10" onClick={downloadTemplate}>
                  <Download size={12} />
                  Download Template
                </Button>
              </div>
            </div>
            <div>
              {rows.some(r => !r.isValid && r.medicineId) ? (
                <span className="text-destructive font-bold flex items-center gap-1 animate-pulse">
                  <AlertCircle size={14} /> Validation errors detected
                </span>
              ) : (
                <span className="flex items-center gap-1 font-medium text-primary/70 italic">
                  Select medicine first to enable row entry 
                </span>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Medicine Picker Modal */}
      <Dialog open={isPickerOpen} onOpenChange={setIsPickerOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-2xl shadow-2xl">
          <DialogHeader className="p-6 bg-primary/5 border-b">
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-xl">Select Medicine Master</DialogTitle>
                <DialogDescription className="text-sm mt-1">
                  Search and select a medicine from the global master list.
                </DialogDescription>
              </div>
              <div className="bg-primary/10 p-2 rounded-lg">
                <Package className="text-primary" size={24} />
              </div>
            </div>
            
            <div className="relative mt-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                autoFocus
                placeholder="Search by name, brand, or generic..." 
                className="pl-10 h-11 bg-background border-primary/20 focus-visible:ring-primary shadow-sm text-base"
                value={pickerSearch}
                onChange={(e) => handlePickerSearch(e.target.value)}
              />
              {pickerLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-primary" />
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-2">
            {pickerResults.length > 0 ? (
              <div className="grid grid-cols-1 gap-1">
                <Table>
                  <TableHeader className="bg-muted/50 sticky top-0 z-10">
                    <TableRow>
                      <TableHead className="text-[10px] uppercase font-bold">Medicine Name</TableHead>
                      <TableHead className="text-[10px] uppercase font-bold">Generic Name</TableHead>
                      <TableHead className="text-[10px] uppercase font-bold">Category/Form</TableHead>
                      <TableHead className="w-[80px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pickerResults.map((med) => (
                      <TableRow 
                        key={med._id || med.id} 
                        className="cursor-pointer hover:bg-primary/5 transition-colors group"
                        onClick={() => selectMedicine(med)}
                      >
                        <TableCell>
                          <div className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                            {med.medicineName}
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                            {med.manufacturer || 'Unknown Manufacturer'}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground italic">
                          {med.genericName || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[9px] h-5 bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-all">
                            {med.category || med.form || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" className="h-8 text-primary opacity-0 group-hover:opacity-100 transition-all">
                            Select
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : pickerSearch.length > 1 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground animate-in fade-in zoom-in-95">
                <Search size={32} className="mb-2 opacity-20" />
                <p className="text-sm font-medium">No medicines found for "{pickerSearch}"</p>
                <p className="text-[10px] mt-1">Try searching with a different keyword</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Package size={48} className="mb-4 opacity-10" />
                <p className="text-sm font-medium">Start typing to search medicines</p>
                <p className="text-[10px] mt-1 opacity-60 italic">Search by brand name, generic formula, or category</p>
              </div>
            )}
          </div>
          
          <div className="p-4 border-t bg-muted/20 flex justify-end">
            <Button variant="ghost" onClick={() => setIsPickerOpen(false)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupplierCatalogue;
