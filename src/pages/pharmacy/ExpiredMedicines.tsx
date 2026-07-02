import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Trash2,
  Undo2,
  ShieldAlert,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { useAuth } from '@/contexts/AuthContext';

type ExpiryStockItem = {
  _id: string;
  medicineId: string;
  medicineName: string;
  genericName: string;
  batchId: string;
  expiryDate: string;
  quantity: number;
  value: number;
  rackLocation: string;
  status: string;
  supplierId: string;
};

export default function ExpiredMedicines() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [stock, setStock] = useState<ExpiryStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  
  // Action State
  const [actionItem, setActionItem] = useState<ExpiryStockItem | null>(null);
  const [actionType, setActionType] = useState<'QUARANTINE' | 'RETURN_TO_SUPPLIER' | 'DESTROY' | 'UNQUARANTINE' | null>(null);
  const [notes, setNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchStock = async (page = 1) => {
    setLoading(true);
    try {
      // Direct fetch from our new API
      const facilityId = user?.selectedFacilityId ? String(user.selectedFacilityId) : undefined;
      const response = await pharmacyApi.getExpiredStock(facilityId, page, pagination.itemsPerPage);
      // Backend returns { message, statusCode, data: { data: [], pagination: {} } }
      // The API client returns `response.data` which corresponds to the outer payload
      const payload = response.data;
      if (payload && payload.data) {
        setStock(payload.data || []);
      } else if (Array.isArray(payload)) {
        setStock(payload);
      } else {
        setStock(response.data || []);
      }
      
      if (response.data && response.data.pagination) {
        setPagination(response.data.pagination);
      }
    } catch (error) {
      toast.error('Failed to load expired/quarantined stock');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.selectedFacilityId) {
      fetchStock();
    }
  }, [user?.selectedFacilityId]);

  const handleAction = async () => {
    if (!actionItem || !actionType) return;
    
    setActionLoading(true);
    try {
      await pharmacyApi.performDisposalAction({
        inventoryId: actionItem._id,
        batchId: actionItem.batchId,
        action: actionType,
        notes: notes
      });
      toast.success(`${actionType} action successful`);
      setActionItem(null);
      setNotes('');
      fetchStock(pagination.currentPage);
    } catch (error) {
      toast.error(`Failed to perform ${actionType}`);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'EXPIRED':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">EXPIRED</Badge>;
      case 'CRITICAL_EXPIRY':
        return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-orange-200">CRITICAL (0-30d)</Badge>;
      case 'NEAR_EXPIRY':
        return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200">NEAR (30-90d)</Badge>;
      case 'ATTENTION_REQUIRED':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">ATTENTION (90-180d)</Badge>;
      case 'QUARANTINED':
        return <Badge className="bg-slate-200 text-slate-800 hover:bg-slate-200 border-slate-300">QUARANTINED</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredStock = stock.filter(item => 
    item.medicineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.batchId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.genericName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title="Expiry & Disposal Management" 
        description="Manage expired, near-expiry, and quarantined medicines" 
        onBack={() => navigate('/pharmacy')}
      />

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4 border-b">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                className="pl-10" 
                placeholder="Search medicine or batch..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={() => fetchStock(pagination.currentPage)}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/pharmacy/reports/expiry')}>
                <Download size={16} /> Reports
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20">
                <TableHead>Medicine</TableHead>
                <TableHead>Batch Info</TableHead>
                <TableHead>Quantity & Value</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : filteredStock.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No near-expiry or expired stock found.</TableCell>
                </TableRow>
              ) : (
                filteredStock.map((item, idx) => (
                  <TableRow key={`${item._id}-${item.batchId}-${idx}`} className="group hover:bg-muted/30">
                    <TableCell>
                      <div className="font-semibold text-foreground">{item.medicineName}</div>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {item.genericName || 'N/A'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">Batch: {item.batchId}</span>
                        <span className="text-xs text-muted-foreground mt-0.5">
                          Exp: {new Date(item.expiryDate).toLocaleDateString()}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-semibold text-lg">{item.quantity}</span>
                      </div>
                      <div className="text-xs text-muted-foreground font-medium mt-0.5">
                        ₹{item.value?.toFixed(2) || '0.00'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal text-muted-foreground">
                        {item.rackLocation}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(item.status)}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {item.status !== 'QUARANTINED' && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                          onClick={() => { setActionItem(item); setActionType('QUARANTINE'); }}
                        >
                          <ShieldAlert size={14} className="mr-1" /> Quarantine
                        </Button>
                      )}
                      {item.status === 'QUARANTINED' && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => { setActionItem(item); setActionType('UNQUARANTINE'); }}
                        >
                          <Undo2 size={14} className="mr-1" /> Unquarantine
                        </Button>
                      )}
                      {(item.status === 'EXPIRED' || item.status === 'QUARANTINED') && (
                        <>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => { setActionItem(item); setActionType('DESTROY'); }}
                          >
                            <Trash2 size={14} className="mr-1" /> Destroy
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                            onClick={() => { setActionItem(item); setActionType('RETURN_TO_SUPPLIER'); }}
                          >
                            Return
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination UI */}
          {!loading && pagination.totalItems > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t bg-muted/10">
              <div className="text-xs text-muted-foreground">
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of {pagination.totalItems} entries
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-8 w-8 p-0" 
                  onClick={() => fetchStock(pagination.currentPage - 1)}
                  disabled={pagination.currentPage === 1}
                >
                  <ChevronLeft size={16} />
                </Button>
                <div className="text-xs font-medium">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-8 w-8 p-0" 
                  onClick={() => fetchStock(pagination.currentPage + 1)}
                  disabled={pagination.currentPage >= pagination.totalPages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!actionItem} onOpenChange={(open) => !open && setActionItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Action: {actionType?.replace(/_/g, ' ')}</DialogTitle>
            <DialogDescription>
              Are you sure you want to perform this action on Batch <strong>{actionItem?.batchId}</strong> of <strong>{actionItem?.medicineName}</strong>?
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="notes">Action Notes / Reason (Optional)</Label>
              <Textarea 
                id="notes" 
                placeholder="Enter any relevant notes or reason for this action..."
                value={notes} 
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionItem(null)}>Cancel</Button>
            <Button onClick={handleAction} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : 'Confirm Action'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
