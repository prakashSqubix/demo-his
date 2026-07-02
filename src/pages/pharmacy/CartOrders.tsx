import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  IndianRupee,
  Loader2,
  PackageOpen,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import {
  PharmacyCartItem,
  PharmacyCartOrder,
  PharmacyCartQueryResult,
} from '@/types/pharmacy';
import { PageHeader } from '@/components/layout/PageHeader';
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
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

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

  if (!trimmedValue) {
    return undefined;
  }

  if (/^[\d\s()+-]+$/.test(trimmedValue)) {
    const normalizedPhone = trimmedValue.replace(/\D/g, '');

    if (normalizedPhone) {
      return { phone: normalizedPhone };
    }
  }

  return { name: trimmedValue };
};

const emptyCartData: PharmacyCartQueryResult = {
  mode: 'items',
  orders: [],
  items: [],
};

const renderCartItemsMobile = (items: PharmacyCartItem[], keyPrefix = 'cart-item') => {
  return items.map((item, index) => (
    <div key={`${keyPrefix}-${item.cartItemId || index}`} className="rounded-lg border border-border/60 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="font-semibold text-foreground">{item.medicineName}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{item.saleUnit}</Badge>
            <Badge variant="secondary">{item.isLoose ? 'Loose' : 'Packed'}</Badge>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">MRP</p>
          <p className="font-semibold text-foreground">{formatCurrency(parseNumber(item.total))}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Primary batch</p>
          <p className="text-sm font-medium text-foreground">{item.batchId || 'Not assigned'}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Quantity</p>
          <p className="text-sm font-medium text-foreground">{item.quantity} {item.saleUnit}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Unit price</p>
          <p className="text-sm font-medium text-foreground">{formatCurrency(getItemUnitPrice(item))}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">GST</p>
          <p className="text-sm font-medium text-foreground">
            {formatCurrency(parseNumber(item.gstAmount))} ({parseNumber(item.gstPercent)}%)
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Allocated batches</p>
        {item.allocatedBatches?.length ? (
          item.allocatedBatches.map((batch) => (
            <div
              key={`${keyPrefix}-${item.cartItemId}-${batch.batchId}-${batch.baseQuantity}`}
              className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-sm"
            >
              <div>
                <p className="font-medium text-foreground">{batch.batchId}</p>
                <p className="text-xs text-muted-foreground">
                  {batch.baseQuantity} unit{batch.baseQuantity === 1 ? '' : 's'} - {batch.isLoose ? 'Loose' : 'Packed'}
                </p>
              </div>
              <p className="font-medium text-foreground">{formatCurrency(parseNumber(batch.unitPrice))}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No batch allocation details available.</p>
        )}
      </div>
    </div>
  ));
};

const renderCartItemsTable = (items: PharmacyCartItem[], keyPrefix = 'cart-item') => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Medicine</TableHead>
          <TableHead>Batch</TableHead>
          <TableHead className="text-right">Quantity</TableHead>
          <TableHead className="text-right">Net Amount</TableHead>
          <TableHead className="text-right">GST</TableHead>
          <TableHead className="text-right">MRP</TableHead>
          <TableHead>Allocated batches</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item, index) => (
          <TableRow key={`${keyPrefix}-${item.cartItemId || index}`}>
            <TableCell>
              <div className="space-y-2">
                <div className="font-medium">{item.medicineName}</div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{item.saleUnit}</Badge>
                  <Badge variant="secondary">{item.isLoose ? 'Loose' : 'Packed'}</Badge>
                </div>
              </div>
            </TableCell>
            <TableCell>{item.batchId || 'Not assigned'}</TableCell>
            <TableCell className="text-right">{item.quantity}</TableCell>
            <TableCell className="text-right">{formatCurrency(getItemUnitPrice(item))}</TableCell>
            <TableCell className="text-right">
              <div>{formatCurrency(parseNumber(item.gstAmount))}</div>
              <div className="text-xs text-muted-foreground">{parseNumber(item.gstPercent)}%</div>
            </TableCell>
            <TableCell className="text-right font-semibold">{formatCurrency(parseNumber(item.total))}</TableCell>
            <TableCell>
              <div className="space-y-2">
                {item.allocatedBatches?.length ? (
                  item.allocatedBatches.map((batch) => (
                    <div
                      key={`${keyPrefix}-${item.cartItemId}-${batch.batchId}-${batch.baseQuantity}`}
                      className="rounded-md border border-border/60 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium">{batch.batchId}</span>
                        <span>{formatCurrency(parseNumber(batch.unitPrice))}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {batch.baseQuantity} unit{batch.baseQuantity === 1 ? '' : 's'} - {batch.isLoose ? 'Loose' : 'Packed'}
                      </div>
                    </div>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">No allocations</span>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

const renderCartOrderCard = (order: PharmacyCartOrder, onCancel?: (orderId: string) => void) => {
  return (
    <div key={order._id} className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-foreground">{order.patientName || 'Unnamed customer'}</h3>
            <Badge variant="secondary">{order.status || 'ACTIVE'}</Badge>
          </div>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>{order.patientPhone || 'No phone number available'}</p>
            <p>Doctor: {order.doctorName || 'Self / Outside Doctor'}</p>
            {order.patientAddress ? <p>{order.patientAddress}</p> : null}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg bg-muted/30 px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Items</p>
            <p className="text-sm font-semibold text-foreground">{order.items.length}</p>
          </div>
          <div className="rounded-lg bg-muted/30 px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Subtotal</p>
            <p className="text-sm font-semibold text-foreground">{formatCurrency(parseNumber(order.subtotal))}</p>
          </div>
          <div className="rounded-lg bg-muted/30 px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Discount</p>
            <p className="text-sm font-semibold text-foreground">{formatCurrency(parseNumber(order.discount))}</p>
          </div>
          <div className="rounded-lg bg-muted/30 px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Grand total</p>
            <p className="text-sm font-semibold text-foreground">{formatCurrency(parseNumber(order.grandTotal))}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-border/50 pt-4 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <p>Updated: {formatDateTime(order.updatedAt || order.createdAt)}</p>
          <p>GST: {formatCurrency(parseNumber(order.gst))}</p>
        </div>
        {onCancel && order.status !== 'CONVERTED' && order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
          <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" onClick={() => onCancel(order._id)}>
            Cancel Cart
          </Button>
        )}
      </div>

      <div className="mt-4 space-y-4 md:hidden">
        {renderCartItemsMobile(order.items, order._id)}
      </div>
      <div className="mt-4 hidden overflow-x-auto md:block">
        {renderCartItemsTable(order.items, order._id)}
      </div>
    </div>
  );
};

const renderCartOrdersTable = (
  orders: PharmacyCartOrder[],
  onSelect: (orderId: string) => void,
  onCancel?: (orderId: string) => void
) => {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Patient</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Doctor</TableHead>
            <TableHead className="text-right">Items</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
            <TableHead className="text-right">Discount</TableHead>
            <TableHead className="text-right">Grand total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow
              key={order._id}
              role="button"
              tabIndex={0}
              className="cursor-pointer hover:bg-muted/40"
              onClick={() => onSelect(order._id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(order._id);
                }
              }}
            >
              <TableCell>
                <div className="space-y-1">
                  <div className="font-medium">{order.patientName || 'Unnamed customer'}</div>
                  {order.patientAddress ? (
                    <div className="max-w-[240px] truncate text-xs text-muted-foreground">{order.patientAddress}</div>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>{order.patientPhone || 'N/A'}</TableCell>
              <TableCell>{order.doctorName || 'Self / Outside Doctor'}</TableCell>
              <TableCell className="text-right">{order.items.length}</TableCell>
              <TableCell className="text-right">{formatCurrency(parseNumber(order.subtotal))}</TableCell>
              <TableCell className="text-right">{formatCurrency(parseNumber(order.discount))}</TableCell>
              <TableCell className="text-right font-semibold">{formatCurrency(parseNumber(order.grandTotal))}</TableCell>
              <TableCell>
                <Badge variant="secondary">{order.status || 'ACTIVE'}</Badge>
              </TableCell>
              <TableCell>{formatDateTime(order.updatedAt || order.createdAt)}</TableCell>
              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                {onCancel && order.status !== 'CONVERTED' && order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
                  <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => onCancel(order._id)}>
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
};

const CartOrders = () => {
  const { id: cartOrderId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isDetailView = Boolean(cartOrderId);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [cartData, setCartData] = useState<PharmacyCartQueryResult>(emptyCartData);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const isInitialLoadRef = useRef(true);
  const latestRequestRef = useRef(0);

  const selectedOrder = cartOrderId
    ? cartData.orders.find((order) => order._id === cartOrderId)
    : undefined;
  const displayItems = isDetailView && selectedOrder ? selectedOrder.items : cartData.items;
  const orderCount = isDetailView
    ? (selectedOrder ? 1 : 0)
    : cartData.mode === 'orders'
      ? cartData.orders.length
      : displayItems.length > 0
        ? 1
        : 0;
  const totalAmount = isDetailView && selectedOrder
    ? parseNumber(selectedOrder.grandTotal)
    : cartData.mode === 'orders'
      ? cartData.orders.reduce((sum, order) => sum + parseNumber(order.grandTotal), 0)
      : displayItems.reduce((sum, item) => sum + parseNumber(item.total), 0);
  const totalGst = isDetailView && selectedOrder
    ? parseNumber(selectedOrder.gst)
    : cartData.mode === 'orders'
      ? cartData.orders.reduce((sum, order) => sum + parseNumber(order.gst), 0)
      : displayItems.reduce((sum, item) => sum + parseNumber(item.gstAmount), 0);
  const totalDiscount = isDetailView && selectedOrder
    ? parseNumber(selectedOrder.discount)
    : cartData.mode === 'orders'
      ? cartData.orders.reduce((sum, order) => sum + parseNumber(order.discount), 0)
      : 0;
  const shouldShowSummary = hasLoaded && isDetailView && Boolean(selectedOrder);
  const noResults = !isDetailView
    ? displayItems.length === 0 && cartData.orders.length === 0
    : !selectedOrder;

  const cartSummary = displayItems.reduce(
    (summary, item) => {
      summary.lineItems += 1;
      summary.totalQuantity += parseNumber(item.quantity);
      summary.looseItems += item.isLoose ? 1 : 0;
      summary.allocatedBatches += item.allocatedBatches?.length ?? 0;
      return summary;
    },
    {
      lineItems: 0,
      totalQuantity: 0,
      looseItems: 0,
      allocatedBatches: 0,
    }
  );

  useEffect(() => {
    const trimmedSearch = searchInput.trim();
    const requestId = latestRequestRef.current + 1;
    const debounceDelay = isInitialLoadRef.current ? 0 : 350;
    const queryParams = isDetailView ? undefined : buildCartSearchParams(trimmedSearch);

    latestRequestRef.current = requestId;

    const timer = window.setTimeout(() => {
      const loadCartOrders = async () => {
        setLoading(true);
        setErrorMessage('');

        try {
          const data = await pharmacyApi.getCartOrders(queryParams);

          if (latestRequestRef.current === requestId) {
            setCartData(data);
            setAppliedSearch(isDetailView ? '' : trimmedSearch);
          }
        } catch (error) {
          if (latestRequestRef.current === requestId) {
            console.error('Failed to fetch cart orders:', error);
            setCartData(emptyCartData);
            setAppliedSearch(isDetailView ? '' : trimmedSearch);
            setErrorMessage(
              isDetailView
                ? 'Unable to fetch cart order details.'
                : trimmedSearch
                  ? 'Unable to fetch cart items for the current filter.'
                  : 'Unable to fetch cart items.'
            );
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

    return () => {
      window.clearTimeout(timer);
    };
  }, [isDetailView, refreshKey, searchInput]);

  const handleSearch = () => {
    setRefreshKey((current) => current + 1);
  };

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  const handleCancelCart = async (cartId: string) => {
    if (confirm('Are you sure you want to cancel this cart? The reserved stock will be restored.')) {
      try {
        await pharmacyApi.cancelCart(cartId);
        toast.success('Cart cancelled successfully');
        handleRefresh();
        if (isDetailView && selectedOrder?._id === cartId) {
          navigate('/pharmacy/cart-orders');
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to cancel cart');
      }
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <PageHeader
        title={isDetailView ? 'Cart Order Details' : 'Cart Orders'}
        description={isDetailView ? 'Review the selected cart order and its medicines' : 'All Cart Orders'}
        onBack={() => navigate(isDetailView ? '/pharmacy/cart-orders' : '/pharmacy')}
        titleIcon={<ShoppingCart className="h-6 w-6 text-primary" />}
        actions={isDetailView && selectedOrder ? (
          <Button type="button" variant="outline" className="gap-2" onClick={() => navigate(`/pharmacy/cart-orders/${selectedOrder._id}/edit`)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
        ) : !isDetailView ? (
          <Button type="button" className="gap-2" onClick={() => navigate('/pharmacy/cart-orders/create')}>
            <Plus className="h-4 w-4" />
            Create New Cart
          </Button>
        ) : undefined}
      />

      {!isDetailView ? (
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Filter cart orders</CardTitle>
            <CardDescription>
              The page loads all cart orders first. Start typing a customer name or phone number to narrow the list.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]"
              onSubmit={async (event) => {
                event.preventDefault();
                await handleSearch();
              }}
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Type customer name or phone number"
                  className="pl-9"
                />
              </div>
              <Button type="submit" className="gap-2" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Apply Filter
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={handleRefresh}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </form>
            <p className="text-sm text-muted-foreground">
              Filters apply automatically as you type. Clear the field to load the full cart order list again.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {shouldShowSummary ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="border-border/50">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">Cart orders</p>
                <p className="text-2xl font-semibold">{orderCount}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">Cart lines</p>
                <p className="text-2xl font-semibold">{cartSummary.lineItems}</p>
              </div>
              <PackageOpen className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">Requested units</p>
                <p className="text-2xl font-semibold">{cartSummary.totalQuantity}</p>
                <p className="text-xs text-muted-foreground">{cartSummary.allocatedBatches} allocated batches</p>
              </div>
              <Pill className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">Payable amount</p>
                <p className="text-2xl font-semibold">{formatCurrency(totalAmount)}</p>
                <p className="text-xs text-muted-foreground">
                  GST {formatCurrency(totalGst)}{cartData.mode === 'orders' ? ` | Discount ${formatCurrency(totalDiscount)}` : ''}
                </p>
              </div>
              <IndianRupee className="h-8 w-8 text-primary" />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card className="border-border/50">
        <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              {isDetailView ? 'Order details' : cartData.mode === 'orders' ? 'Cart orders' : 'Cart items'}
            </CardTitle>
            <CardDescription>
              {isDetailView
                ? selectedOrder
                  ? `Viewing ${selectedOrder.patientName || 'selected customer'} (${selectedOrder.patientPhone || 'no phone number'})`
                  : 'Review the selected cart order.'
                : appliedSearch
                  ? `Showing cart results filtered by "${appliedSearch}"`
                  : 'Showing all cart orders. Type a name or phone number to filter the list.'}
            </CardDescription>
          </div>
          {!isDetailView && hasLoaded ? (
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="w-fit">
                {cartData.mode === 'orders' ? `${cartData.orders.length} orders` : `${cartSummary.lineItems} items`}
              </Badge>
              {cartData.pagination ? (
                <Badge variant="outline" className="w-fit">
                  Page {cartData.pagination.currentPage} of {cartData.pagination.totalPages}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div>
                <p className="font-medium text-foreground">Loading cart orders</p>
                <p className="text-sm text-muted-foreground">Fetching active cart orders and cart items.</p>
              </div>
            </div>
          ) : errorMessage ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-red-200 bg-red-50/70 p-6 text-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <div>
                <p className="font-medium text-red-700">Cart lookup failed</p>
                <p className="text-sm text-red-600">{errorMessage}</p>
              </div>
            </div>
          ) : !hasLoaded ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center">
              <Boxes className="h-8 w-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">No cart loaded yet</p>
                <p className="text-sm text-muted-foreground">Cart orders will appear here after the initial load completes.</p>
              </div>
            </div>
          ) : noResults ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-muted/20 p-6 text-center">
              <Boxes className="h-8 w-8 text-primary" />
              <div>
                <p className="font-medium text-foreground">{isDetailView ? 'Cart order not found' : 'No cart results found'}</p>
                <p className="text-sm text-muted-foreground">
                  {isDetailView
                    ? 'The selected cart order could not be found in the current response.'
                    : appliedSearch
                      ? `No active cart results were returned for "${appliedSearch}".`
                      : 'No active cart orders were returned.'}
                </p>
              </div>
            </div>
          ) : (
            isDetailView && selectedOrder ? (
              <div className="space-y-4">
                {renderCartOrderCard(selectedOrder, handleCancelCart)}
              </div>
            ) : cartData.mode === 'orders' ? (
              renderCartOrdersTable(cartData.orders, (orderId) => navigate(`/pharmacy/cart-orders/${orderId}`), handleCancelCart)
            ) : (
              <>
                <div className="space-y-4 md:hidden">
                  {renderCartItemsMobile(cartData.items)}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  {renderCartItemsTable(cartData.items)}
                </div>
              </>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CartOrders;