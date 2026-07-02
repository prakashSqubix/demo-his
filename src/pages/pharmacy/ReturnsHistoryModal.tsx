import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, RotateCcw, CheckCircle2, XCircle, AlertCircle,
  Clock, Eye, RefreshCw, Loader2, ChevronLeft, ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import ReturnVerificationModal from './ReturnVerificationModal';
import CreditNoteModal from './CreditNoteModal';

// ─────────────────────────────────────────────
// Constants — mirrored from PharmacySales
// ─────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
  VERIFICATION_PENDING: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  VERIFIED:             'bg-green-50 text-green-700 border-green-200',
  PARTIALLY_VERIFIED:   'bg-blue-50 text-blue-700 border-blue-200',
  REJECTED:             'bg-red-50 text-red-700 border-red-200',
  COMPLETED:            'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED:            'bg-slate-100 text-slate-500 border-slate-200',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  VERIFICATION_PENDING: <Clock        size={11} className="mr-1 shrink-0" />,
  VERIFIED:             <CheckCircle2 size={11} className="mr-1 shrink-0" />,
  PARTIALLY_VERIFIED:   <AlertCircle  size={11} className="mr-1 shrink-0" />,
  REJECTED:             <XCircle      size={11} className="mr-1 shrink-0" />,
  COMPLETED:            <CheckCircle2 size={11} className="mr-1 shrink-0" />,
};

const PAGE_SIZE = 20;

// ─────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────
interface ReturnsHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-fill search (e.g. patient phone) */
  prefillSearch?: string;
  /** Called when user clicks "Create New Return" */
  onCreateReturn?: () => void;
  /** Called when user wants to verify a return (opens verify modal) */
  onVerifyReturn?: (returnId: string) => void;
}

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const ReturnsHistoryModal: React.FC<ReturnsHistoryModalProps> = ({
  open,
  onOpenChange,
  prefillSearch = '',
  onCreateReturn,
  onVerifyReturn,
}) => {
  const [returns, setReturns]         = useState<any[]>([]);
  const [loading, setLoading]         = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage]               = useState(1);
  const [totalPages, setTotalPages]   = useState(1);
  const [total, setTotal]             = useState(0);

  // ── Chained modal state ────────────────────
  const [verifyModalOpen, setVerifyModalOpen]   = useState(false);
  const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);
  const [cnModalOpen, setCnModalOpen]           = useState(false);

  // ── Reset on open ──────────────────────────
  useEffect(() => {
    if (!open) {
      setReturns([]);
      setPage(1);
      setTotalPages(1);
      setTotal(0);
    }
  }, [open]);

  // ── Pre-fill search ────────────────────────
  useEffect(() => {
    if (open && prefillSearch) setSearchQuery(prefillSearch);
  }, [open, prefillSearch]);

  // ── Fetch ──────────────────────────────────
  const fetchReturns = useCallback(async (p = 1, query = searchQuery) => {
    setLoading(true);
    try {
      const res: any = await pharmacyApi.getPharmacyReturns({
        page: p,
        limit: PAGE_SIZE,
        invoiceNumber: query || undefined,
        patientName:   query || undefined,
        patientPhone:  query || undefined,
      });
      // API returns response.data.data which is { data: [...], total, totalPages, ... }
      const rows        = Array.isArray(res) ? res : (res?.data ?? res ?? []);
      const pages       = res?.totalPages ?? 1;
      const totalCount  = res?.total ?? rows.length;
      setReturns(rows);
      setTotalPages(pages);
      setTotal(totalCount);
    } catch {
      toast.error('Failed to load returns');
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (open) fetchReturns(page);
  }, [open, page]);

  // ── Helpers ────────────────────────────────
  const fmtDate  = (d: string) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;

  const handleSearch = () => {
    setPage(1);
    fetchReturns(1, searchQuery);
  };

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[98vw] max-h-[95vh] h-[95vh] p-0 flex flex-col overflow-hidden rounded-xl">

        {/* ── Header ── */}
        <DialogHeader className="bg-white border-b border-slate-200 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <RotateCcw size={16} className="text-orange-600" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-bold text-slate-800">
                Returns History
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                {total > 0 ? `${total} return${total !== 1 ? 's' : ''} found` : 'All pharmacy medicine returns'}
              </DialogDescription>
            </div>
            {onCreateReturn && (
              <Button
                size="sm"
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold h-8 mr-8"
                onClick={() => { onOpenChange(false); onCreateReturn(); }}
              >
                <RotateCcw size={13} className="mr-1.5" /> New Return
              </Button>
            )}
          </div>
        </DialogHeader>

        {/* ── Filter bar — exact match to PharmacySales ── */}
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row gap-3 shrink-0">
          <form
            className="relative flex-1"
            onSubmit={e => { e.preventDefault(); handleSearch(); }}
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <Input
              placeholder="Search by return #, invoice # or patient name / phone…"
              className="pl-9 h-9 bg-white border-slate-200 text-sm"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              autoFocus
            />
          </form>
          <Button
            variant="outline"
            size="sm"
            className="h-9 shrink-0"
            onClick={() => { setPage(1); fetchReturns(1, searchQuery); }}
          >
            <RefreshCw size={13} className="mr-1.5" /> Refresh
          </Button>
        </div>

        {/* ── Table — exact column structure from PharmacySales returns tab ── */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm text-left min-w-[750px]">
            <thead className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3">Return #</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Refund Amt</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <Loader2 className="animate-spin mx-auto mb-3 text-orange-400" size={28} />
                    <p className="text-sm">Loading returns…</p>
                  </td>
                </tr>
              ) : returns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <RotateCcw size={32} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No returns found</p>
                    {searchQuery && (
                      <button
                        className="mt-2 text-xs text-orange-500 hover:underline"
                        onClick={() => { setSearchQuery(''); fetchReturns(1, ''); }}
                      >
                        Clear search
                      </button>
                    )}
                  </td>
                </tr>
              ) : returns.map((ret) => (
                <tr key={ret._id} className="hover:bg-slate-50/80 transition-colors group">

                  {/* Return # */}
                  <td className="px-4 py-3 font-mono text-sm font-bold text-slate-700">
                    {ret.returnNumber || `#${ret._id?.slice(-8)}`}
                  </td>

                  {/* Invoice */}
                  <td className="px-4 py-3 text-slate-600 text-sm">
                    #{ret.invoiceNumber || ret.originalInvoiceNumber || '—'}
                  </td>

                  {/* Patient */}
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-700 text-sm">{ret.patientName || 'Walk-in'}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{ret.patientPhone || ''}</div>
                  </td>

                  {/* Date */}
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {fmtDate(ret.createdAt)}
                  </td>

                  {/* Refund Amt */}
                  <td className="px-4 py-3 text-right font-bold text-red-600 text-sm">
                    {fmtMoney(ret.refundAmount)}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-center">
                    <span className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border',
                      STATUS_STYLES[ret.status] ?? 'bg-slate-100 text-slate-600 border-slate-200',
                    )}>
                      {STATUS_ICONS[ret.status]}
                      {ret.status?.replace(/_/g, ' ') || '—'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {ret.status === 'VERIFICATION_PENDING' && (
                        <Button
                          size="sm"
                          className="h-7 text-[11px] px-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold"
                          onClick={() => {
                            setSelectedReturnId(ret._id);
                            setVerifyModalOpen(true);
                          }}
                        >
                          <ShieldCheck size={11} className="mr-1" /> Verify
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-slate-400 hover:text-orange-600 hover:bg-orange-50"
                        onClick={() => {
                          setSelectedReturnId(ret._id);
                          setVerifyModalOpen(true);
                        }}
                        title="View details"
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

        {/* ── Pagination — same style as PharmacySales ── */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between bg-white shrink-0">
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages} · {total} total
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft size={13} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight size={13} />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>

    {/* ── Chained: Verification modal ── */}
    <ReturnVerificationModal
      open={verifyModalOpen}
      onOpenChange={(v) => {
        setVerifyModalOpen(v);
        // Refresh the list when verify modal closes
        if (!v) fetchReturns(page, searchQuery);
      }}
      returnId={selectedReturnId}
      onVerified={() => {
        // After verification, open credit note modal
        setVerifyModalOpen(false);
        setCnModalOpen(true);
      }}
      onCreditNoteGenerated={() => {
        setVerifyModalOpen(false);
        setCnModalOpen(true);
      }}
    />

    {/* ── Chained: Credit Note modal ── */}
    <CreditNoteModal
      open={cnModalOpen}
      onOpenChange={setCnModalOpen}
      prefillSearch=""
    />
  </>
  );
};

export default ReturnsHistoryModal;
