import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CreditCard, RotateCcw, CheckCircle2,
  XCircle, AlertCircle, Clock, Loader2, ReceiptIndianRupee,
  User, Phone, Calendar, Info, IndianRupee,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  ACTIVE: { label: 'Active', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle2 size={11} /> },
  PARTIALLY_USED: { label: 'Partially Used', color: 'bg-blue-50 text-blue-700 border-blue-200', icon: <AlertCircle size={11} /> },
  FULLY_USED: { label: 'Fully Used', color: 'bg-slate-100 text-slate-500 border-slate-200', icon: <XCircle size={11} /> },
  REFUNDED: { label: 'Refunded', color: 'bg-purple-50 text-purple-700 border-purple-200', icon: <RotateCcw size={11} /> },
  EXPIRED: { label: 'Expired', color: 'bg-red-50 text-red-400 border-red-100', icon: <Clock size={11} /> },
};

const REFUND_MODES = ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER'];

const CreditNoteDetails = () => {
  const { cnId } = useParams<{ cnId: string }>();
  const navigate = useNavigate();

  const [creditNote, setCreditNote] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Refund dialog
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundMode, setRefundMode] = useState('CASH');
  const [refundTxnRef, setRefundTxnRef] = useState('');
  const [isRefunding, setIsRefunding] = useState(false);

  useEffect(() => {
    if (cnId) fetchDetails();
  }, [cnId]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const data = await pharmacyApi.getCreditNoteDetails(cnId!);
      setCreditNote(data);
    } catch {
      toast.error('Failed to load credit note details');
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async () => {
    setIsRefunding(true);
    try {
      await pharmacyApi.refundCreditNoteBalance(cnId!, refundMode, refundTxnRef || undefined);
      toast.success('Refund processed successfully');
      setRefundOpen(false);
      fetchDetails();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Refund failed');
    } finally {
      setIsRefunding(false);
    }
  };

  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;
  const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const fmtDateTime = (d: string) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  if (loading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-orange-400" size={32} />
      </div>
    );
  }

  if (!creditNote) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center text-slate-400">
        <div className="text-center">
          <AlertCircle size={40} className="mx-auto mb-3 opacity-40" />
          <p>Credit note not found</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/pharmacy/sales')}>Go Back</Button>
        </div>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[creditNote.status] || STATUS_CONFIG.ACTIVE;
  const canRefund = creditNote.status === 'ACTIVE' || creditNote.status === 'PARTIALLY_USED';
  const usedPct = creditNote.creditAmount > 0 ? ((creditNote.usedAmount || 0) / creditNote.creditAmount) * 100 : 0;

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
              <CreditCard className="text-blue-500" size={18} /> Credit Note Details
            </h1>
            <p className="text-xs font-mono font-bold text-slate-500">{creditNote.creditNoteNumber}</p>
          </div>
          <div className={cn('px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border', statusCfg.color)}>
            {statusCfg.icon} {statusCfg.label}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
        {/* Top summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Amount', value: fmtMoney(creditNote.creditAmount), color: 'text-slate-800' },
            { label: 'Used Amount', value: fmtMoney(creditNote.usedAmount || 0), color: 'text-blue-600' },
            { label: 'Balance', value: fmtMoney(creditNote.remainingAmount), color: 'text-emerald-700 font-bold' },
            { label: 'Issued Date', value: fmtDate(creditNote.createdAt), color: 'text-slate-600' },
          ].map(c => (
            <Card key={c.label} className="border-slate-200 shadow-sm p-4">
              <div className="text-xs text-slate-400 uppercase tracking-wide font-medium mb-1">{c.label}</div>
              <div className={cn('text-lg font-bold', c.color)}>{c.value}</div>
            </Card>
          ))}
        </div>

        {/* Usage progress bar */}
        <Card className="border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2 text-sm">
            <span className="font-medium text-slate-700">Credit Utilization</span>
            <span className="text-slate-500 text-xs">{usedPct.toFixed(0)}% used</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', usedPct >= 100 ? 'bg-slate-400' : usedPct > 50 ? 'bg-blue-500' : 'bg-emerald-500')}
              style={{ width: `${Math.min(usedPct, 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-slate-400">
            <span>Used: {fmtMoney(creditNote.usedAmount || 0)}</span>
            <span>Balance: {fmtMoney(creditNote.remainingAmount)}</span>
          </div>
        </Card>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Patient Info */}
          <Card className="border-slate-200 shadow-sm p-4">
            <h3 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-2">
              <User size={14} className="text-blue-500" /> Patient Information
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <User size={13} className="text-slate-400" />
                <span className="text-slate-700 font-medium">{creditNote.patientName || '—'}</span>
              </div>
              {creditNote.patientPhone && (
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-slate-400" />
                  <span className="text-slate-600 font-mono">{creditNote.patientPhone}</span>
                </div>
              )}
              {creditNote.expiryDate && (
                <div className="flex items-center gap-2">
                  <Calendar size={13} className="text-slate-400" />
                  <span className="text-slate-600">Expires: {fmtDate(creditNote.expiryDate)}</span>
                </div>
              )}
            </div>
          </Card>

          {/* Return Info */}
          <Card className="border-slate-200 shadow-sm p-4">
            <h3 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-2">
              <RotateCcw size={14} className="text-orange-500" /> Return Reference
            </h3>
            {creditNote.returnInfo ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Return #</span>
                  <span className="font-mono font-bold text-slate-700">{creditNote.returnInfo.returnNumber || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Invoice</span>
                  <span className="font-mono text-slate-600">#{creditNote.returnInfo.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Return Date</span>
                  <span className="text-slate-600">{fmtDate(creditNote.returnInfo.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Returned By</span>
                  <span className="text-slate-600">{creditNote.returnInfo.returnedByName || '—'}</span>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 text-sm flex items-center gap-2"><Info size={13} /> No return reference linked</div>
            )}
          </Card>
        </div>

        {/* Utilization History */}
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-700 text-sm flex items-center gap-2">
              <ReceiptIndianRupee size={14} className="text-slate-500" /> Utilization History
            </h3>
          </div>
          {creditNote.utilizationHistory && creditNote.utilizationHistory.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 border-b">
                <tr>
                  <th className="px-4 py-2.5 text-left">Invoice</th>
                  <th className="px-4 py-2.5 text-right">Amount Used</th>
                  <th className="px-4 py-2.5 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {creditNote.utilizationHistory.map((u: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-700">#{u.invoiceNumber || u.referenceNumber}</td>
                    <td className="px-4 py-3 text-right font-semibold text-blue-700">{fmtMoney(u.amountUsed)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{fmtDateTime(u.usedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-slate-400">
              <CreditCard size={28} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No utilization history yet</p>
            </div>
          )}
        </Card>

        {/* Action bar */}
        {canRefund && (
          <div className="flex gap-3">
            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
              onClick={() => setRefundOpen(true)}
            >
              <IndianRupee size={15} className="mr-2" /> Process Refund
            </Button>
          </div>
        )}
      </div>

      {/* Refund Dialog */}
      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IndianRupee size={18} className="text-purple-500" /> Process Refund
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="p-3 bg-slate-50 rounded-lg text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Credit Note</span>
                <span className="font-mono font-bold">{creditNote.creditNoteNumber}</span>
              </div>
              <div className="flex justify-between text-slate-600 mt-1">
                <span>Balance to Refund</span>
                <span className="font-bold text-emerald-700">{fmtMoney(creditNote.remainingAmount)}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-2 block">Refund Mode</label>
              <div className="grid grid-cols-2 gap-2">
                {REFUND_MODES.map(mode => (
                  <button
                    key={mode}
                    onClick={() => setRefundMode(mode)}
                    className={cn(
                      'px-3 py-2.5 rounded-lg border text-sm font-medium transition-all',
                      refundMode === mode
                        ? 'bg-purple-500 text-white border-purple-500'
                        : 'border-slate-200 text-slate-700 hover:border-purple-300 bg-white'
                    )}
                  >
                    {mode.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
            {(refundMode === 'CARD' || refundMode === 'UPI' || refundMode === 'BANK_TRANSFER') && (
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Transaction Reference</label>
                <Input
                  placeholder="UTR / Transaction ID"
                  className="h-9 text-sm"
                  value={refundTxnRef}
                  onChange={e => setRefundTxnRef(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundOpen(false)}>Cancel</Button>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white" onClick={handleRefund} disabled={isRefunding}>
              {isRefunding ? <Loader2 size={14} className="animate-spin mr-2" /> : <IndianRupee size={14} className="mr-2" />}
              Confirm Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreditNoteDetails;
