import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Package,
  ChevronDown,
  ChevronUp,
  Eye,
  Filter,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Pencil,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────

interface AutoOrderMedicine {
  medicineName: string;
  genericName: string;
  category: string;
  composition: string;
  purchaseUnit: string;
  saleUnit: string;
  looseUnit: string;
  packFormula: string;
  conversionFactor: number;
  allowLooseSale: boolean;
}

interface AutoOrderItem {
  medicine: AutoOrderMedicine;
  medicineId: string;
  orderedQuantity: number;
  currentStock: number;
  purchaseUnit: string;
  conversionFactor: number;
  saleUnit: string;
  looseUnit: string;
  packFormula: string;
  allowLooseSale: boolean;
  estimatedUnitPrice: number;
  receivedQuantity: number;
}

interface AutoOrderSupplier {
  supplierId: string;
  supplierName: string;
  contactPerson: string;
  phone: string;
  email: string;
}

interface AutoOrder {
  _id: string;
  orderId: string;
  source: string;
  supplier: AutoOrderSupplier;
  facilityId: string;
  orderDate: string;
  status: string;
  items: AutoOrderItem[];
  itemCount: number;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  stockOrderId?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  verifiedByName?: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  DRAFT:     { label: 'Draft',     className: 'bg-slate-100 text-slate-700 border-slate-200',      icon: FileText     },
  VERIFIED:  { label: 'Verified',  className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  PENDING:   { label: 'Pending',   className: 'bg-amber-50 text-amber-700 border-amber-200',       icon: Clock        },
  REJECTED:  { label: 'Rejected',  className: 'bg-red-50 text-red-700 border-red-200',             icon: AlertCircle  },
  CANCELLED: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 border-rose-200',          icon: XCircle      },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: FileText,
  };
  const Icon = cfg.icon;
  return (
    <Badge
      variant="outline"
      className={`text-[11px] px-2 py-0.5 font-medium flex items-center gap-1 w-fit ${cfg.className}`}
    >
      <Icon size={11} />
      {cfg.label}
    </Badge>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatCurrency(value: number) {
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const totalEstimatedValue = (order: AutoOrder) =>
  order.items.reduce((sum, item) => sum + item.orderedQuantity * item.estimatedUnitPrice, 0);

// Build the exact payload shape that mirrors the GET /pharmacy/auto-orders/:id response
const buildVerifyPayload = (order: AutoOrder) => ({
  _id: order._id,
  orderId: order.orderId,
  source: order.source,
  supplier: order.supplier,
  facilityId: order.facilityId,
  orderDate: order.orderDate,
  status: order.status,
  items: order.items.map((item) => ({
    medicine: item.medicine,
    medicineId: item.medicineId,
    orderedQuantity: item.orderedQuantity,
    currentStock: item.currentStock,
    purchaseUnit: item.purchaseUnit,
    conversionFactor: item.conversionFactor,
    saleUnit: item.saleUnit,
    looseUnit: item.looseUnit,
    packFormula: item.packFormula,
    allowLooseSale: item.allowLooseSale,
    estimatedUnitPrice: item.estimatedUnitPrice,
    receivedQuantity: item.receivedQuantity,
  })),
  itemCount: order.itemCount,
  notes: order.notes,
  createdBy: order.createdBy,
  createdByName: order.createdByName,
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
  ...(order.stockOrderId ? { stockOrderId: order.stockOrderId } : {}),
  ...(order.verifiedAt   ? { verifiedAt: order.verifiedAt }     : {}),
  ...(order.verifiedBy   ? { verifiedBy: order.verifiedBy }     : {}),
  ...(order.verifiedByName ? { verifiedByName: order.verifiedByName } : {}),
});

// ── Main Component ─────────────────────────────────────────────────────────

export default function AutoOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<AutoOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 20,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Detail dialog
  const [detailOrder, setDetailOrder] = useState<AutoOrder | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Verify confirm dialog
  const [verifyTarget, setVerifyTarget] = useState<AutoOrder | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Cancel confirm dialog
  const [cancelTarget, setCancelTarget] = useState<AutoOrder | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchOrders = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      try {
        const params: Record<string, any> = { page, limit: pagination.itemsPerPage };
        if (statusFilter !== 'ALL') params.status = statusFilter;

        const res = await pharmacyApi.getAutoOrders(params);
        const payload = res?.data?.data || res?.data || [];
        const paginationData = res?.data?.pagination || {};

        setOrders(Array.isArray(payload) ? payload : []);
        setPagination((prev) => ({
          ...prev,
          currentPage: paginationData.currentPage ?? page,
          totalPages: paginationData.totalPages ?? 1,
          totalItems: paginationData.totalItems ?? (Array.isArray(payload) ? payload.length : 0),
          itemsPerPage: paginationData.itemsPerPage ?? prev.itemsPerPage,
        }));
      } catch (err) {
        console.error('Failed to fetch auto orders', err);
        toast.error('Failed to load auto orders');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, pagination.itemsPerPage]
  );

  useEffect(() => {
    fetchOrders(1);
  }, [statusFilter]);

  // ── Detail ─────────────────────────────────────────────────────────────

  const openDetail = async (order: AutoOrder) => {
    setDetailLoading(true);
    setDetailOrder(order); // show immediately with list data
    try {
      const fresh = await pharmacyApi.getAutoOrderById(order._id);
      if (fresh) setDetailOrder(fresh as AutoOrder);
    } catch {
      // fall back to list data already set
    } finally {
      setDetailLoading(false);
    }
  };

  // ── Verify ─────────────────────────────────────────────────────────────

  const handleVerify = async () => {
    if (!verifyTarget) return;
    setVerifying(true);
    try {
      // Send back exact same shape as received from GET /pharmacy/auto-orders/:id
      const freshOrder = await pharmacyApi.getAutoOrderById(verifyTarget._id);
      const payload = buildVerifyPayload(freshOrder ?? verifyTarget);
      await pharmacyApi.verifyAutoOrder(verifyTarget._id, payload);
      toast.success(`Order #${verifyTarget.orderId} verified successfully`);
      setVerifyTarget(null);
      // Refresh list and close detail if open
      fetchOrders(pagination.currentPage);
      if (detailOrder?._id === verifyTarget._id) setDetailOrder(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to verify order');
    } finally {
      setVerifying(false);
    }
  };

  // ── Cancel ─────────────────────────────────────────────────────────────

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await pharmacyApi.cancelAutoOrder(cancelTarget._id);
      toast.success(`Order #${cancelTarget.orderId} cancelled successfully`);
      setCancelTarget(null);
      fetchOrders(pagination.currentPage);
      if (detailOrder?._id === cancelTarget._id) setDetailOrder(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  // ── Filtered list ──────────────────────────────────────────────────────

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.orderId?.toLowerCase().includes(q) ||
      o.supplier?.supplierName?.toLowerCase().includes(q) ||
      o.items?.some((i) => i.medicine?.medicineName?.toLowerCase().includes(q))
    );
  });

  const canVerify = (status: string) => status === 'DRAFT';
  const canCancel = (status: string) => status === 'DRAFT';

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-slate-50/50 pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Auto Orders"
        description="System-generated purchase orders based on low stock thresholds"
        titleIcon={<Zap size={22} className="text-teal-600" />}
        onBack={() => navigate('/pharmacy')}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchOrders(pagination.currentPage)}
            className="gap-2 border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Auto Orders', value: pagination.totalItems,                                         icon: Zap,         color: 'text-teal-600',    bg: 'bg-teal-50'   },
          { label: 'Draft',             value: orders.filter((o) => o.status === 'DRAFT').length,             icon: FileText,    color: 'text-slate-600',   bg: 'bg-slate-100' },
          { label: 'Verified',          value: orders.filter((o) => o.status === 'VERIFIED').length,          icon: CheckCircle2,color: 'text-emerald-600', bg: 'bg-emerald-50'},
          { label: 'Total Items',       value: orders.reduce((sum, o) => sum + (o.itemCount ?? 0), 0),        icon: Package,     color: 'text-blue-600',    bg: 'bg-blue-50'   },
        ].map((kpi, idx) => (
          <Card key={idx} className="border-slate-200/60 shadow-sm">
            <CardContent className="p-4">
              <div className={`p-2 rounded-lg ${kpi.bg} ${kpi.color} w-fit mb-3`}>
                <kpi.icon size={16} />
              </div>
              <p className="text-2xl font-bold text-slate-800">{kpi.value}</p>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mt-1">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card className="border-slate-200/60 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-slate-800">
                <Zap className="text-teal-600" size={16} />
                Auto-Reorder Purchase Orders
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {pagination.totalItems} orders generated by the auto-reorder system
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <Input
                  placeholder="Search orders, suppliers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-sm bg-white border-slate-200 focus-visible:ring-teal-500"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-36 text-sm border-slate-200 bg-white">
                  <Filter size={13} className="mr-1 text-slate-400" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="VERIFIED">Verified</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                <TableHead className="w-8" />
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Order ID</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Supplier</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Order Date</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Items</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Est. Value</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Created By</TableHead>
                <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-16 text-center text-sm text-slate-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-teal-500" />
                    Loading auto orders...
                  </TableCell>
                </TableRow>
              ) : filteredOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Zap size={32} className="text-slate-300" />
                      <p className="text-sm font-medium text-slate-500">No auto orders found</p>
                      <p className="text-xs text-slate-400">
                        {searchQuery || statusFilter !== 'ALL'
                          ? 'Try adjusting your filters'
                          : 'Auto orders will appear here when stock falls below threshold'}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredOrders.map((order) => (
                  <React.Fragment key={order._id}>
                    <TableRow
                      className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                      onClick={() => setExpandedRow(expandedRow === order._id ? null : order._id)}
                    >
                      <TableCell className="py-3.5 pl-4">
                        <button className="text-slate-400 hover:text-teal-600 transition-colors">
                          {expandedRow === order._id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      </TableCell>

                      <TableCell className="py-3.5 font-semibold text-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded">AUTO</span>
                          #{order.orderId}
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-700 text-sm">{order.supplier?.supplierName}</span>
                          <span className="text-[11px] text-slate-400">{order.supplier?.contactPerson}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 text-slate-600 text-sm">{formatDate(order.orderDate)}</TableCell>

                      <TableCell className="py-3.5 text-center">
                        <span className="text-sm font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                          {order.itemCount}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5 text-right font-semibold text-slate-700 text-sm">
                        {formatCurrency(totalEstimatedValue(order))}
                      </TableCell>

                      <TableCell className="py-3.5">
                        <StatusBadge status={order.status} />
                      </TableCell>

                      <TableCell className="py-3.5 text-xs text-slate-500">{order.createdByName}</TableCell>

                      <TableCell className="py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* View */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs text-teal-600 hover:bg-teal-50 hover:text-teal-700"
                            onClick={(e) => { e.stopPropagation(); openDetail(order); }}
                          >
                            <Eye size={13} className="mr-1" /> View
                          </Button>

                          {/* Edit — only DRAFT */}
                          {order.status === 'DRAFT' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-slate-600 hover:bg-slate-100"
                              onClick={(e) => { e.stopPropagation(); navigate(`/pharmacy/auto-orders/${order._id}/edit`); }}
                            >
                              <Pencil size={13} className="mr-1" /> Edit
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Inline expanded items */}
                    {expandedRow === order._id && (
                      <TableRow className="bg-slate-50/40">
                        <TableCell colSpan={9} className="py-0">
                          <div className="px-6 py-4 border-t border-slate-100">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Order Items</p>
                            <div className="rounded-lg border border-slate-200 overflow-hidden">
                              <table className="w-full text-sm">
                                <thead className="bg-slate-100/80">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-[11px] font-semibold text-slate-500 uppercase">Medicine</th>
                                    <th className="px-4 py-2 text-left text-[11px] font-semibold text-slate-500 uppercase">Category</th>
                                    <th className="px-4 py-2 text-left text-[11px] font-semibold text-slate-500 uppercase">Unit</th>
                                    <th className="px-4 py-2 text-right text-[11px] font-semibold text-slate-500 uppercase">Curr. Stock</th>
                                    <th className="px-4 py-2 text-right text-[11px] font-semibold text-slate-500 uppercase">Ordered Qty</th>
                                    <th className="px-4 py-2 text-right text-[11px] font-semibold text-slate-500 uppercase">Unit Price</th>
                                    <th className="px-4 py-2 text-right text-[11px] font-semibold text-slate-500 uppercase">Total</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                  {order.items.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50">
                                      <td className="px-4 py-3">
                                        <p className="font-medium text-slate-700">{item.medicine?.medicineName}</p>
                                        <p className="text-[11px] text-slate-400">{item.medicine?.genericName}</p>
                                      </td>
                                      <td className="px-4 py-3">
                                        <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                                          {item.medicine?.category}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-3 text-slate-600 text-xs">{item.purchaseUnit}</td>
                                      <td className="px-4 py-3 text-right">
                                        <span className={`text-xs font-semibold ${item.currentStock === 0 ? 'text-red-600' : 'text-slate-600'}`}>
                                          {item.currentStock}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-right font-bold text-slate-800">{item.orderedQuantity}</td>
                                      <td className="px-4 py-3 text-right text-slate-600 text-xs">{formatCurrency(item.estimatedUnitPrice)}</td>
                                      <td className="px-4 py-3 text-right font-semibold text-slate-700">
                                        {formatCurrency(item.orderedQuantity * item.estimatedUnitPrice)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            {order.notes && (
                              <p className="mt-3 text-xs text-slate-500 italic">
                                <span className="font-semibold text-slate-600">Note:</span> {order.notes}
                              </p>
                            )}
                            {order.verifiedByName && (
                              <p className="mt-1 text-xs text-emerald-600">
                                Verified by <span className="font-semibold">{order.verifiedByName}</span>
                                {order.verifiedAt && <> on {formatDate(order.verifiedAt)}</>}
                              </p>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-slate-500">
              Showing {(pagination.currentPage - 1) * pagination.itemsPerPage + 1}–
              {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of{' '}
              {pagination.totalItems} orders
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.currentPage === 1}
                onClick={() => fetchOrders(pagination.currentPage - 1)}
                className="h-8 w-8 p-0 border-slate-200"
              >
                <ChevronLeft size={14} />
              </Button>
              <span className="text-xs text-slate-600 px-3 font-medium">
                {pagination.currentPage} / {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.currentPage === pagination.totalPages}
                onClick={() => fetchOrders(pagination.currentPage + 1)}
                className="h-8 w-8 p-0 border-slate-200"
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* ── Detail Dialog ─────────────────────────────────────────────── */}
      <Dialog open={!!detailOrder} onOpenChange={() => setDetailOrder(null)}>
        <DialogContent className="max-w-2xl w-full p-0 gap-0 flex flex-col max-h-[90vh] overflow-hidden">
          {/* Fixed header */}
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 shrink-0">
            <DialogTitle className="flex items-center gap-2 text-slate-800">
              <Zap size={18} className="text-teal-600" />
              Auto Order #{detailOrder?.orderId}
            </DialogTitle>
            {detailOrder && (
              <div className="flex items-center gap-3 mt-2">
                <StatusBadge status={detailOrder.status} />
                <span className="text-xs text-slate-500">{formatDate(detailOrder.orderDate)}</span>
                {detailLoading && (
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Loader2 size={11} className="animate-spin" /> Refreshing...
                  </span>
                )}
              </div>
            )}
          </DialogHeader>

          {/* Scrollable body */}
          {detailOrder && (
            <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
              {/* Supplier */}
              <div className="rounded-lg border border-slate-200 p-4 mb-4 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Supplier</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-[11px] text-slate-400 mb-0.5">Name</p>
                    <p className="font-semibold text-slate-700">{detailOrder.supplier?.supplierName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 mb-0.5">Contact</p>
                    <p className="text-slate-700">{detailOrder.supplier?.contactPerson}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 mb-0.5">Phone</p>
                    <p className="text-slate-700">{detailOrder.supplier?.phone}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 mb-0.5">Email</p>
                    <p className="text-slate-700">{detailOrder.supplier?.email}</p>
                  </div>
                </div>
              </div>

              {/* Items */}
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Items ({detailOrder.itemCount})
              </p>
              <div className="space-y-3 mb-4">
                {detailOrder.items.map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 p-4 bg-white">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{item.medicine?.medicineName}</p>
                        <p className="text-xs text-slate-500">{item.medicine?.genericName}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.medicine?.composition}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200 shrink-0">
                        {item.medicine?.category}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-xs mt-3 pt-3 border-t border-slate-100">
                      <div>
                        <p className="text-slate-400 mb-0.5">Current Stock</p>
                        <p className={`font-bold ${item.currentStock === 0 ? 'text-red-600' : 'text-slate-700'}`}>
                          {item.currentStock} {item.purchaseUnit}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 mb-0.5">Ordered Qty</p>
                        <p className="font-bold text-slate-800">{item.orderedQuantity} {item.purchaseUnit}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 mb-0.5">Est. Value</p>
                        <p className="font-bold text-teal-700">
                          {formatCurrency(item.orderedQuantity * item.estimatedUnitPrice)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="rounded-lg bg-teal-50 border border-teal-100 px-4 py-3 flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-teal-800">Total Estimated Value</p>
                <p className="text-lg font-bold text-teal-700">{formatCurrency(totalEstimatedValue(detailOrder))}</p>
              </div>

              {/* Notes */}
              {detailOrder.notes && (
                <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 mb-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Notes</p>
                  <p className="text-sm text-slate-600">{detailOrder.notes}</p>
                </div>
              )}

              {/* Verification info */}
              {detailOrder.verifiedByName && (
                <div className="rounded-lg border border-emerald-100 p-3 bg-emerald-50/50 flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <p className="text-xs text-emerald-700">
                    Verified by <span className="font-semibold">{detailOrder.verifiedByName}</span>
                    {detailOrder.verifiedAt && <> on {formatDate(detailOrder.verifiedAt)}</>}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Fixed footer */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {/* Edit — only DRAFT */}
              {detailOrder?.status === 'DRAFT' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2 border-slate-200 text-slate-700"
                  onClick={() => {
                    navigate(`/pharmacy/auto-orders/${detailOrder._id}/edit`);
                    setDetailOrder(null);
                  }}
                >
                  <Pencil size={13} /> Edit Order
                </Button>
              )}
              {/* Verify */}
              {detailOrder && canVerify(detailOrder.status) && (
                <Button
                  size="sm"
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    setVerifyTarget(detailOrder);
                    setDetailOrder(null);
                  }}
                >
                  <ShieldCheck size={13} /> Verify Order
                </Button>
              )}
              {/* Cancel */}
              {detailOrder && canCancel(detailOrder.status) && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => {
                    setCancelTarget(detailOrder);
                    setDetailOrder(null);
                  }}
                >
                  <XCircle size={13} /> Cancel Order
                </Button>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDetailOrder(null)}
              className="border-slate-200"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Verify Confirm Dialog ─────────────────────────────────────── */}
      <AlertDialog open={!!verifyTarget} onOpenChange={(open) => { if (!open) setVerifyTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-emerald-600" />
              Verify Auto Order #{verifyTarget?.orderId}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to verify this order? Once verified, the purchase order will be confirmed and processed for{' '}
              <span className="font-semibold text-slate-700">{verifyTarget?.supplier?.supplierName}</span>{' '}
              ({verifyTarget?.itemCount} item{verifyTarget?.itemCount !== 1 ? 's' : ''}). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={verifying}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleVerify}
              disabled={verifying}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              {verifying
                ? <><Loader2 size={13} className="animate-spin" /> Verifying...</>
                : <><ShieldCheck size={13} /> Confirm Verify</>
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Cancel Confirm Dialog ─────────────────────────────────────── */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => { if (!open) setCancelTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <XCircle size={18} className="text-rose-600" />
              Cancel Auto Order #{cancelTarget?.orderId}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the order from{' '}
              <span className="font-semibold text-slate-700">{cancelTarget?.supplier?.supplierName}</span>{' '}
              containing {cancelTarget?.itemCount} item(s). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Go Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={cancelling}
              className="bg-rose-600 hover:bg-rose-700 text-white gap-2"
            >
              {cancelling
                ? <><Loader2 size={13} className="animate-spin" /> Cancelling...</>
                : <><XCircle size={13} /> Confirm Cancel</>
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
