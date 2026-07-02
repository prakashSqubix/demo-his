import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Layout,
  Database,
  AlertTriangle,
  History,
  Filter,
  Loader2,
  Check,
  ChevronDown,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Eye,
  RefreshCw
} from 'lucide-react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Medicine, Rack, InventoryItem, InventoryListItem } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { useNavigate } from 'react-router-dom';

type InventoryBatchRow = {
  _id?: string;
  batchId?: string;
  supplierId?: string;
  quantity?: number;
  expiryDate?: string;
};

type InventoryDetailsItem = InventoryItem & {
  batches?: InventoryBatchRow[];
};

type PaginationState = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
};

type MovementLogEntry = {
  _id?: string;
  medicineId?: string;
  medicineName?: string;
  type?: string;
  quantity?: number;
  referenceId?: string;
  referenceType?: string;
  prevStock?: number;
  newStock?: number;
  remarks?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt?: string;
};

type MovementResponse = MovementLogEntry[] | {
  data?: MovementLogEntry[];
  pagination?: PaginationState;
};

type ExpiryStatus = 'EXPIRED' | 'CRITICAL' | 'WARNING' | 'WATCH' | 'SAFE';

const getBatchExpiryStatus = (expiryDate?: string): ExpiryStatus | null => {
  if (!expiryDate) {
    return null;
  }

  const expiry = new Date(expiryDate);
  if (Number.isNaN(expiry.getTime())) {
    return null;
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const expiryStart = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());
  const daysRemaining = Math.ceil((expiryStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) return 'EXPIRED';
  if (daysRemaining <= 30) return 'CRITICAL';
  if (daysRemaining <= 60) return 'WARNING';
  if (daysRemaining <= 90) return 'WATCH';
  return 'SAFE';
};

const getBatchExpiryStatusClassName = (status: ExpiryStatus | null) => {
  switch (status) {
    case 'EXPIRED':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'CRITICAL':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'WARNING':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'WATCH':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'SAFE':
      return 'bg-green-100 text-green-800 border-green-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

const InventoryManagement = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('stock');

  // Stock State
  const [inventory, setInventory] = useState<InventoryListItem[]>([]);
  const [stockLoading, setStockLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({ currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 25 });
  const [pageInputValue, setPageInputValue] = useState<string | number>(1);
  const [selectedItem, setSelectedItem] = useState<InventoryDetailsItem | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

  // Filter State
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRack, setSelectedRack] = useState<string>('all');
  const [isLowStockOnly, setIsLowStockOnly] = useState(false);

  // Movement State
  const [movements, setMovements] = useState<MovementLogEntry[]>([]);
  const [movementLoading, setMovementLoading] = useState(false);
  const [isMovementDialogOpen, setIsMovementDialogOpen] = useState(false);
  const [movementItem, setMovementItem] = useState<InventoryListItem | InventoryItem | null>(null);
  const [movementPagination, setMovementPagination] = useState<PaginationState>({ currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 25 });
  const [movementPageInputValue, setMovementPageInputValue] = useState<string | number>(1);

  // Rack State
  const [racks, setRacks] = useState<Rack[]>([]);
  const [rackLoading, setRackLoading] = useState(true);
  const [isRackDialogOpen, setIsRackDialogOpen] = useState(false);
  const [currentRack, setCurrentRack] = useState<Partial<Rack>>({ rackName: '', rackCode: '', description: '' });

  const batchRows = selectedItem?.batches ?? [];
  const movementHeaderGridTemplate = movementItem
    ? '180px 140px 120px 140px 120px'
    : '180px minmax(0, 1fr) 140px 120px 140px 120px';

  const fetchInventory = async (page = 1, query = '') => {
    setStockLoading(true);
    try {
      if (isLowStockOnly) {
        const data = await pharmacyApi.getLowStock();
        setInventory(data);
        setPagination({ currentPage: 1, totalPages: 1, totalItems: data.length, itemsPerPage: 25 });
      } else {
        const params: any = { page, query, limit: 25 };
        if (selectedCategory !== 'all') params.category = selectedCategory;
        if (selectedRack !== 'all') params.rackLocation = selectedRack;
        
        const res = await pharmacyApi.getInventory(params);
        setInventory(res.data);
        setPagination(res.pagination);
      }
    } catch (error) {
      toast.error('Failed to fetch inventory');
    } finally {
      setStockLoading(false);
    }
  };

  const fetchRacks = async () => {
    setRackLoading(true);
    try {
      const racksRes = await pharmacyApi.getRacks();
      setRacks(racksRes);
    } catch (error) {
      toast.error('Failed to fetch racks');
    } finally {
      setRackLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchInventory(1, debouncedQuery);
    fetchRacks();
  }, [debouncedQuery, selectedCategory, selectedRack, isLowStockOnly]);

  useEffect(() => {
    setPageInputValue(pagination.currentPage);
  }, [pagination.currentPage]);

  useEffect(() => {
    setMovementPageInputValue(movementPagination.currentPage);
  }, [movementPagination.currentPage]);

  const getMovementItemName = (item: InventoryListItem | InventoryItem | null) => {
    if (!item) {
      return '';
    }

    return 'name' in item ? item.name : item.medicine.medicineName;
  };

  const normalizeMovementResponse = (result: MovementResponse) => {
    if (Array.isArray(result)) {
      return {
        data: result,
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: result.length,
          itemsPerPage: 25,
        },
      };
    }

    const data = Array.isArray(result?.data) ? result.data : [];

    return {
      data,
      pagination: result?.pagination ?? {
        currentPage: 1,
        totalPages: 1,
        totalItems: data.length,
        itemsPerPage: 25,
      },
    };
  };

  const fetchMovements = async (item?: InventoryListItem | InventoryItem, page = 1) => {
    setMovementItem(item ?? null);
    setMovementLoading(true);
    setIsMovementDialogOpen(true);
    try {
      if (item) {
        const res = await pharmacyApi.getInventoryMovements(item._id, { page, limit: 25 });
        const normalized = normalizeMovementResponse(res);
        setMovements(normalized.data);
        setMovementPagination(normalized.pagination);
      } else {
        const res = await pharmacyApi.getGlobalMovements({ page, limit: 25 });
        const normalized = normalizeMovementResponse(res);
        setMovements(normalized.data);
        setMovementPagination(normalized.pagination);
      }
    } catch (error) {
      toast.error('Failed to fetch movement logs');
    } finally {
      setMovementLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    fetchInventory(newPage, debouncedQuery);
  };

  const handleMovementPageChange = (newPage: number) => {
    fetchMovements(movementItem ?? undefined, newPage);
  };

  const handleDetailsClick = async (id: string) => {
    setDetailsLoading(true);
    setIsDetailsDialogOpen(true);
    try {
      const data = await pharmacyApi.getInventoryById(id);
      setSelectedItem(data);
    } catch (error) {
      toast.error('Failed to fetch stock details');
      setIsDetailsDialogOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Rack Actions
  const handleRackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!currentRack.rackName?.trim() || !currentRack.rackCode?.trim()) {
        toast.error('Rack name and code are required');
        return;
      }

      if (currentRack._id) {
        await pharmacyApi.updateRack(currentRack._id, {
          rackName: currentRack.rackName.trim(),
          rackCode: currentRack.rackCode.trim(),
          description: currentRack.description?.trim(),
          isActive: currentRack.isActive
        });
        toast.success('Rack updated successfully');
      } else {
        await pharmacyApi.createRack({
          rackName: currentRack.rackName.trim(),
          rackCode: currentRack.rackCode.trim(),
          description: currentRack.description?.trim()
        } as Rack);
        toast.success('Rack created successfully');
      }
      setIsRackDialogOpen(false);
      const racksRes = await pharmacyApi.getRacks();
      setRacks(racksRes);
      setCurrentRack({ rackName: '', rackCode: '', description: '' });
    } catch (error) {
      toast.error('Failed to save rack');
    }
  };

  const handleRackDelete = async (id: string) => {
    if (confirm('Are you sure? This location will be removed.')) {
      try {
        await pharmacyApi.deleteRack(id);
        toast.success('Rack removed');
        const racksRes = await pharmacyApi.getRacks();
        setRacks(racksRes);
      } catch (error) {
        toast.error('Failed to delete rack');
      }
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title="Inventory Management" 
        description="Track stock levels, monitor expiries, and manage storage locations" 
        onBack={() => navigate('/pharmacy')}
      />

      <Tabs defaultValue="stock" className="w-full" onValueChange={setActiveTab}>
        <div className="flex justify-between items-center bg-muted/30 p-1 rounded-xl border mb-6">
          <TabsList className="bg-transparent border-0">
            <TabsTrigger value="stock" className="data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2 px-6">
              <Database size={16} />
              Current Stock
            </TabsTrigger>
            <TabsTrigger value="racks" className="data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2 px-6">
              <Layout size={16} />
              Rack Management
            </TabsTrigger>
          </TabsList>

          <div className="flex gap-2 pr-2">
            {activeTab === 'racks' && (
              <Button size="sm" className="gap-2" onClick={() => {
                setCurrentRack({ rackName: '', rackCode: '', description: '' });
                setIsRackDialogOpen(true);
              }}>
                <Plus size={16} /> Add Rack
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200" onClick={() => navigate('/pharmacy/inventory/expired')}>
              <AlertTriangle size={16} /> Expiry Actions
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/pharmacy/ledger')}>
              <History size={16} /> Movement Log
            </Button>
          </div>
        </div>

        <TabsContent value="stock" className="mt-0 space-y-6">
          <Card className="border-border/50 shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4 border-b">
              <div className="flex flex-col md:flex-row gap-4 justify-between">
                <div className="relative max-w-sm flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input 
                    className="pl-10" 
                    placeholder="Search medicine, generic, or batch..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-2" onClick={() => fetchInventory(1, debouncedQuery)}>
                    <RefreshCw size={16} className={stockLoading ? 'animate-spin' : ''} /> Refresh
                  </Button>
                  <Popover modal={false}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Filter size={16} /> Filters
                        {(selectedCategory !== 'all' || selectedRack !== 'all') && (
                          <Badge variant="secondary" className="ml-1 px-1 h-4 min-w-[16px] text-[10px]">
                            {(selectedCategory !== 'all' ? 1 : 0) + (selectedRack !== 'all' ? 1 : 0)}
                          </Badge>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80" align="end">
                      <div className="grid gap-4">
                        <div className="space-y-2">
                          <h4 className="font-medium leading-none text-sm">Inventory Filters</h4>
                          <p className="text-xs text-muted-foreground">Narrow down the stock items by category or location.</p>
                        </div>
                        <div className="grid gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="category" className="text-xs uppercase font-bold text-muted-foreground">Category</Label>
                            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                              <SelectTrigger id="category" className="h-9">
                                <SelectValue placeholder="Select Category" />
                              </SelectTrigger>
                              <SelectContent className="z-[100]">
                                <SelectItem value="all">All Categories</SelectItem>
                                <SelectItem value="TABLET">Tablet</SelectItem>
                                <SelectItem value="CAPSULE">Capsule</SelectItem>
                                <SelectItem value="SYRUP">Syrup</SelectItem>
                                <SelectItem value="INJECTION">Injection</SelectItem>
                                <SelectItem value="CREAM">Cream/Ointment</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="rack" className="text-xs uppercase font-bold text-muted-foreground">Rack Location</Label>
                            <Select value={selectedRack} onValueChange={setSelectedRack}>
                              <SelectTrigger id="rack" className="h-9">
                                <SelectValue placeholder="Select Rack" />
                              </SelectTrigger>
                              <SelectContent className="z-[100]">
                                <SelectItem value="all">All Locations</SelectItem>
                                {racks.map(rack => (
                                  <SelectItem key={rack._id} value={rack.rackName}>{rack.rackName}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t mt-2">
                          <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive hover:text-destructive" onClick={() => {
                            setSelectedCategory('all');
                            setSelectedRack('all');
                          }}>
                            Clear All
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>

                  <Button 
                    variant={isLowStockOnly ? "default" : "outline"} 
                    size="sm" 
                    className={cn(
                      "gap-2 transition-all duration-300",
                      isLowStockOnly ? "bg-orange-600 hover:bg-orange-700 text-white border-orange-700" : "text-orange-600 border-orange-200 bg-orange-50/50"
                    )}
                    onClick={() => setIsLowStockOnly(!isLowStockOnly)}
                  >
                    <AlertTriangle size={16} /> 
                    {isLowStockOnly ? "Showing Low Stock" : "Low Stock Only"}
                  </Button>

                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-sm text-muted-foreground">Go to page:</span>
                    <Input 
                      type="number" 
                      min="1" 
                      max={pagination.totalPages}
                      value={pageInputValue}
                      disabled={pagination.totalItems <= pagination.itemsPerPage}
                      onChange={(e) => setPageInputValue(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                      className="h-9 w-16"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const pageNum = typeof pageInputValue === 'string' ? parseInt(pageInputValue, 10) : pageInputValue;
                          if (pageNum > 0 && pageNum <= pagination.totalPages) {
                            handlePageChange(pageNum);
                          } else {
                            setPageInputValue(pagination.currentPage);
                          }
                        }
                      }}
                    />
                    <span className="text-sm text-muted-foreground">of {pagination.totalPages}</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/20">
                    <TableHead>Medicine</TableHead>
                    <TableHead>Inventory</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Rack</TableHead>
                    <TableHead>Health</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span>Loading inventory...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : inventory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        No stock items found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    inventory.map((item) => (
                      <TableRow key={item._id} className="group hover:bg-muted/30">
                        <TableCell>
                          <div className="font-semibold text-foreground">{item.name}</div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-1">
                            <span className="uppercase tracking-wider">{item.category || 'TABLET'}</span>
                            {item.packFormula && (
                              <>
                                <span>•</span>
                                <span>Pack {item.packFormula}</span>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-semibold text-lg">{item.totalStock || 0}</span>
                              {item.saleUnit && (
                                <span className="text-sm font-medium uppercase text-muted-foreground">
                                  {item.saleUnit}S
                                </span>
                              )}
                            </div>
                            {(item.looseStock || 0) > 0 && (
                              <div className="text-xs text-amber-600 font-medium mt-0.5">
                                +{item.looseStock} {item.looseUnit || 'TABLET'}S loose
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {item.nearestExpiry ? (
                            <div className="flex flex-col">
                              <span className="text-xs text-muted-foreground">Exp:</span>
                              <span className="font-medium text-sm">
                                {new Date(item.nearestExpiry).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-normal bg-muted/50 text-muted-foreground border-border/50">
                            Rack: {item.rackLocation || 'Unassigned'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {(() => {
                            const isLow = (item.totalStock || 0) < (item.minThreshold || 10);
                            const isCritical = (item.totalStock || 0) === 0;
                            if (isCritical) {
                              return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">CRITICAL</Badge>;
                            } else if (isLow) {
                              return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">LOW STOCK</Badge>;
                            } else {
                              return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">HEALTHY</Badge>;
                            }
                          })()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="gap-2 text-xs font-medium"
                            onClick={() => handleDetailsClick(item._id)}
                          >
                            <Eye size={14} />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <div className="flex items-center justify-between px-4 py-3 bg-muted/20 border-t">
              <div className="text-sm text-muted-foreground">
                Showing {inventory.length} of {pagination.totalItems} items
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Go to page:</span>
                  <Input 
                    type="number" 
                    min="1" 
                    max={pagination.totalPages}
                    value={pageInputValue}
                    disabled={pagination.totalItems <= pagination.itemsPerPage}
                    onChange={(e) => setPageInputValue(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                    className="h-9 w-16"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const pageNum = typeof pageInputValue === 'string' ? parseInt(pageInputValue, 10) : pageInputValue;
                        if (pageNum > 0 && pageNum <= pagination.totalPages) {
                          handlePageChange(pageNum);
                        } else {
                          setPageInputValue(pagination.currentPage);
                        }
                      }
                    }}
                  />
                  <span className="text-sm text-muted-foreground">of {pagination.totalPages}</span>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={pagination.currentPage === 1}
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center px-4 text-sm font-medium">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={pagination.currentPage === pagination.totalPages}
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="racks" className="mt-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 border-border/50 shadow-sm overflow-hidden h-fit">
              <CardHeader className="bg-muted/30 pb-4 border-b">
                <CardTitle className="text-base">Physical Racks & Shelves</CardTitle>
                <CardDescription>Manage how medicines are organized in your pharmacy</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/20">
                      <TableHead>Location Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rackLoading ? (
                      <TableRow>
                        <TableCell colSpan={3} className="h-32 text-center text-muted-foreground">
                          Loading racks...
                        </TableCell>
                      </TableRow>
                    ) : racks.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="h-32 text-center text-muted-foreground">
                          No racks defined.
                        </TableCell>
                      </TableRow>
                    ) : (
                      racks.map((rack) => (
                        <TableRow key={rack._id} className="group">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{rack.rackName}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{rack.rackCode}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">{rack.description || '-'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                                setCurrentRack(rack);
                                setIsRackDialogOpen(true);
                              }}>
                                <Edit2 size={14} />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRackDelete(rack._id!)}>
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="text-lg">Rack Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
                  <div className="text-sm text-muted-foreground">Total Racks</div>
                  <div className="text-2xl font-bold">{racks.length}</div>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg border">
                  <div className="text-sm text-muted-foreground">Assigned Medicines</div>
                  <div className="text-2xl font-bold">
                    {inventory.filter(item => item.rackLocation).length}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Rack Dialog */}
      <Dialog open={isRackDialogOpen} onOpenChange={setIsRackDialogOpen}>
        <DialogContent>
          <form onSubmit={handleRackSubmit}>
            <DialogHeader>
              <DialogTitle>{currentRack._id ? 'Edit Rack' : 'Add New Rack'}</DialogTitle>
              <DialogDescription>
                Define a physical storage location.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="rackName">Rack Name</Label>
                  <Input 
                    id="rackName" 
                    placeholder="e.g. Rack A"
                    value={currentRack.rackName} 
                    onChange={e => setCurrentRack({...currentRack, rackName: e.target.value})}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rackCode">Rack Code</Label>
                  <Input 
                    id="rackCode" 
                    placeholder="e.g. RA"
                    value={currentRack.rackCode} 
                    onChange={e => setCurrentRack({...currentRack, rackCode: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Input 
                  id="description" 
                  placeholder="e.g. Row 1, Shelf 2"
                  value={currentRack.description} 
                  onChange={e => setCurrentRack({...currentRack, description: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">{currentRack._id ? 'Update' : 'Save'} Rack</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Inventory Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="w-[96vw] max-w-7xl h-[96vh] flex flex-col">
          {detailsLoading ? (
            <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-2 bg-background/40 backdrop-blur-sm">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-muted-foreground">Fetching full details...</span>
            </div>
          ) : selectedItem ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl flex items-center gap-2">
                  <Database className="text-primary" size={24} />
                  Stock Details
                </DialogTitle>
                <DialogDescription>
                  Detailed information for {selectedItem.medicine.medicineName}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 items-start flex-1 min-h-0">
                <div className="space-y-4 h-full overflow-y-auto pr-3">
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Medicine Information</h4>
                    <div className="space-y-2 pt-4">
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Name</span>
                        <span className="min-w-0 text-sm font-medium break-words text-left">{selectedItem.medicine.medicineName}</span>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Generic Name</span>
                        <span className="min-w-0 text-sm font-medium break-words text-left">{selectedItem.medicine.genericName || '-'}</span>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Rack Location</span>
                        <div className="min-w-0 justify-self-start text-left">
                          <Badge variant="outline" className="max-w-full whitespace-normal border-primary/20 bg-primary/5 font-normal text-left">
                            {selectedItem.rackLocation || 'Not Assigned'}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Composition</span>
                        <span className="min-w-0 text-sm font-medium break-words text-left">
                          {selectedItem.medicine.composition || '-'}
                        </span>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Category</span>
                        <div className="min-w-0 justify-self-start text-left">
                          <Badge variant="secondary" className="max-w-full whitespace-normal font-normal text-left">
                            {selectedItem.medicine.category || 'N/A'}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Form</span>
                        <span className="min-w-0 text-sm font-medium break-words text-left">{selectedItem.medicine.form || '-'}</span>
                      </div>
                      <div className="grid min-h-12 grid-cols-[10rem_minmax(0,1fr)] items-center gap-x-6 border-b py-3">
                        <span className="text-sm whitespace-nowrap">Equivalent Total</span>
                        <span className="min-w-0 text-sm font-bold break-words text-left text-primary">
                          {(() => {
                            const totalStrips = selectedItem.stock?.currentQuantity || 0;
                            const totalLoose = selectedItem.stock?.looseQuantity || 0;
                            
                            // Try to calculate conversion factor from pack formula or property
                            let factor = 10;
                            if (selectedItem.medicine?.packFormula) {
                              const parts = selectedItem.medicine.packFormula.split(/[xX*]/);
                              if (parts.length === 2) {
                                factor = parseInt(parts[0]) * parseInt(parts[1]);
                              } else {
                                factor = parseInt(selectedItem.medicine.packFormula);
                              }
                            } else if (selectedItem.medicine?.conversionFactor) {
                              factor = selectedItem.medicine.conversionFactor;
                            }
                            
                            if (isNaN(factor) || factor <= 0) factor = 1;
                            
                            const equiv = (totalStrips * factor) + totalLoose;
                            const looseUnit = selectedItem.medicine?.looseUnit || 'TABLET';
                            return `${equiv} ${looseUnit}S`;
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 h-full flex flex-col min-h-0">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Inventory Details</h4>
                  <div className="rounded-xl border border-border/50 overflow-hidden bg-muted/20 h-full flex flex-col min-h-0">
                    <div className="shrink-0 border-b border-border/50 bg-muted/20">
                      <Table className="table-fixed w-full">
                        <TableHeader>
                          <TableRow className="bg-muted/20">
                            <TableHead className="w-[22%] text-center">Batch ID</TableHead>
                            <TableHead className="w-[22%] text-center">Supplier ID</TableHead>
                            <TableHead className="w-[16%] text-center">Quantity</TableHead>
                            <TableHead className="w-[20%] text-center">Expiry Date</TableHead>
                            <TableHead className="w-[20%] text-center">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                      </Table>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto">
                      <Table className="table-fixed w-full">
                        <TableBody>
                          {batchRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                No batch records available
                              </TableCell>
                            </TableRow>
                          ) : (
                            batchRows.map((batch, idx) => (
                              <TableRow key={batch._id || batch.batchId || idx} className="hover:bg-muted/30">
                                <TableCell className="w-[22%] font-medium text-center">{batch.batchId || '-'}</TableCell>
                                <TableCell className="w-[22%] text-center">{batch.supplierId || '-'}</TableCell>
                                <TableCell className="w-[16%] text-center">{batch.quantity ?? '-'}</TableCell>
                                <TableCell className="w-[20%] text-center text-muted-foreground">
                                  {batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : '-'}
                                </TableCell>
                                <TableCell className="w-[20%] text-center">
                                  <Badge variant="secondary" className={cn('font-normal border', getBatchExpiryStatusClassName(getBatchExpiryStatus(batch.expiryDate)))}>
                                    {getBatchExpiryStatus(batch.expiryDate) || '-'}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="sm:justify-between items-center">
                <div className="text-xs text-muted-foreground">
                  Last Updated: {selectedItem.lastUpdated ? new Date(selectedItem.lastUpdated).toLocaleString() : 'N/A'}
                </div>
                <Button onClick={() => setIsDetailsDialogOpen(false)}>Close</Button>
              </DialogFooter>
            </>
          ) : (
            <div className="p-8 text-center text-muted-foreground">No data found</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InventoryManagement;
