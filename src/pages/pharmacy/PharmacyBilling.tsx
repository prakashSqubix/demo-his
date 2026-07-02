import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, ScanBarcode, ArrowLeft, ReceiptIndianRupee, CreditCard, Banknote, ShieldCheck,
  User, CheckCircle2, List, Activity, Stethoscope, ArrowRight, Clock, Eye, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

import { pharmacyApi } from '@/api/modules/pharmacy';
import { billingApi } from '@/api/modules/billing';
import { PharmacyCartOrder } from '@/types/pharmacy';


const PharmacyBilling = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCartId = searchParams.get('cartId');

  // Mobile layout state
  const [activeTab, setActiveTab] = useState<'summary' | 'payment'>('summary');
  const [viewCart, setViewCart] = useState<PharmacyCartOrder | null>(null);

  const [otcMode, setOtcMode] = useState(false);
  const [pendingCarts, setPendingCarts] = useState<PharmacyCartOrder[]>([]);
  const [selectedCart, setSelectedCart] = useState<PharmacyCartOrder | null>(null);
  const [loading, setLoading] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Billing Flow States
  const [importedBill, setImportedBill] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingCartId, setProcessingCartId] = useState<string | null>(null);

  // Credit Note Application State
  const [creditNoteModalOpen, setCreditNoteModalOpen] = useState(false);
  const [availableCreditNotes, setAvailableCreditNotes] = useState<any[]>([]);
  const [selectedCreditNotes, setSelectedCreditNotes] = useState<string[]>([]);
  const [cartPendingConversion, setCartPendingConversion] = useState<PharmacyCartOrder | null>(null);

  // Settlement Redesign States
  const [creditApplied, setCreditApplied] = useState<number>(0);
  const [paymentBreakdown, setPaymentBreakdown] = useState<{ mode: string; amount: number; referenceNumber?: string }[]>([]);
  const [isFetchingCreditNotes, setIsFetchingCreditNotes] = useState(false);
  const [activeCreditNote, setActiveCreditNote] = useState<any | null>(null);
  const [paymentNotes, setPaymentNotes] = useState('');

  // Local states for the "Add Payment" section
  const [pendingPaymentMode, setPendingPaymentMode] = useState<string>('CASH');
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState<string>('');
  const [pendingPaymentRef, setPendingPaymentRef] = useState<string>('');

  const fetchCarts = async () => {
    setLoading(true);
    try {
      const response = await pharmacyApi.getCartOrders({ page: currentPage, limit });
      // Fallback safely if orders array is not perfectly structured
      const orders = response.orders || [];
      setPendingCarts(orders);
      if (response.pagination) {
        setTotalPages(response.pagination.totalPages || 1);
      }

      if (urlCartId) {
        // If a cartId is in URL, fetch and import it directly (handling direct links)
        const matched = orders.find((c: any) => c._id === urlCartId || c.cartId === urlCartId);
        if (matched && !importedBill) {
          handleProceedToPayment(matched);
          setOtcMode(false);
        } else if (!matched) {
          toast.error('Cart not found in pending list');
        }
      } else {
        handleClearSelection();
      }
    } catch (err) {
      console.error('Failed to fetch carts', err);
      toast.error('Failed to load pending carts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCarts();
  }, [currentPage, limit]); // Re-fetch when pagination changes

  // Fetch credit notes dynamically for the active customer
  useEffect(() => {
    const phone = importedBill?.patientPhone || selectedCart?.patientPhone;
    if (phone) {
      setIsFetchingCreditNotes(true);
      pharmacyApi.getCustomerCredits(phone).then(credits => {
        setAvailableCreditNotes(credits || []);
        setSelectedCreditNotes([]); // Reset selection
      }).catch(err => {
        console.error('Failed to fetch credit notes:', err);
        setAvailableCreditNotes([]);
      }).finally(() => setIsFetchingCreditNotes(false));
    } else {
      setAvailableCreditNotes([]);
    }
  }, [importedBill, selectedCart]);

  // Derived state for the active billing view
  const activeItems = importedBill ? importedBill.items : [];

  const subtotal = importedBill ? importedBill.subtotal : 0;
  const totalGst = importedBill ? importedBill.totalGST : 0;
  // const totalDiscount = importedBill ? importedBill.totalDiscount : 0; // if available
  const grandTotal = importedBill ? importedBill.totalAmount : 0;

  const handleCancelCart = async (cart: any) => {
    if (cart.status === 'CONVERTED') {
      if (confirm('Are you sure you want to cancel the generated bill for this cart? This will restore the cart to an active state.')) {
        try {
          await billingApi.cancelBill(cart.billNumber || cart.billId);
          toast.success('Bill cancelled successfully');
          setPendingCarts(prev => prev.map(c =>
            c._id === cart._id ? { ...c, status: 'ACTIVE', billNumber: undefined, billId: undefined } : c
          ));
        } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Failed to cancel bill');
        }
      }
    } else {
      if (confirm('Are you sure you want to cancel this cart? The reserved stock will be restored.')) {
        try {
          await pharmacyApi.cancelCart(cart._id);
          toast.success('Cart cancelled successfully');
          setPendingCarts(prev => prev.filter(c => c._id !== cart._id));
        } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Failed to cancel cart');
        }
      }
    }
  };

  const handleClearSelection = () => {
    setSearchParams({});
    setSelectedCart(null);
    setImportedBill(null);
    setCreditApplied(0);
    setPaymentBreakdown([]);
    setPaymentNotes('');
    setProcessingCartId(null);
    setSelectedCreditNotes([]);
  };

  const generateBillFromCart = async (cart: PharmacyCartOrder) => {
    try {
      let billData;
      if (cart.status === 'CONVERTED' && (cart as any).billNumber) {
        // Bill is already generated, just fetch it
        const response = await billingApi.getBillDetails((cart as any).billNumber);
        billData = response.data.data;
      } else {
        // Import cart to billing to generate bill
        billData = await pharmacyApi.importCartToBilling(cart._id);
      }

      setImportedBill(billData);
      setSelectedCart(cart);

      // Auto-set payment amount based on bill balance
      const balance = billData?.balanceAmount || billData?.totalAmount || 0;
      if (balance > 0) {
        setPaymentBreakdown([{ mode: 'CASH', amount: balance }]);
      }

      // Update URL silently
      setSearchParams({ cartId: cart._id }, { replace: true });
      setActiveTab('payment'); // for mobile
    } catch (error: any) {
      console.error('Import/Fetch Error:', error);
      toast.error(error?.response?.data?.message || 'Failed to process cart');
      setProcessingCartId(null);
    }
  };

  const handleProceedToPayment = async (cart: PharmacyCartOrder) => {
    if (processingCartId) return; // idempotency lock
    try {
      setProcessingCartId(cart._id);
      await generateBillFromCart(cart);
    } catch (error: any) {
      console.error('Import/Fetch Error:', error);
      toast.error(error?.response?.data?.message || 'Failed to process cart');
      setProcessingCartId(null);
    }
  };

  const handleApplyCreditAndProceed = async () => {
    if (!cartPendingConversion) return;

    if (selectedCreditNotes.length > 0) {
      try {
        let maxAvailable = 0;
        selectedCreditNotes.forEach(id => {
          const cn = availableCreditNotes.find(c => c._id === id);
          if (cn) maxAvailable += cn.remainingAmount;
        });

        const cartTotal = cartPendingConversion.grandTotal || 0;
        const amountToApply = Math.min(maxAvailable, cartTotal);

        await pharmacyApi.applyCredit(cartPendingConversion._id, selectedCreditNotes, amountToApply);
        toast.success(`Applied ₹${amountToApply.toFixed(2)} from Credit Notes`);
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to apply credit notes');
        return; // Don't proceed if apply failed
      }
    }

    setCreditNoteModalOpen(false);
    await generateBillFromCart(cartPendingConversion);
  };

  const handleCompleteBilling = async () => {
    if (!importedBill?._id && !importedBill?.billNumber) {
      toast.error('No bill found');
      return;
    }

    const invoiceTotal = importedBill.totalAmount || 0;
    const totalPayments = paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
    const totalSettled = creditApplied + totalPayments;

    if (Math.abs(totalSettled - invoiceTotal) > 0.05) {
      toast.error(`Settlement mismatch. Expected ₹${invoiceTotal}, Got ₹${totalSettled}`);
      return;
    }

    try {
      setIsProcessing(true);
      const payload = {
        invoiceId: importedBill.billNumber || importedBill._id,
        grandTotal: invoiceTotal,
        creditNotes: selectedCreditNotes.map(id => ({ creditNoteId: id, appliedAmount: creditApplied })), // Simplistic allocation for now
        payments: paymentBreakdown,
        totalCreditApplied: creditApplied,
        totalAdditionalPayment: totalPayments,
        totalSettledAmount: totalSettled,
        settlementStatus: "PAID",
        notes: paymentNotes || undefined
      };

      await pharmacyApi.completePharmacyBilling(payload);
      toast.success('Billing completed successfully');

      setTimeout(() => {
        handleClearSelection();
      }, 1500);

    } catch (error: any) {
      console.error('Payment Error:', error);
      toast.error(error?.response?.data?.message || 'Failed to complete billing');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-50 overflow-hidden">

      {/* 1. HEADER */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex-shrink-0 z-10 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2 md:gap-4">
          <Button variant="ghost" size="icon" onClick={() => (selectedCart ? handleClearSelection() : navigate('/pharmacy'))} className="text-slate-500 hover:bg-slate-100 rounded-full h-8 w-8 shrink-0">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="h-8 w-8 md:h-10 md:w-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white shadow-sm shrink-0">
              <ReceiptIndianRupee size={18} className="md:w-5 md:h-5" />
            </div>
            <div>
              <h1 className="text-sm md:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2">
                Pharmacy Cashier
                {otcMode && <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 text-[9px] md:text-xs">OTC</Badge>}
              </h1>
              <p className="hidden md:block text-xs text-slate-500 font-medium">Finalize invoice and collect payment</p>
            </div>
          </div>
        </div>

        <div className="flex items-center">
          <div className="flex items-center gap-1 md:gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <Button
              variant={!otcMode ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 md:h-8 text-[10px] md:text-sm px-2 md:px-3 ${!otcMode ? 'bg-white text-slate-800 shadow-sm hover:bg-slate-50' : 'text-slate-500'}`}
              onClick={() => { setOtcMode(false); handleClearSelection(); }}
            >
              Prescription
            </Button>
            <Button
              variant={otcMode ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 md:h-8 text-[10px] md:text-sm px-2 md:px-3 ${otcMode ? 'bg-white text-slate-800 shadow-sm hover:bg-slate-50' : 'text-slate-500'}`}
              onClick={() => { setOtcMode(true); handleClearSelection(); setActiveTab('summary'); }}
            >
              OTC Mode
            </Button>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 overflow-hidden p-2 md:p-4 pb-[80px] md:pb-4 flex flex-col">

        {/* VIEW 1: ROW-BASED CART QUEUE (When not in OTC mode and no cart is imported) */}
        {!importedBill && !otcMode && (
          <div className="max-w-[1400px] mx-auto h-full flex flex-col gap-4 w-full">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
              <h2 className="text-sm md:text-lg font-bold text-slate-800 flex items-center gap-2">
                <List size={18} className="text-emerald-600" /> Dispensing Cart List
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchCarts()}
                  className="h-8 ml-2 border-emerald-200 text-emerald-600 hover:bg-emerald-50 text-xs gap-1"
                  title="Refresh Carts"
                >
                  <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                  Refresh
                </Button>
              </h2>
              <div className="relative w-full md:w-64 shadow-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <Input placeholder="Search patient or ID..." className="pl-9 h-10 border-slate-200 bg-white text-sm" />
              </div>
            </div>

            <Card className="flex-1 shadow-sm border-slate-200/60 overflow-hidden bg-white flex flex-col">
              <div className="flex-1 overflow-auto">
                {loading ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 p-10">
                    <Activity size={32} className="animate-spin text-emerald-400 mb-2" />
                    <p className="text-sm font-medium">Loading pending queue...</p>
                  </div>
                ) : pendingCarts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 p-10 mt-20 md:mt-0">
                    <ReceiptIndianRupee size={48} className="text-slate-200 mb-3" />
                    <p className="text-sm font-bold text-slate-500">No pending carts found</p>
                    <p className="text-[10px] md:text-xs text-slate-400 text-center mt-1">All dispensing orders have been processed.</p>
                  </div>
                ) : (
                  <table className="w-full text-sm text-left whitespace-nowrap min-w-[900px]">
                    <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-3 font-semibold w-20">Queue #</th>
                        <th className="px-4 py-3 font-semibold">Patient Name</th>
                        <th className="px-4 py-3 font-semibold">UHID / Mobile</th>
                        <th className="px-4 py-3 font-semibold">Doctor</th>
                        <th className="px-4 py-3 font-semibold text-center">Items</th>
                        <th className="px-4 py-3 font-semibold text-right">Cart Total</th>
                        <th className="px-4 py-3 font-semibold">Created Time</th>
                        <th className="px-4 py-3 font-semibold text-center">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendingCarts.map((cart: any, idx: number) => {
                        const total = cart.grandTotal || cart.subtotal || 0;
                        const isProcessingCart = processingCartId === cart._id;
                        return (
                          <tr key={cart._id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="px-4 py-3">
                              <span className="font-mono text-xs font-bold text-slate-500">#{String(idx + 1).padStart(3, '0')}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-800">{cart.patientName || 'Walk-in Patient'}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-xs text-slate-500 font-mono">{cart.registrationId || cart.patientPhone || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-xs text-slate-600 flex items-center gap-1">
                                <Stethoscope size={12} className="text-slate-400" />
                                <span className="truncate max-w-[120px]">{cart.doctorName || 'Outside / Self'}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 shadow-sm">
                                {cart.items?.length || 0}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="font-black text-emerald-700">₹{total.toFixed(2)}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                <Clock size={12} className="text-slate-400" />
                                {new Date(cart.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Badge variant="outline" className={
                                cart.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                  cart.status === 'CONVERTED' ? "bg-blue-50 text-blue-700 border-blue-200" :
                                    cart.status === 'CANCELLED' ? "bg-red-50 text-red-700 border-red-200" :
                                      "bg-amber-50 text-amber-700 border-amber-200"
                              }>
                                {cart.status === 'COMPLETED' ? 'Completed' : cart.status === 'CONVERTED' ? 'Converted' : cart.status === 'CANCELLED' ? 'Cancelled' : 'Pending'}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  onClick={() => setViewCart(cart)}
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 shadow-sm"
                                  title="View Cart Details"
                                >
                                  <Eye size={16} />
                                </Button>
                                {cart.status !== 'CANCELLED' && cart.status !== 'COMPLETED' && (
                                  <Button
                                    variant="ghost"
                                    onClick={() => handleCancelCart(cart)}
                                    disabled={isProcessingCart || processingCartId !== null}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 text-[11px] px-3 shadow-sm transition-all"
                                  >
                                    Cancel {cart.status === 'CONVERTED' ? 'Bill' : ''}
                                  </Button>
                                )}
                                {cart.status !== 'CANCELLED' && cart.status !== 'COMPLETED' && (
                                  <Button
                                    onClick={() => handleProceedToPayment(cart)}
                                    disabled={isProcessingCart || processingCartId !== null}
                                    className={cn("text-white h-8 text-[11px] px-3 shadow-sm transition-all", cart.status === 'CONVERTED' ? "bg-blue-600 hover:bg-blue-700" : "bg-emerald-600 hover:bg-emerald-700")}
                                  >
                                    {isProcessingCart ? (
                                      <><Activity size={14} className="mr-1.5 animate-spin" /> Processing...</>
                                    ) : (
                                      <>{cart.status === 'CONVERTED' ? 'Collect Payment' : 'Generate Bill'} <ArrowRight size={14} className="ml-1.5" /></>
                                    )}
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pagination Controls */}
              {pendingCarts.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50 text-sm text-slate-500">
                  <div className="flex items-center gap-2">
                    <span>Rows per page:</span>
                    <Select value={limit.toString()} onValueChange={(val) => { setLimit(Number(val)); setCurrentPage(1); }}>
                      <SelectTrigger className="h-8 w-16 bg-white border-slate-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-4">
                    <span>Page {currentPage} of {totalPages}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1 || loading}
                        className="h-8 px-3 bg-white"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages || loading}
                        className="h-8 px-3 bg-white"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* VIEW 2: FINAL BILLING & PAYMENT INTERFACE (When a cart is imported OR in OTC mode) */}
        {(importedBill || otcMode) && (
          <div className="max-w-[1600px] mx-auto w-full flex flex-col xl:flex-row h-full gap-4 md:gap-6 overflow-x-hidden overflow-y-auto pb-6 xl:pb-0 relative">

            {/* LEFT PANEL: Bill Items (55%) */}
            <div className={`w-full xl:w-[55%] flex flex-col gap-4 flex-shrink-0 ${activeTab === 'payment' ? 'hidden md:flex' : 'flex'}`}>

              {otcMode && !importedBill && (
                <Card className="border-amber-200 shadow-sm bg-amber-50/30 overflow-hidden shrink-0">
                  <div className="p-2 md:p-3 flex flex-col md:flex-row items-center gap-2 md:gap-3">
                    <div className="relative w-full shadow-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <Input placeholder="Quick add OTC medicine by Barcode or Name..." className="pl-9 h-10 border-amber-200 bg-white text-sm" />
                    </div>
                    <Button className="bg-amber-500 hover:bg-amber-600 text-white shadow-sm gap-2 w-full md:w-auto h-10">
                      <ScanBarcode size={16} /> Scan
                    </Button>
                  </div>
                </Card>
              )}

              <Card className="shadow-sm border-slate-200/60 flex flex-col overflow-hidden bg-white min-h-[400px]">
                {!otcMode && importedBill && (
                  <div className="p-3 md:p-4 bg-slate-50/80 border-b border-slate-100 flex items-start justify-between shrink-0">
                    <div className="flex items-start gap-2 md:gap-3">
                      <div className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
                        <User className="w-4 h-4 md:w-5 md:h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-[13px] md:text-base leading-tight">{importedBill.patientName || 'Walk-in Patient'}</h3>
                        <p className="text-[10px] md:text-xs text-slate-500 mt-0.5">{importedBill.patientPhone || importedBill.registrationId || 'No Contact'}</p>
                      </div>
                    </div>
                    <div className="text-right text-[10px] md:text-xs text-slate-600">
                      <p className="truncate max-w-[120px] md:max-w-none"><span className="text-slate-400">Doctor:</span> {importedBill.doctorName || 'Self / Outside'}</p>
                      <p className="mt-0.5"><span className="text-slate-400">Bill No:</span> <span className="font-mono font-bold text-slate-700">{importedBill.billNumber || 'DRAFT'}</span></p>
                    </div>
                  </div>
                )}

                <div className="px-3 md:px-4 py-2 md:py-3 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
                  <h3 className="font-bold text-slate-800 text-[13px] md:text-sm">Final Bill Items</h3>
                  <Badge variant="outline" className="text-slate-500 bg-slate-50 text-[10px] md:text-xs">{activeItems.length} Items</Badge>
                </div>

                <div className="flex-1 p-0 overflow-auto">
                  {activeItems.length === 0 ? (
                    <div className="p-10 text-center text-slate-500 text-sm">No items found in this bill.</div>
                  ) : (
                    <>
                      {/* Desktop/Tablet Table */}
                      <table className="hidden md:table w-full text-sm text-left">
                        <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Item & Batch</th>
                            <th className="px-4 py-3 font-semibold text-center">Qty</th>
                            <th className="px-4 py-3 font-semibold text-right">Price</th>
                            <th className="px-4 py-3 font-semibold text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeItems.map((item: any, idx: number) => {
                            const name = item.itemName || item.medicineName || 'Unknown Item';
                            const code = item.itemCode || item.batchId || item.batch || 'N/A';
                            const qty = item.quantity || item.qty || 1;
                            const price = item.unitPrice || item.mrp || item.price || 0;
                            const disc = item.discountAmount || item.discountAmt || item.discount || 0;
                            const total = item.totalAmount || (price * qty);

                            return (
                              <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-slate-800">{name}</div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                                    <span className="font-mono bg-slate-100 px-1 py-0.5 rounded">{code}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-center align-top pt-3.5">
                                  <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1 py-0.5">
                                    <span className="w-6 text-center text-xs font-bold text-slate-700">{qty}</span>
                                    <span className="text-[10px] text-slate-400 font-medium">{item.saleUnit || item.unit || 'UNIT'}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right text-slate-600 align-top pt-4">
                                  ₹{price.toFixed(2)}
                                </td>
                                <td className="px-4 py-3 text-right align-top pt-4">
                                  <div className="font-bold text-slate-800">₹{total.toFixed(2)}</div>
                                  {disc > 0 && <div className="text-[10px] text-emerald-600 mt-0.5">-₹{disc.toFixed(2)} disc</div>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {/* Mobile Cards (Only visible < md) */}
                      <div className="md:hidden flex flex-col gap-2 p-2 bg-[#F9FAFB]">
                        {activeItems.map((item: any, idx: number) => {
                          const name = item.itemName || item.medicineName || 'Unknown Item';
                          const code = item.itemCode || item.batchId || item.batch || 'N/A';
                          const qty = item.quantity || item.qty || 1;
                          const price = item.unitPrice || item.mrp || item.price || 0;
                          const disc = item.discountAmount || item.discountAmt || item.discount || 0;
                          const total = item.totalAmount || (price * qty);

                          return (
                            <div key={idx} className="bg-white border border-slate-200 p-3 rounded-lg shadow-sm">
                              <div className="flex justify-between items-start mb-2">
                                <div className="pr-2">
                                  <h4 className="font-bold text-slate-900 text-[13px] leading-tight">{name}</h4>
                                  <span className="text-[10px] font-mono text-slate-500 mt-1 block">Batch: {code}</span>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="font-black text-emerald-600 text-sm">₹{total.toFixed(2)}</span>
                                  {disc > 0 && <div className="text-[9px] text-emerald-500 mt-0.5">-₹{disc.toFixed(2)} disc</div>}
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-50">
                                <span className="text-[10px] text-slate-500">Price: ₹{price.toFixed(2)}</span>
                                <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                                  <span className="text-[10px] font-bold text-slate-700">Qty: {qty}</span>
                                  <span className="text-[9px] text-slate-400">{item.saleUnit || item.unit || 'UNIT'}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                {/* Mobile summary quick link to payment */}
                <CardFooter className="md:hidden p-3 bg-white border-t border-slate-100 flex justify-between items-center shrink-0">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Bill Total</span>
                    <span className="text-lg font-black text-emerald-700">₹{grandTotal.toFixed(2)}</span>
                  </div>
                  <Button onClick={() => setActiveTab('payment')} className="bg-emerald-600 text-white h-9 text-xs px-4">
                    Pay Now
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* RIGHT PANEL: Settlement Section (45%) */}
            <div className={`w-full xl:w-[45%] flex flex-col gap-4 flex-shrink-0 ${activeTab === 'summary' ? 'hidden md:flex' : 'flex'}`}>
              <div className="flex flex-col h-full overflow-y-auto pr-2 pb-6">

                {/* SECTION 1: BILL SUMMARY */}
                <Card className="mb-4 shadow-sm border-slate-200">
                  <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100">
                    <CardTitle className="text-lg">Bill Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-4">
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <span className="text-slate-600 font-medium">Invoice Total</span>
                      <span className="font-bold text-lg">₹{grandTotal.toFixed(2)}</span>
                    </div>

                    {creditApplied > 0 && (
                      <div className="flex justify-between items-center bg-emerald-50 p-3 rounded-lg border border-emerald-100 text-emerald-700">
                        <span className="font-medium">Credit Note Applied</span>
                        <span className="font-bold text-lg">- ₹{creditApplied.toFixed(2)}</span>
                      </div>
                    )}

                    <div className={cn(
                      "flex justify-between items-center p-4 rounded-xl border-2 transition-colors",
                      (grandTotal - creditApplied) === 0 ? "bg-emerald-100 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-800"
                    )}>
                      <span className="font-bold text-lg">Balance Payable</span>
                      <span className="font-black text-2xl">₹{Math.max(0, grandTotal - creditApplied).toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* SECTION 2: CREDIT NOTE DETAILS */}
                <Card className="mb-4 shadow-sm border-slate-200">
                  <CardHeader className="pb-3 bg-slate-50/50 border-b border-slate-100">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Apply Credit Note
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    {isFetchingCreditNotes ? (
                      <div className="flex items-center justify-center p-4 text-slate-500 text-sm gap-2">
                        <Activity className="w-4 h-4 animate-spin" /> Fetching credit notes...
                      </div>
                    ) : availableCreditNotes.length > 0 ? (
                      <div className="space-y-3">
                        <Select
                          value={selectedCreditNotes[0] || ""}
                          onValueChange={(val) => {
                            setSelectedCreditNotes([val]);
                            const cnote = availableCreditNotes.find(c => c._id === val);
                            setActiveCreditNote(cnote);
                            if (cnote) {
                              const maxToApply = Math.min(cnote.remainingAmount, grandTotal);
                              setCreditApplied(maxToApply);
                              // Auto-adjust breakdown if it exceeds new balance
                              const newBalance = grandTotal - maxToApply;
                              const currentPayments = paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
                              if (currentPayments > newBalance) {
                                setPaymentBreakdown([]); // Reset to force re-entry safely
                                toast.info("Payment breakdown reset due to credit note application.");
                              }
                            }
                          }}
                        >
                          <SelectTrigger className="h-11 border-emerald-300 bg-emerald-50 focus:ring-emerald-500">
                            <SelectValue placeholder="Select an active Credit Note" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableCreditNotes.map(cnote => (
                              <SelectItem key={cnote._id} value={cnote._id}>
                                {cnote.creditNoteNumber} - Balance: ₹{cnote.remainingAmount.toFixed(2)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {activeCreditNote && (
                          <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-sm space-y-2">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Original Amount:</span>
                              <span className="font-medium">₹{activeCreditNote.totalAmount?.toFixed(2) || (activeCreditNote.remainingAmount + activeCreditNote.usedAmount).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Used Amount:</span>
                              <span className="font-medium">₹{(activeCreditNote.usedAmount || 0).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between font-bold text-emerald-700">
                              <span>Remaining Credit:</span>
                              <span>₹{activeCreditNote.remainingAmount.toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-dashed border-slate-200 text-center">
                        No active credit notes found for this customer.
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* SECTION 3: SETTLEMENT */}
                {(grandTotal - creditApplied) > 0 && (
                  <Card className="mb-4 shadow-sm border-emerald-200">
                    <CardHeader className="pb-3 bg-emerald-50/50 border-b border-emerald-100">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-emerald-600" />
                        Collect Remaining Payment
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                      <div className="space-y-3">
                        {paymentBreakdown.map((pb, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                            <Badge variant="outline" className="bg-white shrink-0">{pb.mode}</Badge>
                            <span className="font-bold flex-1 text-right">₹{pb.amount.toFixed(2)}</span>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full text-red-500 hover:bg-red-50" onClick={() => {
                              const newBreakdown = [...paymentBreakdown];
                              newBreakdown.splice(idx, 1);
                              setPaymentBreakdown(newBreakdown);
                            }}>
                              ✕
                            </Button>
                          </div>
                        ))}
                      </div>

                      {(() => {
                        const remaining = grandTotal - creditApplied - paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
                        if (remaining <= 0) return null;

                        return (
                          <div className="flex flex-col gap-3 pt-2">
                            <div className="flex gap-2">
                              <Select value={pendingPaymentMode} onValueChange={setPendingPaymentMode}>
                                <SelectTrigger className="w-1/3">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="CASH">Cash</SelectItem>
                                  <SelectItem value="UPI">UPI</SelectItem>
                                  <SelectItem value="CARD">Card</SelectItem>
                                  <SelectItem value="BANK_TRANSFER">Bank</SelectItem>
                                  <SelectItem value="WALLET">Wallet</SelectItem>
                                </SelectContent>
                              </Select>
                              <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
                                <Input
                                  type="number"
                                  value={pendingPaymentAmount}
                                  onChange={(e) => setPendingPaymentAmount(e.target.value)}
                                  placeholder={remaining.toString()}
                                  className="pl-8 font-bold"
                                />
                              </div>
                            </div>
                            <Input
                              value={pendingPaymentRef}
                              onChange={(e) => setPendingPaymentRef(e.target.value)}
                              placeholder="Transaction ID (Optional)"
                              className="text-sm h-9"
                            />
                            <Button
                              variant="outline"
                              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              onClick={() => {
                                const amt = parseFloat(pendingPaymentAmount) || remaining;
                                if (amt > 0) {
                                  setPaymentBreakdown([...paymentBreakdown, { mode: pendingPaymentMode, amount: amt, referenceNumber: pendingPaymentRef }]);
                                  // Reset local states after adding
                                  setPendingPaymentAmount('');
                                  setPendingPaymentRef('');
                                  setPendingPaymentMode('CASH');
                                }
                              }}
                            >
                              Add Payment
                            </Button>
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                )}

                {/* SECTION 4: SETTLEMENT SUMMARY */}
                <Card className="shadow-lg border-slate-200 sticky bottom-0 z-10 bg-white">
                  <CardContent className="pt-4 space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Invoice Total</span>
                      <span>₹{grandTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Credit Note Applied</span>
                      <span>₹{creditApplied.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Additional Payment</span>
                      <span>₹{paymentBreakdown.reduce((sum, p) => sum + p.amount, 0).toFixed(2)}</span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between font-bold text-base">
                      <span>Total Settled</span>
                      <span>₹{(creditApplied + paymentBreakdown.reduce((sum, p) => sum + p.amount, 0)).toFixed(2)}</span>
                    </div>

                    {(() => {
                      const settled = creditApplied + paymentBreakdown.reduce((sum, p) => sum + p.amount, 0);
                      const diff = settled - grandTotal;
                      if (diff < -0.05) return <div className="text-amber-600 font-bold bg-amber-50 p-2 rounded text-center">Pending Amount: ₹{Math.abs(diff).toFixed(2)}</div>;
                      if (diff > 0.05) return <div className="text-red-600 font-bold bg-red-50 p-2 rounded text-center">Excess Amount: ₹{diff.toFixed(2)}</div>;
                      return <div className="text-emerald-700 font-bold bg-emerald-50 p-2 rounded flex items-center justify-center gap-2"><CheckCircle2 className="w-4 h-4" /> PAID</div>;
                    })()}

                  </CardContent>
                  <CardFooter className="bg-slate-50 border-t border-slate-100 p-4 rounded-b-xl gap-3">
                    <Button
                      variant="outline"
                      onClick={handleClearSelection}
                      disabled={isProcessing}
                      className="w-1/3 h-12 font-bold shadow-sm"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCompleteBilling}
                      disabled={isProcessing || Math.abs((creditApplied + paymentBreakdown.reduce((sum, p) => sum + p.amount, 0)) - grandTotal) > 0.05}
                      className={cn("w-2/3 h-12 font-bold shadow-md text-base transition-all bg-emerald-600 hover:bg-emerald-700 text-white")}
                    >
                      {isProcessing ? 'Processing...' : 'Complete Bill'}
                    </Button>
                  </CardFooter>
                </Card>

              </div>
            </div>

          </div>
        )}

      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      {(importedBill || otcMode) && (
        <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex items-center justify-around z-50 h-16 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] pb-safe">
          <button onClick={() => setActiveTab('summary')} className={`flex flex-col items-center justify-center w-full h-full pt-1 ${activeTab === 'summary' ? 'text-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}>
            <ReceiptIndianRupee size={20} className="mb-1" />
            <span className="text-[10px] font-bold">Bill Details</span>
          </button>
          <button onClick={() => setActiveTab('payment')} className={`flex flex-col items-center justify-center w-full h-full pt-1 border-l border-slate-100 ${activeTab === 'payment' ? 'text-emerald-600 bg-emerald-50/50' : 'text-slate-500 hover:bg-slate-50'}`}>
            <CreditCard size={20} className="mb-1" />
            <span className="text-[10px] font-bold">Payment</span>
          </button>
        </div>
      )}

      {/* VIEW CART MODAL */}
      <Dialog open={!!viewCart} onOpenChange={(open) => !open && setViewCart(null)}>
        <DialogContent className="max-w-3xl flex flex-col max-h-[85vh]">
          <DialogHeader>
            <DialogTitle>Cart Details - {viewCart?.patientName || 'Walk-in'}</DialogTitle>
            <div className="text-sm text-slate-500">
              {viewCart?.patientPhone || 'No Phone'} • Doctor: {viewCart?.doctorName || 'Self'}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-auto py-4">
            <table className="w-full text-sm text-left border border-slate-200">
              <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 border-b border-slate-100 sticky top-0 shadow-sm">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item & Batch</th>
                  <th className="px-4 py-3 font-semibold text-center">Qty</th>
                  <th className="px-4 py-3 font-semibold text-right">Price</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {viewCart?.items?.map((item: any, idx: number) => {
                  const qty = item.quantity || item.qty || 1;
                  const price = item.unitPrice || item.mrp || item.price || 0;
                  const disc = item.discountAmount || item.discountAmt || item.discount || 0;
                  const total = item.totalAmount || (price * qty);
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{item.itemName || item.medicineName}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.itemCode || item.batchId || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3 text-center align-top pt-3.5">
                        <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1 py-0.5">
                          <span className="w-6 text-center text-xs font-bold text-slate-700">{qty}</span>
                          <span className="text-[10px] text-slate-400 font-medium">{item.saleUnit || item.unit || 'UNIT'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 align-top pt-4">₹{price.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right align-top pt-4">
                        <div className="font-bold text-slate-800">₹{total.toFixed(2)}</div>
                        {disc > 0 && <div className="text-[10px] text-emerald-600 mt-0.5">-₹{disc.toFixed(2)} disc</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-4 pt-4 flex justify-end">
              <div className="w-64 space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium">₹{((viewCart?.subtotal || viewCart?.grandTotal) || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-emerald-700 pt-2 border-t border-slate-200">
                  <span>Grand Total</span>
                  <span>₹{((viewCart?.grandTotal || viewCart?.subtotal) || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            {viewCart && viewCart.status !== 'CANCELLED' && viewCart.status !== 'COMPLETED' && (
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 mr-auto"
                onClick={() => {
                  handleCancelCart(viewCart);
                  setViewCart(null);
                }}
              >
                Cancel {viewCart.status === 'CONVERTED' ? 'Bill' : 'Cart'}
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewCart(null)}>Close</Button>
            {viewCart && viewCart.status !== 'CANCELLED' && viewCart.status !== 'COMPLETED' && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex-1 sm:flex-none"
                onClick={() => {
                  const c = viewCart;
                  setViewCart(null);
                  if (c) handleProceedToPayment(c);
                }}
                disabled={isProcessing}
              >
                {viewCart?.status === 'CONVERTED' ? 'Collect Payment' : 'Generate Bill'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default PharmacyBilling;
