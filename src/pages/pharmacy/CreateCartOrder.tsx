import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Loader2,
  Pencil,
  Pill,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { patientApi } from '@/api/modules/patient';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  PharmacyCartItem,
  PharmacyCartCreatePayload,
  PharmacySalesInventoryBatch,
  PharmacySalesMedicine,
} from '@/types/pharmacy';

interface PatientLookupResult {
  _id?: string;
  registrationId?: string | number;
  customerId?: string;
  customerName?: string;
  type?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  phone?: string;
  phoneNumber?: string;
  address?: string;
  primaryDoctor?: string;
}

interface PatientSearchEnvelope {
  data?: unknown;
  rows?: unknown;
}

interface DraftCartItem {
  localId: string;
  medicineId: string;
  medicineName: string;
  rackLocation?: string | null;
  composition?: string | null;
  saleUnit: string;
  looseUnit?: string | null;
  allowLooseSale: boolean;
  availableLooseUnits: number;
  conversionFactor?: number;
  batches: PharmacySalesInventoryBatch[];
  batchId: string;
  unitMode: 'sale' | 'loose';
  mrp: string;
  discountPercent: string;
}

interface MedicineBatchRow {
  rowId: string;
  medicineId: string;
  medicineName: string;
  composition?: string | null;
  manufacturer?: string | null;
  rackLocation?: string | null;
  saleUnit: string;
  looseUnit?: string | null;
  allowLooseSale: boolean;
  availableLooseUnits: number;
  conversionFactor?: number;
  batches: PharmacySalesInventoryBatch[];
  batch: PharmacySalesInventoryBatch;
  sourceIndex: number;
}

const parseNumber = (value: number | string | null | undefined) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return 'N/A';
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'N/A';
  }

  const day = String(parsedDate.getDate()).padStart(2, '0');
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const year = String(parsedDate.getFullYear()).slice(-2);

  return `${day}/${month}/${year}`;
};

const getExpiryTagClassName = (expiryDate?: string | null) => {
  if (!expiryDate) {
    return '';
  }

  const expiry = new Date(expiryDate);
  if (Number.isNaN(expiry.getTime())) {
    return '';
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const expiryStart = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());
  const daysRemaining = Math.ceil((expiryStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

  if (daysRemaining <= 30) {
    return 'border-red-200 bg-red-100 text-red-800';
  }

  if (daysRemaining <= 90) {
    return 'border-yellow-200 bg-yellow-100 text-yellow-800';
  }

  return 'border-green-200 bg-green-100 text-green-800';
};

const normalizePhone = (value: string) => {
  const digitsOnly = value.replace(/\D/g, '');
  return digitsOnly || value.trim();
};

const buildPatientName = (patient: PatientLookupResult) => {
  if (patient.customerName) return patient.customerName;
  return [patient.firstName, patient.middleName, patient.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
};

const getPatientRows = (response: PatientSearchEnvelope): PatientLookupResult[] => {
  if (Array.isArray(response?.data)) {
    return response.data as PatientLookupResult[];
  }

  const nestedData = response?.data as PatientSearchEnvelope | undefined;
  if (Array.isArray(nestedData?.data)) {
    return nestedData.data as PatientLookupResult[];
  }

  if (Array.isArray(nestedData?.rows)) {
    return nestedData.rows as PatientLookupResult[];
  }

  if (Array.isArray(response?.rows)) {
    return response.rows as PatientLookupResult[];
  }

  return [];
};

const createDraftId = () => {
  return `draft-${Date.now()}-${Math.round(Math.random() * 100000)}`;
};

const roundCurrencyValue = (value: number) => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

const getExpirySortValue = (expiryDate?: string | null) => {
  if (!expiryDate) {
    return Number.POSITIVE_INFINITY;
  }

  const parsedDate = new Date(expiryDate);

  if (Number.isNaN(parsedDate.getTime())) {
    return Number.POSITIVE_INFINITY;
  }

  return parsedDate.getTime();
};

const sortDraftBatchesByExpiry = (batches: PharmacySalesInventoryBatch[]) => {
  return [...batches].sort((leftBatch, rightBatch) => {
    const expiryDifference = getExpirySortValue(leftBatch.expiryDate) - getExpirySortValue(rightBatch.expiryDate);

    if (expiryDifference !== 0) {
      return expiryDifference;
    }

    return leftBatch.batchId.localeCompare(rightBatch.batchId);
  });
};

const getDraftBatchesFromMedicine = (
  medicineBatches?: PharmacySalesMedicine['batches'],
  selectedBatchId?: string
): PharmacySalesInventoryBatch[] => {
  if (!medicineBatches?.length) {
    return [];
  }

  const normalizedBatches = medicineBatches
    .map((batch): PharmacySalesInventoryBatch | null => {
      const batchNumber = batch.batchNumber || batch.batchId;
      const batchId = batch.batchId || batchNumber;

      if (!batchId || !batchNumber) {
        return null;
      }

      return {
        batchId,
        batchNumber,
        expiryDate: batch.expiryDate || null,
        availableSaleUnits: parseNumber(batch.availableSaleUnits),
        mrp: parseNumber(batch.mrp),
      };
    })
    .filter((batch): batch is PharmacySalesInventoryBatch => batch !== null);

  const sortedBatches = sortDraftBatchesByExpiry(normalizedBatches);

  if (!selectedBatchId) {
    return sortedBatches.filter((batch) => batch.availableSaleUnits > 0);
  }

  const availableBatches = sortedBatches.filter(
    (batch) => batch.availableSaleUnits > 0 || batch.batchId === selectedBatchId
  );

  return availableBatches.length > 0 ? availableBatches : sortedBatches;
};

const buildMedicineBatchRows = (medicines: PharmacySalesMedicine[]): MedicineBatchRow[] => {
  return medicines.flatMap((medicine, sourceIndex) => {
    const batches = getDraftBatchesFromMedicine(medicine.batches);

    if (batches.length === 0) {
      return [];
    }

    return batches.map((batch) => ({
      rowId: `${medicine.medicineId}-${batch.batchId}`,
      medicineId: medicine.medicineId,
      medicineName: medicine.medicineName,
      composition: medicine.composition || medicine.genericName || null,
      manufacturer: medicine.manufacturer || null,
      rackLocation: medicine.rackLocation || null,
      saleUnit: medicine.saleUnit,
      looseUnit: medicine.looseUnit || null,
      allowLooseSale: Boolean(medicine.allowLooseSale),
      availableLooseUnits: medicine.availableLooseUnits || 0,
      conversionFactor: medicine.conversionFactor,
      batches,
      batch,
      sourceIndex,
    }));
  });
};

const getDisplayableMedicines = (medicines: PharmacySalesMedicine[], limit = 10) => {
  return medicines
    .filter((medicine) => getDraftBatchesFromMedicine(medicine.batches).length > 0)
    .slice(0, limit);
};

const getDiscountPercentFromNetAmount = (mrp: number, netAmount: number) => {
  if (mrp <= 0) {
    return '0';
  }

  const discountPercent = Math.min(100, Math.max(0, ((mrp - netAmount) / mrp) * 100));
  return roundCurrencyValue(discountPercent).toFixed(2);
};

const CreateCartOrder = () => {
  const { id: cartOrderId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(cartOrderId);
  const [patientLookupQuery, setPatientLookupQuery] = useState('');
  const [patientResults, setPatientResults] = useState<PatientLookupResult[]>([]);
  const [searchingPatients, setSearchingPatients] = useState(false);
  const [walkinResults, setWalkinResults] = useState<PatientLookupResult[]>([]);
  const [searchingWalkin, setSearchingWalkin] = useState(false);
  const [linkedPatient, setLinkedPatient] = useState<PatientLookupResult | null>(null);
  const [isPatientDialogOpen, setIsPatientDialogOpen] = useState(false);
  const [existingRegistrationId, setExistingRegistrationId] = useState('');
  const [loadingExistingOrder, setLoadingExistingOrder] = useState(false);
  const [existingOrderError, setExistingOrderError] = useState('');

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [doctorName, setDoctorName] = useState('Self / Outside Doctor');
  const [discountValue, setDiscountValue] = useState('0');

  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState<PharmacySalesMedicine[]>([]);
  const [searchingMedicines, setSearchingMedicines] = useState(false);
  const [activeSearchRow, setActiveSearchRow] = useState<MedicineBatchRow | null>(null);
  const [pendingSearchRow, setPendingSearchRow] = useState<MedicineBatchRow | null>(null);
  const [alternativeRows, setAlternativeRows] = useState<MedicineBatchRow[]>([]);
  const [alternativesLoading, setAlternativesLoading] = useState(false);
  const [draftItems, setDraftItems] = useState<DraftCartItem[]>([]);
  const [defaultDiscountPercent, setDefaultDiscountPercent] = useState('');
  const [creatingCart, setCreatingCart] = useState(false);

  useEffect(() => {
    const trimmedQuery = patientLookupQuery.trim();
    let isCurrentSearch = true;

    if (trimmedQuery.length < 2) {
      setPatientResults([]);
      setSearchingPatients(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const searchPatients = async () => {
        setSearchingPatients(true);

        try {
          const response = await patientApi.getAllPatients({
            prefix: trimmedQuery,
            page: 1,
            limit: 5,
          });

          if (!isCurrentSearch) {
            return;
          }

          setPatientResults(getPatientRows(response as PatientSearchEnvelope));
        } catch (error) {
          if (!isCurrentSearch) {
            return;
          }

          console.error('Failed to search patients:', error);
          setPatientResults([]);
        } finally {
          if (isCurrentSearch) {
            setSearchingPatients(false);
          }
        }
      };

      void searchPatients();
    }, 350);

    return () => {
      isCurrentSearch = false;
      window.clearTimeout(timer);
    };
  }, [patientLookupQuery]);

  useEffect(() => {
    const trimmedPhone = patientPhone.trim();
    let isCurrentSearch = true;

    if (linkedPatient || trimmedPhone.length < 10) {
      setWalkinResults([]);
      setSearchingWalkin(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const searchWalkin = async () => {
        setSearchingWalkin(true);

        try {
          const response = await pharmacyApi.searchCustomers(trimmedPhone);

          if (!isCurrentSearch) {
            return;
          }

          setWalkinResults(response.data || []);
        } catch (error) {
          if (!isCurrentSearch) {
            return;
          }
          console.error('Failed to search walk-in customers:', error);
          setWalkinResults([]);
        } finally {
          if (isCurrentSearch) {
            setSearchingWalkin(false);
          }
        }
      };

      void searchWalkin();
    }, 350);

    return () => {
      isCurrentSearch = false;
      window.clearTimeout(timer);
    };
  }, [patientPhone, linkedPatient]);

  useEffect(() => {
    const trimmedQuery = medicineSearch.trim();
    let isCurrentSearch = true;

    if (trimmedQuery.length < 2) {
      setMedicineResults([]);
      setSearchingMedicines(false);
      setActiveSearchRow(null);
      setPendingSearchRow(null);
      setAlternativeRows([]);
      setAlternativesLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const searchMedicines = async () => {
        setSearchingMedicines(true);

        try {
          const response = await pharmacyApi.searchSalesMedicines(trimmedQuery);

          if (!isCurrentSearch) {
            return;
          }

          setMedicineResults(response.data);
        } catch (error) {
          if (!isCurrentSearch) {
            return;
          }

          console.error('Failed to search sale medicines:', error);
          setMedicineResults([]);
        } finally {
          if (isCurrentSearch) {
            setSearchingMedicines(false);
          }
        }
      };

      void searchMedicines();
    }, 300);

    return () => {
      isCurrentSearch = false;
      window.clearTimeout(timer);
    };
  }, [medicineSearch]);

  const activeSearchMedicineId = activeSearchRow?.medicineId || '';

  useEffect(() => {
    let isCurrentRequest = true;

    if (!activeSearchMedicineId) {
      setAlternativeRows([]);
      setAlternativesLoading(false);
      return;
    }

    const loadAlternatives = async () => {
      setAlternativesLoading(true);

      try {
        const response = await pharmacyApi.getSalesMedicineAlternatives(activeSearchMedicineId);

        if (!isCurrentRequest) {
          return;
        }

        setAlternativeRows(
          buildMedicineBatchRows(
            getDisplayableMedicines(
              response.data.filter((medicine) => medicine.medicineId !== activeSearchMedicineId)
            )
          )
        );
      } catch (error) {
        if (!isCurrentRequest) {
          return;
        }

        console.error('Failed to load alternative medicines:', error);
        setAlternativeRows([]);
        toast.error('Unable to load alternative medicines for the selected medicine.');
      } finally {
        if (isCurrentRequest) {
          setAlternativesLoading(false);
        }
      }
    };

    void loadAlternatives();

    return () => {
      isCurrentRequest = false;
    };
  }, [activeSearchMedicineId]);

  const patientDisplayName = patientName.trim() || (linkedPatient ? buildPatientName(linkedPatient) : '');
  const resolvedRegistrationId = linkedPatient?.registrationId
    ? String(linkedPatient.registrationId)
    : existingRegistrationId;
  const patientRegistrationDisplay = resolvedRegistrationId
    ? `Registration #${resolvedRegistrationId}`
    : 'Registration not linked';

  const canSelectLooseUnit = (item: DraftCartItem) => {
    return Boolean(
      item.allowLooseSale
      && item.looseUnit
      && item.availableLooseUnits > 0
      && item.conversionFactor
      && item.conversionFactor > 0
    );
  };

  const getSelectedBatchForItem = (item: DraftCartItem) => {
    return item.batches.find((batch) => batch.batchId === item.batchId) || item.batches[0];
  };

  const getDraftItemUnitLabel = (item: DraftCartItem) => {
    if (item.unitMode === 'loose' && canSelectLooseUnit(item)) {
      return item.looseUnit || item.saleUnit;
    }

    return item.saleUnit;
  };

  const getDraftItemDiscountPercent = (item: DraftCartItem) => {
    return Math.min(100, Math.max(0, parseNumber(item.discountPercent)));
  };

  const getDraftItemDiscountAmount = (item: DraftCartItem) => {
    return roundCurrencyValue(parseNumber(item.mrp) * (getDraftItemDiscountPercent(item) / 100));
  };

  const getDraftItemNetAmount = (item: DraftCartItem) => {
    return roundCurrencyValue(Math.max(0, parseNumber(item.mrp) - getDraftItemDiscountAmount(item)));
  };

  const medicineBatchRows = buildMedicineBatchRows(getDisplayableMedicines(medicineResults));
  const showMedicineSearchPanel = medicineSearch.trim().length >= 2
    && (searchingMedicines || medicineBatchRows.length > 0 || Boolean(activeSearchRow));

  const subtotal = draftItems.reduce((sum, item) => sum + parseNumber(item.mrp), 0);
  const discountAmount = draftItems.reduce((sum, item) => sum + getDraftItemDiscountAmount(item), 0);
  const grandTotal = draftItems.reduce((sum, item) => sum + getDraftItemNetAmount(item), 0);

  const hydrateDraftItem = async (item: PharmacyCartItem): Promise<DraftCartItem | null> => {
    const selectedBatchId = item.batchId || item.allocatedBatches?.[0]?.batchId || '';
    let searchMatches: PharmacySalesMedicine[] = [];

    try {
      const response = await pharmacyApi.searchSalesMedicines(item.medicineName);
      searchMatches = response.data;
    } catch {
      return null;
    }

    const matchedMedicine = searchMatches.find((medicine) => medicine.medicineId === item.medicineId)
      || searchMatches.find((medicine) => medicine.medicineName === item.medicineName)
      || null;

    const batches = getDraftBatchesFromMedicine(matchedMedicine?.batches, selectedBatchId);
    const selectedBatch = batches.find((batch) => batch.batchId === selectedBatchId) || batches[0];

    if (!selectedBatch) {
      return null;
    }

    const mrp = parseNumber(selectedBatch.mrp);
    const currentNetAmount = parseNumber(item.salePrice ?? item.price);
    const saleUnit = matchedMedicine?.saleUnit || item.saleUnit;
    const looseUnit = matchedMedicine?.looseUnit || (item.isLoose ? item.saleUnit : null);
    const allowLooseSale = Boolean(matchedMedicine?.allowLooseSale || item.isLoose);
    const unitMode = item.isLoose && looseUnit ? 'loose' : 'sale';

    return {
      localId: createDraftId(),
      medicineId: item.medicineId,
      medicineName: item.medicineName,
      rackLocation: matchedMedicine?.rackLocation || null,
      composition: matchedMedicine?.composition || matchedMedicine?.genericName || null,
      saleUnit,
      looseUnit,
      allowLooseSale,
      availableLooseUnits: matchedMedicine?.availableLooseUnits || 0,
      conversionFactor: matchedMedicine?.conversionFactor,
      batches,
      batchId: selectedBatch.batchId,
      unitMode,
      mrp: mrp.toFixed(2),
      discountPercent: getDiscountPercentFromNetAmount(mrp, currentNetAmount),
    };
  };

  useEffect(() => {
    if (!isEditMode || !cartOrderId) {
      setExistingRegistrationId('');
      setExistingOrderError('');
      setDefaultDiscountPercent('');
      return;
    }

    let isCurrentRequest = true;

    const loadExistingOrder = async () => {
      setLoadingExistingOrder(true);
      setExistingOrderError('');

      try {
        const cartData = await pharmacyApi.getCartOrders();

        if (!isCurrentRequest) {
          return;
        }

        const order = cartData.orders.find((cartOrder) => cartOrder._id === cartOrderId);

        if (!order) {
          setExistingOrderError('Unable to locate the selected cart order for editing.');
          return;
        }

        setExistingRegistrationId(order.registrationId || '');
        setPatientName(order.patientName || '');
        setPatientPhone(order.patientPhone || '');
        setPatientAddress(order.patientAddress || '');
        setDoctorName(order.doctorName || 'Self / Outside Doctor');

        const hydratedItems = await Promise.all(order.items.map((item) => hydrateDraftItem(item)));

        if (!isCurrentRequest) {
          return;
        }

        const nextDraftItems = hydratedItems.filter((item): item is DraftCartItem => Boolean(item));
        setDraftItems(nextDraftItems);
        setDefaultDiscountPercent(
          nextDraftItems.length > 0 && nextDraftItems.every(
            (item) => item.discountPercent === nextDraftItems[0]?.discountPercent
          )
            ? nextDraftItems[0]?.discountPercent || ''
            : ''
        );

        if (nextDraftItems.length !== order.items.length) {
          toast.error('Some cart items could not be loaded for editing. Review the cart before saving.');
        }
      } catch (error) {
        if (!isCurrentRequest) {
          return;
        }

        console.error('Failed to load cart order for editing:', error);
        setExistingOrderError('Unable to load the selected cart order for editing.');
        toast.error('Failed to load cart order for editing.');
      } finally {
        if (isCurrentRequest) {
          setLoadingExistingOrder(false);
        }
      }
    };

    void loadExistingOrder();

    return () => {
      isCurrentRequest = false;
    };
  }, [cartOrderId, isEditMode]);

  const handlePatientSelect = (patient: PatientLookupResult) => {
    const nextName = buildPatientName(patient);

    setLinkedPatient(patient);
    setPatientLookupQuery('');
    setPatientResults([]);

    if (nextName) {
      setPatientName(nextName);
    }

    if (patient.phone || patient.phoneNumber) {
      setPatientPhone(patient.phone || patient.phoneNumber || '');
    }

    if (patient.address) {
      setPatientAddress(patient.address);
    }

    if (patient.primaryDoctor) {
      setDoctorName(patient.primaryDoctor);
    }
  };

  const handleClearLinkedPatient = () => {
    setLinkedPatient(null);
    setPatientLookupQuery('');
    setPatientResults([]);
  };

  const handleClearMedicineSearch = () => {
    setMedicineSearch('');
    setMedicineResults([]);
    setSearchingMedicines(false);
    setActiveSearchRow(null);
    setPendingSearchRow(null);
    setAlternativeRows([]);
    setAlternativesLoading(false);
  };

  const handleMedicineSearchChange = (value: string) => {
    setMedicineSearch(value);
    setActiveSearchRow(null);
    setPendingSearchRow(null);
    setAlternativeRows([]);
    setAlternativesLoading(false);
  };

  const addMedicineBatchRowToDraft = (
    row: MedicineBatchRow,
    options?: { successMessage?: string; duplicateMessage?: string }
  ) => {
    if (row.batch.availableSaleUnits < 1) {
      toast.error('This batch has no available sale units.');
      return false;
    }

    const alreadyAdded = draftItems.some(
      (item) => item.medicineId === row.medicineId && item.batchId === row.batch.batchId
    );

    if (alreadyAdded) {
      toast.error(options?.duplicateMessage || 'This medicine batch is already in the cart.');
      return false;
    }

    setDraftItems((currentItems) => [
      ...currentItems,
      {
        localId: createDraftId(),
        medicineId: row.medicineId,
        medicineName: row.medicineName,
        rackLocation: row.rackLocation || null,
        composition: row.composition || null,
        saleUnit: row.saleUnit,
        looseUnit: row.looseUnit || null,
        allowLooseSale: row.allowLooseSale,
        availableLooseUnits: row.availableLooseUnits,
        conversionFactor: row.conversionFactor,
        batches: row.batches,
        batchId: row.batch.batchId,
        unitMode: 'sale',
        mrp: parseNumber(row.batch.mrp).toFixed(2),
        discountPercent: defaultDiscountPercent || '0',
      },
    ]);

    toast.success(options?.successMessage || 'Medicine added to cart.');
    return true;
  };

  const handleSelectMedicineRow = (row: MedicineBatchRow) => {
    setActiveSearchRow(row);
    setPendingSearchRow(row);
  };

  const handleSelectAlternativeRow = (row: MedicineBatchRow) => {
    setPendingSearchRow(row);
  };

  const handleConfirmSearchSelection = () => {
    if (!pendingSearchRow) {
      return;
    }

    const wasAdded = addMedicineBatchRowToDraft(pendingSearchRow, {
      successMessage: 'Medicine added to cart.',
      duplicateMessage: 'This medicine batch is already in the cart.',
    });

    if (wasAdded) {
      handleClearMedicineSearch();
    }
  };

  const renderMedicineBatchRow = (
    row: MedicineBatchRow,
    options: {
      isActive?: boolean;
      onClick: (selectedRow: MedicineBatchRow) => void;
    }
  ) => {
    const hasAvailableSaleUnits = row.batch.availableSaleUnits > 0;
    const expiryTagClassName = getExpiryTagClassName(row.batch.expiryDate);

    return (
      <button
        key={row.rowId}
        type="button"
        className={`flex w-full flex-col gap-3 px-4 py-3 text-left transition-colors ${options.isActive ? 'bg-primary/5' : ''} ${hasAvailableSaleUnits ? 'hover:bg-muted/40' : 'cursor-not-allowed opacity-70'}`}
        onClick={hasAvailableSaleUnits ? () => options.onClick(row) : undefined}
        disabled={!hasAvailableSaleUnits}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="font-medium text-foreground">{row.medicineName}</p>
            <p className="text-xs text-muted-foreground">{row.composition || 'Composition unavailable'}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Badge variant="outline">{row.saleUnit}</Badge>
            <Badge variant={hasAvailableSaleUnits ? 'secondary' : 'outline'}>
              {row.batch.availableSaleUnits} sale units
            </Badge>
            <Badge variant="outline">Batch {row.batch.batchId}</Badge>
            <Badge variant="outline" className={expiryTagClassName}>
              Expiry {formatDate(row.batch.expiryDate)}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span>{row.manufacturer || 'Unknown manufacturer'}</span>
          <span>Rack: {row.rackLocation || 'N/A'}</span>
          <span>MRP {formatCurrency(parseNumber(row.batch.mrp))}</span>
        </div>
      </button>
    );
  };

  const handleUpdateDraftBatch = (localId: string, batchId: string) => {
    setDraftItems((currentItems) =>
      currentItems.map((item) => {
        if (item.localId !== localId) {
          return item;
        }

        const nextBatch = item.batches.find((batch) => batch.batchId === batchId);

        if (!nextBatch) {
          return item;
        }

        return {
          ...item,
          batchId,
          mrp: parseNumber(nextBatch.mrp).toFixed(2),
        };
      })
    );
  };

  const handleUpdateDraftUnitMode = (localId: string, unitMode: 'sale' | 'loose') => {
    setDraftItems((currentItems) =>
      currentItems.map((item) => {
        if (item.localId !== localId) {
          return item;
        }

        const nextUnitMode = unitMode === 'loose' && canSelectLooseUnit(item) ? 'loose' : 'sale';
        const selectedBatch = getSelectedBatchForItem(item);

        return {
          ...item,
          unitMode: nextUnitMode,
        };
      })
    );
  };

  const handleUpdateDraftDiscountPercent = (localId: string, value: string) => {
    setDraftItems((currentItems) =>
      currentItems.map((item) => {
        if (item.localId !== localId) {
          return item;
        }

        return {
          ...item,
          discountPercent: value,
        };
      })
    );
  };

  const handleUpdateAllDraftDiscountPercent = (value: string) => {
    setDefaultDiscountPercent(value);
    setDraftItems((currentItems) => currentItems.map((item) => ({
      ...item,
      discountPercent: value,
    })));
  };

  const handleRemoveDraftItem = (localId: string) => {
    setDraftItems((currentItems) => currentItems.filter((item) => item.localId !== localId));
  };

  const handleCreateCart = async () => {
    const trimmedPatientName = patientName.trim();
    const normalizedPhone = normalizePhone(patientPhone);
    const trimmedAddress = patientAddress.trim();
    const trimmedDoctorName = doctorName.trim();

    if (!isEditMode) {
      if (!trimmedPatientName) {
        toast.error('Patient name is required.');
        return;
      }

      if (!normalizedPhone) {
        toast.error('Patient phone is required.');
        return;
      }
    }

    if (draftItems.length === 0) {
      toast.error('Add at least one medicine before creating the cart order.');
      return;
    }

    const invalidLineItem = draftItems.find((item) => {
      const selectedBatchForItem = getSelectedBatchForItem(item);

      return (
        !selectedBatchForItem
        || parseNumber(item.mrp) <= 0
        || getDraftItemDiscountPercent(item) > 100
        || getDraftItemNetAmount(item) <= 0
      );
    });

    if (invalidLineItem) {
      toast.error('Review the cart items. One or more lines contain invalid batch or pricing data.');
      return;
    }

    const pricedItemsPayload = draftItems.map((item) => ({
      medicineId: item.medicineId,
      medicineName: item.medicineName,
      batchId: item.batchId,
      quantity: 1,
      saleUnit: getDraftItemUnitLabel(item),
      mrp: parseNumber(item.mrp),
      discountPercent: getDraftItemDiscountPercent(item),
      discountAmt: getDraftItemDiscountAmount(item),
      netAmount: getDraftItemNetAmount(item),
    }));

    setCreatingCart(true);

    try {
      if (isEditMode && cartOrderId) {
        await pharmacyApi.updateCartItems(cartOrderId, { items: pricedItemsPayload });
        toast.success('Cart order updated successfully.');
        navigate(`/pharmacy/cart-orders/${cartOrderId}`);
      } else {
        const payload: PharmacyCartCreatePayload = {
          patientName: trimmedPatientName,
          patientPhone: normalizedPhone || '0000000000',
          patientAddress: trimmedAddress || undefined,
          doctorName: trimmedDoctorName || 'Self / Outside Doctor',
          registrationId: linkedPatient?.registrationId ? String(linkedPatient.registrationId) : (existingRegistrationId || undefined),
          customerId: linkedPatient?.customerId || linkedPatient?._id || undefined,
          items: pricedItemsPayload,
        };

        const response = await pharmacyApi.createCartOrder(payload);
        toast.success('Cart order created successfully.');
        navigate(`/pharmacy/cart-orders/${response.cartId}`);
      }
    } catch (error) {
      console.error(isEditMode ? 'Failed to update cart order:' : 'Failed to create cart order:', error);
      toast.error(isEditMode ? 'Failed to update cart order.' : 'Failed to create cart order.');
    } finally {
      setCreatingCart(false);
    }
  };

  return (
    <div className="container mx-auto space-y-6 py-6 animate-in fade-in duration-500">
      <PageHeader
        title={isEditMode ? 'Update Cart Order' : 'Create Cart Order'}
        description=""
        onBack={() => navigate(isEditMode && cartOrderId ? `/pharmacy/cart-orders/${cartOrderId}` : '/pharmacy/cart-orders')}
        titleIcon={<ShoppingCart className="h-6 w-6 text-primary" />}
        actions={
          <Card className="w-full min-w-[400px] max-w-[360px] border-border/50 shadow-none">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Patient</p>
                <p className="truncate text-base font-semibold text-foreground">
                  {patientDisplayName || 'No patient selected'}
                </p>
                <p className="truncate text-sm text-muted-foreground">{patientRegistrationDisplay}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Edit patient details"
                title={isEditMode ? 'Patient details cannot be updated from this page.' : 'Edit patient details'}
                disabled={isEditMode}
                onClick={() => setIsPatientDialogOpen(true)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        }
      />

      {isEditMode && loadingExistingOrder ? (
        <Card className="border-border/50">
          <CardContent className="flex min-h-[200px] flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <div>
              <p className="font-medium text-foreground">Loading cart order</p>
              <p className="text-sm text-muted-foreground">Preparing the existing cart items for editing.</p>
            </div>
          </CardContent>
        </Card>
      ) : isEditMode && existingOrderError ? (
        <Card className="border-border/50">
          <CardContent className="flex min-h-[200px] flex-col items-center justify-center gap-3 p-6 text-center">
            <Pill className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="font-medium text-foreground">Unable to load cart order</p>
              <p className="text-sm text-muted-foreground">{existingOrderError}</p>
            </div>
            <Button type="button" variant="outline" onClick={() => navigate(cartOrderId ? `/pharmacy/cart-orders/${cartOrderId}` : '/pharmacy/cart-orders')}>
              Back to Cart Order Details
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
      <div>
        <Card className="border-border/50">
          <CardContent className="space-y-4 p-4">
            <div className="grid gap-2">
              <Label htmlFor="medicine-search">Search Medicine</Label>
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="medicine-search"
                    value={medicineSearch}
                    onChange={(event) => handleMedicineSearchChange(event.target.value)}
                    placeholder="Search by medicine name, brand, or composition"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="pl-9 pr-20"
                  />
                  <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                    {searchingMedicines ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : null}
                    {(medicineSearch || activeSearchRow || pendingSearchRow) ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Clear medicine search"
                        onClick={handleClearMedicineSearch}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                {showMedicineSearchPanel ? (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-lg border border-border/60 bg-background shadow-lg">
                    {pendingSearchRow ? (
                      <div className="border-b border-border/50 bg-muted/20 p-4">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0 space-y-2">
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Selected medicine</p>
                              <p className="truncate text-base font-semibold text-foreground">{pendingSearchRow.medicineName}</p>
                              <p className="truncate text-sm text-muted-foreground">{pendingSearchRow.composition || 'Composition unavailable'}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline">{pendingSearchRow.saleUnit}</Badge>
                              <Badge variant={pendingSearchRow.batch.availableSaleUnits > 0 ? 'secondary' : 'outline'}>
                                {pendingSearchRow.batch.availableSaleUnits} sale units
                              </Badge>
                              <Badge variant="outline">Batch {pendingSearchRow.batch.batchId}</Badge>
                              <Badge variant="outline" className={getExpiryTagClassName(pendingSearchRow.batch.expiryDate)}>
                                Expiry {formatDate(pendingSearchRow.batch.expiryDate)}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                            <p className="text-sm font-medium text-foreground">MRP {formatCurrency(parseNumber(pendingSearchRow.batch.mrp))}</p>
                            <Button type="button" className="gap-2" onClick={handleConfirmSearchSelection}>
                              <ShoppingCart className="h-4 w-4" />
                              Confirm Add
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeSearchRow ? (
                      <div className="grid gap-4 p-4 md:grid-cols-2">
                        <div className="min-w-0">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-foreground">Search results</p>
                              <p className="text-xs text-muted-foreground">One row per medicine batch, sorted by expiry.</p>
                            </div>
                            <span className="text-xs text-muted-foreground">{medicineBatchRows.length} rows</span>
                          </div>
                          <ScrollArea className="h-[360px] rounded-lg border border-border/50">
                            <div className="divide-y divide-border/50">
                              {medicineBatchRows.map((row) => renderMedicineBatchRow(row, {
                                isActive: row.rowId === activeSearchRow.rowId || row.rowId === pendingSearchRow?.rowId,
                                onClick: handleSelectMedicineRow,
                              }))}
                            </div>
                          </ScrollArea>
                        </div>

                        <div className="min-w-0">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-foreground">Alternative medicines</p>
                              <p className="text-xs text-muted-foreground">Matching alternative batches for {activeSearchRow.medicineName}.</p>
                            </div>
                            {alternativesLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            ) : (
                              <span className="text-xs text-muted-foreground">{alternativeRows.length} rows</span>
                            )}
                          </div>
                          <ScrollArea className="h-[360px] rounded-lg border border-border/50">
                            {alternativesLoading ? (
                              <div className="flex min-h-[180px] items-center justify-center gap-2 px-4 py-6 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading alternative medicines...
                              </div>
                            ) : alternativeRows.length > 0 ? (
                              <div className="divide-y divide-border/50">
                                {alternativeRows.map((row) => renderMedicineBatchRow(row, {
                                  isActive: row.rowId === pendingSearchRow?.rowId,
                                  onClick: handleSelectAlternativeRow,
                                }))}
                              </div>
                            ) : (
                              <div className="flex min-h-[180px] items-center justify-center px-4 py-6 text-center text-sm text-muted-foreground">
                                No alternative sale batches are available for the selected medicine.
                              </div>
                            )}
                          </ScrollArea>
                        </div>
                      </div>
                    ) : (
                      <ScrollArea className="h-[360px] rounded-lg">
                        <div className="divide-y divide-border/50">
                          {medicineBatchRows.map((row) => renderMedicineBatchRow(row, {
                            onClick: handleSelectMedicineRow,
                          }))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                ) : null}
              </div>
            </div>

            {medicineSearch.trim().length >= 2 ? (
              !searchingMedicines && medicineBatchRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 px-4 py-6 text-sm text-muted-foreground">
                  No sale batches found for this search. Try a different name or composition.
                </div>
              ) : null
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Cart Items</CardTitle>
          </CardHeader>
          <CardContent>
            {draftItems.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center">
                <Pill className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">No medicines added yet</p>
                  <p className="text-sm text-muted-foreground">Search and select an available medicine to add it directly to the cart.</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[72px] whitespace-nowrap">S. No.</TableHead>
                      <TableHead className="w-[120px] whitespace-nowrap">Rack</TableHead>
                      <TableHead className="min-w-[220px] whitespace-nowrap">Name</TableHead>
                      <TableHead className="min-w-[210px] whitespace-nowrap">Batch</TableHead>
                      <TableHead className="w-[120px] whitespace-nowrap">Expiry</TableHead>
                      <TableHead className="min-w-[170px] whitespace-nowrap">Unit</TableHead>
                      <TableHead className="w-[200px] min-w-[200px] whitespace-nowrap">MRP</TableHead>
                      <TableHead className="w-[170px] min-w-[170px] whitespace-nowrap align-top">
                        <div className="space-y-2">
                          <span>Disc. (%)</span>
                          <Input
                            type="text"
                            inputMode="decimal"
                            value={defaultDiscountPercent}
                            onChange={(event) => handleUpdateAllDraftDiscountPercent(event.target.value)}
                            placeholder="All"
                            disabled={draftItems.length === 0}
                            className="h-8 min-w-[120px] bg-background"
                          />
                        </div>
                      </TableHead>
                      <TableHead className="text-right min-w-[140px] whitespace-nowrap">Disc. Amt.</TableHead>
                      <TableHead className="text-right min-w-[140px] whitespace-nowrap">Net Amt</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {draftItems.map((item, index) => {
                      const selectedBatchForItem = getSelectedBatchForItem(item);
                      const canUseLooseUnit = canSelectLooseUnit(item);

                      return (
                        <TableRow key={item.localId}>
                          <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                          <TableCell>{item.rackLocation || 'N/A'}</TableCell>
                          <TableCell>
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <p className="font-medium text-foreground">{item.medicineName}</p>
                                <p className="text-xs text-muted-foreground">{item.composition || 'Composition unavailable'}</p>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0 self-center text-destructive"
                                onClick={() => handleRemoveDraftItem(item.localId)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            {item.batches.length > 1 ? (
                              <Select value={item.batchId} onValueChange={(value) => handleUpdateDraftBatch(item.localId, value)}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select batch" />
                                </SelectTrigger>
                                <SelectContent>
                                  {item.batches.map((batch) => (
                                    <SelectItem key={batch.batchId} value={batch.batchId}>
                                      {batch.batchNumber} ({batch.availableSaleUnits} units)
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <div className="rounded-md border border-border/60 px-3 py-2 text-sm font-medium text-foreground">
                                {selectedBatchForItem?.batchNumber || 'N/A'}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{formatDate(selectedBatchForItem?.expiryDate)}</TableCell>
                          <TableCell>
                            <Select value={item.unitMode} onValueChange={(value: 'sale' | 'loose') => handleUpdateDraftUnitMode(item.localId, value)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="sale">{item.saleUnit}</SelectItem>
                                {canUseLooseUnit ? (
                                  <SelectItem value="loose">{item.looseUnit}</SelectItem>
                                ) : null}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="min-w-[200px]">
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={item.mrp}
                              readOnly
                              className="min-w-[160px] bg-muted/20"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={item.discountPercent}
                              onChange={(event) => handleUpdateDraftDiscountPercent(item.localId, event.target.value)}
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(getDraftItemDiscountAmount(item))}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatCurrency(getDraftItemNetAmount(item))}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-muted/20 p-4">
                <p className="text-sm text-muted-foreground">Cart lines</p>
                <p className="text-2xl font-semibold text-foreground">{draftItems.length}</p>
              </div>
              <div className="rounded-lg bg-muted/20 p-4">
                <p className="text-sm text-muted-foreground">Linked patient</p>
                <p className="text-2xl font-semibold text-foreground">{linkedPatient ? 1 : 0}</p>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-border/60 p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-medium text-foreground">-{formatCurrency(discountAmount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                <span className="font-medium text-foreground">Estimated total</span>
                <span className="text-xl font-semibold text-foreground">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <div className="rounded-lg border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
              Final GST and allocation details are calculated by the backend after the cart is {isEditMode ? 'updated' : 'created'}.
            </div>

            <Button type="button" className="w-full gap-2" onClick={handleCreateCart} disabled={creatingCart}>
              {creatingCart ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
              {isEditMode ? 'Update Cart Order' : 'Create Cart Order'}
            </Button>
          </CardContent>
        </Card>
      </div>
        </>
      )}

      <Dialog open={isPatientDialogOpen} onOpenChange={setIsPatientDialogOpen}>
        <DialogContent className="sm:max-w-[760px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Edit Patient Details</DialogTitle>
            <DialogDescription>
              Search an existing patient to prefill the form, or update the patient fields manually.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            <div className="grid gap-2">
              <Label htmlFor="patient-lookup">Search patient</Label>
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="patient-lookup"
                    value={patientLookupQuery}
                    onChange={(event) => setPatientLookupQuery(event.target.value)}
                    placeholder="Search by patient name or registration ID"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="pl-9"
                  />
                  {searchingPatients ? (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  ) : null}
                </div>

                {patientLookupQuery.trim().length >= 2 && patientResults.length > 0 ? (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-lg border border-border/60 bg-background shadow-lg">
                    <div className="max-h-[252px] overflow-y-auto overscroll-contain">
                      <div className="divide-y divide-border/50">
                        {patientResults.map((patient, index) => {
                          const patientLabel = buildPatientName(patient) || String(patient.registrationId || 'Unnamed patient');

                          return (
                            <button
                              key={`${patient.customerId || patient._id || patient.registrationId || index}`}
                              type="button"
                              className="flex w-full flex-col items-start gap-1 px-4 py-3 text-left hover:bg-muted/40"
                              onClick={() => handlePatientSelect(patient)}
                            >
                              <div className="flex w-full items-center justify-between gap-3">
                                <span className="font-medium text-foreground">{patientLabel}</span>
                                {patient.type === 'WALK_IN' ? (
                                  <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 py-0.5 px-1.5 leading-none">WALK-IN</Badge>
                                ) : patient.type === 'REGISTERED' || patient.registrationId ? (
                                  <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 py-0.5 px-1.5 leading-none">REGISTERED</Badge>
                                ) : null}
                              </div>
                              <div className="flex w-full items-center justify-between gap-3">
                                <span className="text-xs text-muted-foreground">{patient.phone || patient.phoneNumber || 'No phone number on record'}</span>
                                {patient.registrationId && <span className="text-[10px] text-slate-400 font-mono">#{patient.registrationId}</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {patientLookupQuery.trim().length >= 2 && !searchingPatients && patientResults.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 bg-muted/20 px-4 py-6 text-sm text-muted-foreground">
                  No patient matches found. Continue with manual entry.
                </div>
              ) : null}
            </div>

            {linkedPatient ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
                <Badge variant="secondary">Linked patient</Badge>
                <span className="font-medium text-foreground">{buildPatientName(linkedPatient) || 'Existing patient selected'}</span>
                {linkedPatient.registrationId ? (
                  <Badge variant="outline">Reg #{linkedPatient.registrationId}</Badge>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="patient-name">Patient name</Label>
                <Input
                  id="patient-name"
                  value={patientName}
                  onChange={(event) => setPatientName(event.target.value)}
                  placeholder="Enter patient name"
                />
              </div>
              <div className="grid gap-2 relative">
                <Label htmlFor="patient-phone">Patient phone</Label>
                <div className="relative">
                  <Input
                    id="patient-phone"
                    value={patientPhone}
                    onChange={(event) => setPatientPhone(event.target.value)}
                    placeholder="Enter patient phone number"
                  />
                  {searchingWalkin && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>
                {walkinResults.length > 0 && !linkedPatient && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-lg border border-border/60 bg-background shadow-lg">
                    <div className="max-h-[252px] overflow-y-auto overscroll-contain">
                      <div className="divide-y divide-border/50">
                        {walkinResults.map((patient, index) => {
                          const patientLabel = buildPatientName(patient) || String(patient.registrationId || 'Unnamed patient');

                          return (
                            <button
                              key={`${patient.customerId || patient._id || patient.registrationId || index}`}
                              type="button"
                              className="flex w-full flex-col items-start gap-1 px-4 py-3 text-left hover:bg-muted/40"
                              onClick={() => handlePatientSelect(patient)}
                            >
                              <div className="flex w-full items-center justify-between gap-3">
                                <span className="font-medium text-foreground">{patientLabel}</span>
                                {patient.type === 'WALK_IN' ? (
                                  <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 py-0.5 px-1.5 leading-none">WALK-IN</Badge>
                                ) : patient.type === 'REGISTERED' || patient.registrationId ? (
                                  <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 py-0.5 px-1.5 leading-none">REGISTERED</Badge>
                                ) : null}
                              </div>
                              <div className="flex w-full items-center justify-between gap-3">
                                <span className="text-xs text-muted-foreground">{patient.phone || patient.phoneNumber || 'No phone number on record'}</span>
                                {patient.registrationId && <span className="text-[10px] text-slate-400 font-mono">#{patient.registrationId}</span>}
                              </div>
                            </button>
                          );
                        })}
                        <div className="sticky bottom-0 bg-background p-2 border-t border-border/50">
                          <Button variant="ghost" className="w-full h-8 text-xs text-muted-foreground" onClick={() => setWalkinResults([])}>
                            Clear Suggestions (Create New)
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="patient-address">Patient address</Label>
                <Textarea
                  id="patient-address"
                  value={patientAddress}
                  onChange={(event) => setPatientAddress(event.target.value)}
                  placeholder="Add address if it should be stored with the cart order"
                  rows={3}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="doctor-name">Doctor name</Label>
                <Input
                  id="doctor-name"
                  value={doctorName}
                  onChange={(event) => setDoctorName(event.target.value)}
                  placeholder="Self / Outside Doctor"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t bg-muted/20 px-6 py-4">
            {linkedPatient ? (
              <Button type="button" variant="outline" onClick={handleClearLinkedPatient}>
                Clear Linked Patient
              </Button>
            ) : null}
            <Button type="button" onClick={() => setIsPatientDialogOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateCartOrder;