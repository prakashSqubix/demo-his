import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, ArrowLeft, ShoppingCart, User, AlertCircle, CheckCircle2,
  Clock, Trash2, ArrowRight, Activity, ShieldCheck, ArrowRightLeft,
  Phone, FileText, CreditCard, RotateCcw, IndianRupee, LineChart, Printer
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog, DialogContent, DialogTitle, DialogHeader, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { pharmacyApi } from '@/api/modules/pharmacy';
import { patientApi } from '@/api/modules/patient';
import { PharmacySalesMedicine, PharmacySalesMedicineBatch } from '@/types/pharmacy';
import SalesReturnModal from './SalesReturnModal';
import CreditNoteModal from './CreditNoteModal';
import ReturnsHistoryModal from './ReturnsHistoryModal';
import CartOrdersModal from './CartOrdersModal';
import PharmacyBillingModal from './PharmacyBillingModal';
import { useTenantContext } from '@/contexts/TenantContext';
import { getFile } from '@/lib/getFile';

// --- FEFO UTILITIES ---
const getDaysToExpiry = (expiryDate?: string | null) => {
  if (!expiryDate) return Infinity;
  const exp = new Date(expiryDate);
  const now = new Date();
  const diffTime = exp.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getExpiryStatus = (days: number) => {
  if (days <= 90) return 'CRITICAL';
  if (days <= 180) return 'MODERATE';
  return 'HEALTHY';
};

const getExpiryVisuals = (status: string) => {
  switch (status) {
    case 'CRITICAL':
      return { bg: 'bg-red-50', border: 'border-red-400', text: 'text-red-700', icon: AlertCircle, label: 'Critical Expiry', borderLeft: 'border-l-red-500' };
    case 'MODERATE':
      return { bg: 'bg-amber-50', border: 'border-amber-400', text: 'text-amber-700', icon: Clock, label: 'Moderate Shelf Life', borderLeft: 'border-l-amber-500' };
    default:
      return { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700', icon: CheckCircle2, label: 'Healthy Shelf Life', borderLeft: 'border-l-emerald-500' };
  }
};

const sortBatchesFEFO = (batches: PharmacySalesMedicineBatch[]) => {
  return [...batches].sort((a, b) => {
    const daysA = getDaysToExpiry(a.expiryDate);
    const daysB = getDaysToExpiry(b.expiryDate);
    if (daysA !== daysB) return daysA - daysB;
    return (b.availableSaleUnits || 0) - (a.availableSaleUnits || 0);
  });
};

const processMedicinesFEFO = (meds: PharmacySalesMedicine[]) => {
  return meds.map(med => ({
    ...med,
    batches: med.batches ? sortBatchesFEFO(med.batches) : []
  })).sort((a, b) => {
    const aTop = a.batches && a.batches.length > 0 ? getDaysToExpiry(a.batches[0].expiryDate) : Infinity;
    const bTop = b.batches && b.batches.length > 0 ? getDaysToExpiry(b.batches[0].expiryDate) : Infinity;
    return aTop - bTop;
  });
};
// -----------------------

const DispensingQueue = () => {
  const navigate = useNavigate();
  const { context } = useTenantContext();
  // Mobile/Tablet Tab State
  const [activeTab, setActiveTab] = useState<'search' | 'alternatives' | 'cart'>('search');

  // Patient State
  const [patientLookupQuery, setPatientLookupQuery] = useState('');
  const [patientResults, setPatientResults] = useState<any[]>([]);
  const [searchingPatients, setSearchingPatients] = useState(false);
  const [walkinCustomerId, setWalkinCustomerId] = useState<string | null>(null);
  const [searchingWalkin, setSearchingWalkin] = useState(false);
  const [walkinResults, setWalkinResults] = useState<any[]>([]);
  const [linkedPatient, setLinkedPatient] = useState<any | null>(null);
  const [isPatientDialogOpen, setIsPatientDialogOpen] = useState(false);

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAddress, setPatientAddress] = useState('');
  const [doctorName, setDoctorName] = useState('');

  // Medicine Search State
  const [medQuery, setMedQuery] = useState('');
  const [medResults, setMedResults] = useState<PharmacySalesMedicine[]>([]);
  const [searchingMeds, setSearchingMeds] = useState(false);
  const [selectedMed, setSelectedMed] = useState<PharmacySalesMedicine | null>(null);

  // Alternatives State
  const [alternatives, setAlternatives] = useState<PharmacySalesMedicine[]>([]);
  const [searchingAlts, setSearchingAlts] = useState(false);

  // Sales History Modal State
  const [isSalesHistoryModalOpen, setIsSalesHistoryModalOpen] = useState(false);

  // Cart Orders Modal State
  const [isCartOrdersModalOpen, setIsCartOrdersModalOpen] = useState(false);

  // Billing Modal State
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
  const [draftBill, setDraftBill] = useState<any>(null);
  const [salesHistoryModalTitle, setSalesHistoryModalTitle] = useState('Sales History');
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [isLoadingSalesHistory, setIsLoadingSalesHistory] = useState(false);
  const [salesSearchQuery, setSalesSearchQuery] = useState('');

  // Credit Notes History State

  // Global Returns History Modal State
  const [isReturnsHistoryModalOpen, setIsReturnsHistoryModalOpen] = useState(false);

  // Inline Sales Return Modal State
  const [isSalesReturnModalOpen, setIsSalesReturnModalOpen] = useState(false);
  const [salesReturnPrefill, setSalesReturnPrefill] = useState<{ invoiceId?: string; invoiceNumber?: string }>({});

  // Inline Credit Note Modal State
  const [isCreditNoteModalOpen, setIsCreditNoteModalOpen] = useState(false);
  const [cnModalPrefillSearch, setCnModalPrefillSearch] = useState('');


  // Walk-in Customer Search (Debounced)
  useEffect(() => {
    const trimmed = patientPhone.trim().replace(/\D/g, '');
    if (trimmed.length < 10) {
      setWalkinResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingWalkin(true);
      try {
        const response: any = await pharmacyApi.searchCustomers(trimmed);
        const results = response.data || response || [];
        // Only show walk-in matching profiles to avoid linking hospital patients here
        setWalkinResults(results.filter((c: any) => c.type === 'WALK_IN'));
      } catch (err) {
        console.error("Walkin search error:", err);
      } finally {
        setSearchingWalkin(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [patientPhone]);

  // Patient Profile Modal State
  const [isPatientProfileModalOpen, setIsPatientProfileModalOpen] = useState(false);
  const [patientProfileTab, setPatientProfileTab] = useState<'overview' | 'transactions' | 'returns' | 'credits' | 'sales'>('overview');
  const [patientSummary, setPatientSummary] = useState<any>(null);
  const [patientTimeline, setPatientTimeline] = useState<any[]>([]);
  const [patientSales, setPatientSales] = useState<any[]>([]);
  const [patientReturns, setPatientReturns] = useState<any[]>([]);
  const [patientCreditNotes, setPatientCreditNotes] = useState<any[]>([]);
  const [isLoadingPatientData, setIsLoadingPatientData] = useState(false);

  useEffect(() => {
    if (!isSalesHistoryModalOpen) return;
    const fetchHistory = async () => {
      setIsLoadingSalesHistory(true);
      try {
        const queryParams = { page: 1, limit: 50, query: salesSearchQuery || undefined };
        const response: any = await pharmacyApi.getPharmacySales(queryParams);
        setSalesHistory(response.data || response || []);
      } catch (err) {
        console.error("Failed to fetch sales history", err);
        setSalesHistory([]);
      } finally {
        setIsLoadingSalesHistory(false);
      }
    };
    const timer = setTimeout(() => fetchHistory(), 300);
    return () => clearTimeout(timer);
  }, [isSalesHistoryModalOpen, salesSearchQuery]);

  useEffect(() => {
    if (!isPatientProfileModalOpen) return;
    const fetchData = async () => {
      setIsLoadingPatientData(true);
      try {
        const patientIdOrPhone = linkedPatient?.phone || linkedPatient?.phoneNumber || patientPhone;
        const pName = linkedPatient?.firstName ? [linkedPatient.firstName, linkedPatient.middleName, linkedPatient.lastName].filter(Boolean).join(' ') : patientName;
        if (!patientIdOrPhone && !pName) {
          setIsLoadingPatientData(false);
          return;
        }

        if (patientProfileTab === 'overview') {
          const summary = await pharmacyApi.getCustomerSummary(patientIdOrPhone);
          setPatientSummary(summary);
        } else if (patientProfileTab === 'transactions') {
          const timeline = await pharmacyApi.getCustomerTimeline(patientIdOrPhone);
          setPatientTimeline(timeline);
        } else if (patientProfileTab === 'returns') {
          const returnsResp: any = await pharmacyApi.getPharmacyReturns({ page: 1, limit: 50, patientPhone: patientIdOrPhone || undefined, patientName: pName || undefined });
          setPatientReturns(returnsResp.data || returnsResp || []);
        } else if (patientProfileTab === 'credits') {
          const creditsResp: any = await pharmacyApi.getCreditNoteList({ page: 1, limit: 50, patientPhone: patientIdOrPhone || undefined, patientName: pName || undefined });
          setPatientCreditNotes(creditsResp.data?.creditNotes || creditsResp.data || []);
        } else if (patientProfileTab === 'sales') {
          const salesResp: any = await pharmacyApi.getPharmacySales({ page: 1, limit: 50, patientPhone: patientIdOrPhone || undefined, patientName: pName || undefined });
          setPatientSales(salesResp.data || salesResp || []);
        }
      } catch (error) {
        console.error("Error fetching patient profile data:", error);
      } finally {
        setIsLoadingPatientData(false);
      }
    };

    fetchData();
  }, [isPatientProfileModalOpen, patientProfileTab, linkedPatient, patientPhone]);


  // Cart State
  interface CartItem {
    medicineId: string;
    medicineName: string;
    genericComposition?: string;
    manufacturer?: string;
    rackLocation?: string;
    batchId: string;
    batchNumber: string;
    expiryDate: string;
    daysToExpiry: number;
    expiryStatus: string;
    expiryVisuals: any;
    qty: number;
    saleUnit: string;
    mrp: number;
    availableStock: number;
    gstPercent: number;
    discountPercent: number;
    discountAmount: number;
    netAmount: number;
    isFefoRecommended: boolean;
  }
  const [cart, setCart] = useState<CartItem[]>([]);
  const [creatingCart, setCreatingCart] = useState(false);

  const [globalDiscountPercent, setGlobalDiscountPercent] = useState<number | ''>('');

  // Debounced Patient Search
  useEffect(() => {
    const trimmed = patientLookupQuery.trim();
    if (trimmed.length < 2) {
      setPatientResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPatients(true);
      try {
        const response: any = await patientApi.getAllPatients({ prefix: trimmed, limit: 10 });
        const rows = response?.data?.data || response?.data?.rows || response?.rows || [];
        setPatientResults(rows);
      } catch (err) {
        console.error('Failed to search patients', err);
        setPatientResults([]);
      } finally {
        setSearchingPatients(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [patientLookupQuery]);

  // Debounced Medicine Search
  useEffect(() => {
    const trimmed = medQuery.trim();
    if (trimmed.length < 2) {
      setMedResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingMeds(true);
      try {
        const response = await pharmacyApi.searchSalesMedicines(trimmed);
        setMedResults(processMedicinesFEFO(response.data || []));
      } catch (err) {
        console.error('Failed to search medicines', err);
        setMedResults([]);
      } finally {
        setSearchingMeds(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [medQuery]);

  // Fetch Alternatives when Medicine Selected
  useEffect(() => {
    if (!selectedMed) {
      setAlternatives([]);
      return;
    }
    const fetchAlts = async () => {
      setSearchingAlts(true);
      try {
        const response = await pharmacyApi.getSalesMedicineAlternatives(selectedMed.medicineId);
        const filtered = (response.data || []).filter(m => m.medicineId !== selectedMed.medicineId);
        setAlternatives(processMedicinesFEFO(filtered));
        // Switch to alternatives tab on mobile when a med is selected
        if (window.innerWidth < 768) {
          setActiveTab('alternatives');
        }
      } catch (err) {
        console.error('Failed to fetch alternatives', err);
        setAlternatives([]);
      } finally {
        setSearchingAlts(false);
      }
    };
    void fetchAlts();
  }, [selectedMed]);

  const handlePatientSelect = (p: any) => {
    setLinkedPatient(p);
    setPatientName([p.firstName, p.middleName, p.lastName].filter(Boolean).join(' '));
    setPatientPhone(p.phone || '');
    setPatientAddress(p.address || '');
    if (p.primaryDoctor) setDoctorName(p.primaryDoctor);
    setPatientLookupQuery('');
    setPatientResults([]);
  };

  const addToCart = (med: PharmacySalesMedicine, batch?: PharmacySalesMedicineBatch, isFefoRecommended: boolean = false) => {
    const activeBatch = batch || (med.batches && med.batches.length > 0 ? med.batches[0] : null);

    if (!activeBatch) {
      toast.error('No batch available for this medicine');
      return;
    }

    if (med.batches && med.batches.length > 0 && !isFefoRecommended) {
      const fefoBatch = med.batches[0];
      if (activeBatch.batchId !== fefoBatch.batchId) {
        const selectedDays = getDaysToExpiry(activeBatch.expiryDate);
        const fefoDays = getDaysToExpiry(fefoBatch.expiryDate);
        if (selectedDays > fefoDays) {
          toast.warning('Older batch available. Consider dispensing the FEFO batch first.');
        }
      } else {
        isFefoRecommended = true;
      }
    } else {
      isFefoRecommended = true;
    }

    const existing = cart.find(item => item.medicineId === med.medicineId && item.batchId === activeBatch.batchId);

    if (existing) {
      if (existing.qty + 1 > (activeBatch.availableSaleUnits || 0)) {
        toast.error('Cannot exceed available stock');
        return;
      }
      setCart(cart.map(item => {
        if (item.medicineId === med.medicineId && item.batchId === activeBatch.batchId) {
          const newQty = item.qty + 1;
          const gross = item.mrp * newQty;
          const discountAmount = parseFloat(((gross * item.discountPercent) / 100).toFixed(2));
          return {
            ...item,
            qty: newQty,
            discountAmount,
            netAmount: parseFloat((gross - discountAmount).toFixed(2)),
          };
        }
        return item;
      }));
    } else {
      const days = getDaysToExpiry(activeBatch.expiryDate);
      const status = getExpiryStatus(days);
      const visuals = getExpiryVisuals(status);

      setCart([...cart, {
        medicineId: med.medicineId,
        medicineName: med.medicineName,
        genericComposition: med.genericName || med.composition || '',
        manufacturer: med.manufacturer || '',
        rackLocation: med.rackLocation || '',
        batchId: activeBatch.batchId,
        batchNumber: activeBatch.batchId,
        expiryDate: activeBatch.expiryDate,
        daysToExpiry: days,
        expiryStatus: status,
        expiryVisuals: visuals,
        qty: 1,
        saleUnit: med.saleUnit || 'UNIT',
        mrp: activeBatch.mrp || 0,
        availableStock: activeBatch.availableSaleUnits || 0,
        gstPercent: (med as any).taxPercentage || (med as any).gst || 0,
        discountPercent: Number(globalDiscountPercent) || 0,
        discountAmount: (activeBatch.mrp || 0) * (Number(globalDiscountPercent) || 0) / 100,
        netAmount: (activeBatch.mrp || 0) - ((activeBatch.mrp || 0) * (Number(globalDiscountPercent) || 0) / 100),
        isFefoRecommended
      }]);
    }
    toast.success('Added to cart');
  };

  const updateQty = (idx: number, delta: number) => {
    const newCart = [...cart];
    const item = newCart[idx];
    const nextQty = Math.max(1, item.qty + delta);

    if (nextQty > item.availableStock) {
      toast.error('Cannot exceed available stock');
      return;
    }
    item.qty = nextQty;
    const gross = item.mrp * item.qty;
    item.discountAmount = parseFloat(((gross * item.discountPercent) / 100).toFixed(2));
    item.netAmount = parseFloat((gross - item.discountAmount).toFixed(2));
    setCart(newCart);
  };

  const updateQtyDirect = (idx: number, qty: number) => {
    const newCart = [...cart];
    const item = newCart[idx];
    const nextQty = Math.max(1, qty);

    if (nextQty > item.availableStock) {
      toast.error('Cannot exceed available stock');
      return;
    }
    item.qty = nextQty;
    const gross = item.mrp * item.qty;
    item.discountAmount = parseFloat(((gross * item.discountPercent) / 100).toFixed(2));
    item.netAmount = parseFloat((gross - item.discountAmount).toFixed(2));
    setCart(newCart);
  };

  const handleApplyGlobalDiscount = () => {
    const pct = Number(globalDiscountPercent);
    if (isNaN(pct) || pct < 0 || pct > 100) return toast.error('Invalid discount percent');
    setCart(cart.map(item => {
      const gross = item.mrp * item.qty;
      const dAmt = (gross * pct) / 100;
      return {
        ...item,
        discountPercent: pct,
        discountAmount: parseFloat(dAmt.toFixed(2)),
        netAmount: parseFloat((gross - dAmt).toFixed(2))
      };
    }));
    toast.success(`Global discount of ${pct}% applied`);
  };

  const handleResetGlobalDiscount = () => {
    setGlobalDiscountPercent('');
    setCart(cart.map(item => {
      const gross = item.mrp * item.qty;
      return {
        ...item,
        discountPercent: 0,
        discountAmount: 0,
        netAmount: gross
      };
    }));
    toast.success('Global discount reset');
  };

  const handleUpdateItemDiscount = (idx: number, field: 'percent' | 'amount', val: number) => {
    const newCart = [...cart];
    const item = newCart[idx];
    const gross = item.mrp * item.qty;

    if (field === 'percent') {
      const p = Math.min(100, Math.max(0, val));
      const a = (gross * p) / 100;
      item.discountPercent = p;
      item.discountAmount = parseFloat(a.toFixed(2));
    } else {
      const a = Math.min(gross, Math.max(0, val));
      const p = gross > 0 ? (a / gross) * 100 : 0;
      item.discountAmount = a;
      item.discountPercent = parseFloat(p.toFixed(2));
    }
    item.netAmount = parseFloat((gross - item.discountAmount).toFixed(2));
    setCart(newCart);
  };

  const updateItemUnit = (idx: number, unit: string) => {
    const newCart = [...cart];
    newCart[idx].saleUnit = unit;
    setCart(newCart);
  };

  const removeFromCart = (idx: number) => {
    setCart(cart.filter((_, i) => i !== idx));
  };

  const handleClearCart = () => {
    setCart([]);
    setPatientName('');
    setPatientPhone('');
    setPatientAddress('');
    setDoctorName('');
    setLinkedPatient(null);
    setWalkinCustomerId(null);
    setGlobalDiscountPercent('');
    setPatientLookupQuery('');
    setMedQuery('');
    setSelectedMed(null);
  };

  const handleSaveCart = async () => {
    if (cart.length === 0) return;
    const finalName = linkedPatient ? [linkedPatient.firstName, linkedPatient.middleName, linkedPatient.lastName].filter(Boolean).join(' ') : patientName.trim();
    if (!finalName) {
      toast.error('Patient name is required');
      setIsPatientDialogOpen(true);
      return;
    }

    setCreatingCart(true);
    try {
      const payload = {
        patientName: finalName,
        patientPhone: patientPhone || '0000000000',
        patientAddress: patientAddress,
        customerId: walkinCustomerId || linkedPatient?._id || undefined,
        doctorName: doctorName || 'Self / Outside Doctor',
        registrationId: linkedPatient?.registrationId,
        items: cart.map(c => ({
          medicineId: c.medicineId,
          medicineName: c.medicineName,
          batchId: c.batchId,
          quantity: c.qty,
          saleUnit: c.saleUnit,
          mrp: c.mrp,
          discountPercent: c.discountPercent,
          discountAmt: c.discountAmount,
          netAmount: c.netAmount
        }))
      };

      await pharmacyApi.createCartOrder(payload);
      toast.success('Cart saved successfully!');
      handleClearCart();
    } catch (err: any) {
      console.error('Create cart error', err);
      toast.error(err.response?.data?.message || 'Failed to save cart');
    } finally {
      setCreatingCart(false);
    }
  };

  const handleProceedToBill = async () => {
    if (cart.length === 0) return;
    const finalName = linkedPatient ? [linkedPatient.firstName, linkedPatient.middleName, linkedPatient.lastName].filter(Boolean).join(' ') : patientName.trim();
    if (!finalName) {
      toast.error('Patient name is required');
      setIsPatientDialogOpen(true);
      return;
    }

    setCreatingCart(true);
    try {
      const payload = {
        patientName: finalName,
        patientPhone: patientPhone || '0000000000',
        patientAddress: patientAddress,
        customerId: walkinCustomerId || linkedPatient?._id || undefined,
        doctorName: doctorName || 'Self / Outside Doctor',
        registrationId: linkedPatient?.registrationId,
        items: cart.map(c => ({
          medicineId: c.medicineId,
          medicineName: c.medicineName,
          batchId: c.batchId,
          quantity: c.qty,
          saleUnit: c.saleUnit,
          mrp: c.mrp,
          discountPercent: c.discountPercent,
          discountAmt: c.discountAmount,
          netAmount: c.netAmount
        }))
      };

      const res = await pharmacyApi.createCartOrder(payload);
      toast.success('Cart created, converting to bill...');

      const draft = await pharmacyApi.importCartToBilling(res.cartId);
      setDraftBill(draft);
      setIsBillingModalOpen(true);
    } catch (err: any) {
      console.error('Create cart/bill error', err);
      toast.error(err.response?.data?.message || 'Failed to process billing');
    } finally {
      setCreatingCart(false);
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  };

  const handlePrintInvoice = async (sale: any) => {
    const tenant = context?.tenant;
    let logoDataUrl = '';

    if (tenant?.tenantImage) {
      try {
        const res = await getFile({ key: tenant.tenantImage });
        logoDataUrl = res.dataUrl;
      } catch (err) {
        console.error('Failed to load logo for invoice', err);
      }
    }

    const invoiceDate = new Date(sale.invoiceDate || sale.createdAt || new Date());
    const dateStr = invoiceDate.toLocaleDateString('en-GB');
    const timeStr = invoiceDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

    const facilityName = tenant?.name || '';
    const facilityAddress = tenant?.address?.addressLine
      ? `${tenant.address.addressLine}, ${tenant.address.city || ''}, ${tenant.address.state || ''} - ${tenant.address.pinCode || ''}`
      : '';
    const facilityPhone = tenant?.phone || (tenant as any)?.contactNumber || '';
    const facilityEmail = tenant?.email || '';
    const gstin = tenant?.properties?.gstin || '';
    const dlNo = tenant?.properties?.dlNo || '';

    const logoHtml = logoDataUrl
      ? `<img src="${logoDataUrl}" style="max-height: 80px; max-width: 100%; object-fit: contain;" alt="Logo" />`
      : `<div class="mp-logo">M<span>P</span></div>`;

    const itemsHTML = (sale.items || []).map((item: any, index: number) => {
      const amount = (item.netAmount || (item.quantity * item.mrp) || 0).toFixed(2);
      const mrp = (item.mrp || 0).toFixed(2);
      const qty = item.qty || item.quantity || 1;
      const cgst = (item.cgst || 0).toFixed(2);
      const sgst = (item.sgst || 0).toFixed(2);
      return `
        <tr>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: center;">${index + 1}.</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px;">${item.medicineName || ''}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px;">${item.saleUnit || '1S'}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px;">${item.batchId || item.batchNumber || ''}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px;">${item.hsn || ''}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px;">${item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-GB') : ''}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: center;">${qty}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: right;">${mrp}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: right;">${sgst}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: right;">${cgst}</td>
          <td style="border: 1px solid #000; border-top: none; padding: 4px; text-align: right;">${amount}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <html>
        <head>
          <title>Invoice - ${sale.invoiceNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 12px; margin: 0; padding: 20px; }
            .invoice-box { border: 2px solid #000; max-width: 800px; margin: auto; }
            .header-table { width: 100%; border-collapse: collapse; }
            .header-table td { border-bottom: 2px solid #000; padding: 10px; }
            .shop-info h1 { margin: 0; color: #000080; font-size: 20px; text-transform: uppercase; }
            .shop-info p { margin: 2px 0; color: #000080; font-size: 10px; }
            .patient-info { font-size: 12px; border-left: 2px solid #000; padding-left: 10px; }
            .patient-info strong { font-size: 14px; }
            .sub-header { display: flex; border-bottom: 2px solid #000; }
            .sub-header > div { padding: 10px; flex: 1; display: flex; align-items: center; }
            .sub-header .gst-text { border-right: 2px solid #000; justify-content: center; font-size: 20px; font-weight: bold; }
            .sub-header .inv-details { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
            .items-table { width: 100%; border-collapse: collapse; }
            .items-table th { border: 1px solid #000; padding: 4px; background-color: #E0FFFF; font-size: 10px; }
            .items-table td { border-left: 1px solid #000; border-right: 1px solid #000; padding: 4px; font-size: 11px; vertical-align: top; }
            .footer-section { display: flex; border-top: 2px solid #000; }
            .footer-left { width: 70%; border-right: 2px solid #000; padding: 10px; font-size: 11px; display: flex; flex-direction: column; justify-content: space-between; }
            .footer-right { width: 30%; padding: 0; display: flex; flex-direction: column; }
            .totals-row { display: flex; justify-content: space-between; padding: 5px 10px; font-size: 12px; font-weight: bold; }
            .grand-total { border-top: 2px solid #000; font-size: 16px; padding: 10px; }
            .terms h4 { margin: 5px 0 2px 0; text-decoration: underline; }
            .terms p { margin: 2px 0; }
            .mp-logo { font-size: 60px; font-weight: 900; font-style: italic; color: #000080; display: flex; justify-content: center; align-items: center; letter-spacing: -5px; }
            .mp-logo span { color: #FF4500; }
          </style>
        </head>
        <body>
          <div class="invoice-box">
            <table class="header-table">
              <tr>
                <td style="width: 50%; border-right: 2px solid #000;">
                  <div class="shop-info">
                    <h1>${facilityName}</h1>
                    <p>${facilityAddress}</p>
                    <p style="margin-top: 5px;">Phone : ${facilityPhone}</p>
                    <p>E-Mail : ${facilityEmail}</p>
                    <p style="margin-top: 5px;">GSTIN : ${gstin}</p>
                    <p>D.L.No. : ${dlNo}</p>
                  </div>
                </td>
                <td style="width: 15%; border-right: 2px solid #000; text-align: center; vertical-align: middle;">
                  ${logoHtml}
                </td>
                <td style="width: 35%; vertical-align: top; border-left: none;">
                  <div class="patient-info" style="border-left: none; padding-left: 0;">
                    <p><strong>Patient Name : ${sale.patientName || 'Walk-In Customer'}</strong></p>
                    <table style="font-size: 12px; width: 100%;">
                      <tr><td style="width: 80px;">Patient Address</td><td>: ${sale.patientAddress || ''}</td></tr>
                      <tr><td>Patient Mob.</td><td>: ${sale.patientPhone || ''}</td></tr>
                      <tr><td>Dr. Name</td><td>: ${sale.doctorName || 'Self / Outside Doctor'}</td></tr>
                    </table>
                  </div>
                </td>
              </tr>
            </table>
            
            <div class="sub-header">
              <div class="gst-text" style="width: 40%;">
                GST INVOICE
              </div>
              <div class="inv-details" style="width: 60%;">
                <span>Invoice No.: ${sale.invoiceNumber}</span>
                <span>Date: ${dateStr}</span>
                <span>TIME : ${timeStr}</span>
              </div>
            </div>

            <table class="items-table">
              <thead>
                <tr>
                  <th style="width: 30px;">SN</th>
                  <th style="text-align: left;">PRODUCT NAME</th>
                  <th>PACK</th>
                  <th>BATCH</th>
                  <th>HSN</th>
                  <th>EXP.</th>
                  <th>QTY</th>
                  <th style="text-align: right;">MRP</th>
                  <th style="text-align: right;">SGST</th>
                  <th style="text-align: right;">CGST</th>
                  <th style="text-align: right;"></th>
                </tr>
              </thead>
              <tbody style="min-height: 200px;">
                ${itemsHTML}
                <tr>
                  <td colspan="11" style="height: 150px; border-left: 1px solid #000; border-right: 1px solid #000; border-top: none; border-bottom: none;"></td>
                </tr>
              </tbody>
            </table>

            <div class="footer-section">
              <div class="footer-left">
                <div>
                  <p>GST 110*0%=0SGST, ** GET WELL SOON **</p>
                  <div class="terms">
                    <h4>Terms &amp; Conditions</h4>
                    <p>Goods once sold will not be taken back or exchanged.</p>
                    <p>Bills not paid due date will attract 24% interest.</p>
                    <p>All disputes subject to Jurisdiction only.</p>
                    <p>Prescribed Sales Tax declaration will be given.</p>
                  </div>
                  <p style="margin-top: 10px; font-weight: bold;">Remark :Please share screen shot after payment &amp; same day payment</p>
                </div>
                <div style="margin-top: 20px; display: flex; justify-content: space-between; align-items: flex-end;">
                  <span>Rs. ${(sale.grandTotal || 0).toFixed(2)} Only</span>
                  <div style="text-align: right;">
                    <span style="display: block; margin-bottom: 20px;">For ${facilityName}</span>
                    <span>Authorised Signatory</span>
                  </div>
                </div>
              </div>
              <div class="footer-right">
                <div class="totals-row">
                  <span>SUB TOTAL</span>
                  <span>${(sale.subtotal || sale.subTotal || sale.grandTotal || 0).toFixed(2)}</span>
                </div>
                <div class="totals-row" style="border-bottom: 2px solid #000; padding-bottom: 10px;">
                  <span>DISCOUNT</span>
                  <span>${(sale.discount || sale.discountAmount || 0).toFixed(2)}</span>
                </div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; border-bottom: 2px solid #000; padding: 10px;">
                  <div style="border: 1px solid #ccc; width: 80px; height: 80px; display: flex; align-items: center; justify-content: center; font-size: 10px; text-align: center; font-weight: bold;">PAYTM QR CODE</div>
                </div>
                <div class="totals-row grand-total">
                  <span>GRAND TOTAL</span>
                  <span>${(sale.grandTotal || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

          </div>
        </body>
      </html>
    `;

    // Use a hidden iframe to print without opening a new tab
    const existingFrame = document.getElementById('invoice-print-frame');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'invoice-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.top = '-10000px';
    iframe.style.left = '-10000px';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) return;

    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      // Clean up after print dialog closes
      setTimeout(() => iframe.remove(), 1000);
    }, 300);
  };

  return (
    <div className="h-screen flex flex-col bg-[#F3F4F6] font-sans">

      {/* 1. WORKSPACE HEADER */}
      <header className="bg-white border-b border-slate-200 px-3 md:px-4 h-14 flex-shrink-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2 md:gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacy')} className="text-slate-500 hover:bg-slate-100 h-8 w-8 rounded shrink-0">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-emerald-600 rounded flex items-center justify-center text-white shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" /><path d="m8.5 8.5 7 7" /></svg>
            </div>
            <h1 className="text-sm md:text-lg font-bold text-slate-800 truncate max-w-[150px] md:max-w-none">Pharmacy Dispensing Workspace</h1>
          </div>
        </div>

        <div className="flex items-center">
          <Badge className="bg-emerald-50 hover:bg-emerald-50 text-emerald-600 border-emerald-200 gap-1 px-2 md:px-3 py-1 font-semibold rounded-full shadow-sm text-[10px] md:text-xs">
            <Activity size={12} className="text-emerald-500 hidden md:block" /> FEFO <span className="hidden md:inline">Mode Active</span>
          </Badge>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      {/* 
        Responsive Layout:
        - Mobile (< md): Single column, tab-based visibility. padding bottom for sticky nav.
        - Medium (md, lg): Flex Col. Top Row (Search+Alts) 50%, Cart 50%.
        - Desktop (xl+): Flex Row. 3 Columns side-by-side.
      */}
      <div className="flex-1 overflow-y-auto xl:overflow-hidden w-full max-w-[1920px] mx-auto p-2 md:p-4 pb-[80px] xl:pb-4 flex flex-col xl:flex-row gap-4">

        {/* TOP ROW on Medium / LEFT COLUMNS on Desktop */}
        <div className={`w-full xl:w-[60%] flex flex-col md:flex-row gap-4 flex-shrink-0 min-h-[500px] xl:min-h-0 xl:h-full ${activeTab === 'cart' ? 'hidden md:flex' : 'flex'}`}>

          {/* COLUMN 1: Search */}
          <div className={`w-full md:w-1/2 xl:w-1/2 h-full flex flex-col gap-4 ${activeTab === 'search' ? 'flex' : 'hidden md:flex'}`}>
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col flex-shrink-0">
              <div className="p-3 border-b border-slate-100 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <Input
                  placeholder="Search medicine..."
                  value={medQuery}
                  onChange={(e) => setMedQuery(e.target.value)}
                  className="pl-9 h-10 border-slate-200 bg-slate-50 focus-visible:ring-emerald-500"
                />
                {searchingMeds && <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-slate-400">...</span>}
              </div>
              <div className="flex px-3 py-2 gap-2 overflow-x-auto whitespace-nowrap hide-scrollbar">
                <Badge className="bg-slate-800 hover:bg-slate-700 text-white rounded cursor-pointer font-medium px-3 py-1">All Inventory</Badge>
                <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 rounded cursor-pointer font-medium px-3 py-1 hover:bg-slate-50">Fast Movers</Badge>
                <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 rounded cursor-pointer font-medium px-3 py-1 hover:bg-slate-50">Low Stock</Badge>
                <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 rounded cursor-pointer font-medium px-3 py-1 hover:bg-slate-50 whitespace-nowrap flex-shrink-0">Expiring Soon</Badge>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-sm flex-1 flex flex-col min-h-0">
              <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 flex-shrink-0">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Search Results</span>
                <span className="text-xs text-slate-500">{medResults.length} Results</span>
              </div>
              <ScrollArea className="flex-1 p-2 md:p-3">
                {medResults.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400 mt-10">Use search above</div>
                ) : (
                  <div className="space-y-3">
                    {medResults.map((med) => (
                      <div
                        key={med.medicineId}
                        className={`border rounded-lg bg-white overflow-hidden transition-all ${selectedMed?.medicineId === med.medicineId ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200 hover:border-emerald-300'}`}
                        onClick={() => setSelectedMed(med)}
                      >
                        <div className="p-3 cursor-pointer">
                          <div className="flex justify-between items-start mb-2">
                            <div className="pr-2">
                              <h4 className="font-bold text-slate-900 text-[14px] md:text-[15px] leading-tight">{med.medicineName}</h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">{med.genericName || 'No Generic'} ({med.composition || ''})</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">{med.manufacturer || 'Unknown Ltd'}</p>
                            </div>
                            <Badge variant="outline" className="text-emerald-700 bg-emerald-50 border-emerald-200 px-2 flex-shrink-0 font-semibold text-[10px] md:text-xs">
                              {med.availableSaleUnits || 0} {med.saleUnit}s
                            </Badge>
                          </div>

                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-600 border-slate-200 px-2 py-0">Rack {med.rackLocation || 'A1'}</Badge>
                            <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-600 border-slate-200 px-2 py-0">GST {(med as any).taxPercentage || (med as any).gst || 0}%</Badge>
                            {med.batches && med.batches.length > 0 && (
                              <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 px-2 py-0 flex items-center gap-1"><ShieldCheck size={10} /> Fast Mover</Badge>
                            )}
                            {med.batches && med.batches.length > 0 && getDaysToExpiry(med.batches[0].expiryDate) < 180 && (
                              <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 px-2 py-0 flex items-center gap-1"><Clock size={10} /> Expiring Soon</Badge>
                            )}
                          </div>
                        </div>

                        {selectedMed?.medicineId === med.medicineId && med.batches && med.batches.length > 0 && (
                          <div className="border-t border-slate-100 bg-slate-50/50 p-2 md:p-3 space-y-2">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Available Batches (FEFO Sorted)</p>
                            {med.batches.map((batch, idx) => {
                              const days = getDaysToExpiry(batch.expiryDate);
                              const status = getExpiryStatus(days);
                              const visuals = getExpiryVisuals(status);
                              const isRecommended = idx === 0;

                              return (
                                <div key={batch.batchId} className={`relative flex flex-col sm:flex-row sm:items-center justify-between p-2 rounded bg-white border border-slate-200 ${visuals.borderLeft} border-l-4 shadow-sm gap-2 sm:gap-0`}>
                                  <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900 text-[12px] md:text-[13px]">{batch.batchId}</span>
                                      {isRecommended && <Badge className="bg-emerald-50 hover:bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] px-1.5 py-0 h-4 rounded-sm">Dispense First</Badge>}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${visuals.bg} ${visuals.text} ${visuals.border} flex items-center gap-1 w-fit`}>
                                        <visuals.icon size={10} /> {days === Infinity ? 'No Expiry' : `${days} days left`}
                                      </span>
                                      <span className="text-[10px] text-slate-500">Rack {med.rackLocation || 'A1'} • Stock {batch.availableSaleUnits} {med.saleUnit}s</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-0 border-slate-100 pt-2 sm:pt-0">
                                    <span className="font-bold text-slate-900 text-sm">₹{batch.mrp?.toFixed(2)}</span>
                                    <Button size="sm" onClick={(e) => { e.stopPropagation(); addToCart(med, batch, isRecommended); }} className="h-7 md:h-8 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm text-[11px] md:text-sm">Add</Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Mock Expiry & Stock Alerts - spanning Col 1 visually, actually just in Col 1 for simplicity of flow */}
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm flex-shrink-0 h-auto md:h-[100px] flex flex-col md:hidden xl:flex">
              <div className="px-3 md:px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                <span className="text-[10px] md:text-[11px] font-bold text-slate-800 uppercase tracking-wider">Expiry & Stock Alerts</span>
                <span className="text-[10px] md:text-[11px] text-emerald-600 font-bold cursor-pointer hover:underline">View All &gt;</span>
              </div>
              <div className="flex-1 flex flex-col md:flex-row items-start md:items-center justify-around p-3 md:p-2 gap-3 md:gap-0">
                <div className="flex gap-3 items-center">
                  <div className="h-8 w-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0"><Clock size={16} /></div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-900">12</span>
                    <span className="text-[9px] text-slate-500 max-w-full md:max-w-[80px] leading-tight">Batches expiring within 30 days</span>
                  </div>
                </div>
                <div className="hidden md:block w-px h-8 bg-slate-100"></div>
                <div className="flex gap-3 items-center">
                  <div className="h-8 w-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0"><AlertCircle size={16} /></div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-900">₹45,000</span>
                    <span className="text-[9px] text-slate-500 max-w-full md:max-w-[80px] leading-tight">Inventory at expiry risk</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* COLUMN 2: Patient & Alternatives */}
          <div className={`w-full md:w-1/2 xl:w-1/2 h-full flex flex-col gap-4 ${activeTab === 'alternatives' ? 'flex' : 'hidden md:flex'}`}>
            <Card className="hidden md:flex shadow-sm border-slate-200 bg-white relative overflow-hidden h-[80px] md:h-[100px] flex-shrink-0 rounded-lg cursor-pointer hover:shadow-md transition-shadow flex-col" onClick={() => setIsPatientDialogOpen(true)}>
              {/* Top Green Border */}
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>
              <CardContent className="p-0 h-full flex flex-col items-center justify-center text-center">
                {linkedPatient || patientName ? (
                  <div className="w-full px-4 text-left">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2 text-[14px] md:text-[15px] mb-1">
                      <User className="w-4 h-4 md:w-5 md:h-5 text-emerald-600 shrink-0" />
                      <span className="truncate">{[linkedPatient?.firstName, linkedPatient?.middleName, linkedPatient?.lastName].filter(Boolean).join(' ') || patientName}</span>
                    </h3>
                    <p className="text-[11px] md:text-xs text-slate-500 truncate">{linkedPatient?.registrationId || 'Walk-in'} • {patientPhone}</p>
                    <p className="text-[9px] md:text-[10px] text-emerald-600 font-semibold mt-1 md:mt-2">Click to edit details</p>
                  </div>
                ) : (
                  <>
                    <User className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 mb-1 md:mb-2" />
                    <h3 className="text-sm font-bold text-emerald-700">Select Patient</h3>
                    <p className="text-[10px] md:text-xs text-slate-400 mt-0.5">Link patient or enter details</p>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Mobile Only: Alternatives Header */}
            {selectedMed && (
              <div className="md:hidden bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2">
                <ArrowRightLeft className="text-emerald-600" size={16} />
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Alternatives For</h3>
                  <p className="text-sm font-bold text-emerald-700 truncate">{selectedMed.medicineName}</p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg border border-slate-200 shadow-sm flex-1 flex flex-col min-h-0">
              <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 flex-shrink-0">
                <div className="flex items-center gap-2 text-slate-800">
                  <ArrowRightLeft size={14} className="text-slate-500" />
                  <span className="text-[11px] md:text-xs font-bold uppercase tracking-wider">Alternative Suggestions</span>
                </div>
                <span className="text-[11px] md:text-xs text-slate-500">{alternatives.length} Alternatives</span>
              </div>
              <ScrollArea className="flex-1 p-2 md:p-3">
                {alternatives.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400 mt-10">Select a medicine to view alternatives</div>
                ) : (
                  <div className="space-y-3">
                    {alternatives.map((alt) => {
                      const topBatch = alt.batches && alt.batches.length > 0 ? alt.batches[0] : null;
                      const days = topBatch ? getDaysToExpiry(topBatch.expiryDate) : Infinity;
                      const status = getExpiryStatus(days);
                      const visuals = getExpiryVisuals(status);

                      return (
                        <div key={alt.medicineId} className="p-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow transition-shadow">
                          <div className="flex justify-between items-start mb-2">
                            <div className="pr-2">
                              <h4 className="font-bold text-slate-900 text-[13px] md:text-[14px] leading-tight">{alt.medicineName}</h4>
                              <p className="text-[10px] md:text-[11px] text-slate-500 mt-1">{alt.manufacturer || 'Unknown Ltd'}</p>
                            </div>
                            <Badge variant="outline" className="text-emerald-700 bg-emerald-50 border-emerald-200 text-[9px] md:text-[10px] px-2 font-semibold whitespace-nowrap">
                              {alt.availableSaleUnits || 0} avail
                            </Badge>
                          </div>

                          {topBatch && (
                            <div className="mt-3 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] md:text-[10px] font-semibold px-2 py-0.5 rounded border ${visuals.bg} ${visuals.text} ${visuals.border} flex items-center gap-1 w-fit`}>
                                  <visuals.icon size={10} /> {days === Infinity ? 'No Expiry' : `${days} days left`}
                                </span>
                              </div>
                              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-50">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-mono text-[10px] md:text-xs font-semibold text-slate-600 truncate max-w-[100px] md:max-w-[140px]">{topBatch.batchId} • Rack {alt.rackLocation || 'A1'} •</span>
                                  <span className="text-[9px] md:text-[10px] text-slate-500">Stock {topBatch.availableSaleUnits} {alt.saleUnit}s</span>
                                </div>
                                <div className="flex items-center gap-2 md:gap-3 shrink-0">
                                  <span className="font-bold text-slate-900 text-xs md:text-sm">₹{topBatch.mrp?.toFixed(2)}</span>
                                  <Button onClick={() => addToCart(alt, topBatch, true)} variant="outline" size="sm" className="h-7 text-[10px] md:text-[11px] px-2 md:px-3 border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-semibold bg-white">Sub & Add</Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
              <div className="p-2 border-t border-slate-100 flex justify-center bg-slate-50/50">
                <span className="text-[11px] text-emerald-600 font-bold cursor-pointer hover:underline">View More Alternatives &gt;</span>
              </div>
            </div>

            {/* QUICK ACTIONS WORKSPACE */}
            <Card className="shadow-sm border-slate-200 bg-white flex-shrink-0 overflow-hidden">
              <CardContent className="p-3 md:p-4">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <Activity size={14} className="text-slate-500" />
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Quick Actions</span>
                  </div>
                  {!(linkedPatient || patientName) && (
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-medium border border-amber-200">
                      Select a patient or invoice to enable
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Return Items Card — Always enabled (global view) */}
                  {(() => {
                    const isEnabled = true;
                    return (
                      <div
                        onClick={() => setIsReturnsHistoryModalOpen(true)}
                        className="group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 border-orange-200 bg-gradient-to-br from-orange-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-orange-300"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-orange-100 text-orange-600">
                          <RotateCcw size={16} />
                        </div>
                        <h4 className="text-[12px] font-bold mb-0.5 text-slate-800">Return Items</h4>
                        <p className="text-[10px] leading-tight text-slate-500">All pharmacy returns</p>
                      </div>
                    );
                  })()}

                  {/* Issue Refund Card */}
                  {(() => {
                    const isEnabled = linkedPatient || patientName;
                    return (
                      <div
                        onClick={() => {
                          if (!isEnabled) return;
                          const pName = linkedPatient?.firstName ? [linkedPatient.firstName, linkedPatient.lastName].filter(Boolean).join(' ') : patientName;
                          setCnModalPrefillSearch(patientPhone || pName || '');
                          setIsCreditNoteModalOpen(true);
                        }}
                        className={`group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 ${isEnabled
                          ? 'border-purple-200 bg-gradient-to-br from-purple-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-purple-300'
                          : 'border-slate-100 bg-slate-50/50 opacity-50 pointer-events-none'
                          }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${isEnabled ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-400'
                          }`}>
                          <IndianRupee size={16} />
                        </div>
                        <h4 className={`text-[12px] font-bold mb-0.5 ${isEnabled ? 'text-slate-800' : 'text-slate-400'}`}>Issue Refund</h4>
                        <p className={`text-[10px] leading-tight ${isEnabled ? 'text-slate-500' : 'text-slate-300'}`}>Refund against credit note</p>
                      </div>
                    );
                  })()}

                  {/* Credit Notes Card — Always enabled (global view) */}
                  {(() => {
                    return (
                      <div
                        onClick={() => { setCnModalPrefillSearch(''); setIsCreditNoteModalOpen(true); }}
                        className="group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 border-blue-200 bg-gradient-to-br from-blue-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-blue-300"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-blue-100 text-blue-600">
                          <FileText size={16} />
                        </div>
                        <h4 className="text-[12px] font-bold mb-0.5 text-slate-800">Credit Notes</h4>
                        <p className="text-[10px] leading-tight text-slate-500">All credit notes</p>
                      </div>
                    );
                  })()}

                  {/* Patient Profile Card */}
                  {(() => {
                    const isEnabled = linkedPatient || patientName;
                    return (
                      <div
                        onClick={() => {
                          if (!isEnabled) return;
                          setPatientProfileTab('overview');
                          setIsPatientProfileModalOpen(true);
                        }}
                        className={`group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 ${isEnabled
                          ? 'border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-emerald-300'
                          : 'border-slate-100 bg-slate-50/50 opacity-50 pointer-events-none'
                          }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${isEnabled ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'
                          }`}>
                          <User size={16} />
                        </div>
                        <h4 className={`text-[12px] font-bold mb-0.5 ${isEnabled ? 'text-slate-800' : 'text-slate-400'}`}>Patient Profile</h4>
                        <p className={`text-[10px] leading-tight ${isEnabled ? 'text-slate-500' : 'text-slate-300'}`}>View demographics and history</p>
                      </div>
                    );
                  })()}

                  {/* Sales History Card — Always enabled (global view) */}
                  {(() => {
                    return (
                      <div
                        onClick={() => setIsSalesHistoryModalOpen(true)}
                        className="group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 border-teal-200 bg-gradient-to-br from-teal-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-teal-300"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-teal-100 text-teal-600">
                          <LineChart size={16} />
                        </div>
                        <h4 className="text-[12px] font-bold mb-0.5 text-slate-800">Sales History</h4>
                        <p className="text-[10px] leading-tight text-slate-500">All pharmacy sales</p>
                      </div>
                    );
                  })()}

                  {/* Cart List Card — Always enabled (global view) */}
                  {(() => {
                    return (
                      <div
                        onClick={() => setIsCartOrdersModalOpen(true)}
                        className="group relative rounded-lg border p-3 cursor-pointer transition-all duration-200 border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-300"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-indigo-100 text-indigo-600">
                          <ShoppingCart size={16} />
                        </div>
                        <h4 className="text-[12px] font-bold mb-0.5 text-slate-800">Cart List</h4>
                        <p className="text-[10px] leading-tight text-slate-500">Active saved carts</p>
                      </div>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          </div>

        </div>

        {/* BOTTOM ROW on Medium / RIGHT COLUMN on Desktop */}
        {/* COLUMN 3: Dispensing Cart */}
        <div className={`w-full xl:w-[40%] flex flex-col flex-shrink-0 min-h-[500px] xl:min-h-0 xl:h-full ${activeTab === 'cart' ? 'flex' : 'hidden md:flex'}`}>

          {/* Mobile Only: Patient Card inside Cart Tab */}
          <Card className="md:hidden shadow-sm border-slate-200 bg-white relative overflow-hidden h-[80px] flex-shrink-0 rounded-lg cursor-pointer hover:shadow-md transition-shadow flex-col mb-4" onClick={() => setIsPatientDialogOpen(true)}>
            {/* Top Green Border */}
            <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>
            <CardContent className="p-0 h-full flex flex-col items-center justify-center text-center">
              {linkedPatient || patientName ? (
                <div className="w-full px-4 text-left">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 text-[14px] mb-1">
                    <User className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">{[linkedPatient?.firstName, linkedPatient?.middleName, linkedPatient?.lastName].filter(Boolean).join(' ') || patientName}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">{linkedPatient?.registrationId || 'Walk-in'} • {patientPhone}</p>
                </div>
              ) : (
                <>
                  <User className="w-5 h-5 text-emerald-600 mb-1" />
                  <h3 className="text-sm font-bold text-emerald-700">Select Patient</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Link patient or enter details</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col h-full shadow-sm border-slate-200 bg-white overflow-hidden rounded-lg">

            {/* Cart Header */}
            <div className="px-4 md:px-5 py-3 md:py-4 border-b border-slate-100 bg-white flex-shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="text-emerald-600" size={18} />
                <h2 className="text-[15px] md:text-[17px] font-bold text-slate-900">Dispensing Cart</h2>
              </div>
              <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 md:px-3 py-1 font-semibold rounded-full shadow-sm text-[10px] md:text-xs">{cart.length} Items</Badge>
            </div>

            {/* Global Discount */}
            <div className="px-3 md:px-5 py-2 md:py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3 flex-shrink-0 flex-wrap md:flex-nowrap">
              <span className="text-[10px] md:text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Global Discount</span>
              <div className="flex items-center gap-2">
                <Input
                  value={globalDiscountPercent}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Math.min(100, Math.max(0, Number(e.target.value)));
                    setGlobalDiscountPercent(val);
                  }}
                  placeholder="10"
                  className="h-7 md:h-8 w-14 md:w-16 text-xs px-2 text-center bg-white border-slate-200 focus-visible:ring-emerald-500"
                  type="number"
                  min="0"
                  max="100"
                />
                <span className="text-xs font-medium text-slate-500">%</span>
                <Button size="sm" onClick={handleApplyGlobalDiscount} className="h-7 md:h-8 px-3 md:px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm rounded text-[11px] md:text-sm">Apply</Button>
                <Button size="sm" variant="outline" onClick={handleResetGlobalDiscount} className="h-7 md:h-8 px-3 md:px-4 border-slate-200 text-slate-600 bg-white hover:bg-slate-50 font-semibold rounded shadow-sm text-[11px] md:text-sm">Reset</Button>
              </div>
            </div>

            <ScrollArea className="flex-1 bg-[#F9FAFB] md:bg-white p-0">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3 mt-10 md:mt-32">
                  <ShoppingCart size={40} className="text-slate-200" />
                  <p className="text-sm font-medium text-slate-500">Cart is empty</p>
                </div>
              ) : (
                <div className="w-full divide-y divide-slate-100">
                  {cart.map((item, idx) => (
                    <div key={idx} className="px-3 py-3 hover:bg-slate-50/60 transition-colors group">

                      {/* Row 1: Index + Name + Net Price + Delete */}
                      <div className="flex items-start gap-2">
                        <span className="text-[10px] font-bold text-slate-400 mt-0.5 w-4 shrink-0 pt-0.5">{idx + 1}</span>

                        <div className="flex-1 min-w-0">
                          {/* Medicine name */}
                          <h4 className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">{item.medicineName}</h4>
                          <p className="text-[10px] text-slate-500 mt-0.5 truncate">{item.genericComposition || 'No Generic'}</p>

                          {/* Batch + Expiry row */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="font-mono text-[9px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">{item.batchId}</span>
                            <span className={`text-[9px] font-semibold ${item.expiryVisuals.text} flex items-center gap-0.5`}>
                              <item.expiryVisuals.icon size={9} />
                              {formatDate(item.expiryDate)}
                              {item.daysToExpiry !== Infinity && <span className="ml-0.5">({item.daysToExpiry}d)</span>}
                            </span>
                            <Badge variant="outline" className="text-[9px] bg-slate-50 text-slate-500 border-slate-200 px-1 py-0">GST {item.gstPercent}%</Badge>
                          </div>

                          {/* Row 2: Qty stepper + Unit select + MRP + Discount */}
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            {/* Qty stepper */}
                            <div className="flex h-7 items-center bg-white border border-slate-200 rounded overflow-hidden shadow-sm w-fit shrink-0">
                              <Button
                                variant="ghost" size="icon"
                                className="h-full w-7 rounded-none hover:bg-slate-50 text-slate-600 text-sm border-r border-slate-200 shrink-0"
                                onClick={() => updateQty(idx, -1)}
                              >−</Button>
                              <Input
                                type="number"
                                value={item.qty}
                                onChange={(e) => updateQtyDirect(idx, parseInt(e.target.value) || 1)}
                                className="h-full border-0 text-center font-bold text-xs p-0 focus-visible:ring-0 rounded-none w-9 appearance-none bg-white shrink-0"
                              />
                              <Button
                                variant="ghost" size="icon"
                                className="h-full w-7 rounded-none hover:bg-slate-50 text-slate-600 text-sm border-l border-slate-200 shrink-0"
                                onClick={() => updateQty(idx, 1)}
                              >+</Button>
                            </div>

                            {/* Unit select */}
                            <select
                              value={item.saleUnit}
                              onChange={(e) => updateItemUnit(idx, e.target.value)}
                              className="h-7 text-[10px] border border-slate-200 rounded px-1.5 bg-white focus:ring-emerald-500 font-medium shrink-0"
                            >
                              <option value="STRIP">STRIP</option>
                              <option value="TABLET">TABLET</option>
                              <option value="BOX">BOX</option>
                            </select>

                            {/* MRP */}
                            <span className="text-[10px] font-semibold text-slate-600 shrink-0">
                              MRP <span className="text-slate-900 font-bold">₹{item.mrp.toFixed(2)}</span>
                            </span>

                            {/* Discount inputs — inline compact */}
                            <div className="flex items-center gap-1 shrink-0">
                              <div className="relative w-14">
                                <Input
                                  value={item.discountPercent}
                                  onChange={(e) => handleUpdateItemDiscount(idx, 'percent', parseFloat(e.target.value) || 0)}
                                  className="h-7 text-[10px] font-mono bg-white border-slate-200 pl-1.5 pr-4 w-full"
                                  placeholder="0"
                                />
                                <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] text-slate-400 font-bold pointer-events-none">%</span>
                              </div>
                              <div className="relative w-16">
                                <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] text-slate-400 font-bold pointer-events-none">₹</span>
                                <Input
                                  value={item.discountAmount}
                                  onChange={(e) => handleUpdateItemDiscount(idx, 'amount', parseFloat(e.target.value) || 0)}
                                  className="h-7 text-[10px] font-mono bg-white border-slate-200 pl-4 pr-1 w-full"
                                  placeholder="0"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Right column: Net + Delete */}
                        <div className="flex flex-col items-end gap-1.5 shrink-0 ml-1">
                          <span className="font-black text-emerald-600 text-sm tracking-tight whitespace-nowrap">
                            ₹{item.netAmount.toFixed(2)}
                          </span>
                          <Button
                            variant="ghost" size="icon"
                            onClick={() => removeFromCart(idx)}
                            className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50 rounded opacity-60 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            <div className="p-3 md:p-5 border-t border-slate-200 bg-white shadow-[0_-5px_15px_rgba(0,0,0,0.03)] z-10 flex-shrink-0">
              <div className="flex flex-col gap-1.5 md:gap-2 mb-3 md:mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] md:text-xs font-bold text-slate-600 uppercase tracking-wider">Subtotal</span>
                  <span className="text-xs md:text-sm font-bold text-slate-800">₹{cart.reduce((a, b) => a + (b.mrp * b.qty), 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] md:text-xs font-bold text-slate-600 uppercase tracking-wider">Total Discount</span>
                  <span className="text-xs md:text-sm font-bold text-emerald-600">- ₹{cart.reduce((a, b) => a + (b.discountAmount || 0), 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] md:text-xs font-bold text-slate-600 uppercase tracking-wider">Estimated GST</span>
                  <span className="text-xs md:text-sm font-bold text-slate-800">+ ₹{cart.reduce((a, b) => a + (b.netAmount * (b.gstPercent || 0) / 100), 0).toFixed(2)}</span>
                </div>
                <div className="h-px w-full bg-slate-100 md:bg-slate-200 my-1 md:my-2"></div>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs md:text-sm font-bold text-emerald-700 uppercase tracking-wider">Net Payable</span>
                    {/* <p className="text-[9px] md:text-[10px] text-slate-500 font-medium">Billing amounts finalized at POS</p> */}
                  </div>
                  <span className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">₹{(cart.reduce((a, b) => a + b.netAmount, 0) + cart.reduce((a, b) => a + (b.netAmount * (b.gstPercent || 0) / 100), 0)).toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSaveCart}
                  disabled={cart.length === 0 || creatingCart}
                  variant="outline"
                  className="w-1/2 h-10 md:h-12 border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-bold text-sm md:text-base shadow-sm rounded-lg"
                >
                  Save Cart
                </Button>
                <Button
                  onClick={handleProceedToBill}
                  disabled={cart.length === 0 || creatingCart}
                  className="w-1/2 h-10 md:h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm md:text-base shadow-sm rounded-lg"
                >
                  {creatingCart ? 'Processing...' : 'Proceed To Bill'} <ArrowRight size={18} className="ml-2" />
                </Button>
              </div>
            </div>
          </Card>
        </div>

      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex items-center justify-around z-50 h-16 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] pb-safe">
        <button onClick={() => setActiveTab('search')} className={`flex flex-col items-center justify-center w-full h-full pt-1 ${activeTab === 'search' ? 'text-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}>
          <Search size={20} className="mb-1" />
          <span className="text-[10px] font-bold">Search</span>
        </button>
        <button onClick={() => setActiveTab('alternatives')} className={`flex flex-col items-center justify-center w-full h-full pt-1 border-l border-r border-slate-100 ${activeTab === 'alternatives' ? 'text-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}>
          <ArrowRightLeft size={20} className="mb-1" />
          <span className="text-[10px] font-bold">Alternatives</span>
        </button>
        <button onClick={() => setActiveTab('cart')} className={`flex flex-col items-center justify-center w-full h-full pt-1 relative ${activeTab === 'cart' ? 'text-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}>
          <div className="relative">
            <ShoppingCart size={20} className="mb-1" />
            {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] font-bold h-4 min-w-4 flex items-center justify-center px-1 rounded-full shadow-sm ring-2 ring-white">{cart.length}</span>}
          </div>
          <span className="text-[10px] font-bold">Cart</span>
        </button>
      </div>

      {/* Patient Dialog */}
      <Dialog open={isPatientDialogOpen} onOpenChange={setIsPatientDialogOpen}>
        <DialogContent className="sm:max-w-[500px] w-[95vw] rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl font-black text-slate-800">Patient Details</DialogTitle>
            <DialogDescription className="text-xs md:text-sm">Search for an existing patient or enter details for a walk-in dispensing.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2 md:py-4">
            <div className="space-y-2">
              <Label className="text-[10px] md:text-xs font-bold text-slate-700 uppercase">Search Existing Patient</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by name or phone..."
                  className="pl-9 h-10 md:h-11 focus-visible:ring-emerald-500 bg-slate-50 text-sm"
                  value={patientLookupQuery}
                  onChange={(e) => setPatientLookupQuery(e.target.value)}
                />
              </div>
              {patientResults.length > 0 && (
                <div className="mt-2 border border-slate-200 rounded-lg max-h-48 overflow-y-auto bg-white shadow-sm">
                  {patientResults.map(p => (
                    <div key={p._id || p.registrationId} className="p-3 border-b border-slate-100 last:border-0 hover:bg-emerald-50 cursor-pointer text-xs md:text-sm flex justify-between items-center transition-colors" onClick={() => handlePatientSelect(p)}>
                      <div>
                        <div className="font-bold text-slate-800">{[p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ')}</div>
                        <div className="text-[10px] md:text-xs text-slate-500 font-mono mt-0.5">{p.phone}</div>
                      </div>
                      {p.registrationId && <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 text-[9px] md:text-[10px]">{p.registrationId}</Badge>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="h-px bg-slate-200 flex-1"></div>
              <span className="text-[10px] md:text-xs font-bold text-slate-400 uppercase">OR WALK-IN</span>
              <div className="h-px bg-slate-200 flex-1"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div className="space-y-1.5 md:space-y-2">
                <Label className="text-[10px] md:text-xs font-bold text-slate-700">Patient Name <span className="text-red-500">*</span></Label>
                <Input value={patientName} onChange={e => { setPatientName(e.target.value); setWalkinCustomerId(null); }} className="h-10 md:h-11 text-sm focus-visible:ring-emerald-500 bg-white" placeholder="John Doe" />
              </div>
              <div className="space-y-1.5 md:space-y-2 relative">
                <Label className="text-[10px] md:text-xs font-bold text-slate-700">Phone</Label>
                <Input value={patientPhone} onChange={e => { setPatientPhone(e.target.value); setWalkinCustomerId(null); }} className="h-10 md:h-11 text-sm focus-visible:ring-emerald-500 bg-white font-mono" placeholder="9876543210" />

                {searchingWalkin && (
                  <div className="absolute right-3 top-9">
                    <div className="h-4 w-4 rounded-full border-2 border-emerald-200 border-t-emerald-500 animate-spin"></div>
                  </div>
                )}
                {walkinResults.length > 0 && !walkinCustomerId && (
                  <div className="absolute z-10 w-full mt-1 border border-slate-200 rounded-lg max-h-48 overflow-y-auto bg-white shadow-lg">
                    {walkinResults.map(p => (
                      <div key={p.customerId} className="p-3 border-b border-slate-100 last:border-0 hover:bg-emerald-50 cursor-pointer text-xs flex justify-between items-center transition-colors"
                        onClick={() => {
                          setPatientPhone(p.phone || '');
                          setPatientName(p.customerName || '');
                          setWalkinCustomerId(p.customerId);
                          setWalkinResults([]);
                        }}>
                        <div>
                          <div className="font-bold text-slate-800">{p.customerName}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{p.phone}</div>
                        </div>
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 text-[9px]">Select</Badge>
                      </div>
                    ))}
                    <div className="p-2 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setWalkinResults([])}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 transition-colors px-3 py-1.5 rounded hover:bg-slate-100"
                      >
                        ✕ Dismiss — Use New Profile
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1.5 md:space-y-2">
              <Label className="text-[10px] md:text-xs font-bold text-slate-700">Doctor</Label>
              <Input value={doctorName} onChange={e => setDoctorName(e.target.value)} className="h-10 md:h-11 text-sm focus-visible:ring-emerald-500 bg-white" placeholder="Self / Outside Doctor" />
            </div>
            {linkedPatient && (
              <Button variant="outline" className="w-full h-10 md:h-11 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 font-bold mt-2 md:mt-4 text-xs md:text-sm" onClick={() => { setLinkedPatient(null); setPatientName(''); setPatientPhone(''); }}>
                Clear Linked Patient
              </Button>
            )}
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 md:pt-4 sm:justify-center">
            <Button className="h-10 md:h-11 w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm" onClick={() => setIsPatientDialogOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sales History Dialog */}
      <Dialog open={isSalesHistoryModalOpen} onOpenChange={setIsSalesHistoryModalOpen}>
        <DialogContent className="sm:max-w-[800px] w-[95vw] rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl font-black text-slate-800">{salesHistoryModalTitle}</DialogTitle>
            <DialogDescription className="text-xs md:text-sm">
              View all past pharmacy sales.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 md:py-4 flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by invoice number or patient name/phone..."
                className="pl-9 h-10 border-slate-200 focus-visible:ring-teal-500"
                value={salesSearchQuery}
                onChange={(e) => setSalesSearchQuery(e.target.value)}
              />
            </div>
            {isLoadingSalesHistory ? (
              <div className="flex justify-center p-8 border border-slate-200 rounded-md">
                <div className="h-8 w-8 rounded-full border-4 border-slate-200 border-t-teal-500 animate-spin"></div>
              </div>
            ) : salesHistory.length === 0 ? (
              <div className="text-center p-8 text-slate-500 text-sm border border-slate-200 rounded-md bg-slate-50/50">
                No sales found matching your search.
              </div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto border border-slate-200 rounded-md">
                <Table>
                  <TableHeader className="bg-slate-50 sticky top-0">
                    <TableRow>
                      <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Invoice #</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Patient</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Grand Total</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-center">Status</TableHead>
                      <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesHistory.map((sale: any) => (
                      <TableRow key={sale._id} className="hover:bg-slate-50/50">
                        <TableCell className="px-4 py-3 align-middle">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 text-xs font-mono">#{sale.invoiceNumber}</span>
                            <span className="text-[10px] text-slate-400 mt-0.5">{new Date(sale.invoiceDate || sale.createdAt).toLocaleDateString()}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 text-xs">{sale.patientName || 'Walk-In'}</span>
                            <span className="text-[10px] text-slate-400 mt-0.5">{sale.patientPhone || '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-right">
                          <span className="font-bold text-teal-600 text-xs">₹{(sale.grandTotal || 0).toFixed(2)}</span>
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-center">
                          <Badge variant="outline" className={sale.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200 text-[9px] font-bold tracking-wider uppercase' : 'bg-slate-50 text-slate-600 border-slate-200 text-[9px] font-bold tracking-wider uppercase'}>
                            {sale.status?.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 align-middle text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold transition-colors"
                              onClick={() => handlePrintInvoice(sale)}
                            >
                              <Printer size={12} className="mr-1.5" /> Print
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 border-orange-200 text-orange-600 hover:bg-orange-50 font-semibold transition-colors"
                              onClick={() => {
                                setIsSalesHistoryModalOpen(false);
                                setSalesReturnPrefill({ invoiceId: sale._id, invoiceNumber: sale.invoiceNumber });
                                setIsSalesReturnModalOpen(true);
                              }}
                            >
                              <RotateCcw size={12} className="mr-1.5" strokeWidth={2.5} /> Return
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
          <DialogFooter className="sm:justify-end border-t border-slate-100 pt-3 md:pt-4">
            <Button className="bg-slate-900 hover:bg-slate-800 text-white" onClick={() => setIsSalesHistoryModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Patient Profile Modal - 360 Dashboard */}
      <Dialog open={isPatientProfileModalOpen} onOpenChange={setIsPatientProfileModalOpen}>
        <DialogContent className="max-w-[1100px] w-[90vw] h-[85vh] p-0 flex flex-col rounded-xl overflow-hidden bg-slate-50 border-slate-200">

          {/* Dashboard Header */}
          <div className="bg-white px-6 py-5 border-b border-slate-200 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-700 text-xl font-black shadow-sm border border-indigo-50">
                {linkedPatient?.firstName ? linkedPatient.firstName[0] : (patientName ? patientName[0] : 'U')}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-black text-slate-800">
                    {linkedPatient?.firstName ? [linkedPatient.firstName, linkedPatient.middleName, linkedPatient.lastName].filter(Boolean).join(' ') : (patientName || 'Unknown Patient')}
                  </h2>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] uppercase font-bold tracking-wider">
                    {linkedPatient ? 'Registered Customer' : 'Walk-In Customer'}
                  </Badge>
                </div>
                <div className="flex gap-4 mt-1 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5"><User size={12} className="text-slate-400" /> UHID: <span className="text-slate-700 font-mono">{linkedPatient?.registrationId || '—'}</span></span>
                  <span className="flex items-center gap-1.5"><Phone size={12} className="text-slate-400" /> Mobile: <span className="text-slate-700 font-mono">{linkedPatient?.phone || linkedPatient?.phoneNumber || patientPhone || '—'}</span></span>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Summary Row */}
          <div className="px-6 pt-5 pb-2 shrink-0">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col justify-center relative overflow-hidden">
                <div className="absolute right-0 top-0 w-16 h-16 bg-teal-50 rounded-bl-full opacity-50"></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Lifetime Sales</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-800">₹{patientSummary?.lifetimeSalesAmount?.toLocaleString() || 0}</span>
                  <span className="text-xs font-semibold text-slate-400">({patientSummary?.lifetimeSalesCount || 0} Invoices)</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col justify-center relative overflow-hidden">
                <div className="absolute right-0 top-0 w-16 h-16 bg-blue-50 rounded-bl-full opacity-50"></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Credits</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-800">₹{patientSummary?.lifetimeCreditsAmount?.toLocaleString() || 0}</span>
                  <span className="text-xs font-semibold text-slate-400">({patientSummary?.activeCreditsAmount > 0 ? `₹${patientSummary?.activeCreditsAmount} Active` : 'All Used'})</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col justify-center relative overflow-hidden">
                <div className="absolute right-0 top-0 w-16 h-16 bg-orange-50 rounded-bl-full opacity-50"></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Returns</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-800">{patientSummary?.lifetimeReturnsCount || 0}</span>
                  <span className="text-xs font-semibold text-slate-400">Transactions</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col justify-center relative overflow-hidden">
                <div className="absolute right-0 top-0 w-16 h-16 bg-rose-50 rounded-bl-full opacity-50"></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Refunds</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-800">₹{patientSummary?.lifetimeRefundsAmount?.toLocaleString() || 0}</span>
                  <span className="text-xs font-semibold text-slate-400">Issued</span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="px-6 border-b border-slate-200 shrink-0 mt-2">
            <div className="flex gap-6">
              {[
                { id: 'overview', label: 'Overview', icon: User },
                { id: 'transactions', label: 'Transactions', icon: FileText },
                { id: 'returns', label: 'Returns', icon: RotateCcw },
                { id: 'credits', label: 'Credits', icon: CreditCard },
                { id: 'sales', label: 'Sales', icon: LineChart }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setPatientProfileTab(tab.id as any)}
                  className={`flex items-center gap-2 pb-3 px-1 text-sm font-bold border-b-2 transition-all ${patientProfileTab === tab.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'}`}
                >
                  <tab.icon size={14} className={patientProfileTab === tab.id ? "text-indigo-600" : "text-slate-400"} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content Area */}
          <div className="flex-1 overflow-hidden relative">
            {isLoadingPatientData && (
              <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-10 flex items-center justify-center">
                <div className="h-10 w-10 rounded-full border-4 border-slate-200 border-t-indigo-600 animate-spin"></div>
              </div>
            )}

            <div className="h-full overflow-y-auto p-6 bg-slate-50">

              {/* TAB 1: OVERVIEW */}
              {patientProfileTab === 'overview' && (
                <div className="grid grid-cols-2 gap-6">
                  {/* Left Column: Demographics */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-700">Patient Information</div>
                    <div className="p-4 grid grid-cols-2 gap-y-6 gap-x-4">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</div>
                        <div className="text-sm font-semibold text-slate-800">{linkedPatient?.firstName ? [linkedPatient.firstName, linkedPatient.middleName, linkedPatient.lastName].filter(Boolean).join(' ') : (patientName || '—')}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">UHID</div>
                        <div className="text-sm font-mono text-slate-700">{linkedPatient?.registrationId || '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Mobile</div>
                        <div className="text-sm font-mono text-slate-700">{linkedPatient?.phone || linkedPatient?.phoneNumber || patientPhone || '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Gender / Age</div>
                        <div className="text-sm font-medium text-slate-700">{linkedPatient?.gender || '—'} / {linkedPatient?.age ? `${linkedPatient.age} Yrs` : '—'}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Address</div>
                        <div className="text-sm text-slate-600">{linkedPatient?.address || patientAddress || '—'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Pharmacy Insights */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-700">Pharmacy Insights</div>
                    <div className="p-4 grid grid-cols-2 gap-y-6 gap-x-4">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Last Purchase</div>
                        <div className="text-sm font-semibold text-slate-800">{patientSummary?.lastPurchaseDate ? new Date(patientSummary.lastPurchaseDate).toLocaleDateString() : 'No Purchases'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Preferred Payment</div>
                        <div className="text-sm font-semibold text-slate-800">{patientSummary?.preferredPaymentMode || '—'}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Preferred Medicines</div>
                        <div className="flex flex-wrap gap-2">
                          {patientSummary?.preferredMedicines?.length > 0 ? (
                            patientSummary.preferredMedicines.map((med: string, i: number) => (
                              <Badge key={i} variant="secondary" className="bg-slate-100 text-slate-600 font-medium text-xs">{med}</Badge>
                            ))
                          ) : (
                            <span className="text-sm text-slate-500">Not enough data</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TRANSACTIONS (TIMELINE) */}
              {patientProfileTab === 'transactions' && (
                <div className="max-w-3xl mx-auto">
                  {patientTimeline.length === 0 ? (
                    <div className="text-center p-12 bg-white rounded-xl border border-slate-200 text-slate-500">No transaction history found.</div>
                  ) : (
                    <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
                      {patientTimeline.map((item: any, i: number) => (
                        <div key={i} className="relative">
                          <div className={`absolute -left-[31px] h-4 w-4 rounded-full border-2 border-white ring-2 ring-white ${item.type === 'SALE' ? 'bg-teal-500 ring-teal-50' : item.type === 'RETURN' ? 'bg-orange-500 ring-orange-50' : item.type === 'CREDIT' ? 'bg-blue-500 ring-blue-50' : 'bg-rose-500 ring-rose-50'}`}></div>
                          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className={`text-[10px] font-bold tracking-wider uppercase ${item.type === 'SALE' ? 'text-teal-700 bg-teal-50 border-teal-200' : item.type === 'RETURN' ? 'text-orange-700 bg-orange-50 border-orange-200' : item.type === 'CREDIT' ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-rose-700 bg-rose-50 border-rose-200'}`}>
                                  {item.type}
                                </Badge>
                                <span className="font-mono text-sm font-bold text-slate-700">{item.id}</span>
                              </div>
                              <span className="text-xs font-medium text-slate-500">{new Date(item.date).toLocaleString()}</span>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-lg font-black text-slate-800">₹{item.amount?.toLocaleString() || 0}</span>
                              <span className="text-[10px] uppercase font-bold text-slate-400">{item.status}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: RETURNS */}
              {patientProfileTab === 'returns' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  {patientReturns.length === 0 ? (
                    <div className="text-center p-12 text-slate-500">No returns found.</div>
                  ) : (
                    <Table>
                      <TableHeader className="bg-slate-50 sticky top-0">
                        <TableRow>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Return No</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Invoice</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Refund Amount</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {patientReturns.map((ret: any) => (
                          <TableRow key={ret._id}>
                            <TableCell className="text-xs font-mono font-bold text-slate-700">{ret.returnNumber}</TableCell>
                            <TableCell className="text-xs font-mono text-slate-500">{ret.originalInvoiceNumber}</TableCell>
                            <TableCell className="text-xs text-slate-500">{new Date(ret.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell className="text-xs font-bold text-orange-600 text-right">₹{ret.refundAmount}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={ret.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-orange-50 text-orange-600 border-orange-200'}>
                                {ret.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              )}

              {/* TAB 4: CREDITS */}
              {patientProfileTab === 'credits' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  {patientCreditNotes.length === 0 ? (
                    <div className="text-center p-12 text-slate-500">No credits found.</div>
                  ) : (
                    <Table>
                      <TableHeader className="bg-slate-50 sticky top-0">
                        <TableRow>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Credit Note #</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Amount</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Balance</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {patientCreditNotes.map((cn: any) => (
                          <TableRow key={cn._id}>
                            <TableCell className="text-xs font-mono font-bold text-slate-700">{cn.creditNoteNumber}</TableCell>
                            <TableCell className="text-xs text-slate-500">{new Date(cn.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell className="text-xs text-slate-500 text-right">₹{cn.creditAmount}</TableCell>
                            <TableCell className="text-xs font-bold text-emerald-600 text-right">₹{cn.remainingAmount}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={cn.status === 'ACTIVE' || cn.status === 'PARTIALLY_USED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}>
                                {cn.status?.replace(/_/g, ' ')}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              )}

              {/* TAB 5: SALES HISTORY */}
              {patientProfileTab === 'sales' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  {patientSales.length === 0 ? (
                    <div className="text-center p-12 text-slate-500">No sales history found.</div>
                  ) : (
                    <Table>
                      <TableHeader className="bg-slate-50 sticky top-0">
                        <TableRow>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Invoice #</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Date</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Grand Total</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-center">Status</TableHead>
                          <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {patientSales.map((sale: any) => (
                          <TableRow key={sale._id} className="hover:bg-slate-50/50">
                            <TableCell className="px-4 py-3 align-middle">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-800 text-xs font-mono">#{sale.invoiceNumber}</span>
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-3 align-middle">
                              <span className="text-xs text-slate-500">{new Date(sale.invoiceDate || sale.createdAt).toLocaleDateString()}</span>
                            </TableCell>
                            <TableCell className="px-4 py-3 align-middle text-right">
                              <span className="font-bold text-teal-600 text-xs">₹{(sale.grandTotal || 0).toFixed(2)}</span>
                            </TableCell>
                            <TableCell className="px-4 py-3 align-middle text-center">
                              <Badge variant="outline" className={sale.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200 text-[9px] font-bold tracking-wider uppercase' : 'bg-slate-50 text-slate-600 border-slate-200 text-[9px] font-bold tracking-wider uppercase'}>
                                {sale.status?.replace(/_/g, ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 align-middle text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px] px-2 border-orange-200 text-orange-600 hover:bg-orange-50 font-semibold transition-colors"
                                onClick={() => {
                                  setIsPatientProfileModalOpen(false);
                                  setSalesReturnPrefill({ invoiceId: sale._id, invoiceNumber: sale.invoiceNumber });
                                  setIsSalesReturnModalOpen(true);
                                }}
                              >
                                <RotateCcw size={12} className="mr-1.5" strokeWidth={2.5} /> Return
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* Sticky Footer */}
          <div className="bg-white border-t border-slate-200 p-4 shrink-0 flex justify-between items-center">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setIsPatientProfileModalOpen(false); setSalesHistoryModalTitle('Return Items'); setIsSalesHistoryModalOpen(true); }}>
                Create Return
              </Button>
              <Button variant="outline" size="sm" className="hidden sm:flex">
                Print Profile
              </Button>
            </div>
            <Button className="bg-slate-900 hover:bg-slate-800 text-white" onClick={() => setIsPatientProfileModalOpen(false)}>
              Close Dashboard
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Inline Returns History Modal — full replica of PharmacySales returns tab */}
      <ReturnsHistoryModal
        open={isReturnsHistoryModalOpen}
        onOpenChange={setIsReturnsHistoryModalOpen}
        onCreateReturn={() => {
          setSalesReturnPrefill({});
          setIsSalesReturnModalOpen(true);
        }}
        onVerifyReturn={(returnId) => {
          // Navigate to verification page
          window.location.href = `/pharmacy/sales/return/${returnId}/verify`;
        }}
      />

      {/* Inline Sales Return Modal — stays within the dispensing workspace */}
      <SalesReturnModal
        open={isSalesReturnModalOpen}
        onOpenChange={setIsSalesReturnModalOpen}
        prefillInvoiceId={salesReturnPrefill.invoiceId}
        prefillInvoiceNumber={salesReturnPrefill.invoiceNumber}
        onReturnCreated={(returnId) => {
          toast.success(`Return created successfully (ID: ...${returnId.slice(-6)})`);
        }}
      />

      {/* Inline Credit Note Modal — browse, view details & process refunds */}
      <CreditNoteModal
        open={isCreditNoteModalOpen}
        onOpenChange={setIsCreditNoteModalOpen}
        prefillSearch={cnModalPrefillSearch}
      />

      {/* Cart Orders Modal */}
      <CartOrdersModal
        open={isCartOrdersModalOpen}
        onOpenChange={setIsCartOrdersModalOpen}
      />

      {/* Inline Billing Payment Modal */}
      <PharmacyBillingModal
        open={isBillingModalOpen}
        onOpenChange={setIsBillingModalOpen}
        draftBill={draftBill}
        onPaymentSuccess={(bill) => {
          setIsBillingModalOpen(false);
          handleClearCart();
          // Optionally auto-print bill here, or redirect, but user wanted no redirects.
        }}
      />

    </div>
  );
};

export default DispensingQueue;
