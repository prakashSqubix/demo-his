import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  RefreshCw,
  BookOpen,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { 
  Card, 
  CardContent, 
  CardHeader 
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
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { MedicineMasterData } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { useNavigate } from 'react-router-dom';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

const initialFormState: Partial<MedicineMasterData> = {
  medicineName: '',
  genericName: '',
  medicineCode: '',
  status: 'ACTIVE',
  composition: '',
  brandName: '',
  category: 'TABLET',
  strength: '',
  unit: 'STRIP',
  form: 'Tablet',
  route: 'Oral',
  schedule: 'H',
  manufacturer: '',
  hsnCode: '',
  taxPercentage: 12,
  purchaseUnit: 'BOX',
  purchaseUnitSize: 10,
  saleUnit: 'STRIP',
  looseUnit: 'TABLET',
  packFormula: '',
  packagingSize: '',
  storageConditions: '',
  rackLocation: '',
  leadTimeDays: 3,
  safetyThreshold: 50,
  price: 0,
  conversionFactor: 10,
  allowLooseSale: true,
  reorderLevel: 100,
  description: ''
};

const MedicineMaster = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState<MedicineMasterData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentMedicine, setCurrentMedicine] = useState<Partial<MedicineMasterData>>(initialFormState);
  
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 20
  });

  const fetchMedicines = async (page = 1) => {
    setLoading(true);
    try {
      const data = await pharmacyApi.getMedicineMasterList({ query: searchQuery, page, limit: 20 });
      setMedicines(data.data || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (error) {
      toast.error('Failed to fetch medicines');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMedicines(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentMedicine._id) {
        await pharmacyApi.updateMedicineMaster(currentMedicine._id, currentMedicine);
        toast.success('Medicine updated successfully');
      } else {
        await pharmacyApi.createMedicineMaster(currentMedicine as MedicineMasterData);
        toast.success('Medicine created successfully');
      }
      setIsDialogOpen(false);
      fetchMedicines(pagination.currentPage);
      resetForm();
    } catch (error) {
      toast.error('Failed to save medicine');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to deactivate this medicine?')) {
      try {
        await pharmacyApi.deleteMedicineMaster(id);
        toast.success('Medicine deactivated');
        fetchMedicines(pagination.currentPage);
      } catch (error) {
        toast.error('Failed to deactivate medicine');
      }
    }
  };

  const resetForm = () => {
    setCurrentMedicine(initialFormState);
  };

  const openEditDialog = (medicine: MedicineMasterData) => {
    setCurrentMedicine(medicine);
    setIsDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <PageHeader 
          title="Medicine Master" 
          description="Manage your central medicine catalog" 
          onBack={() => navigate('/pharmacy')}
          titleIcon={<BookOpen className="h-6 w-6 text-primary" />}
        />
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
              <Plus size={18} />
              Add Medicine
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0">
            <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
              <DialogHeader className="p-6 pb-2 shrink-0">
                <DialogTitle>{currentMedicine._id ? 'Edit Medicine' : 'Add New Medicine'}</DialogTitle>
                <DialogDescription>
                  Enter the medicine catalog details. Ensure required fields are filled.
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="flex-1 px-6 py-4">
                <div className="grid gap-6">
                  {/* Basic Details */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-primary border-b pb-1">Basic Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="medicineName">Medicine Name <span className="text-destructive">*</span></Label>
                        <Input 
                          id="medicineName" 
                          value={currentMedicine.medicineName || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, medicineName: e.target.value})}
                          placeholder="e.g. Paracetamol 500mg"
                          required
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="genericName">Generic Name <span className="text-destructive">*</span></Label>
                        <Input 
                          id="genericName" 
                          value={currentMedicine.genericName || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, genericName: e.target.value})}
                          placeholder="e.g. Paracetamol"
                          required
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="medicineCode">Medicine Code</Label>
                        <Input 
                          id="medicineCode" 
                          value={currentMedicine.medicineCode || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, medicineCode: e.target.value})}
                          placeholder="Auto-generated if empty"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="manufacturer">Manufacturer</Label>
                        <Input 
                          id="manufacturer" 
                          value={currentMedicine.manufacturer || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, manufacturer: e.target.value})}
                          placeholder="e.g. GSK"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Categorization */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-primary border-b pb-1">Categorization & Composition</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="grid gap-2 sm:col-span-3">
                        <Label htmlFor="composition">Composition</Label>
                        <Input 
                          id="composition" 
                          value={currentMedicine.composition || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, composition: e.target.value})}
                          placeholder="Drug composition details"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="category">Category</Label>
                        <Input 
                          id="category" 
                          value={currentMedicine.category || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, category: e.target.value})}
                          placeholder="e.g. TABLET"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="form">Formulation Form</Label>
                        <Input 
                          id="form" 
                          value={currentMedicine.form || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, form: e.target.value})}
                          placeholder="e.g. Tablet"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="schedule">Schedule</Label>
                        <Input 
                          id="schedule" 
                          value={currentMedicine.schedule || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, schedule: e.target.value})}
                          placeholder="e.g. H1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Units & Pricing */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-primary border-b pb-1">Units & Pricing</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="purchaseUnit">Purchase Unit</Label>
                        <Input 
                          id="purchaseUnit" 
                          value={currentMedicine.purchaseUnit || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, purchaseUnit: e.target.value.toUpperCase()})}
                          placeholder="BOX"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="saleUnit">Sale Unit</Label>
                        <Input 
                          id="saleUnit" 
                          value={currentMedicine.saleUnit || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, saleUnit: e.target.value.toUpperCase()})}
                          placeholder="STRIP"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="conversionFactor">Conversion Factor</Label>
                        <Input 
                          id="conversionFactor" 
                          type="number"
                          value={currentMedicine.conversionFactor || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, conversionFactor: Number(e.target.value)})}
                          placeholder="10"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="price">Price (MRP)</Label>
                        <Input 
                          id="price" 
                          type="number"
                          step="0.01"
                          value={currentMedicine.price || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, price: Number(e.target.value)})}
                          placeholder="45.00"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="taxPercentage">Tax %</Label>
                        <Input 
                          id="taxPercentage" 
                          type="number"
                          value={currentMedicine.taxPercentage || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, taxPercentage: Number(e.target.value)})}
                          placeholder="12"
                        />
                      </div>
                      <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor="hsnCode">HSN Code</Label>
                        <Input 
                          id="hsnCode" 
                          value={currentMedicine.hsnCode || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, hsnCode: e.target.value})}
                          placeholder="e.g. 3004"
                        />
                      </div>
                      <div className="flex items-center space-x-2 pt-6">
                        <Checkbox 
                          id="allowLooseSale" 
                          checked={currentMedicine.allowLooseSale}
                          onCheckedChange={(checked) => setCurrentMedicine({...currentMedicine, allowLooseSale: !!checked})}
                        />
                        <Label htmlFor="allowLooseSale" className="font-normal cursor-pointer">Allow loose sale</Label>
                      </div>
                    </div>
                  </div>

                  {/* Inventory Rules */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-primary border-b pb-1">Inventory Rules</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="rackLocation">Rack Location</Label>
                        <Input 
                          id="rackLocation" 
                          value={currentMedicine.rackLocation || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, rackLocation: e.target.value})}
                          placeholder="e.g. A1-R2"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="reorderLevel">Reorder Level</Label>
                        <Input 
                          id="reorderLevel" 
                          type="number"
                          value={currentMedicine.reorderLevel || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, reorderLevel: Number(e.target.value)})}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="safetyThreshold">Safety Threshold</Label>
                        <Input 
                          id="safetyThreshold" 
                          type="number"
                          value={currentMedicine.safetyThreshold || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, safetyThreshold: Number(e.target.value)})}
                        />
                      </div>
                      <div className="grid gap-2 sm:col-span-3">
                        <Label htmlFor="storageConditions">Storage Conditions</Label>
                        <Input 
                          id="storageConditions" 
                          value={currentMedicine.storageConditions || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, storageConditions: e.target.value})}
                          placeholder="e.g. Store below 30°C"
                        />
                      </div>
                      <div className="grid gap-2 sm:col-span-3">
                        <Label htmlFor="description">Description</Label>
                        <Textarea 
                          id="description" 
                          value={currentMedicine.description || ''} 
                          onChange={e => setCurrentMedicine({...currentMedicine, description: e.target.value})}
                          placeholder="Additional comments..."
                          className="resize-none"
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
              <DialogFooter className="p-6 pt-2 shrink-0 border-t">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button type="submit">
                  {currentMedicine._id ? 'Update Medicine' : 'Save Medicine'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                className="pl-10" 
                placeholder="Search by name, generic, or code..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchMedicines(pagination.currentPage)}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20 hover:bg-muted/20">
                <TableHead className="w-[300px]">Medicine Info</TableHead>
                <TableHead>Generic & Composition</TableHead>
                <TableHead>Category / Form</TableHead>
                <TableHead>Pricing & Location</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    Loading catalog...
                  </TableCell>
                </TableRow>
              ) : medicines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No medicines found.
                  </TableCell>
                </TableRow>
              ) : (
                medicines.map((medicine) => (
                  <TableRow key={medicine._id} className="group transition-colors">
                    <TableCell>
                      <div className="font-medium text-primary">{medicine.medicineName}</div>
                      <div className="flex gap-2 mt-1 items-center">
                        <Badge variant="outline" className="text-[10px] font-mono py-0 h-4 uppercase bg-background">
                          {medicine.medicineCode || 'NO-CODE'}
                        </Badge>
                        {medicine.status === 'ACTIVE' ? (
                          <Badge variant="secondary" className="bg-green-500/10 text-green-700 hover:bg-green-500/10 gap-1 font-normal border-green-200 text-[10px] py-0 h-4">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-red-500/10 text-red-700 hover:bg-red-500/10 gap-1 font-normal border-red-200 text-[10px] py-0 h-4">
                            {medicine.status || 'Inactive'}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{medicine.genericName}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]" title={medicine.composition}>
                        {medicine.composition || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{medicine.category || '-'}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {medicine.form || '-'} {medicine.schedule ? `(${medicine.schedule})` : ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">₹{medicine.price?.toFixed(2) || '0.00'}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {medicine.rackLocation ? `Rack: ${medicine.rackLocation}` : 'No Rack'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-foreground/70 hover:text-primary hover:bg-primary/10"
                          onClick={() => openEditDialog(medicine)}
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-foreground/70 hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(medicine._id!)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <div className="text-sm text-muted-foreground">
                Showing page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} total)
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={pagination.currentPage === 1}
                  onClick={() => fetchMedicines(pagination.currentPage - 1)}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={pagination.currentPage === pagination.totalPages}
                  onClick={() => fetchMedicines(pagination.currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MedicineMaster;