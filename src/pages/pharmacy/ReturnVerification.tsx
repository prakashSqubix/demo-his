import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, XCircle, Clock, Package,
  AlertCircle, Loader2, ShieldCheck, Activity, RotateCcw,
  ChevronDown, ChevronUp, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type VerificationAction = 'APPROVE' | 'REJECT' | null;

const ReturnVerification = () => {
  const { returnId } = useParams<{ returnId: string }>();
  const navigate = useNavigate();

  const [returnData, setReturnData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [decisions, setDecisions] = useState<Record<string, VerificationAction>>({});
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [overallNotes, setOverallNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (returnId) fetchReturnDetails();
  }, [returnId]);

  const fetchReturnDetails = async () => {
    setLoading(true);
    try {
      const data = await pharmacyApi.getReturnDetails(returnId!);
      setReturnData(data);
      // Initialize decisions and expanded state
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

  const setAllDecisions = (action: VerificationAction) => {
    if (!returnData?.items) return;
    const all: Record<string, VerificationAction> = {};
    returnData.items.forEach((i: any) => { all[i.medicineId] = action; });
    setDecisions(all);
  };

  const allApproved = returnData?.items?.every((i: any) => decisions[i.medicineId] === 'APPROVE');
  const allRejected = returnData?.items?.every((i: any) => decisions[i.medicineId] === 'REJECT');
  const pendingDecisions = returnData?.items?.filter((i: any) => !decisions[i.medicineId]).length || 0;

  const approvedRefundTotal = returnData?.items
    ?.filter((i: any) => decisions[i.medicineId] === 'APPROVE')
    .reduce((sum: number, i: any) => sum + (i.refundAmount || 0), 0) || 0;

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

      // Navigate to sales return list
      navigate('/pharmacy/sales?tab=returns');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Verification failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;
  const fmtDate = (d: string) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  if (loading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-3 text-orange-400" size={36} />
          <p className="text-slate-500 text-sm">Loading return details…</p>
        </div>
      </div>
    );
  }

  if (!returnData) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50">
        <div className="text-center text-slate-400">
          <AlertCircle size={40} className="mx-auto mb-3 opacity-40" />
          <p>Return not found</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/pharmacy/sales')}>Go Back</Button>
        </div>
      </div>
    );
  }

  const isAlreadyVerified = returnData.status !== 'VERIFICATION_PENDING';

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacy/sales')} className="h-8 w-8 text-slate-500">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex-1">
            <h1 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="text-emerald-500" size={18} />
              {isAlreadyVerified ? 'Return Details' : 'Pharmacist Verification'}
            </h1>
            <p className="text-xs text-slate-500">Return: <span className="font-mono font-bold">{returnData.returnNumber || returnId?.slice(-8)}</span> · Invoice: #{returnData.invoiceNumber}</p>
          </div>
          {/* Status */}
          <div className={cn(
            'px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5',
            returnData.status === 'VERIFICATION_PENDING' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
              returnData.status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                returnData.status === 'REJECTED' ? 'bg-red-50 text-red-700 border border-red-200' :
                  'bg-blue-50 text-blue-700 border border-blue-200'
          )}>
            {returnData.status === 'VERIFICATION_PENDING' && <Clock size={11} />}
            {returnData.status === 'VERIFIED' && <CheckCircle2 size={11} />}
            {returnData.status === 'REJECTED' && <XCircle size={11} />}
            {returnData.status === 'PARTIALLY_VERIFIED' && <AlertCircle size={11} />}
            {returnData.status?.replace(/_/g, ' ')}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto flex flex-col xl:flex-row gap-0">
        {/* Left: Items Panel */}
        <div className="flex-1 overflow-auto p-4 md:p-6 space-y-3">
          {/* Info bar if already verified */}
          {isAlreadyVerified && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2 text-sm text-blue-800">
              <Info size={15} className="shrink-0 mt-0.5 text-blue-500" />
              <div>
                <span className="font-semibold">Already Verified</span> by {returnData.verifiedByName || 'Pharmacist'} on {fmtDate(returnData.verifiedAt)}.
                {returnData.pharmacistNotes && <span className="block mt-0.5 text-blue-700">Notes: {returnData.pharmacistNotes}</span>}
              </div>
            </div>
          )}

          {/* Quick select buttons */}
          {!isAlreadyVerified && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">Quick Select:</span>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[11px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                onClick={() => setAllDecisions('APPROVE')}
              >
                <CheckCircle2 size={11} className="mr-1" /> Approve All
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[11px] border-red-300 text-red-600 hover:bg-red-50"
                onClick={() => setAllDecisions('REJECT')}
              >
                <XCircle size={11} className="mr-1" /> Reject All
              </Button>
              {pendingDecisions > 0 && (
                <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {pendingDecisions} item(s) pending decision
                </span>
              )}
            </div>
          )}

          {/* Items */}
          {returnData.items?.map((item: any) => {
            const decision = isAlreadyVerified ? item.verificationStatus : decisions[item.medicineId];
            const isExpanded = expandedItems[item.medicineId];

            return (
              <Card key={item.medicineId} className={cn(
                'border shadow-sm overflow-hidden transition-all',
                !isAlreadyVerified && decision === 'APPROVE' ? 'border-emerald-200 bg-emerald-50/30' :
                  !isAlreadyVerified && decision === 'REJECT' ? 'border-red-200 bg-red-50/20' :
                    isAlreadyVerified && item.verificationStatus === 'APPROVE' ? 'border-emerald-200 bg-emerald-50/30' :
                      isAlreadyVerified && item.verificationStatus === 'REJECT' ? 'border-red-200 bg-red-50/20' :
                        'border-slate-200 bg-white'
              )}>
                <div
                  className="p-4 cursor-pointer flex items-start justify-between"
                  onClick={() => setExpandedItems(prev => ({ ...prev, [item.medicineId]: !isExpanded }))}
                >
                  <div className="flex items-start gap-3 flex-1">
                    <div className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                      decision === 'APPROVE' ? 'bg-emerald-100' : decision === 'REJECT' ? 'bg-red-100' : 'bg-slate-100'
                    )}>
                      {decision === 'APPROVE' ? <CheckCircle2 size={16} className="text-emerald-600" /> :
                        decision === 'REJECT' ? <XCircle size={16} className="text-red-500" /> :
                          <Package size={16} className="text-slate-400" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-800 text-sm">{item.medicineName}</div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{item.returnBatches?.[0]?.batchId || '—'}</span>
                        <span>Qty: <strong className="text-slate-700">{item.quantity}</strong></span>
                        <span>Refund: <strong className="text-emerald-700">₹{(item.refundAmount || 0).toFixed(2)}</strong></span>
                        {item.returnReason && <span className="text-slate-400 italic">"{item.returnReason}"</span>}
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
                    {isExpanded ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 border-t border-slate-100/80 bg-slate-50/30">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mt-3">
                      <div>
                        <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Unit</div>
                        <div className="font-semibold text-slate-700">{item.unit}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Unit Price</div>
                        <div className="font-semibold text-slate-700">₹{(item.unitPrice || item.refundAmount / Math.max(item.quantity, 1) || 0).toFixed(2)}</div>
                      </div>
                      {item.returnBatches?.[0] && (
                        <div>
                          <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Batch</div>
                          <div className="font-mono font-semibold text-slate-700">{item.returnBatches[0].batchId}</div>
                        </div>
                      )}
                      <div>
                        <div className="text-slate-400 uppercase tracking-wide font-medium mb-0.5">Status</div>
                        <div className={cn('font-semibold', decision === 'APPROVE' ? 'text-emerald-600' : decision === 'REJECT' ? 'text-red-600' : 'text-amber-600')}>
                          {decision ?? 'PENDING'}
                        </div>
                      </div>
                    </div>

                    {/* Inventory impact preview */}
                    {decision === 'APPROVE' && !isAlreadyVerified && (
                      <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-1.5">
                        <Activity size={11} className="text-emerald-600 shrink-0" />
                        <span>Approving will <strong>increase inventory</strong> by <strong>{item.quantity} {item.unit}(s)</strong> for batch {item.returnBatches?.[0]?.batchId}</span>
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

        {/* Right: Summary & Action Panel */}
        <div className="w-full xl:w-72 border-t xl:border-t-0 xl:border-l border-slate-200 bg-white p-4 flex flex-col gap-4 overflow-y-auto">
          {/* Return Info */}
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
                <span>{fmtDate(returnData.createdAt)}</span>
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

          {/* Verification Summary */}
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

          {/* Overall Notes */}
          {!isAlreadyVerified && (
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Pharmacist Notes (Overall)</label>
              <textarea
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-700 bg-white resize-none focus:outline-none focus:ring-1 focus:ring-orange-400"
                rows={3}
                placeholder="Overall verification notes…"
                value={overallNotes}
                onChange={e => setOverallNotes(e.target.value)}
              />
            </div>
          )}

          {/* Action */}
          {!isAlreadyVerified ? (
            <Button
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold mt-auto"
              onClick={handleSubmitVerification}
              disabled={isSubmitting || pendingDecisions > 0}
            >
              {isSubmitting ? <Loader2 size={15} className="animate-spin mr-2" /> : <ShieldCheck size={15} className="mr-2" />}
              Submit Verification
            </Button>
          ) : (
            <>
              {(returnData.status === 'VERIFIED' || returnData.status === 'PARTIALLY_VERIFIED') && !returnData.creditNoteId && (
                <Button
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  onClick={async () => {
                    try {
                      await pharmacyApi.generateCreditNote(returnId!, 'CREDIT');
                      toast.success('Credit note generated');
                      fetchReturnDetails();
                    } catch { toast.error('Failed to generate credit note'); }
                  }}
                >
                  <RotateCcw size={14} className="mr-2" /> Generate Credit Note
                </Button>
              )}
              <Button variant="outline" className="w-full h-9" onClick={() => navigate('/pharmacy/sales')}>
                <ArrowLeft size={14} className="mr-2" /> Back to Returns
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReturnVerification;
