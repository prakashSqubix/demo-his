import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  Trash2,
  ShoppingCart,
  Calendar as CalendarIcon,
  Filter,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Upload,
  Download,
  FileSpreadsheet,
  Info
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Supplier, Medicine, StockOrder, StockOrderItem, PharmacyUnit } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { SupplierColumnMapping } from '@/types/pharmacy';
import { SupplierMappingDialog } from './components/SupplierMappingDialog';
import { SupplierMappingManagement } from './components/SupplierMappingManagement';
import { Settings } from 'lucide-react';

const StockOrders = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<StockOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<StockOrder | null>(null);

  // New Order State
  const [orderId, setOrderId] = useState(`PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [orderItems, setOrderItems] = useState<StockOrderItem[]>([]);
  const [customSupplierName, setCustomSupplierName] = useState('');
  const [saveToMaster, setSaveToMaster] = useState(false);

  // Bulk CSV Upload
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  // Mapping State
  const [isMappingDialogOpen, setIsMappingDialogOpen] = useState(false);
  const [isMappingManagementOpen, setIsMappingManagementOpen] = useState(false);
  const [pendingUploadData, setPendingUploadData] = useState<{ headers: string[], rows: Record<string, string>[], fileType: 'csv' | 'xlsx' } | null>(null);
  const [currentMapping, setCurrentMapping] = useState<SupplierColumnMapping | null>(null);

  // Medicine Search
  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState<Medicine[]>([]);
  const [searchingMedicines, setSearchingMedicines] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 20
  });

  const fetchOrders = async (page = 1, limit = 20) => {
    setLoading(true);
    try {
      const response = await pharmacyApi.getOrders({ page, limit });
      setOrders(response.data || []);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (error) {
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const data = await pharmacyApi.getSuppliers({ isActive: true });
      setSuppliers(data);
    } catch (error) {
      console.error('Failed to fetch suppliers');
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchSuppliers();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (medicineSearch.length > 2) {
        setSearchingMedicines(true);
        try {
          // Pass the selected supplier ID to the search API to filter by catalogue
          const results = await pharmacyApi.searchMedicines(medicineSearch, selectedSupplierId);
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
  }, [medicineSearch, selectedSupplierId]); // Re-search if supplier changes

  const getCategoryUnits = (category?: string): string[] => {
    const cat = category?.toUpperCase();
    switch (cat) {
      case 'TABLET':
      case 'CAPLET':
      case 'LOZENGE':
        return ['BOX', 'STRIP', 'TABLET'];
      case 'CAPSULE':
        return ['BOX', 'STRIP', 'CAPSULE'];
      case 'SYRUP':
      case 'SUSPENSION':
      case 'ELIXIR':
        return ['BOX', 'BOTTLE', 'ML'];
      case 'DROPS':
        return ['BOX', 'BOTTLE', 'ML', 'EACH'];
      case 'CREAM':
      case 'OINTMENT':
      case 'GEL':
        return ['BOX', 'TUBE', 'GRAM'];
      case 'INJECTION':
      case 'IV INFUSION':
        return ['BOX', 'VIAL', 'AMPULE', 'ML'];
      case 'POWDER':
        return ['BOX', 'PACK', 'BOTTLE', 'GRAM'];
      case 'INHALER':
      case 'TRANSDERMAL PATCH':
      case 'SUPPOSITORY':
        return ['BOX', 'PACK', 'EACH'];
      default:
        // Fallback to all standard units if category is unknown or missing
        return Object.values(PharmacyUnit);
    }
  };

  /**
   * Parses a packFormula string into a 3-tier hierarchy.
   * Supports:
   *   "50x10"  → { stripsPerBox: 50, unitsPerStrip: 10, total: 500 }
   *   "10x10"  → { stripsPerBox: 10, unitsPerStrip: 10, total: 100 }
   *   "10"     → { stripsPerBox: 10, unitsPerStrip: 1,  total: 10  }
   *   ""       → null
   */
  const parsePackFormula = (formula: string): {
    stripsPerBox: number;
    unitsPerStrip: number;
    conversionFactor: number;
  } | null => {
    if (!formula) return null;
    const parts = formula.trim().split(/[x*×]/i);
    if (parts.length === 2) {
      const a = parseInt(parts[0]);
      const b = parseInt(parts[1]);
      if (!isNaN(a) && !isNaN(b) && a > 0 && b > 0) {
        return { stripsPerBox: a, unitsPerStrip: b, conversionFactor: a * b };
      }
    } else if (parts.length === 1) {
      const a = parseInt(parts[0]);
      if (!isNaN(a) && a > 0) {
        return { stripsPerBox: a, unitsPerStrip: 1, conversionFactor: a };
      }
    }
    return null;
  };

  const addMedicineToOrder = (med: Medicine) => {
    if (!med || !med.medicineName) return;

    if (orderItems.find(item => item.medicine?.medicineName === med.medicineName)) {
      toast.error('Medicine already added to order');
      return;
    }

    // Derive 3-tier hierarchy from packFormula or conversionFactor
    const parsed = parsePackFormula(med.packFormula || '');
    const stripsPerBox = parsed?.stripsPerBox ?? undefined;
    const unitsPerStrip = parsed?.unitsPerStrip ?? undefined;
    const conversionFactor = parsed?.conversionFactor ?? med.conversionFactor ?? med.purchaseUnitSize ?? 1;

    // Determine available purchase units and set default to BOX if available
    const availableUnits = getCategoryUnits(med.category);
    const purchaseUnit = availableUnits.includes('BOX') ? 'BOX' : availableUnits[0];
    const saleUnit = availableUnits.includes(med.saleUnit?.toUpperCase() || '') ? med.saleUnit : (availableUnits.includes('STRIP') ? 'STRIP' : (availableUnits.includes('BOTTLE') ? 'BOTTLE' : availableUnits[1] || availableUnits[0]));
    const intermediateUnit = (stripsPerBox && unitsPerStrip && unitsPerStrip > 1)
      ? (availableUnits.includes('STRIP') ? 'STRIP' : (availableUnits.includes('BOTTLE') ? 'BOTTLE' : availableUnits[1]))
      : undefined;

    setOrderItems([...orderItems, {
      medicine: {
        medicineId: med._id || med.id,
        medicineName: med.medicineName,
        genericName: med.genericName || '',
        composition: med.composition || '',
        category: med.category,
        stockUnit: saleUnit,
        packFormula: med.packFormula,
        moq: med.moq,
        purchaseUnitSize: med.purchaseUnitSize,
        conversionFactor,
        stripsPerBox,
        unitsPerStrip,
        intermediateUnit,
        purchaseUnit,
        looseUnit: med.looseUnit,
        saleUnit,
        allowLooseSale: med.allowLooseSale
      },
      medicineId: med._id || med.id,
      orderedQuantity: 1,
      purchaseUnit,
      conversionFactor,
      stripsPerBox,
      unitsPerStrip,
      intermediateUnit,
      estimatedUnitPrice: med.lastPurchasePrice || 0,
      moq: med.moq,
      purchaseUnitSize: med.purchaseUnitSize,
      saleUnit,
      looseUnit: med.looseUnit,
      allowLooseSale: med.allowLooseSale
    }]);
    setMedicineSearch('');
    setMedicineResults([]);
  };

  const addCustomMedicineToOrder = () => {
    const customMed: Partial<Medicine> = {
      medicineName: medicineSearch,
      genericName: '',
      composition: '',
      stockUnit: 'Units',
      purchaseUnit: 'BOX',
      purchaseUnitSize: 1
    };
    addMedicineToOrder(customMed as Medicine);
  };

  const removeOrderItem = (index: number) => {
    const newItems = [...orderItems];
    newItems.splice(index, 1);
    setOrderItems(newItems);
  };

  const updateItemField = (index: number, field: keyof StockOrderItem, value: any) => {
    const newItems = [...orderItems];
    (newItems[index] as any)[field] = value;

    // Sync with nested medicine object if field exists there
    if (newItems[index].medicine && field in newItems[index].medicine) {
      (newItems[index].medicine as any)[field] = value;
    }

    setOrderItems(newItems);
  };

  const updateMedicineField = (index: number, field: string, value: any) => {
    const newItems = [...orderItems];
    (newItems[index].medicine as any)[field] = value;

    if (field === 'packFormula') {
      const parsed = parsePackFormula(value);
      if (parsed) {
        // Update all derived fields on both item and nested medicine
        newItems[index].conversionFactor = parsed.conversionFactor;
        newItems[index].stripsPerBox = parsed.stripsPerBox;
        newItems[index].unitsPerStrip = parsed.unitsPerStrip;
        (newItems[index].medicine as any).conversionFactor = parsed.conversionFactor;
        (newItems[index].medicine as any).stripsPerBox = parsed.stripsPerBox;
        (newItems[index].medicine as any).unitsPerStrip = parsed.unitsPerStrip;
        // Only set intermediateUnit if we have a genuine 3-tier structure
        if (parsed.unitsPerStrip > 1) {
          const intermed = newItems[index].medicine.looseUnit || 'STRIP';
          newItems[index].intermediateUnit = intermed;
          (newItems[index].medicine as any).intermediateUnit = intermed;
        } else {
          newItems[index].intermediateUnit = undefined;
          (newItems[index].medicine as any).intermediateUnit = undefined;
        }
      } else {
        // Clear derived fields if formula is cleared
        newItems[index].stripsPerBox = undefined;
        newItems[index].unitsPerStrip = undefined;
        newItems[index].intermediateUnit = undefined;
        (newItems[index].medicine as any).stripsPerBox = undefined;
        (newItems[index].medicine as any).unitsPerStrip = undefined;
        (newItems[index].medicine as any).intermediateUnit = undefined;
      }
    }

    setOrderItems(newItems);
  };

  const handleSubmitOrder = async () => {
    let supplierPayload: any = null;

    if (selectedSupplierId === 'CUSTOM') {
      if (!customSupplierName.trim()) {
        toast.error('Please enter a custom supplier name');
        return;
      }

      // Always create the supplier in the master list as required by backend
      try {
        const newSupplier = await pharmacyApi.createSupplier({
          supplierName: customSupplierName.trim(),
          isActive: true
        } as any);
        supplierPayload = {
          supplierId: newSupplier._id || newSupplier.id,
          supplierName: newSupplier.supplierName
        };
        // Refresh supplier list
        fetchSuppliers();
      } catch (error) {
        console.error('Failed to create supplier:', error);
        toast.error('Failed to register the custom supplier. Please try again or select an existing one.');
        return;
      }
    } else {
      const supplier = suppliers.find(s => s._id === selectedSupplierId);
      if (!supplier) {
        toast.error('Please select a supplier');
        return;
      }
      supplierPayload = {
        supplierId: supplier.supplierId || supplier._id!,
        supplierName: supplier.supplierName
      };
    }

    if (orderItems.length === 0) {
      toast.error('Please add at least one medicine');
      return;
    }

    // Normalize items to ensure consistent structure
    const normalizedItems = orderItems.map(item => {
      const med = item.medicine;
      const saleUnit = med.saleUnit || med.stockUnit || 'Units';
      const looseUnit = med.looseUnit || saleUnit;
      const allowLooseSale = med.allowLooseSale !== undefined ? med.allowLooseSale : false;

      return {
        ...item,
        medicine: {
          ...med,
          stockUnit: saleUnit,
          looseUnit: looseUnit,
          saleUnit: saleUnit,
          allowLooseSale: allowLooseSale
        },
        medicineId: med.medicineId || item.medicineId,
        saleUnit: saleUnit,
        looseUnit: looseUnit,
        allowLooseSale: allowLooseSale,
        conversionFactor: item.conversionFactor || med.conversionFactor || 1,
        stripsPerBox: item.stripsPerBox ?? med.stripsPerBox,
        unitsPerStrip: item.unitsPerStrip ?? med.unitsPerStrip,
        intermediateUnit: item.intermediateUnit ?? med.intermediateUnit,
        purchaseUnit: item.purchaseUnit || med.purchaseUnit || 'BOX'
      };
    });

    try {
      if (editingOrder) {
        await pharmacyApi.updateOrder(editingOrder._id!, {
          supplier: supplierPayload,
          items: normalizedItems,
          orderDate,
          expectedDeliveryDate,
          notes
        });
        toast.success('Purchase order updated successfully');
      } else {
        await pharmacyApi.createOrder({
          orderId: '', // Let backend generate it
          supplier: supplierPayload,
          items: normalizedItems,
          orderDate,
          expectedDeliveryDate,
          notes,
          status: 'PENDING'
        });
        toast.success('Purchase order created successfully');
      }
      setIsDialogOpen(false);
      resetOrderForm();
      fetchOrders();
    } catch (error) {
      console.error('Submit failed:', error);
      toast.error(editingOrder ? 'Failed to update order' : 'Failed to create order');
    }
  };

  const openCreateDialog = () => {
    setEditingOrder(null);
    resetOrderForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = async (order: StockOrder) => {
    const orderId = order._id || order.id;
    if (!orderId) return;

    setLoading(true);
    try {
      const fullOrder = await pharmacyApi.getOrderById(orderId);
      setEditingOrder(fullOrder);
      setOrderId(fullOrder.orderId);

      // Find the correct Mongo ID for the supplier from our master list
      const matchedSupplier = suppliers.find(s =>
        s._id === fullOrder.supplier?.supplierId ||
        s.supplierId === fullOrder.supplier?.supplierId ||
        s.supplierCode === fullOrder.supplier?.supplierId ||
        s.supplierName === fullOrder.supplier?.supplierName
      );

      setSelectedSupplierId(matchedSupplier?._id || (fullOrder.supplier?.supplierId === 'CUSTOM' ? 'CUSTOM' : ''));
      if (fullOrder.supplier?.supplierId === 'CUSTOM') {
        setCustomSupplierName(fullOrder.supplier?.supplierName || '');
      }
      setOrderDate(fullOrder.orderDate ? new Date(fullOrder.orderDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
      setExpectedDeliveryDate(fullOrder.expectedDeliveryDate || '');
      setNotes(fullOrder.notes || '');
      setOrderItems(fullOrder.items || []);
      setIsDialogOpen(true);
    } catch (error) {
      console.error('Failed to fetch order details:', error);
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const resetOrderForm = () => {
    setOrderId(`PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setSelectedSupplierId('');
    setCustomSupplierName('');
    setSaveToMaster(false);
    setOrderDate(new Date().toISOString().split('T')[0]);
    setExpectedDeliveryDate('');
    setNotes('');
    setOrderItems([]);
    setMedicineSearch('');
  };

  const downloadCsvTemplate = () => {
    const headers = [
      'medicineName',
      'genericName',
      'composition',
      'purchaseUnit',
      'packFormula',
      'moq',
      'conversionFactor',
      'orderedQuantity',
      'estimatedUnitPrice',
      'saleUnit',
      'looseUnit',
      'allowLooseSale'
    ];

    const exampleRows = [
      [
        'Paracetamol 500mg Tablet',
        'Paracetamol',
        'Paracetamol 500mg',
        'BOX',
        '10x10',
        '1',
        '100',
        '5',
        '250',
        'TABLET',
        'TABLET',
        'true'
      ],
      [
        'Amoxicillin 250mg Capsule',
        'Amoxicillin',
        'Amoxicillin Trihydrate 250mg',
        'STRIP',
        '10',
        '2',
        '10',
        '10',
        '45',
        'CAPSULE',
        '',
        'false'
      ]
    ];

    const csvContent = [headers, ...exampleRows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'purchase_order_template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (selectedSupplierId === '' || selectedSupplierId === 'CUSTOM') {
      toast.error('Please select an existing supplier before uploading a file.');
      if (csvInputRef.current) csvInputRef.current.value = '';
      return;
    }

    setCsvErrors([]);
    setCsvUploading(true);

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const fileType = fileExtension;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = event.target?.result;
        let headers: string[] = [];
        let rows: Record<string, string>[] = [];

        if (fileType === 'xlsx' || fileType === 'xls' || fileType === 'csv') {
          const workbook = XLSX.read(data, { type: 'binary' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false }) as any[][];

          if (json.length < 2) throw new Error('File is empty or has no data rows.');

          headers = json[0].map((h: any) => String(h || '').trim());
          rows = json.slice(1).map(rowArray => {
            const rowObj: Record<string, string> = {};
            headers.forEach((h, idx) => {
              rowObj[h] = String(rowArray[idx] || '').trim();
            });
            return rowObj;
          });
        }

        // Filter out empty rows
        rows = rows.filter(r => Object.values(r).some(v => v !== ''));

        // Check if supplier has a mapping
        const actualSupplierId = suppliers.find(s => s._id === selectedSupplierId)?.supplierId || selectedSupplierId;
        const mappings = await pharmacyApi.getSupplierMappings(actualSupplierId, 'PURCHASE_ORDER');
        const mappingToUse = mappings.length > 0 ? mappings[0] : null;

        if (mappingToUse) {
          setCurrentMapping(mappingToUse);
          processImportData(rows, mappingToUse);
        } else {
          setPendingUploadData({ headers, rows, fileType: fileType === 'csv' ? 'csv' : 'xlsx' });
          setIsMappingDialogOpen(true);
        }

      } catch (err) {
        console.error('File parsing error:', err);
        setCsvErrors(['Failed to parse the file. Please ensure it matches standard formats.']);
      } finally {
        setCsvUploading(false);
        if (csvInputRef.current) csvInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const processImportData = (rows: Record<string, string>[], mapping: any) => {
    const errors: string[] = [];
    const newItems: StockOrderItem[] = [];
    const m = mapping.columnMappings || mapping.mappings || {};

    rows.forEach((row, index) => {
      const rowNum = index + 2; // +1 for header, +1 for 0-index

      const medicineName = m.medicineName ? row[m.medicineName] : '';
      if (!medicineName) {
        errors.push(`Row ${rowNum}: Medicine Name is required.`);
        return; // continue
      }

      const orderedQuantity = parseInt(m.quantity && row[m.quantity] ? row[m.quantity] : '1') || 1;
      const estimatedUnitPrice = parseFloat(m.unitPrice && row[m.unitPrice] ? row[m.unitPrice] : '0') || 0;
      const purchaseUnit = (m.purchaseUnit && row[m.purchaseUnit] ? row[m.purchaseUnit] : 'BOX').toUpperCase();
      const saleUnit = (m.saleUnit && row[m.saleUnit] ? row[m.saleUnit] : 'TABLET').toUpperCase();
      const conversionFactor = parseInt(m.conversionFactor && row[m.conversionFactor] ? row[m.conversionFactor] : '1') || 1;
      const moq = parseInt(m.moq && row[m.moq] ? row[m.moq] : '0') || undefined;
      const packFormula = m.packFormula && row[m.packFormula] ? row[m.packFormula] : '';
      const composition = m.composition && row[m.composition] ? row[m.composition] : '';

      if (orderedQuantity < 1) {
        errors.push(`Row ${rowNum}: Quantity must be at least 1.`);
        return;
      }

      // Check duplicates
      const isDuplicate = orderItems.some(
        item => item.medicine?.medicineName?.toLowerCase() === medicineName.toLowerCase()
      ) || newItems.some(
        item => item.medicine?.medicineName?.toLowerCase() === medicineName.toLowerCase()
      );

      if (isDuplicate) {
        errors.push(`Row ${rowNum}: "${medicineName}" is already in the order (skipped).`);
        return;
      }

      // Try extracting fields that might not be in the mapping but could exist in the CSV headers (case-insensitive)
      const rowKeys = Object.keys(row);
      const getVal = (keyPattern: RegExp) => {
        const key = rowKeys.find(k => keyPattern.test(k));
        return key ? row[key] : '';
      };

      const genericName = getVal(/generic[\s_]?name/i);
      const rawLooseUnit = getVal(/loose[\s_]?unit/i).toUpperCase();
      const looseUnit = rawLooseUnit || saleUnit;
      const rawAllowLooseSale = getVal(/allow[\s_]?loose[\s_]?sale/i).toLowerCase();
      const allowLooseSale = rawAllowLooseSale === 'true' || rawAllowLooseSale === 'yes' || rawAllowLooseSale === '1';

      // Parse 3-tier hierarchy from packFormula
      const parsedFormula = parsePackFormula(packFormula);
      const derivedConversionFactor = parsedFormula?.conversionFactor ?? conversionFactor;
      const stripsPerBox = parsedFormula?.stripsPerBox;
      const unitsPerStrip = parsedFormula?.unitsPerStrip;
      const intermediateUnit = (stripsPerBox && unitsPerStrip && unitsPerStrip > 1)
        ? (looseUnit || 'STRIP')
        : undefined;

      newItems.push({
        medicine: {
          medicineName,
          genericName: genericName,
          composition,
          purchaseUnit,
          packFormula,
          moq,
          conversionFactor: derivedConversionFactor,
          stripsPerBox,
          unitsPerStrip,
          intermediateUnit,
          stockUnit: saleUnit,
          saleUnit,
          looseUnit: looseUnit,
          allowLooseSale: allowLooseSale
        },
        medicineId: undefined,
        orderedQuantity,
        purchaseUnit,
        conversionFactor: derivedConversionFactor,
        stripsPerBox,
        unitsPerStrip,
        intermediateUnit,
        estimatedUnitPrice,
        moq,
        saleUnit,
        looseUnit: looseUnit,
        allowLooseSale: allowLooseSale
      });
    });

    if (newItems.length > 0) {
      setOrderItems(prev => [...prev, ...newItems]);
      toast.success(`${newItems.length} medicine(s) imported using mapping "${mapping.mappingName}".`);
    }
    if (errors.length > 0) {
      setCsvErrors(errors);
    }

    setPendingUploadData(null);
  };

  const handleMappingSaved = (mapping: SupplierColumnMapping) => {
    setCurrentMapping(mapping);
    if (pendingUploadData) {
      processImportData(pendingUploadData.rows, mapping);
    }
  };

  const handleMappingSelected = (mapping: SupplierColumnMapping) => {
    toast.success(`Selected mapping: ${mapping.mappingName}`);
    setCurrentMapping(mapping);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-200 gap-1 font-normal"><Clock size={12} /> Pending</Badge>;
      case 'COMPLETED':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 gap-1 font-normal"><CheckCircle size={12} /> Completed</Badge>;
      case 'CANCELLED':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-red-200 gap-1 font-normal"><XCircle size={12} /> Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleSupplierChange = (newSupplierId: string) => {
    if (newSupplierId !== selectedSupplierId) {
      setSelectedSupplierId(newSupplierId);
      if (orderItems.length > 0) {
        setOrderItems([]);
        toast.info('Order items cleared because supplier was changed');
      }
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <PageHeader
          title={t('pharmacy.orders.title')}
          description="Manage purchase orders for your inventory"
          onBack={() => navigate('/pharmacy')}
        />
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all" onClick={openCreateDialog}>
              <ShoppingCart size={18} />
              {t('pharmacy.orders.create')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[1200px] max-h-[95vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-2">
              <DialogTitle>{editingOrder ? 'Edit Purchase Order' : t('pharmacy.orders.create')}</DialogTitle>
              <DialogDescription>
                {editingOrder ? 'Update the details of the purchase order.' : 'Create a new purchase order for a supplier.'}
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {editingOrder && (
                  <div className="grid gap-2">
                    <Label>Order ID</Label>
                    <Input value={orderId} disabled />
                  </div>
                )}
                <div className="grid gap-2">
                  <Label>Order Date</Label>
                  <Input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label>{t('pharmacy.orders.fields.supplier')}</Label>
                  <Select value={selectedSupplierId} onValueChange={handleSupplierChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map(s => (
                        <SelectItem key={s._id} value={s._id!}>{s.supplierName}</SelectItem>
                      ))}
                      <SelectItem value="CUSTOM" className="text-primary font-bold italic border-t mt-1">+ Add Custom Supplier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {selectedSupplierId === 'CUSTOM' && (
                  <div className="grid gap-3 animate-in slide-in-from-left-2 p-3 bg-primary/5 border rounded-lg">
                    <div className="grid gap-2">
                      <Label className="text-primary font-semibold">Custom Supplier Name</Label>
                      <Input
                        value={customSupplierName}
                        onChange={e => setCustomSupplierName(e.target.value)}
                        placeholder="Enter supplier name..."
                        className="bg-background"
                      />
                      <p className="text-[11px] text-muted-foreground italic">
                        This supplier will be automatically added to your master list.
                      </p>
                    </div>
                  </div>
                )}
                <div className="grid gap-2">
                  <Label>Expected Delivery Date</Label>
                  <Input type="date" value={expectedDeliveryDate} onChange={e => setExpectedDeliveryDate(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label>Notes</Label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g., Urgent shipment" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">Add Medicines</Label>
                  <div className="flex items-center gap-2">
                    {selectedSupplierId && selectedSupplierId !== 'CUSTOM' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-8 text-xs border-dashed border-primary/40 text-primary hover:bg-primary/5"
                        onClick={() => setIsMappingManagementOpen(true)}
                      >
                        <Settings size={13} />
                        Manage Mappings
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5 h-8 text-xs"
                      onClick={() => csvInputRef.current?.click()}
                      disabled={csvUploading}
                    >
                      <FileSpreadsheet size={13} />
                      {csvUploading ? 'Importing...' : 'Import CSV/Excel'}
                    </Button>
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </div>
                </div>

                {csvErrors.length > 0 && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-1">
                    <p className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                      <AlertCircle size={13} /> Import warnings ({csvErrors.length})
                    </p>
                    <ul className="text-[11px] text-destructive/80 space-y-0.5 pl-5 list-disc">
                      {csvErrors.map((err, i) => <li key={i}>{err}</li>)}
                    </ul>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[10px] text-muted-foreground px-1 mt-1"
                      onClick={() => setCsvErrors([])}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}

                <div className="rounded-md border border-muted bg-muted/20 p-3">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-semibold text-foreground">Bulk Import:</span> Download the CSV template, fill in your medicine list, and upload it.
                    Required columns: <span className="font-mono bg-background px-1 rounded text-[10px]">medicineName</span>,{' '}
                    <span className="font-mono bg-background px-1 rounded text-[10px]">orderedQuantity</span>.
                    Optional: <span className="font-mono bg-background px-1 rounded text-[10px]">purchaseUnit</span>,{' '}
                    <span className="font-mono bg-background px-1 rounded text-[10px]">saleUnit</span>,{' '}
                    <span className="font-mono bg-background px-1 rounded text-[10px]">conversionFactor</span>,{' '}
                    <span className="font-mono bg-background px-1 rounded text-[10px]">estimatedUnitPrice</span>, and more.
                  </p>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input
                    className="pl-10 h-11"
                    placeholder="Search by medicine name or composition..."
                    value={medicineSearch}
                    onChange={e => setMedicineSearch(e.target.value)}
                  />
                  {searchingMedicines && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                    </div>
                  )}

                  {Array.isArray(medicineResults) && medicineResults.length > 0 ? (
                    <Card className="absolute top-full left-0 right-0 z-50 mt-1 shadow-2xl border-primary/20">
                      <ScrollArea className="max-h-[300px]">
                        <div className="p-1">
                          {medicineResults.filter(Boolean).map((med, idx) => (
                            <div
                              key={med?.id || med?._id || `search-res-${idx}`}
                              className="flex flex-col p-3 hover:bg-accent rounded-md cursor-pointer transition-colors border-b last:border-0"
                              onClick={() => addMedicineToOrder(med)}
                            >
                              <span className="font-medium text-sm">{med?.medicineName || 'Unknown Medicine'}</span>
                              <span className="text-xs text-muted-foreground">{med?.composition || '-'}</span>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </Card>
                  ) : (medicineSearch.length > 2 && !searchingMedicines) ? (
                    <Card className="absolute top-full left-0 right-0 z-50 mt-1 shadow-2xl border-primary/20 p-4">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="bg-amber-100 p-2 rounded-full text-amber-600">
                          <AlertCircle size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">"{medicineSearch}" not found</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">This medicine is not in this supplier's catalogue.</p>
                        </div>
                        <Button size="sm" variant="default" className="w-full gap-2 mt-1" onClick={addCustomMedicineToOrder}>
                          <Plus size={14} />
                          Add to order anyway
                        </Button>
                      </div>
                    </Card>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base font-semibold">Order Items ({orderItems.length})</Label>
                {orderItems.length === 0 ? (
                  <div className="h-24 flex items-center justify-center text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                    No items added yet.
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[260px]">Medicine</TableHead>
                          <TableHead className="w-[220px]">Purchase Unit & Pack</TableHead>
                          <TableHead className="w-[80px]">MOQ</TableHead>
                          <TableHead className="w-[70px]">Qty</TableHead>
                          <TableHead className="w-[110px]">Price/Unit</TableHead>
                          <TableHead className="w-[130px] text-right">Total</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orderItems.map((item, index) => (
                          <TableRow key={item.medicine?.medicineName || index}>
                            <TableCell className="py-2">
                              <div className="text-sm font-bold">{item.medicine?.medicineName || 'Unknown'}</div>
                              <div className="text-[10px] text-muted-foreground line-clamp-1">{item.medicine?.composition}</div>
                              <div className="flex flex-wrap gap-2 mt-2">
                                <div className="flex flex-col gap-1">
                                  <span className="text-[9px] text-muted-foreground uppercase font-bold">Sale Unit</span>
                                  <Select
                                    value={item.saleUnit || item.medicine.saleUnit || "Units"}
                                    onValueChange={v => updateItemField(index, 'saleUnit', v)}
                                  >
                                    <SelectTrigger className="h-6 w-24 text-[9px] uppercase bg-background">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {getCategoryUnits(item.medicine.category).map(unit => (
                                        <SelectItem key={unit} value={unit} className="text-[9px] uppercase">{unit}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex flex-col gap-1">
                                  <span className="text-[9px] text-muted-foreground uppercase font-bold">Loose Unit</span>
                                  <Select
                                    value={item.looseUnit || item.medicine.looseUnit || "Units"}
                                    onValueChange={v => updateItemField(index, 'looseUnit', v)}
                                  >
                                    <SelectTrigger className="h-6 w-24 text-[9px] uppercase bg-background">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none">-- None --</SelectItem>
                                      {getCategoryUnits(item.medicine.category).map(unit => (
                                        <SelectItem key={unit} value={unit} className="text-[9px] uppercase">{unit}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex flex-col gap-1">
                                  <span className="text-[9px] text-muted-foreground uppercase font-bold">Loose Sale</span>
                                  <Button
                                    variant={item.allowLooseSale ? "default" : "outline"}
                                    size="sm"
                                    className={`h-6 text-[8px] px-1.5 font-bold ${item.allowLooseSale ? 'bg-green-600' : ''}`}
                                    onClick={() => updateItemField(index, 'allowLooseSale', !item.allowLooseSale)}
                                  >
                                    {item.allowLooseSale ? 'ALLOWED' : 'DISABLED'}
                                  </Button>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-2">
                              <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={item.purchaseUnit}
                                    onValueChange={v => {
                                      const newItems = [...orderItems];
                                      newItems[index].purchaseUnit = v;
                                      if (newItems[index].medicine) {
                                        (newItems[index].medicine as any).purchaseUnit = v;
                                      }
                                      if (v === 'STRIP') {
                                        const ups = newItems[index].unitsPerStrip || 1;
                                        newItems[index].conversionFactor = ups;
                                        if (newItems[index].medicine) {
                                          (newItems[index].medicine as any).conversionFactor = ups;
                                        }
                                      } else if (v === 'BOX') {
                                        const spb = newItems[index].stripsPerBox || 1;
                                        const ups = newItems[index].unitsPerStrip || 1;
                                        const cf = spb * ups;
                                        newItems[index].conversionFactor = cf;
                                        if (newItems[index].medicine) {
                                          (newItems[index].medicine as any).conversionFactor = cf;
                                        }
                                      }
                                      setOrderItems(newItems);
                                    }}
                                  >
                                    <SelectTrigger className="h-8 text-[10px] uppercase bg-background font-semibold flex-1">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {getCategoryUnits(item.medicine?.category).map(unit => (
                                        <SelectItem key={unit} value={unit} className="text-[10px] uppercase">
                                          {unit}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>

                                  <TooltipProvider delayDuration={100}>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <div className="p-1.5 rounded-md bg-muted/50 hover:bg-primary/10 hover:text-primary transition-colors cursor-help">
                                          <Info className="w-3.5 h-3.5" />
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent side="right" className="max-w-[220px] text-xs">
                                        <p className="font-bold mb-1 border-b border-primary/20 pb-1">Stock Calculation</p>
                                        <p className="mb-2 text-muted-foreground leading-relaxed">
                                          Total Base Stock = <br />
                                          <span className="font-mono text-foreground font-semibold">Qty</span> × <span className="font-mono text-foreground font-semibold">Conversion Factor</span>
                                        </p>
                                        {item.purchaseUnit === 'BOX' && item.stripsPerBox && item.unitsPerStrip ? (
                                          <div className="bg-muted p-2 rounded-md">
                                            <p className="font-semibold text-primary mb-1">For {item.medicine.category || 'this item'}:</p>
                                            <p className="text-[10px] leading-relaxed">
                                              1 BOX = <span className="font-semibold">{item.stripsPerBox}</span> {item.intermediateUnit || 'STRIP'}<br />
                                              1 {item.intermediateUnit || 'STRIP'} = <span className="font-semibold">{item.unitsPerStrip}</span> {item.medicine.stockUnit || 'UNIT'}<br />
                                              Factor = <span className="font-bold text-foreground">{item.conversionFactor}</span>
                                            </p>
                                          </div>
                                        ) : item.conversionFactor ? (
                                          <div className="bg-muted p-2 rounded-md">
                                            <p className="font-semibold text-primary mb-1">For {item.medicine.category || 'this item'}:</p>
                                            <p className="text-[10px] leading-relaxed">
                                              1 {item.purchaseUnit} = <span className="font-bold text-foreground">{item.conversionFactor}</span> {item.medicine.stockUnit || 'UNIT'}
                                            </p>
                                          </div>
                                        ) : null}
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </div>

                                {/* Pack Structure — dynamic based on purchaseUnit */}
                                <div className="space-y-1.5 pt-1 border-t border-muted">
                                  {item.purchaseUnit === 'BOX' ? (
                                    <div className="flex items-center gap-1">
                                      {/* Strips per Box */}
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                                          {item.intermediateUnit || 'STRIP'}/BOX
                                        </span>
                                        <Input
                                          type="number"
                                          min="1"
                                          className="h-7 w-14 text-xs p-1 bg-background font-mono"
                                          value={item.stripsPerBox ?? ''}
                                          placeholder="e.g. 5"
                                          onChange={e => {
                                            const val = parseInt(e.target.value) || 0;
                                            const newItems = [...orderItems];
                                            newItems[index].stripsPerBox = val || undefined;
                                            (newItems[index].medicine as any).stripsPerBox = val || undefined;
                                            const ups = newItems[index].unitsPerStrip ?? 1;
                                            const cf = val > 0 ? val * ups : ups;
                                            newItems[index].conversionFactor = cf;
                                            (newItems[index].medicine as any).conversionFactor = cf;
                                            const formula = val > 0 ? `${val}x${ups}` : `${ups}`;
                                            newItems[index].medicine.packFormula = formula;
                                            (newItems[index] as any).packFormula = formula;
                                            if (val > 0 && ups > 1) {
                                              const intermed = newItems[index].medicine.looseUnit || 'STRIP';
                                              newItems[index].intermediateUnit = intermed;
                                              (newItems[index].medicine as any).intermediateUnit = intermed;
                                            }
                                            setOrderItems(newItems);
                                          }}
                                        />
                                      </div>
                                      <span className="text-muted-foreground text-[10px] font-bold mt-3">×</span>
                                      {/* Tablets per Strip */}
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                                          {item.medicine.stockUnit || 'TAB'}/{item.intermediateUnit || 'STRIP'}
                                        </span>
                                        <Input
                                          type="number"
                                          min="1"
                                          className="h-7 w-14 text-xs p-1 bg-background font-mono"
                                          value={item.unitsPerStrip ?? ''}
                                          placeholder="e.g. 10"
                                          onChange={e => {
                                            const val = parseInt(e.target.value) || 0;
                                            const newItems = [...orderItems];
                                            newItems[index].unitsPerStrip = val || undefined;
                                            (newItems[index].medicine as any).unitsPerStrip = val || undefined;
                                            const spb = newItems[index].stripsPerBox ?? 1;
                                            const cf = val > 0 ? spb * val : spb;
                                            newItems[index].conversionFactor = cf;
                                            (newItems[index].medicine as any).conversionFactor = cf;
                                            const formula = spb > 1 ? `${spb}x${val}` : `${val}`;
                                            newItems[index].medicine.packFormula = formula;
                                            (newItems[index] as any).packFormula = formula;
                                            if (spb > 1 && val > 1) {
                                              const intermed = newItems[index].medicine.looseUnit || 'STRIP';
                                              newItems[index].intermediateUnit = intermed;
                                              (newItems[index].medicine as any).intermediateUnit = intermed;
                                            }
                                            setOrderItems(newItems);
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ) : item.purchaseUnit === 'STRIP' ? (
                                    <div className="flex items-center gap-1">
                                      {/* Tablets per Strip */}
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                                          {item.medicine.stockUnit || 'TAB'}/STRIP
                                        </span>
                                        <Input
                                          type="number"
                                          min="1"
                                          className="h-7 w-14 text-xs p-1 bg-background font-mono"
                                          value={item.unitsPerStrip ?? ''}
                                          placeholder="e.g. 10"
                                          onChange={e => {
                                            const val = parseInt(e.target.value) || 0;
                                            const newItems = [...orderItems];
                                            newItems[index].unitsPerStrip = val || undefined;
                                            (newItems[index].medicine as any).unitsPerStrip = val || undefined;
                                            const cf = val > 0 ? val : 1;
                                            newItems[index].conversionFactor = cf;
                                            (newItems[index].medicine as any).conversionFactor = cf;
                                            const formula = `${val}`;
                                            newItems[index].medicine.packFormula = formula;
                                            (newItems[index] as any).packFormula = formula;
                                            setOrderItems(newItems);
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      {/* General Conversion Factor */}
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] text-muted-foreground uppercase font-bold leading-none">
                                          {item.medicine.stockUnit || 'UNIT'}/{item.purchaseUnit}
                                        </span>
                                        <Input
                                          type="number"
                                          min="1"
                                          className="h-7 w-14 text-xs p-1 bg-background font-mono"
                                          value={item.conversionFactor ?? ''}
                                          placeholder="e.g. 1"
                                          onChange={e => {
                                            const val = parseInt(e.target.value) || 1;
                                            const newItems = [...orderItems];
                                            newItems[index].conversionFactor = val;
                                            (newItems[index].medicine as any).conversionFactor = val;
                                            setOrderItems(newItems);
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}
                                  {/* Auto-calculated total base units */}
                                  {item.purchaseUnit === 'BOX' && (item.stripsPerBox || item.unitsPerStrip) ? (
                                    <div className="text-[9px] font-bold text-primary bg-primary/5 rounded px-1.5 py-0.5 border border-primary/20 mt-1">
                                      1 BOX = {item.conversionFactor} {item.medicine.stockUnit || 'UNIT'}
                                    </div>
                                  ) : item.purchaseUnit === 'STRIP' && item.unitsPerStrip ? (
                                    <div className="text-[9px] font-bold text-primary bg-primary/5 rounded px-1.5 py-0.5 border border-primary/20 mt-1">
                                      1 STRIP = {item.conversionFactor} {item.medicine.stockUnit || 'UNIT'}
                                    </div>
                                  ) : item.conversionFactor ? (
                                    <div className="text-[9px] font-bold text-primary bg-primary/5 rounded px-1.5 py-0.5 border border-primary/20 mt-1">
                                      1 {item.purchaseUnit} = {item.conversionFactor} {item.medicine.stockUnit || 'UNIT'}
                                    </div>
                                  ) : (
                                    <div className="text-[9px] text-muted-foreground italic mt-1">Enter pack details</div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-2">
                              <Input
                                type="number"
                                min="0"
                                className="h-8 text-xs bg-background"
                                value={item.moq || ''}
                                onChange={e => updateItemField(index, 'moq', Math.max(0, parseInt(e.target.value) || 0))}
                                placeholder="MOQ"
                              />
                            </TableCell>
                            <TableCell className="py-2">
                              <Input
                                type="number"
                                min="1"
                                className="h-8 text-xs font-bold"
                                value={item.orderedQuantity}
                                onChange={e => updateItemField(index, 'orderedQuantity', parseInt(e.target.value) || 1)}
                              />
                            </TableCell>
                            <TableCell className="py-2">
                              <div className="flex items-center gap-1 group/price h-8 px-2 rounded border bg-background hover:border-primary transition-all">
                                <span className="text-muted-foreground text-[10px]">₹</span>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className="h-full text-xs border-none shadow-none bg-transparent p-0 focus-visible:ring-0 font-semibold"
                                  value={item.estimatedUnitPrice}
                                  onChange={e => updateItemField(index, 'estimatedUnitPrice', parseFloat(e.target.value) || 0)}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="py-2 text-right">
                              <div className="text-xs font-bold text-primary">
                                ₹{(item.orderedQuantity * item.estimatedUnitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </div>
                              {/* 3-tier breakdown: BOX → STRIP → BASE UNIT */}
                              {item.purchaseUnit === 'BOX' && item.stripsPerBox && item.unitsPerStrip && item.unitsPerStrip > 1 ? (
                                <div className="text-[9px] text-muted-foreground font-medium mt-0.5 space-y-0.5">
                                  <div className="uppercase">
                                    {item.orderedQuantity} {item.purchaseUnit}
                                  </div>
                                  <div className="text-[8px] text-muted-foreground/70">
                                    → {(item.orderedQuantity * item.stripsPerBox).toLocaleString()} {item.intermediateUnit || 'STRIP'}
                                  </div>
                                  <div className="text-[8px] text-primary/80 font-bold">
                                    → {(item.orderedQuantity * item.conversionFactor).toLocaleString()} {item.medicine.stockUnit || 'UNIT'}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[9px] text-muted-foreground font-medium uppercase mt-0.5">
                                  {(item.orderedQuantity * item.conversionFactor).toLocaleString()} {item.medicine.stockUnit}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="py-2 text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                onClick={() => removeOrderItem(index)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="bg-muted/30 p-4 border-t space-y-2">
                      <div className="flex justify-end gap-12 text-sm">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium w-24 text-right">
                          ₹{orderItems.reduce((acc, item) => acc + (item.orderedQuantity * item.estimatedUnitPrice), 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-end gap-12 text-base font-bold">
                        <span>Grand Total:</span>
                        <span className="text-primary w-24 text-right border-t border-primary/20 pt-1">
                          ₹{orderItems.reduce((acc, item) => acc + (item.orderedQuantity * item.estimatedUnitPrice), 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="p-6 pt-2 bg-muted/30 border-t">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmitOrder} disabled={orderItems.length === 0}>
                {editingOrder ? 'Update Order' : 'Submit Purchase Order'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4 border-b">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input className="pl-10" placeholder={t('pharmacy.orders.searchPlaceholder')} />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchOrders(1)}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Button variant="outline" className="gap-2 h-9">
                <Filter size={16} />
                Filters
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20">
                <TableHead>{t('pharmacy.orders.fields.orderId')}</TableHead>
                <TableHead>{t('pharmacy.orders.fields.supplier')}</TableHead>
                <TableHead>{t('pharmacy.orders.fields.orderDate')}</TableHead>
                <TableHead>{t('pharmacy.orders.fields.items')}</TableHead>
                <TableHead>{t('pharmacy.orders.fields.status')}</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    Loading orders...
                  </TableCell>
                </TableRow>
              ) : !Array.isArray(orders) || orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No purchase orders found.
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell className="font-medium">{order.orderId}</TableCell>
                    <TableCell>{order.supplier?.supplierName || order.supplierName}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <CalendarIcon size={14} />
                        {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : '-'}
                      </div>
                    </TableCell>
                    <TableCell>{order.itemCount || (order.items?.length) || 0} Medicines</TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => openEditDialog(order)}>
                        <FileText size={14} />
                        Edit
                      </Button>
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
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} orders
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => fetchOrders(pagination.currentPage - 1)}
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
                  onClick={() => fetchOrders(pagination.currentPage + 1)}
                  disabled={pagination.currentPage === pagination.totalPages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <SupplierMappingDialog
        isOpen={isMappingDialogOpen}
        onOpenChange={setIsMappingDialogOpen}
        supplierId={suppliers.find(s => s._id === selectedSupplierId)?.supplierId || selectedSupplierId}
        supplierName={suppliers.find(s => s._id === selectedSupplierId)?.supplierName || ''}
        fileHeaders={pendingUploadData?.headers || []}
        fileType={pendingUploadData?.fileType || 'csv'}
        onMappingSaved={handleMappingSaved}
      />

      <SupplierMappingManagement
        isOpen={isMappingManagementOpen}
        onOpenChange={setIsMappingManagementOpen}
        supplierId={suppliers.find(s => s._id === selectedSupplierId)?.supplierId || selectedSupplierId}
        onMappingSelected={handleMappingSelected}
      />
    </div>
  );
};

export default StockOrders;
