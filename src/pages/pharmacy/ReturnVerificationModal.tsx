import React, { useState, useEffect } from 'react';
import {
  ChevronLeft, CheckCircle2, XCircle, Clock, Package,
  AlertCircle, Loader2, ShieldCheck, Activity, RotateCcw,
  ChevronDown, ChevronUp, Info, CreditCard, IndianRupee,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
type VerificationAction = 'APPROVE' | 'REJECT' | null;

// ─────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────
interface ReturnVerificationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnId: string | null;
  /** Called after verification is submitted — passes returnId + new status */
  onVerified?: (returnId: string, status: string) => void;
  /** Called after credit note is generated — passes creditNoteId */
  onCreditNoteGenerated?: (creditNoteId: string) => void;
}

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const ReturnVerificationModal: React.FC<ReturnVerificationModalProps> = ({
  open,
  onOpenChange,
  returnId,
  onVerified,
  onCreditNoteGenerated,
}) => {
  const [returnData, setReturnData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, VerificationAction>>({});
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [overallNotes, setOverallNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [isGeneratingCN, setIsGeneratingCN] = useState(false);

  // ── Reset on close ────────────────────────
  useEffect(() => {
    if (!open) {
      setReturnData(null);
      setDecisions({});
      setItemNotes({});
      setOverallNotes('');
      setExpandedItems({});
    }
  }, [open]);

  // ── Fetch return details when returnId changes ──
  useEffect(() => {
    if (open && returnId) fetchReturnDetails();
  }, [open, returnId]);

  const fetchReturnDetails = async () => {
    if (!returnId) return;
    setLoading(true);
    try {
      const data = await pharmacyApi.getReturnDetails(returnId);
      setReturnData(data);
      const initDecisions: Record<string, VerificationAction> = {};
      const initExpanded: Record<string, boolean> = {};
      data?.items?.forEach((item: any) => {
        initDecisions[item.medicineId] = null;
        initExpanded[item.medicineId] = true;
      });
      setDecisions(initDecisions);
      setExpandedItems(initExpanded);
    } catch {
      toast.error('Failed to load return details');
    } finally {
      setLoading(false);
    }
  };

  // ── Helpers ───────────────────────────────
  const setAllDecisions = (action: VerificationAction) => {
    if (!returnData?.items) return;
    const all: Record<string, VerificationAction> = {};
    returnData.items.forEach((i: any) => { all[i.medicineId] = action; });
    setDecisions(all);
  };

  const pendingDecisions = returnData?.items?.filter(
    (i: any) => !decisions[i.medicineId]
  ).length || 0;

  const approvedRefundTotal = returnData?.items
    ?.filter((i: any) => decisions[i.medicineId] === 'APPROVE')
    .reduce((sum: number, i: any) => sum + (i.refundAmount || 0), 0) || 0;

  const isAlreadyVerified = returnData?.status !== 'VERIFICATION_PENDING';

  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;
  const fmtDateTime = (d: string) => d
    ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

  // ── Submit verification ───────────────────
  const handleSubmitVerification = async () => {
    if (pendingDecisions > 0) {
      toast.error(`Please decide on all ${pendingDecisions} pending item(s)`);
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        items: Object.entries(decisions).map(([medicineId, action]) => ({
          medicineId,
          action: action as 'APPROVE' | 'REJECT',
          pharmacistNotes: itemNotes[medicineId] || '',
        })),
        pharmacistNotes: overallNotes,
      };
      await pharmacyApi.verifyReturn(returnId!, payload);
      toast.success('Verification submitted! Inventory updated for approved items.');
      // Refresh to get updated status
      await fetchReturnDetails();
      onVerified?.(returnId!, 'VERIFIED');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Verification failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Generate credit note ──────────────────
  const handleGenerateCreditNote = async () => {
    if (!returnId) return;
    setIsGeneratingCN(true);
    try {
      const res = await pharmacyApi.generateCreditNote(returnId, 'CREDIT');
      const creditNoteId = res?.data?.creditNoteId || res?.creditNoteId || res?._id;
      toast.success('Credit note generated successfully!');
      await fetchReturnDetails();
      if (creditNoteId) onCreditNoteGenerated?.(creditNoteId);
    } catch {
      toast.error('Failed to generate credit note');
    } finally {
      setIsGeneratingCN(false);
    }
  };

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────
  const statusColor = () => {
    switch (returnData?.status) {
      case 'VERIFICATION_PENDING': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'VERIFIED': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[98vw] max-h-[95vh] h-[95vh] p-0 flex flex-col overflow-hidden rounded-xl">

        {/* ── Header ── */}
        <DialogHeader className="bg-white border-b border-slate-200 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
              <ShieldCheck size={16} className="text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-bold text-slate-800">
                {isAlreadyVerified ? 'Return Details' : 'Pharmacist Verification'}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                {returnData
                  ? `Return: ${returnData.returnNumber || returnId?.slice(-8)} · Invoice: #${returnData.invoiceNumber}`
                  : 'Loading return details…'}
              </DialogDescription>
            </div>
            {returnData && (
              <div className={cn('px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border mr-8', statusColor())}>
                {returnData.status === 'VERIFICATION_PENDING' && <Clock size={11} />}
                {returnData.status === 'VERIFIED' && <CheckCircle2 size={11} />}
                {returnData.status === 'REJECTED' && <XCircle size={11} />}
                {returnData.status === 'PARTIALLY_VERIFIED' && <AlertCircle size={11} />}
                {returnData.status?.replace(/_/g, ' ')}
              </div>
            )}
          </div>
        </DialogHeader>

        {/* ── Body ── */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="animate-spin mx-auto mb-3 text-emerald-400" size={32} />
              <p className="text-sm text-slate-500">Loading return details…</p>
            </div>
          </div>
        ) : !returnData ? (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            <div className="text-center">
              <AlertCircle size={40} className="mx-auto mb-3 opacity-40" />
              <p>Return not found</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => onOpenChange(false)}>Close</Button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col xl:flex-row">

            {/* ── Left: Items Panel ── */}
            <div className="flex-1 overflow-auto p-4 md:p-5 space-y-3">

              {/* Already-verified info banner */}
              {isAlreadyVerified && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2 text-sm text-blue-800">
                  <Info size={14} className="shrink-0 mt-0.5 text-blue-500" />
                  <div>
                    <span className="font-semibold">Already Verified</span>
                    {' '}by {returnData.verifiedByName || 'Pharmacist'} on {fmtDateTime(returnData.verifiedAt)}.
                    {returnData.pharmacistNotes && (
                      <span className="block mt-0.5 text-blue-700">Notes: {returnData.pharmacistNotes}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Quick select */}
              {!isAlreadyVerified && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">Quick Select:</span>
                  <Button size="sm" variant="outline"
                    className="h-7 text-[11px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    onClick={() => setAllDecisions('APPROVE')}
                  >
                    <CheckCircle2 size={11} className="mr-1" /> Approve All
                  </Button>
                  <Button size="sm" variant="outline"
                    className="h-7 text-[11px] border-red-300 text-red-600 hover:bg-red-50"
                    onClick={() => setAllDecisions('REJECT')}
                  >
                    <XCircle size={11} className="mr-1" /> Reject All
                  </Button>
                  {pendingDecisions > 0 && (
                    <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {pendingDecisions} item(s) pending
                    </span>
                  )}
                </div>
              )}

              {/* Item cards */}
              {returnData.items?.map((item: any) => {
                const decision = isAlreadyVerified ? item.verificationStatus : decisions[item.medicineId];
                const isExpanded = expandedItems[item.medicineId];

                const cardBg = cn(
                  'border shadow-sm overflow-hidden transition-all',
                  !isAlreadyVerified && decision === 'APPROVE' ? 'border-emerald-200 bg-emerald-50/30' :
                    !isAlreadyVerified && decision === 'REJECT' ? 'border-red-200 bg-red-50/20' :
                      isAlreadyVerified && item.verificationStatus === 'APPROVE' ? 'border-emerald-200 bg-emerald-50/30' :
                        isAlreadyVerified && item.verificationStatus === 'REJECT' ? 'border-red-200 bg-red-50/20' :
                          'border-slate-200 bg-white'
                );

                return (
                  <Card key={item.medicineId} className={cardBg}>
                    {/* Row header */}
                    <div
                      className="p-4 cursor-pointer flex items-start justify-between"
                      onClick={() => setExpandedItems(prev => ({ ...prev, [item.medicineId]: !isExpanded }))}
                    >
                      <div className="flex items-start gap-3 flex-1">
                        <div className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                          decision === 'APPROVE' ? 'bg-emerald-100' :
                            decision === 'REJECT' ? 'bg-red-100' : 'bg-slate-100'
                        )}>
                          {decision === 'APPROVE' ? <CheckCircle2 size={16} className="text-emerald-600" /> :
                            decision === 'REJECT' ? <XCircle size={16} className="text-red-500" /> :
                              <Package size={16} className="text-slate-400" />}
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-slate-800 text-sm">{item.medicineName}</div>
                          <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                              {item.returnBatches?.[0]?.batchId || '—'}
                            </span>
                            <span>Qty: <strong className="text-slate-700">{item.quantity}</strong></span>
                            <span>Refund: <strong className="text-emerald-700">₹{(item.refundAmount || 0).toFixed(2)}</strong></span>
                            {item.returnReason && (
                              <span className="text-slate-400 italic">"{item.returnReason}"</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-3">
                        {!isAlreadyVerified && (
                          <>
                            <button
                              onClick={e => { e.stopPropagation(); setDecisions(prev => ({ ...prev, [item.medicineId]: 'APPROVE' })); }}
                              className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                                decision === 'APPROVE'
                                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                                  : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                              )}
                            >
                              <CheckCircle2 size={11} className="inline mr-1" /> Approve
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); setDecisions(prev => ({ ...prev, [item.medicineId]: 'REJECT' })); }}
                              className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                                decision === 'REJECT'
                                  ? 'bg-red-500 text-white border-red-500 shadow-sm'
                                  : 'border-red-300 text-red-600 hover:bg-red-50'
                              )}
                            >
                              <XCircle size={11} className="inline mr-1" /> Reject
                            </button>
                          </>
                        )}
                        {isExpanded
                          ? <ChevronUp size={14} className="text-slate-400" />
                          : <ChevronDown size={14} className="text-slate-400" />}
                      </div>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-0 border-t border-slate-100/80 bg-slate-50/30">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mt-3">
                          <div>
                            <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Unit</div>
                            <div className="font-semibold text-slate-700">{item.unit}</div>
                          </div>
                          <div>
                            <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Unit Price</div>
                            <div className="font-semibold text-slate-700">
                              ₹{(item.unitPrice || (item.refundAmount / Math.max(item.quantity, 1)) || 0).toFixed(2)}
                            </div>
                          </div>
                          {item.returnBatches?.[0] && (
                            <div>
                              <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Batch</div>
                              <div className="font-mono font-semibold text-slate-700">{item.returnBatches[0].batchId}</div>
                            </div>
                          )}
                          <div>
                            <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Status</div>
                            <div className={cn('font-semibold',
                              decision === 'APPROVE' ? 'text-emerald-600' :
                                decision === 'REJECT' ? 'text-red-600' : 'text-amber-600'
                            )}>
                              {decision ?? 'PENDING'}
                            </div>
                          </div>
                        </div>

                        {decision === 'APPROVE' && !isAlreadyVerified && (
                          <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-1.5">
                            <Activity size={11} className="text-emerald-600 shrink-0" />
                            <span>
                              Approving will <strong>increase inventory</strong> by{' '}
                              <strong>{item.quantity} {item.unit}(s)</strong> for batch {item.returnBatches?.[0]?.batchId}
                            </span>
                          </div>
                        )}

                        {!isAlreadyVerified && (
                          <textarea
                            placeholder="Pharmacist notes for this item (optional)…"
                            className="mt-3 w-full border border-slate-200 rounded-md px-3 py-2 text-xs text-slate-700 bg-white resize-none focus:outline-none focus:ring-1 focus:ring-orange-400"
                            rows={2}
                            value={itemNotes[item.medicineId] || ''}
                            onChange={e => setItemNotes(prev => ({ ...prev, [item.medicineId]: e.target.value }))}
                          />
                        )}

                        {isAlreadyVerified && item.pharmacistNotes && (
                          <div className="mt-3 text-xs text-slate-500 italic">Notes: {item.pharmacistNotes}</div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>

            {/* ── Right: Summary & Action Panel ── */}
            <div className="w-full xl:w-72 border-t xl:border-t-0 xl:border-l border-slate-200 bg-white p-4 flex flex-col gap-4 overflow-y-auto shrink-0">

              {/* Return info */}
              <Card className="border-slate-200 p-4 shadow-sm">
                <h4 className="font-bold text-slate-700 text-sm mb-3">Return Info</h4>
                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Patient</span>
                    <span className="font-medium">{returnData.patientName || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Invoice</span>
                    <span className="font-mono font-bold">#{returnData.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Created</span>
                    <span>{fmtDateTime(returnData.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">By</span>
                    <span className="font-medium">{returnData.returnedByName || '—'}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-sm">
                    <span className="text-slate-700">Total Return</span>
                    <span className="text-red-600">{fmtMoney(returnData.refundAmount)}</span>
                  </div>
                </div>
              </Card>

              {/* Verification summary (only while pending) */}
              {!isAlreadyVerified && (
                <Card className="border-slate-200 p-4 shadow-sm">
                  <h4 className="font-bold text-slate-700 text-sm mb-3">Verification Impact</h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 size={10} /> Approved</span>
                      <span className="font-semibold text-emerald-700">
                        {returnData.items?.filter((i: any) => decisions[i.medicineId] === 'APPROVE').length || 0} items
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1 text-red-600"><XCircle size={10} /> Rejected</span>
                      <span className="font-semibold text-red-600">
                        {returnData.items?.filter((i: any) => decisions[i.medicineId] === 'REJECT').length || 0} items
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1 text-amber-600"><Clock size={10} /> Pending</span>
                      <span className="font-semibold text-amber-600">{pendingDecisions} items</span>
                    </div>
                    <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-sm">
                      <span>Approved Refund</span>
                      <span className="text-emerald-700">{fmtMoney(approvedRefundTotal)}</span>
                    </div>
                  </div>
                </Card>
              )}

              {/* Overall notes */}
              {!isAlreadyVerified && (
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block">
                    Pharmacist Notes (Overall)
                  </label>
                  <textarea
                    className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 bg-white resize-none focus:outline-none focus:ring-1 focus:ring-orange-400"
                    rows={3}
                    placeholder="Overall verification notes…"
                    value={overallNotes}
                    onChange={e => setOverallNotes(e.target.value)}
                  />
                </div>
              )}

              {/* Actions */}
              <div className="mt-auto flex flex-col gap-2">
                {!isAlreadyVerified ? (
                  <Button
                    className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    onClick={handleSubmitVerification}
                    disabled={isSubmitting || pendingDecisions > 0}
                  >
                    {isSubmitting
                      ? <Loader2 size={15} className="animate-spin mr-2" />
                      : <ShieldCheck size={15} className="mr-2" />}
                    Submit Verification
                  </Button>
                ) : (
                  <>
                    {/* Generate Credit Note — shown if verified but no credit note yet */}
                    {(returnData.status === 'VERIFIED' || returnData.status === 'PARTIALLY_VERIFIED') &&
                      !returnData.creditNoteId && (
                        <Button
                          className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                          onClick={handleGenerateCreditNote}
                          disabled={isGeneratingCN}
                        >
                          {isGeneratingCN
                            ? <Loader2 size={14} className="animate-spin mr-2" />
                            : <CreditCard size={14} className="mr-2" />}
                          Generate Credit Note
                        </Button>
                      )}

                    {/* Credit note already generated */}
                    {returnData.creditNoteId && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <div>
                          <div className="font-semibold">Credit Note Issued</div>
                          <div className="text-emerald-700 font-mono mt-0.5">{returnData.creditNoteNumber || returnData.creditNoteId}</div>
                        </div>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      className="w-full h-9"
                      onClick={() => onOpenChange(false)}
                    >
                      <ChevronLeft size={14} className="mr-1" /> Close
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReturnVerificationModal;
