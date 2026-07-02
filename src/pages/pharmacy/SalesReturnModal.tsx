import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Package, CheckCircle2, AlertCircle,
  ChevronRight, ChevronLeft, Loader2, RotateCcw, User,
  Phone, Calendar, FileText, X, Minus, Plus, ShieldCheck, CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import ReturnVerificationModal from './ReturnVerificationModal';
import CreditNoteModal from './CreditNoteModal';

// ─────────────────────────────────────────────
// Types & constants
// ─────────────────────────────────────────────
type Step = 1 | 2 | 3;

const REFUND_MODES = [
  { value: 'CREDIT', label: 'Credit Note', desc: 'Issue credit for future use', color: 'blue' },
  { value: 'CASH', label: 'Cash Refund', desc: 'Immediate cash payout', color: 'emerald' },
  { value: 'CARD', label: 'Card Refund', desc: 'Refund to original card', color: 'violet' },
  { value: 'UPI', label: 'UPI Refund', desc: 'Transfer via UPI', color: 'orange' },
] as const;

const RETURN_REASONS = [
  'Patient changed mind',
  'Wrong medicine dispensed',
  'Medicine damaged',
  'Expiry concern',
  'Doctor changed prescription',
  'Duplicate purchase',
  'Other',
];

const SEARCH_OPTIONS = [
  { value: 'invoiceNumber', label: 'Invoice #', placeholder: 'e.g. INV-2024-0001', icon: <FileText size={14} /> },
  { value: 'patientName', label: 'Patient Name', placeholder: 'e.g. Ravi Kumar', icon: <User size={14} /> },
  { value: 'patientPhone', label: 'Mobile', placeholder: 'e.g. 9876543210', icon: <Phone size={14} /> },
] as const;

// ─────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────
interface SalesReturnModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-fill an invoice so the modal jumps straight to Step 2 */
  prefillInvoiceId?: string;
  prefillInvoiceNumber?: string;
  /** Called after the full flow completes */
  onReturnCreated?: (returnId: string) => void;
}

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const SalesReturnModal: React.FC<SalesReturnModalProps> = ({
  open,
  onOpenChange,
  prefillInvoiceId,
  prefillInvoiceNumber,
  onReturnCreated,
}) => {
  const [step, setStep] = useState<Step>(1);

  // Step 1 — Invoice Search
  const [searchBy, setSearchBy] = useState<'invoiceNumber' | 'patientName' | 'patientPhone'>('invoiceNumber');
  const [searchQuery, setSearchQuery] = useState('');
  const [invoices, setInvoices] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Step 2 — Item Selection
  const [returnableItems, setReturnableItems] = useState<any[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [itemReasons, setItemReasons] = useState<Record<string, string>>({});
  const [overallReason, setOverallReason] = useState('');
  const [refundMode, setRefundMode] = useState<string>('CREDIT');
  const [transactionRef, setTransactionRef] = useState('');

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Post-return flow state ─────────────────
  // Use a ref so the returnId survives when open→false resets state
  const createdReturnIdRef = React.useRef<string | null>(null);
  const [createdReturnId, setCreatedReturnId] = useState<string | null>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [cnModalOpen, setCnModalOpen] = useState(false);
  const [cnModalPrefill, setCnModalPrefill] = useState('');

  const currentOption = SEARCH_OPTIONS.find(o => o.value === searchBy)!;

  // ── Reset when modal opens/closes ──────────────────────
  useEffect(() => {
    if (!open) {
      setStep(1);
      setSearchQuery('');
      setInvoices([]);
      setSelectedInvoice(null);
      setHasSearched(false);
      setReturnableItems([]);
      setReturnQtys({});
      setItemReasons({});
      setOverallReason('');
      setRefundMode('CREDIT');
      setTransactionRef('');
      // Do not reset createdReturnId here because ReturnVerificationModal relies on it after this modal closes.
    }
  }, [open]);

  // ── Pre-fill invoice when props provided ────────────────
  useEffect(() => {
    if (open && prefillInvoiceId && prefillInvoiceNumber) {
      setSelectedInvoice({ _id: prefillInvoiceId, invoiceNumber: prefillInvoiceNumber });
      setStep(2);
    }
  }, [open, prefillInvoiceId, prefillInvoiceNumber]);

  // ── Fetch items when invoice selected on step 2 ─────────
  useEffect(() => {
    if (selectedInvoice?._id && step === 2) {
      fetchReturnableItems(selectedInvoice._id);
    }
  }, [selectedInvoice, step]);

  // ── API helpers ─────────────────────────────────────────
  const searchInvoices = async (q: string) => {
    if (!q.trim()) return;
    setSearchLoading(true);
    setHasSearched(true);
    try {
      const params: Record<string, string | number> = { limit: 10, [searchBy]: q.trim() };
      const res = await pharmacyApi.searchInvoices(params as any);
      setInvoices(res?.data || []);
    } catch {
      toast.error('Invoice search failed');
    } finally {
      setSearchLoading(false);
    }
  };

  const fetchReturnableItems = async (invoiceId: string) => {
    setItemsLoading(true);
    try {
      const data = await pharmacyApi.getReturnableItems(invoiceId);
      const items = Array.isArray(data) ? data : data?.data || [];
      setReturnableItems(items);
      const initQtys: Record<string, number> = {};
      items.forEach((i: any) => { initQtys[i.medicineId] = 0; });
      setReturnQtys(initQtys);
    } catch {
      toast.error('Failed to load returnable items');
    } finally {
      setItemsLoading(false);
    }
  };

  const handleQtyChange = (medicineId: string, val: number, max: number) => {
    setReturnQtys(prev => ({ ...prev, [medicineId]: Math.max(0, Math.min(max, val)) }));
  };

  const selectedItems = returnableItems.filter(i => (returnQtys[i.medicineId] || 0) > 0);

  const returnSummary = selectedItems.reduce(
    (acc, i) => ({ items: acc.items + 1, total: acc.total + (returnQtys[i.medicineId] || 0) * (i.unitPrice || 0) }),
    { items: 0, total: 0 },
  );

  const handleSubmitReturn = async () => {
    if (selectedItems.length === 0) { toast.error('Select at least one item'); return; }
    if (!overallReason) { toast.error('Select a return reason'); return; }
    if (!selectedInvoice) return;

    setIsSubmitting(true);
    try {
      const payload = {
        invoiceId: selectedInvoice._id,
        returnReason: overallReason,
        refundMode,
        items: selectedItems.map(i => ({
          medicineId: i.medicineId,
          quantity: returnQtys[i.medicineId],
          unit: i.unit || 'STRIP',
          returnReason: itemReasons[i.medicineId] || overallReason,
          returnBatches: i.allocatedBatches?.map((b: any) => ({
            batchId: b.batchId,
            returnQuantity: returnQtys[i.medicineId],
          })) || [],
        })),
      };

      const res = await pharmacyApi.processPharmacyReturn(payload);
      const returnId = res?.data?.returnId || res?.returnId;

      toast.success('Return created! Proceed to pharmacist verification.');
      onReturnCreated?.(returnId);

      if (returnId) {
        setCreatedReturnId(returnId);
        // Close create modal, open verify modal
        onOpenChange(false);
        setVerifyModalOpen(true);
      } else {
        onOpenChange(false);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create return');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;
  const fmtDate = (d: string) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-6xl w-[98vw] max-h-[95vh] h-[95vh] p-0 flex flex-col overflow-hidden rounded-xl"
      >
        {/* ── Modal Header ── */}
        <DialogHeader className="bg-white border-b border-slate-200 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <RotateCcw size={16} className="text-orange-600" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-bold text-slate-800">
                Create Sales Return
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                {step === 1 ? 'Search for the original invoice' : step === 2 ? 'Select items to return and choose refund method' : 'Confirm return details'}
              </DialogDescription>
            </div>

            {/* Stepper */}
            <div className="hidden sm:flex items-center gap-2 text-xs mr-8">
              {(['Search Invoice', 'Select Items', 'Confirm'] as const).map((label, i) => (
                <React.Fragment key={i}>
                  <div className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium transition-colors',
                    step === i + 1 ? 'bg-orange-500 text-white' :
                      step > i + 1 ? 'bg-emerald-100 text-emerald-700' :
                        'bg-slate-100 text-slate-500',
                  )}>
                    {step > i + 1
                      ? <CheckCircle2 size={11} />
                      : <span className="w-4 h-4 flex items-center justify-center rounded-full bg-white/30 text-[10px] font-bold">{i + 1}</span>}
                    {label}
                  </div>
                  {i < 2 && <ChevronRight size={12} className="text-slate-300" />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </DialogHeader>

        {/* ── Body ── */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* ════════════════════════════════════════
              STEP 1: Invoice Search
          ════════════════════════════════════════ */}
          {step === 1 && (
            <div className="flex-1 overflow-auto p-5 flex flex-col items-center">
              <Card className="w-full max-w-xl border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-orange-50 to-amber-50">
                  <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Search size={18} className="text-orange-500" /> Find Original Invoice
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Select a field then type to search</p>
                </div>
                <div className="p-5 space-y-4">
                  {/* Search-by selector */}
                  <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50 p-1 gap-1">
                    {SEARCH_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSearchBy(opt.value);
                          setSearchQuery('');
                          setInvoices([]);
                          setHasSearched(false);
                          setTimeout(() => searchRef.current?.focus(), 50);
                        }}
                        className={cn(
                          'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-all',
                          searchBy === opt.value
                            ? 'bg-white text-orange-600 shadow-sm border border-orange-200'
                            : 'text-slate-500 hover:text-slate-700',
                        )}
                      >
                        {opt.icon} {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Search input */}
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {currentOption.icon}
                    </span>
                    <Input
                      ref={searchRef}
                      placeholder={currentOption.placeholder}
                      className="pl-9 h-10 text-sm bg-slate-50 border-slate-200"
                      value={searchQuery}
                      onChange={e => { setSearchQuery(e.target.value); setHasSearched(false); }}
                      onKeyDown={e => e.key === 'Enter' && searchInvoices(searchQuery)}
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        onClick={() => { setSearchQuery(''); setInvoices([]); setHasSearched(false); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <Button
                    className="w-full h-9 bg-orange-500 hover:bg-orange-600 text-white"
                    onClick={() => searchInvoices(searchQuery)}
                    disabled={searchLoading || !searchQuery.trim()}
                  >
                    {searchLoading
                      ? <Loader2 size={14} className="animate-spin mr-2" />
                      : <Search size={14} className="mr-2" />}
                    Search by {currentOption.label}
                  </Button>

                  {/* Results */}
                  {invoices.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                        {invoices.length} result{invoices.length !== 1 ? 's' : ''} found
                      </p>
                      {invoices.map(inv => (
                        <button
                          key={inv._id}
                          onClick={() => { setSelectedInvoice(inv); setStep(2); }}
                          className="w-full p-3 bg-white border border-slate-200 rounded-lg hover:border-orange-300 hover:bg-orange-50/50 transition-colors text-left group"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold text-slate-800 text-sm">#{inv.invoiceNumber}</div>
                              <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                <span className="flex items-center gap-1"><User size={10} /> {inv.patientName || 'Walk-in'}</span>
                                <span className="flex items-center gap-1"><Phone size={10} /> {inv.patientPhone || '—'}</span>
                                <span className="flex items-center gap-1"><Calendar size={10} /> {fmtDate(inv.invoiceDate)}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-slate-800 text-sm">{fmtMoney(inv.grandTotal)}</div>
                              <ChevronRight size={14} className="ml-auto text-slate-300 group-hover:text-orange-500 transition-colors mt-1" />
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {hasSearched && invoices.length === 0 && !searchLoading && (
                    <div className="text-center py-8 text-slate-400">
                      <FileText size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No invoices found for <strong>{currentOption.label}</strong>: "{searchQuery}"</p>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* ════════════════════════════════════════
              STEP 2: Select Items
          ════════════════════════════════════════ */}
          {step === 2 && selectedInvoice && (
            <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">

              {/* Left: Items */}
              <div className="flex-1 overflow-auto p-4 space-y-3">
                {/* Invoice summary */}
                <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-wrap items-center gap-4">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wide font-medium">Invoice</p>
                    <p className="font-bold text-slate-800 text-base">#{selectedInvoice.invoiceNumber}</p>
                  </div>
                  {selectedInvoice.patientName && (
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wide font-medium">Patient</p>
                      <p className="font-medium text-slate-700 text-sm">{selectedInvoice.patientName}</p>
                    </div>
                  )}
                  {selectedInvoice.patientPhone && (
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wide font-medium">Phone</p>
                      <p className="font-mono text-slate-700 text-sm">{selectedInvoice.patientPhone}</p>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-slate-500 h-7 text-xs"
                    onClick={() => { setStep(1); setSelectedInvoice(null); setReturnableItems([]); }}
                  >
                    <ChevronLeft size={13} className="mr-1" /> Change
                  </Button>
                </div>

                {/* Items table */}
                <Card className="border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                    <Package size={14} className="text-orange-500" />
                    <h3 className="font-semibold text-slate-700 text-sm">Select Items to Return</h3>
                  </div>

                  {itemsLoading ? (
                    <div className="p-10 text-center text-slate-400">
                      <Loader2 className="animate-spin mx-auto mb-3 text-orange-400" size={24} />
                      <p className="text-sm">Loading items…</p>
                    </div>
                  ) : returnableItems.length === 0 ? (
                    <div className="p-10 text-center text-slate-400">
                      <AlertCircle size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No returnable items for this invoice.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-[10px] font-semibold text-slate-500 uppercase bg-slate-50/80 border-b border-slate-100">
                          <tr>
                            <th className="px-4 py-2.5">Medicine</th>
                            <th className="px-4 py-2.5 text-center">Batch</th>
                            <th className="px-4 py-2.5 text-center">Sold</th>
                            <th className="px-4 py-2.5 text-center">Returned</th>
                            <th className="px-4 py-2.5 text-center bg-orange-50/40">Available</th>
                            <th className="px-4 py-2.5 text-center bg-orange-50/60">Return Qty</th>
                            <th className="px-4 py-2.5 text-right">Unit Price</th>
                            <th className="px-4 py-2.5 text-right">Refund</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {returnableItems.map(item => {
                            const qty = returnQtys[item.medicineId] || 0;
                            const max = item.returnableQuantity || 0;
                            const refund = qty * (item.unitPrice || 0);
                            return (
                              <tr key={item.medicineId} className={cn('transition-colors', qty > 0 ? 'bg-orange-50/30' : 'hover:bg-slate-50/70')}>
                                <td className="px-4 py-3">
                                  <div className="font-medium text-slate-800 text-sm">{item.medicineName}</div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">{item.unit}</div>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                                    {item.allocatedBatches?.[0]?.batchId || '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-center text-slate-600 text-xs">{item.soldQuantity}</td>
                                <td className="px-4 py-3 text-center text-slate-400 text-xs">{item.returnedQuantity || 0}</td>
                                <td className="px-4 py-3 text-center bg-orange-50/20">
                                  <span className={cn('font-semibold text-xs', max === 0 ? 'text-slate-300' : 'text-orange-600')}>{max}</span>
                                </td>
                                <td className="px-4 py-3 bg-orange-50/30">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      onClick={() => handleQtyChange(item.medicineId, qty - 1, max)}
                                      disabled={qty === 0 || max === 0}
                                      className="w-6 h-6 rounded-full flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 transition-colors"
                                    >
                                      <Minus size={10} />
                                    </button>
                                    <Input
                                      type="number"
                                      min={0}
                                      max={max}
                                      disabled={max === 0}
                                      className={cn(
                                        'w-14 h-7 text-center text-sm font-bold px-1 border',
                                        qty > 0 ? 'border-orange-300 bg-orange-50 text-orange-700' : 'border-slate-200 bg-white',
                                      )}
                                      value={qty || ''}
                                      onChange={e => handleQtyChange(item.medicineId, parseInt(e.target.value) || 0, max)}
                                    />
                                    <button
                                      onClick={() => handleQtyChange(item.medicineId, qty + 1, max)}
                                      disabled={qty >= max || max === 0}
                                      className="w-6 h-6 rounded-full flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 transition-colors"
                                    >
                                      <Plus size={10} />
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right text-slate-600 text-xs">₹{(item.unitPrice || 0).toFixed(2)}</td>
                                <td className="px-4 py-3 text-right font-bold text-emerald-700 text-xs">
                                  {qty > 0 ? `₹${refund.toFixed(2)}` : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>

              {/* Right: Summary & Reason */}
              <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-slate-200 bg-white p-4 flex flex-col gap-4 overflow-y-auto">

                {/* Return Summary */}
                <Card className="border-slate-200 p-4 shadow-sm">
                  <h4 className="font-bold text-slate-700 text-sm mb-3">Return Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Items Selected</span>
                      <span className="font-mono font-semibold">{returnSummary.items}</span>
                    </div>
                    <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-base">
                      <span className="text-slate-700">Total Refund</span>
                      <span className="text-emerald-700">₹{returnSummary.total.toFixed(2)}</span>
                    </div>
                  </div>
                </Card>

                {/* Return Reason */}
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Return Reason <span className="text-red-500">*</span></label>
                  <Select value={overallReason} onValueChange={setOverallReason}>
                    <SelectTrigger className="w-full bg-white h-9 border-slate-200 focus:ring-1 focus:ring-orange-400">
                      <SelectValue placeholder="Select reason..." />
                    </SelectTrigger>
                    <SelectContent>
                      {RETURN_REASONS.map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Refund Mode */}
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">Refund Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    {REFUND_MODES.map(m => (
                      <button
                        key={m.value}
                        onClick={() => setRefundMode(m.value)}
                        className={cn(
                          'p-2.5 rounded-lg border text-left transition-all text-xs',
                          refundMode === m.value
                            ? 'border-orange-400 bg-orange-50 shadow-sm'
                            : 'border-slate-200 hover:border-orange-200 bg-white',
                        )}
                      >
                        <div className="font-semibold text-slate-700">{m.label}</div>
                        <div className="text-slate-400 text-[10px] mt-0.5">{m.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {(refundMode === 'CARD' || refundMode === 'UPI' || refundMode === 'BANK_TRANSFER') && (
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Transaction Reference</label>
                    <Input
                      placeholder="UTR / Transaction ID"
                      className="h-9 text-sm border-slate-200"
                      value={transactionRef}
                      onChange={e => setTransactionRef(e.target.value)}
                    />
                  </div>
                )}

                <Button
                  className="w-full h-10 bg-orange-500 hover:bg-orange-600 text-white font-semibold mt-auto"
                  onClick={handleSubmitReturn}
                  disabled={isSubmitting || returnSummary.items === 0 || !overallReason}
                >
                  {isSubmitting
                    ? <Loader2 size={15} className="animate-spin mr-2" />
                    : <RotateCcw size={15} className="mr-2" />}
                  Create Return & Proceed to Verify
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* ── Step 2: Verification modal — opens automatically after return created ── */}
    <ReturnVerificationModal
      open={verifyModalOpen}
      onOpenChange={setVerifyModalOpen}
      returnId={createdReturnId}
      onVerified={(_returnId, _status) => {
        // After verification, open credit note modal if refund mode was CREDIT
        if (refundMode === 'CREDIT') {
          setVerifyModalOpen(false);
          setCnModalPrefill('');
          setCnModalOpen(true);
        }
      }}
      onCreditNoteGenerated={(creditNoteId) => {
        // Credit note generated — open CN modal to view it
        setVerifyModalOpen(false);
        setCnModalPrefill('');
        setCnModalOpen(true);
      }}
    />

    {/* ── Step 3: Credit Note modal — opens after verification if refund mode = CREDIT ── */}
    <CreditNoteModal
      open={cnModalOpen}
      onOpenChange={setCnModalOpen}
      prefillSearch={cnModalPrefill}
    />
  </>
  );
};

export default SalesReturnModal;
