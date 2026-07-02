import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Calendar, Filter, Eye, RotateCcw, ReceiptIndianRupee,
  FileText, Activity, RefreshCw, ArrowLeft, CreditCard,
  ChevronLeft, ChevronRight, X, CheckCircle2, Clock, XCircle, AlertCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Tab = 'sales' | 'returns' | 'credit-notes';

const STATUS_STYLES: Record<string, string> = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PARTIALLY_RETURNED: 'bg-amber-50 text-amber-700 border-amber-200',
  FULLY_RETURNED: 'bg-red-50 text-red-700 border-red-200',
  VERIFICATION_PENDING: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  VERIFIED: 'bg-green-50 text-green-700 border-green-200',
  PARTIALLY_VERIFIED: 'bg-blue-50 text-blue-700 border-blue-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PARTIALLY_USED: 'bg-blue-50 text-blue-700 border-blue-200',
  FULLY_USED: 'bg-slate-100 text-slate-500 border-slate-200',
  REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
  EXPIRED: 'bg-red-50 text-red-400 border-red-100',
};

const StatusBadge = ({ status }: { status: string }) => (
  <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border', STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600 border-slate-200')}>
    {status?.replace(/_/g, ' ')}
  </span>
);

const RETURN_STATUS_ICONS: Record<string, React.ReactNode> = {
  VERIFICATION_PENDING: <Clock size={12} className="mr-1" />,
  VERIFIED: <CheckCircle2 size={12} className="mr-1" />,
  REJECTED: <XCircle size={12} className="mr-1" />,
  PARTIALLY_VERIFIED: <AlertCircle size={12} className="mr-1" />,
};

const PAGE_SIZE = 20;

const PharmacySales = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('sales');

  // Sales
  const [sales, setSales] = useState<any[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesSearch, setSalesSearch] = useState('');
  const [salesPage, setSalesPage] = useState(1);
  const [salesTotalPages, setSalesTotalPages] = useState(1);

  // Returns
  const [returns, setReturns] = useState<any[]>([]);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsSearch, setReturnsSearch] = useState('');
  const [returnsPage, setReturnsPage] = useState(1);
  const [returnsTotalPages, setReturnsTotalPages] = useState(1);

  // Credit Notes
  const [creditNotes, setCreditNotes] = useState<any[]>([]);
  const [cnLoading, setCnLoading] = useState(false);
  const [cnSearch, setCnSearch] = useState('');
  const [cnStatusFilter, setCnStatusFilter] = useState('');
  const [cnPage, setCnPage] = useState(1);
  const [cnTotalPages, setCnTotalPages] = useState(1);

  const fetchSales = useCallback(async (page = 1) => {
    setSalesLoading(true);
    try {
      const res = await pharmacyApi.getPharmacySales({ page, limit: PAGE_SIZE, invoiceNumber: salesSearch || undefined });
      setSales(res?.data || []);
      setSalesTotalPages(res?.totalPages || 1);
    } catch {
      toast.error('Failed to fetch sales');
    } finally {
      setSalesLoading(false);
    }
  }, [salesSearch]);

  const fetchReturns = useCallback(async (page = 1) => {
    setReturnsLoading(true);
    try {
      const res = await pharmacyApi.getPharmacyReturns({ page, limit: PAGE_SIZE, invoiceNumber: returnsSearch || undefined });
      setReturns(res?.data || []);
      setReturnsTotalPages(res?.totalPages || 1);
    } catch {
      toast.error('Failed to fetch returns');
    } finally {
      setReturnsLoading(false);
    }
  }, [returnsSearch]);

  const fetchCreditNotes = useCallback(async (page = 1) => {
    setCnLoading(true);
    try {
      const res = await pharmacyApi.getCreditNoteList({
        page,
        limit: PAGE_SIZE,
        creditNoteNumber: cnSearch || undefined,
        status: cnStatusFilter || undefined,
      });
      setCreditNotes(res?.data || []);
      setCnTotalPages(res?.totalPages || 1);
    } catch {
      toast.error('Failed to fetch credit notes');
    } finally {
      setCnLoading(false);
    }
  }, [cnSearch, cnStatusFilter]);

  useEffect(() => {
    if (activeTab === 'sales') fetchSales(salesPage);
    else if (activeTab === 'returns') fetchReturns(returnsPage);
    else fetchCreditNotes(cnPage);
  }, [activeTab, salesPage, returnsPage, cnPage]);

  const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const fmtMoney = (n: number) => `₹${(n || 0).toFixed(2)}`;

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'sales', label: 'Sales History', icon: <ReceiptIndianRupee size={14} /> },
    { key: 'returns', label: 'Returns', icon: <RotateCcw size={14} /> },
    { key: 'credit-notes', label: 'Credit Notes', icon: <CreditCard size={14} /> },
  ];

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-gradient-to-br from-slate-50 to-slate-100/80">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex flex-col sm:flex-row items-start sm:items-center gap-3 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3 flex-1">
          <Button variant="ghost" size="icon" onClick={() => navigate('/pharmacy')} className="text-slate-500 hover:text-slate-800 shrink-0 h-8 w-8">
            <ArrowLeft size={18} />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <RotateCcw className="text-orange-500" size={20} />
              Sales Return & Credit Note Management
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">Invoice returns, pharmacist verification, credit notes & refunds</p>
          </div>
        </div>
        <Button
          className="bg-orange-500 hover:bg-orange-600 text-white shadow-sm h-9 text-sm shrink-0"
          onClick={() => navigate('/pharmacy/sales/return/create')}
        >
          <RotateCcw size={14} className="mr-2" /> New Return
        </Button>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6">
        <div className="flex gap-0 -mb-px">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                activeTab === t.key
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 md:p-6">

        {/* ── SALES TAB ── */}
        {activeTab === 'sales' && (
          <Card className="border-slate-200 shadow-sm overflow-hidden h-full flex flex-col bg-white">
            {/* Filter bar */}
            <div className="p-3 md:p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 bg-slate-50/50">
              <form
                className="relative flex-1"
                onSubmit={e => { e.preventDefault(); setSalesPage(1); fetchSales(1); }}
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <Input
                  placeholder="Search by invoice# or patient…"
                  className="pl-9 h-9 bg-white border-slate-200 text-sm"
                  value={salesSearch}
                  onChange={e => setSalesSearch(e.target.value)}
                />
              </form>
              <Button variant="outline" size="sm" onClick={() => { setSalesPage(1); fetchSales(1); }} className="h-9">
                <RefreshCw size={14} className="mr-2" /> Refresh
              </Button>
            </div>
            {/* Table */}
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm text-left min-w-[700px]">
                <thead className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-100 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3 text-center">Items</th>
                    <th className="px-4 py-3 text-right">Grand Total</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {salesLoading ? (
                    <tr><td colSpan={6} className="p-10 text-center text-slate-400"><Activity className="animate-spin mx-auto mb-2 text-orange-400" size={24} /><p className="text-sm">Loading sales…</p></td></tr>
                  ) : sales.length === 0 ? (
                    <tr><td colSpan={6} className="p-10 text-center text-slate-400"><FileText size={32} className="mx-auto mb-2 opacity-40" /><p>No sales found</p></td></tr>
                  ) : sales.map((sale) => (
                    <tr key={sale._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 text-sm">#{sale.invoiceNumber}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{fmtDate(sale.invoiceDate)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700 text-sm">{sale.patientName || 'Walk-in'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{sale.patientPhone || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="bg-slate-100 text-slate-600 text-xs font-mono px-2 py-0.5 rounded-full">{sale.items?.length || 0}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-800">
                        {fmtMoney(sale.grandTotal)}
                      </td>
                      <td className="px-4 py-3 text-center space-y-1 flex flex-col items-center">
                        <StatusBadge status={sale.sale_status || sale.status} />
                        {sale.return_status && sale.return_status !== 'NOT_RETURNED' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold border bg-orange-50 text-orange-700 border-orange-200">
                            {sale.return_status.replace(/_/g, ' ')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-[11px] px-2 border-orange-200 text-orange-600 hover:bg-orange-50"
                            onClick={() => navigate(`/pharmacy/sales/return/create?invoiceId=${sale._id}&invoiceNumber=${sale.invoiceNumber}`)}
                            disabled={sale.status === 'FULLY_RETURNED' || sale.return_status === 'FULLY_RETURNED'}
                          >
                            <RotateCcw size={12} className="mr-1" /> Return
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            <Pagination page={salesPage} totalPages={salesTotalPages} onPageChange={p => { setSalesPage(p); fetchSales(p); }} />
          </Card>
        )}

        {/* ── RETURNS TAB ── */}
        {activeTab === 'returns' && (
          <Card className="border-slate-200 shadow-sm overflow-hidden h-full flex flex-col bg-white">
            <div className="p-3 md:p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 bg-slate-50/50">
              <form
                className="relative flex-1"
                onSubmit={e => { e.preventDefault(); setReturnsPage(1); fetchReturns(1); }}
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <Input
                  placeholder="Search by return# or invoice#…"
                  className="pl-9 h-9 bg-white border-slate-200 text-sm"
                  value={returnsSearch}
                  onChange={e => setReturnsSearch(e.target.value)}
                />
              </form>
              <Button variant="outline" size="sm" onClick={() => { setReturnsPage(1); fetchReturns(1); }} className="h-9">
                <RefreshCw size={14} className="mr-2" /> Refresh
              </Button>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm text-left min-w-[700px]">
                <thead className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-100 sticky top-0">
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
                  {returnsLoading ? (
                    <tr><td colSpan={7} className="p-10 text-center text-slate-400"><Activity className="animate-spin mx-auto mb-2 text-orange-400" size={24} /></td></tr>
                  ) : returns.length === 0 ? (
                    <tr><td colSpan={7} className="p-10 text-center text-slate-400"><RotateCcw size={32} className="mx-auto mb-2 opacity-40" /><p>No returns found</p></td></tr>
                  ) : returns.map((ret) => (
                    <tr key={ret._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3 font-mono text-sm font-bold text-slate-700">{ret.returnNumber || `#${ret._id?.slice(-8)}`}</td>
                      <td className="px-4 py-3 text-slate-600 text-sm">#{ret.invoiceNumber}</td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-slate-700">{ret.patientName || '—'}</div>
                        <div className="text-[10px] text-slate-400">{ret.patientPhone || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{fmtDate(ret.createdAt)}</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">{fmtMoney(ret.refundAmount)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border', STATUS_STYLES[ret.status] ?? 'bg-slate-100 text-slate-600 border-slate-200')}>
                          {RETURN_STATUS_ICONS[ret.status]} {ret.status?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {ret.status === 'VERIFICATION_PENDING' && (
                            <Button
                              size="sm"
                              className="h-7 text-[11px] px-2 bg-emerald-500 hover:bg-emerald-600 text-white"
                              onClick={() => navigate(`/pharmacy/sales/return/${ret._id}/verify`)}
                            >
                              <CheckCircle2 size={11} className="mr-1" /> Verify
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-500 hover:text-orange-600"
                            onClick={() => navigate(`/pharmacy/sales/return/${ret._id}/verify`)}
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
            <Pagination page={returnsPage} totalPages={returnsTotalPages} onPageChange={p => { setReturnsPage(p); fetchReturns(p); }} />
          </Card>
        )}

        {/* ── CREDIT NOTES TAB ── */}
        {activeTab === 'credit-notes' && (
          <Card className="border-slate-200 shadow-sm overflow-hidden h-full flex flex-col bg-white">
            <div className="p-3 md:p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 bg-slate-50/50">
              <form
                className="relative flex-1"
                onSubmit={e => { e.preventDefault(); setCnPage(1); fetchCreditNotes(1); }}
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <Input
                  placeholder="Search by CN# or patient…"
                  className="pl-9 h-9 bg-white border-slate-200 text-sm"
                  value={cnSearch}
                  onChange={e => setCnSearch(e.target.value)}
                />
              </form>
              <select
                className="border border-slate-200 rounded-md px-3 h-9 text-sm text-slate-600 bg-white focus:outline-none focus:ring-1 focus:ring-orange-400 min-w-[140px]"
                value={cnStatusFilter}
                onChange={e => { setCnStatusFilter(e.target.value); setCnPage(1); }}
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PARTIALLY_USED">Partially Used</option>
                <option value="FULLY_USED">Fully Used</option>
                <option value="REFUNDED">Refunded</option>
                <option value="EXPIRED">Expired</option>
              </select>
              <Button variant="outline" size="sm" onClick={() => { setCnPage(1); fetchCreditNotes(1); }} className="h-9">
                <RefreshCw size={14} className="mr-2" /> Refresh
              </Button>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm text-left min-w-[700px]">
                <thead className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide bg-slate-50 border-b border-slate-100 sticky top-0">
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
                    <tr><td colSpan={7} className="p-10 text-center text-slate-400"><Activity className="animate-spin mx-auto mb-2 text-orange-400" size={24} /></td></tr>
                  ) : creditNotes.length === 0 ? (
                    <tr><td colSpan={7} className="p-10 text-center text-slate-400"><CreditCard size={32} className="mx-auto mb-2 opacity-40" /><p>No credit notes found</p></td></tr>
                  ) : creditNotes.map((cn) => (
                    <tr key={cn._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3 font-mono font-bold text-slate-700 text-sm">{cn.creditNoteNumber}</td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-slate-700">{cn.patientName || '—'}</div>
                        <div className="text-[10px] text-slate-400">{cn.patientPhone || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700">{fmtMoney(cn.creditAmount)}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">{fmtMoney(cn.remainingAmount)}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{fmtDate(cn.createdAt)}</td>
                      <td className="px-4 py-3 text-center"><StatusBadge status={cn.status} /></td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {(cn.status === 'ACTIVE' || cn.status === 'PARTIALLY_USED') && cn.remainingAmount > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 text-orange-600 border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                              onClick={async () => {
                                if (window.confirm(`Refund remaining balance of ₹${cn.remainingAmount.toFixed(2)} to customer?`)) {
                                  try {
                                    await pharmacyApi.refundCreditNoteBalance(cn._id);
                                    toast.success('Credit Note refunded successfully');
                                    fetchCreditNotes(cnPage);
                                  } catch (error: any) {
                                    toast.error(error?.response?.data?.message || 'Failed to refund credit note');
                                  }
                                }
                              }}
                            >
                              Refund
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-500 hover:text-emerald-600"
                            onClick={() => navigate(`/pharmacy/credit-notes/${cn._id}`)}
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
            <Pagination page={cnPage} totalPages={cnTotalPages} onPageChange={p => { setCnPage(p); fetchCreditNotes(p); }} />
          </Card>
        )}
      </div>
    </div>
  );
};

// ─── Pagination Component ─────────────────────────────────────────────────────

const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}) => {
  if (totalPages <= 1) return null;
  return (
    <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between bg-white">
      <span className="text-xs text-slate-500">
        Page {page} of {totalPages}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={13} />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight size={13} />
        </Button>
      </div>
    </div>
  );
};

export default PharmacySales;
