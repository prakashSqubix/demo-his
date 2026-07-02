import React, { useState, useEffect } from 'react';
import {
  Search, CreditCard, RotateCcw, CheckCircle2,
  XCircle, AlertCircle, Clock, Loader2, ReceiptIndianRupee,
  User, Phone, Calendar, Info, IndianRupee,
  ChevronLeft, ChevronRight, RefreshCw, Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  ACTIVE:          { label: 'Active',          color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle2 size={11} /> },
  PARTIALLY_USED:  { label: 'Partially Used',  color: 'bg-blue-50 text-blue-700 border-blue-200',         icon: <AlertCircle  size={11} /> },
  FULLY_USED:      { label: 'Fully Used',      color: 'bg-slate-100 text-slate-500 border-slate-200',      icon: <XCircle     size={11} /> },
  REFUNDED:        { label: 'Refunded',         color: 'bg-purple-50 text-purple-700 border-purple-200',   icon: <RotateCcw   size={11} /> },
  EXPIRED:         { label: 'Expired',          color: 'bg-red-50 text-red-400 border-red-100',             icon: <Clock       size={11} /> },
};

const STATUS_BADGE_STYLES: Record<string, string> = {
  ACTIVE:         'bg-emerald-50 text-emerald-700 border-emerald-200',
  PARTIALLY_USED: 'bg-blue-50 text-blue-700 border-blue-200',
  FULLY_USED:     'bg-slate-100 text-slate-500 border-slate-200',
  REFUNDED:       'bg-purple-50 text-purple-700 border-purple-200',
  EXPIRED:        'bg-red-50 text-red-400 border-red-100',
};

const REFUND_MODES = ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER'] as const;
const PAGE_SIZE = 15;

// ─────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────
interface CreditNoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-fill the search to a specific patient phone/name */
  prefillSearch?: string;
  /** Jump straight into a specific credit note detail view */
  prefillCnId?: string;
}

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const CreditNoteModal: React.FC<CreditNoteModalProps> = ({
  open,
  onOpenChange,
  prefillSearch = '',
  prefillCnId,
}) => {
  // ── View state: 'list' | 'detail' ───────────
  const [view, setView] = useState<'list' | 'detail'>('list');

  // ── LIST view state ──────────────────────────
  const [creditNotes, setCreditNotes]         = useState<any[]>([]);
  const [cnLoading, setCnLoading]             = useState(false);
  const [searchQuery, setSearchQuery]         = useState('');
  const [statusFilter, setStatusFilter]       = useState('');
  const [page, setPage]                       = useState(1);
  const [totalPages, setTotalPages]           = useState(1);

  // ── DETAIL view state ────────────────────────
  const [selectedCnId, setSelectedCnId]       = useState<string | null>(null);
  const [creditNote, setCreditNote]           = useState<any>(null);
  const [detailLoading, setDetailLoading]     = useState(false);

  // ── REFUND dialog state ──────────────────────
  const [refundOpen, setRefundOpen]           = useState(false);
  const [refundMode, setRefundMode]           = useState<string>('CASH');
  const [refundTxnRef, setRefundTxnRef]       = useState('');
  const [isRefunding, setIsRefunding]         = useState(false);

  // ── Reset on open ────────────────────────────
  useEffect(() => {
    if (!open) {
      setView('list');
      setSelectedCnId(null);
      setCreditNote(null);
      setSearchQuery('');
      setStatusFilter('');
      setPage(1);
      setRefundOpen(false);
      setRefundMode('CASH');
      setRefundTxnRef('');
    }
  }, [open]);

  // ── Pre-fill search ──────────────────────────
  useEffect(() => {
    if (open && prefillSearch) {
      setSearchQuery(prefillSearch);
    }
  }, [open, prefillSearch]);

  // ── Pre-fill direct credit note view ────────
  useEffect(() => {
    if (open && prefillCnId) {
      setSelectedCnId(prefillCnId);
      setView('detail');
    }
  }, [open, prefillCnId]);

  // ── Fetch list ───────────────────────────────
  const fetchList = async (p = page) => {
    setCnLoading(true);
    try {
      const res = await pharmacyApi.getCreditNoteList({
        page: p,
        limit: PAGE_SIZE,
        creditNoteNumber: searchQuery || undefined,
        status: statusFilter || undefined,
        patientPhone: searchQuery || undefined,
        patientName: searchQuery || undefined,
      });
      setCreditNotes(res?.data || res?.creditNotes || []);
      setTotalPages(res?.totalPages || 1);
    } catch {
      toast.error('Failed to load credit notes');
    } finally {
      setCnLoading(false);
    }
  };

  useEffect(() => {
    if (open && view === 'list') fetchList(page);
  }, [open, view, page]);

  // ── Fetch detail ─────────────────────────────
  const fetchDetail = async (cnId: string) => {
    setDetailLoading(true);
    try {
      const data = await pharmacyApi.getCreditNoteDetails(cnId);
      setCreditNote(data);
    } catch {
      toast.error('Failed to load credit note details');
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCnId && view === 'detail') fetchDetail(selectedCnId);
  }, [selectedCnId, view]);

  // ── Refund ───────────────────────────────────
  const handleRefund = async () => {
    if (!selectedCnId) return;
    setIsRefunding(true);
    try {
      await pharmacyApi.refundCreditNoteBalance(selectedCnId, refundMode, refundTxnRef || undefined);
      toast.success('Refund processed successfully');
      setRefundOpen(false);
      setRefundTxnRef('');
      fetchDetail(selectedCnId);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Refund failed');
    } finally {
      setIsRefunding(false);
    }
  };

  // ── Helpers ──────────────────────────────────
  const fmtMoney    = (n: number) => `₹${(n || 0).toFixed(2)}`;
  const fmtDate     = (d: string) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const fmtDateTime = (d: string) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  const canRefund = creditNote && (creditNote.status === 'ACTIVE' || creditNote.status === 'PARTIALLY_USED') && creditNote.remainingAmount > 0;
  const statusCfg = creditNote ? (STATUS_CONFIG[creditNote.status] || STATUS_CONFIG.ACTIVE) : null;
  const usedPct   = creditNote?.creditAmount > 0 ? ((creditNote.usedAmount || 0) / creditNote.creditAmount) * 100 : 0;

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl w-[98vw] max-h-[95vh] h-[95vh] p-0 flex flex-col overflow-hidden rounded-xl">

          {/* ── Modal Header ── */}
          <DialogHeader className="bg-white border-b border-slate-200 px-5 py-4 shrink-0">
            <div className="flex items-center gap-3">
              {view === 'detail' && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 shrink-0"
                  onClick={() => { setView('list'); setSelectedCnId(null); setCreditNote(null); }}
                >
                  <ChevronLeft size={18} />
                </Button>
              )}
              <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                <CreditCard size={16} className="text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-base font-bold text-slate-800">
                  {view === 'list' ? 'Credit Notes' : creditNote ? creditNote.creditNoteNumber : 'Credit Note Details'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  {view === 'list'
                    ? 'Browse credit notes, view details, and process refunds'
                    : creditNote ? `Patient: ${creditNote.patientName || '—'} · Status: ${statusCfg?.label}` : 'Loading…'}
                </DialogDescription>
              </div>
              {view === 'detail' && statusCfg && (
                <div className={cn('px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border mr-8', statusCfg.color)}>
                  {statusCfg.icon} {statusCfg.label}
                </div>
              )}
            </div>
          </DialogHeader>

          {/* ══════════════════════════════════════
              LIST VIEW
          ══════════════════════════════════════ */}
          {view === 'list' && (
            <div className="flex-1 overflow-hidden flex flex-col">
              {/* Filter bar */}
              <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row gap-3 shrink-0">
                <form
                  className="relative flex-1"
                  onSubmit={e => { e.preventDefault(); setPage(1); fetchList(1); }}
                >
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <Input
                    placeholder="Search by credit note #, patient name or phone…"
                    className="pl-9 h-9 bg-white border-slate-200 text-sm"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                </form>
                <select
                  className="border border-slate-200 rounded-md px-3 h-9 text-sm text-slate-600 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400 min-w-[150px]"
                  value={statusFilter}
                  onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PARTIALLY_USED">Partially Used</option>
                  <option value="FULLY_USED">Fully Used</option>
                  <option value="REFUNDED">Refunded</option>
                  <option value="EXPIRED">Expired</option>
                </select>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0"
                  onClick={() => { setPage(1); fetchList(1); }}
                >
                  <RefreshCw size={13} className="mr-1.5" /> Refresh
                </Button>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-auto">
                <table className="w-full text-sm text-left min-w-[650px]">
                  <thead className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3">Credit Note #</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3">Issued</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {cnLoading ? (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-400">
                          <Loader2 className="animate-spin mx-auto mb-3 text-blue-400" size={28} />
                          <p className="text-sm">Loading credit notes…</p>
                        </td>
                      </tr>
                    ) : creditNotes.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-400">
                          <CreditCard size={32} className="mx-auto mb-2 opacity-40" />
                          <p className="text-sm">No credit notes found</p>
                        </td>
                      </tr>
                    ) : creditNotes.map((note) => (
                      <tr key={note._id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-slate-700 text-sm">{note.creditNoteNumber}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{fmtDate(note.createdAt)}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-700 text-sm">{note.patientName || '—'}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{note.patientPhone || ''}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700 text-sm">
                          {fmtMoney(note.creditAmount)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-600 text-sm">
                          {fmtMoney(note.remainingAmount)}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{fmtDate(note.createdAt)}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border',
                            STATUS_BADGE_STYLES[note.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'
                          )}>
                            {note.status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {(note.status === 'ACTIVE' || note.status === 'PARTIALLY_USED') && note.remainingAmount > 0 && (
                              <Button
                                size="sm"
                                className="h-7 text-[11px] px-2.5 bg-purple-500 hover:bg-purple-600 text-white font-semibold"
                                onClick={() => {
                                  setSelectedCnId(note._id);
                                  setView('detail');
                                  setTimeout(() => setRefundOpen(true), 800);
                                }}
                              >
                                <IndianRupee size={11} className="mr-1" /> Refund
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-500 hover:text-blue-600"
                              onClick={() => { setSelectedCnId(note._id); setView('detail'); }}
                            >
                              <Eye size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between bg-white shrink-0">
                  <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
                      <ChevronLeft size={13} />
                    </Button>
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
                      <ChevronRight size={13} />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════
              DETAIL VIEW
          ══════════════════════════════════════ */}
          {view === 'detail' && (
            <div className="flex-1 overflow-auto p-5 space-y-4">
              {detailLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Loader2 className="animate-spin mx-auto mb-3 text-blue-400" size={32} />
                    <p className="text-sm text-slate-500">Loading details…</p>
                  </div>
                </div>
              ) : !creditNote ? (
                <div className="flex items-center justify-center h-full text-slate-400">
                  <div className="text-center">
                    <AlertCircle size={40} className="mx-auto mb-3 opacity-40" />
                    <p className="text-sm">Credit note not found</p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={() => setView('list')}>
                      Back to List
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Summary cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: 'Total Amount',  value: fmtMoney(creditNote.creditAmount),              color: 'text-slate-800' },
                      { label: 'Used Amount',   value: fmtMoney(creditNote.usedAmount || 0),           color: 'text-blue-600' },
                      { label: 'Balance',       value: fmtMoney(creditNote.remainingAmount),           color: 'text-emerald-700 font-bold' },
                      { label: 'Issued Date',   value: fmtDate(creditNote.createdAt),                  color: 'text-slate-600' },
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
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          usedPct >= 100 ? 'bg-slate-400' : usedPct > 50 ? 'bg-blue-500' : 'bg-emerald-500'
                        )}
                        style={{ width: `${Math.min(usedPct, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1.5 text-[10px] text-slate-400">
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

                    {/* Return Reference */}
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
                        <div className="text-slate-400 text-sm flex items-center gap-2">
                          <Info size={13} /> No return reference linked
                        </div>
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
                              <td className="px-4 py-3 font-mono text-slate-700">
                                #{u.invoiceNumber || u.referenceNumber}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-blue-700">
                                {fmtMoney(u.amountUsed)}
                              </td>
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

                  {/* Refund action */}
                  {canRefund && (
                    <div className="flex gap-3 pb-2">
                      <Button
                        className="bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                        onClick={() => setRefundOpen(true)}
                      >
                        <IndianRupee size={15} className="mr-2" /> Process Refund
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════
          REFUND DIALOG (nested)
      ══════════════════════════════════════ */}
      <Dialog open={refundOpen} onOpenChange={v => { setRefundOpen(v); if (!v) setRefundTxnRef(''); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IndianRupee size={18} className="text-purple-500" /> Process Refund
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Refund the remaining credit note balance to the patient
            </DialogDescription>
          </DialogHeader>

          {creditNote && (
            <div className="space-y-4 py-2">
              {/* Summary */}
              <div className="p-3 bg-slate-50 rounded-lg text-sm space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Credit Note</span>
                  <span className="font-mono font-bold">{creditNote.creditNoteNumber}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Patient</span>
                  <span className="font-medium">{creditNote.patientName || '—'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-slate-600">Balance to Refund</span>
                  <span className="font-bold text-emerald-700 text-base">{fmtMoney(creditNote.remainingAmount)}</span>
                </div>
              </div>

              {/* Refund mode */}
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-2 block">Refund Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {REFUND_MODES.map(mode => (
                    <button
                      key={mode}
                      onClick={() => setRefundMode(mode)}
                      className={cn(
                        'px-3 py-2.5 rounded-lg border text-sm font-medium transition-all text-left',
                        refundMode === mode
                          ? 'bg-purple-500 text-white border-purple-500 shadow-sm'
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
                    className="h-9 text-sm border-slate-200"
                    value={refundTxnRef}
                    onChange={e => setRefundTxnRef(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setRefundOpen(false); setRefundTxnRef(''); }}>
              Cancel
            </Button>
            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white"
              onClick={handleRefund}
              disabled={isRefunding}
            >
              {isRefunding
                ? <Loader2 size={14} className="animate-spin mr-2" />
                : <IndianRupee size={14} className="mr-2" />}
              Confirm Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreditNoteModal;
