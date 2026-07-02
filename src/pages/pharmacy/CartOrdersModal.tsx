import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  IndianRupee,
  Loader2,
  PackageOpen,
  Pill,
  RefreshCw,
  Search,
  ShoppingCart,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import {
  PharmacyCartItem,
  PharmacyCartOrder,
  PharmacyCartQueryResult,
} from '@/types/pharmacy';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

const parseNumber = (value: number | string | null | undefined) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const getItemUnitPrice = (item: PharmacyCartItem) => {
  if (item.salePrice !== undefined && item.salePrice !== null) {
    return parseNumber(item.salePrice);
  }
  return parseNumber(item.price);
};

const formatDateTime = (value?: string) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const buildCartSearchParams = (value: string): { name?: string; phone?: string } | undefined => {
  const trimmedValue = value.trim();
  if (!trimmedValue) return undefined;
  if (/^[\d\s()+-]+$/.test(trimmedValue)) {
    const normalizedPhone = trimmedValue.replace(/\D/g, '');
    if (normalizedPhone) return { phone: normalizedPhone };
  }
  return { name: trimmedValue };
};

const emptyCartData: PharmacyCartQueryResult = {
  mode: 'items',
  orders: [],
  items: [],
};

interface CartOrdersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CartOrdersModal: React.FC<CartOrdersModalProps> = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [cartData, setCartData] = useState<PharmacyCartQueryResult>(emptyCartData);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const isInitialLoadRef = useRef(true);
  const latestRequestRef = useRef(0);

  // Reset when modal opens
  useEffect(() => {
    if (open) {
      setSearchInput('');
      setAppliedSearch('');
      setHasLoaded(false);
      isInitialLoadRef.current = true;
      setRefreshKey(prev => prev + 1);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const trimmedSearch = searchInput.trim();
    const requestId = latestRequestRef.current + 1;
    const debounceDelay = isInitialLoadRef.current ? 0 : 350;
    const queryParams = buildCartSearchParams(trimmedSearch);

    latestRequestRef.current = requestId;

    const timer = window.setTimeout(() => {
      const loadCartOrders = async () => {
        setLoading(true);
        setErrorMessage('');

        try {
          const data = await pharmacyApi.getCartOrders(queryParams);
          if (latestRequestRef.current === requestId) {
            setCartData(data);
            setAppliedSearch(trimmedSearch);
          }
        } catch (error) {
          if (latestRequestRef.current === requestId) {
            console.error('Failed to fetch cart orders:', error);
            setCartData(emptyCartData);
            setAppliedSearch(trimmedSearch);
            setErrorMessage(trimmedSearch ? 'Unable to fetch cart items for the current filter.' : 'Unable to fetch cart items.');
            toast.error('Failed to fetch cart orders');
          }
        } finally {
          if (latestRequestRef.current === requestId) {
            setLoading(false);
            setHasLoaded(true);
            isInitialLoadRef.current = false;
          }
        }
      };

      void loadCartOrders();
    }, debounceDelay);

    return () => window.clearTimeout(timer);
  }, [open, refreshKey, searchInput]);

  const handleSearch = () => setRefreshKey(prev => prev + 1);
  const handleRefresh = () => setRefreshKey(prev => prev + 1);

  const handleCancelCart = async (cartId: string) => {
    if (confirm('Are you sure you want to cancel this cart? The reserved stock will be restored.')) {
      try {
        await pharmacyApi.cancelCart(cartId);
        toast.success('Cart cancelled successfully');
        handleRefresh();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to cancel cart');
      }
    }
  };

  const displayItems = cartData.items;
  const noResults = displayItems.length === 0 && cartData.orders.length === 0;

  const renderCartItemsTable = (items: PharmacyCartItem[]) => (
    <div className="overflow-x-auto border border-slate-200 rounded-md">
      <Table>
        <TableHeader className="bg-slate-50 sticky top-0">
          <TableRow>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Medicine</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-center">Batch</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Quantity</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">MRP</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Allocated Batches</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, idx) => (
            <TableRow key={`cart-item-${item.cartItemId || idx}`} className="hover:bg-slate-50/50">
              <TableCell className="px-4 py-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 text-xs">{item.medicineName}</div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4">{item.saleUnit}</Badge>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 bg-slate-100">{item.isLoose ? 'Loose' : 'Packed'}</Badge>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 text-center">
                <span className="font-mono text-xs text-slate-600">{item.batchId || 'N/A'}</span>
              </TableCell>
              <TableCell className="px-4 py-3 text-right font-medium text-slate-700 text-xs">{item.quantity}</TableCell>
              <TableCell className="px-4 py-3 text-right font-bold text-slate-800 text-xs">{formatCurrency(parseNumber(item.total))}</TableCell>
              <TableCell className="px-4 py-3">
                <div className="space-y-1">
                  {item.allocatedBatches?.length ? (
                    item.allocatedBatches.map((batch) => (
                      <div key={`alloc-${batch.batchId}-${batch.baseQuantity}`} className="text-[10px] text-slate-600">
                        <span className="font-mono font-bold text-slate-700">{batch.batchId}</span> ({batch.baseQuantity} {batch.isLoose ? 'Loose' : 'Packed'})
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-400">No allocations</span>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  const renderCartOrdersTable = (orders: PharmacyCartOrder[]) => (
    <div className="overflow-x-auto border border-slate-200 rounded-md">
      <Table>
        <TableHeader className="bg-slate-50 sticky top-0">
          <TableRow>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Patient</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Phone</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Doctor</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Items</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Subtotal</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Discount</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Grand total</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Status</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3">Updated</TableHead>
            <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-4 py-3 text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow
              key={order._id}
              className="hover:bg-slate-50/50 cursor-pointer"
              onClick={() => {
                onOpenChange(false);
                navigate(`/pharmacy/cart-orders/${order._id}`);
              }}
            >
              <TableCell className="px-4 py-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 text-xs">{order.patientName || 'Unnamed customer'}</div>
                  {order.patientAddress ? (
                    <div className="max-w-[240px] truncate text-[10px] text-slate-500">{order.patientAddress}</div>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 text-xs text-slate-600">{order.patientPhone || 'N/A'}</TableCell>
              <TableCell className="px-4 py-3 text-xs text-slate-600">{order.doctorName || 'Self / Outside Doctor'}</TableCell>
              <TableCell className="px-4 py-3 text-right font-medium text-slate-700 text-xs">{order.items.length}</TableCell>
              <TableCell className="px-4 py-3 text-right text-xs text-slate-600">{formatCurrency(parseNumber(order.subtotal))}</TableCell>
              <TableCell className="px-4 py-3 text-right text-xs text-slate-600">{formatCurrency(parseNumber(order.discount))}</TableCell>
              <TableCell className="px-4 py-3 text-right font-bold text-emerald-700 text-xs">{formatCurrency(parseNumber(order.grandTotal))}</TableCell>
              <TableCell className="px-4 py-3">
                <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 text-[9px] font-bold tracking-wider uppercase">
                  {order.status || 'ACTIVE'}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3 text-xs text-slate-600">{formatDateTime(order.updatedAt || order.createdAt)}</TableCell>
              <TableCell className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                {order.status !== 'CONVERTED' && order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => handleCancelCart(order._id)}>
                    Cancel
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[90vh] h-[90vh] p-0 flex flex-col rounded-xl overflow-hidden bg-slate-50 border-slate-200">
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-slate-200 flex items-center gap-3 shrink-0">
          <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <ShoppingCart size={20} />
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-slate-800">Active Carts</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">View and manage saved cart orders</DialogDescription>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-5 gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by customer name or phone..."
                className="pl-9 h-10 border-slate-200 focus-visible:ring-indigo-500"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button onClick={() => setSearchInput('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={14} />
                </button>
              )}
            </div>
            <Button variant="outline" className="h-10 border-slate-200" onClick={handleRefresh} disabled={loading}>
              <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>

          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-4" />
                <p className="text-sm font-medium text-slate-600">Loading carts...</p>
              </div>
            ) : errorMessage ? (
              <div className="flex-1 flex flex-col items-center justify-center text-red-500 p-8">
                <AlertCircle className="h-8 w-8 mb-4" />
                <p className="text-sm font-medium">{errorMessage}</p>
              </div>
            ) : noResults ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
                <Boxes className="h-12 w-12 mb-4 opacity-40" />
                <p className="text-sm font-medium text-slate-600">No active carts found</p>
                <p className="text-xs mt-1 text-slate-500">
                  {appliedSearch ? `No results for "${appliedSearch}"` : 'There are currently no saved cart orders.'}
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-auto p-4">
                {cartData.mode === 'orders' ? renderCartOrdersTable(cartData.orders) : renderCartItemsTable(cartData.items)}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border-t border-slate-200 p-4 shrink-0 flex justify-end">
          <Button className="bg-slate-900 hover:bg-slate-800 text-white" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CartOrdersModal;
