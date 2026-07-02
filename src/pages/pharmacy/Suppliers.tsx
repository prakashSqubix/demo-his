import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  RefreshCw,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  MapPin,
  Book,
  ArrowRight
} from 'lucide-react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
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
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Supplier, Medicine } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { useNavigate } from 'react-router-dom';

const Suppliers = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentSupplier, setCurrentSupplier] = useState<Partial<Supplier>>({
    supplierName: '',
    supplierCode: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    licenseNumber: '',
    gstNumber: '',
    isActive: true
  });

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const data = await pharmacyApi.getSuppliers({ query: searchQuery });
      // The API returns { data: { data: [...], pagination: {...} } }
      setSuppliers(data);
    } catch (error) {
      toast.error('Failed to fetch suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentSupplier._id) {
        await pharmacyApi.updateSupplier(currentSupplier._id, currentSupplier);
        toast.success('Supplier updated successfully');
      } else {
        await pharmacyApi.createSupplier(currentSupplier as Supplier);
        toast.success('Supplier created successfully');
      }
      setIsDialogOpen(false);
      fetchSuppliers();
      resetForm();
    } catch (error) {
      toast.error('Failed to save supplier');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to deactivate this supplier?')) {
      try {
        await pharmacyApi.deactivateSupplier(id);
        toast.success('Supplier deactivated');
        fetchSuppliers();
      } catch (error) {
        toast.error('Failed to deactivate supplier');
      }
    }
  };

  const resetForm = () => {
    setCurrentSupplier({
      supplierName: '',
      supplierCode: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      licenseNumber: '',
      gstNumber: '',
      isActive: true
    });
  };

  const openEditDialog = (supplier: Supplier) => {
    setCurrentSupplier(supplier);
    setIsDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <PageHeader 
          title={t('pharmacy.suppliers.title')} 
          description="Manage your pharmacy medicine vendors" 
          onBack={() => navigate('/pharmacy')}
        />
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
              <Plus size={18} />
              {t('pharmacy.suppliers.add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>{currentSupplier._id ? t('pharmacy.suppliers.edit') : t('pharmacy.suppliers.add')}</DialogTitle>
                <DialogDescription>
                  Enter the supplier details below. All fields are required.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 grid gap-2">
                    <Label htmlFor="name">{t('pharmacy.suppliers.fields.name')}</Label>
                    <Input 
                      id="name" 
                      value={currentSupplier.supplierName} 
                      onChange={e => setCurrentSupplier({...currentSupplier, supplierName: e.target.value})}
                      placeholder="Enter supplier name"
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="code">{t('pharmacy.suppliers.fields.supplierCode')}</Label>
                    <Input 
                      id="code" 
                      value={currentSupplier.supplierCode || currentSupplier.supplierId} 
                      onChange={e => setCurrentSupplier({
                        ...currentSupplier, 
                        supplierCode: e.target.value,
                        supplierId: e.target.value // Keep both in sync
                      })}
                      placeholder="Code"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="contactPerson">{t('pharmacy.suppliers.fields.contactPerson')}</Label>
                    <Input 
                      id="contactPerson" 
                      value={currentSupplier.contactPerson} 
                      onChange={e => setCurrentSupplier({...currentSupplier, contactPerson: e.target.value})}
                      placeholder="Contact person"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="phone">{t('pharmacy.suppliers.fields.phone')}</Label>
                    <Input 
                      id="phone" 
                      value={currentSupplier.phone} 
                      onChange={e => setCurrentSupplier({...currentSupplier, phone: e.target.value})}
                      placeholder="Phone number"
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">{t('pharmacy.suppliers.fields.email')}</Label>
                  <Input 
                    id="email" 
                    type="email"
                    value={currentSupplier.email} 
                    onChange={e => setCurrentSupplier({...currentSupplier, email: e.target.value})}
                    placeholder="Email address"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="address">{t('pharmacy.suppliers.fields.address')}</Label>
                  <Input 
                    id="address" 
                    value={currentSupplier.address} 
                    onChange={e => setCurrentSupplier({...currentSupplier, address: e.target.value})}
                    placeholder="Full address"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="license">{t('pharmacy.suppliers.fields.licenseNumber')}</Label>
                    <Input 
                      id="license" 
                      value={currentSupplier.licenseNumber} 
                      onChange={e => setCurrentSupplier({...currentSupplier, licenseNumber: e.target.value})}
                      placeholder="DL Number"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="gst">{t('pharmacy.suppliers.fields.gstNumber')}</Label>
                    <Input 
                      id="gst" 
                      value={currentSupplier.gstNumber} 
                      onChange={e => setCurrentSupplier({...currentSupplier, gstNumber: e.target.value})}
                      placeholder="GSTIN"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full sm:w-auto">
                  {currentSupplier._id ? 'Update' : 'Save'} Supplier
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
                placeholder={t('pharmacy.suppliers.searchPlaceholder')}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchSuppliers()}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
              </Button>
              <Badge variant="outline" className="h-9 px-3 gap-1.5 font-normal">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                Active
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20 hover:bg-muted/20">
                <TableHead className="w-[300px]">{t('pharmacy.suppliers.fields.name')}</TableHead>
                <TableHead>{t('pharmacy.suppliers.fields.contactPerson')}</TableHead>
                <TableHead>{t('pharmacy.suppliers.fields.phone')}</TableHead>
                <TableHead>{t('pharmacy.suppliers.fields.isActive')}</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    Loading suppliers...
                  </TableCell>
                </TableRow>
              ) : suppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No suppliers found.
                  </TableCell>
                </TableRow>
              ) : (
                suppliers.map((supplier) => (
                  <TableRow key={supplier._id} className="group transition-colors">
                    <TableCell>
                      <div className="font-medium">{supplier.supplierName}</div>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px] font-mono py-0 h-4 uppercase">
                          {supplier.supplierCode || supplier.supplierId || 'NO-CODE'}
                        </Badge>
                        {supplier.gstNumber && (
                          <div className="text-[10px] text-muted-foreground">GST: {supplier.gstNumber}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{supplier.contactPerson || '-'}</TableCell>
                    <TableCell>
                      {supplier.phone && (
                        <div className="flex items-center gap-1.5 text-sm">
                          <Phone size={14} className="text-muted-foreground" />
                          {supplier.phone}
                        </div>
                      )}
                      {supplier.email && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <Mail size={12} />
                          {supplier.email}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {supplier.isActive ? (
                        <Badge variant="secondary" className="bg-green-500/10 text-green-700 hover:bg-green-500/10 gap-1 font-normal border-green-200">
                          <CheckCircle2 size={12} />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-red-500/10 text-red-700 hover:bg-red-500/10 gap-1 font-normal border-red-200">
                          <XCircle size={12} />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-foreground/70 hover:text-primary hover:bg-primary/10"
                          onClick={() => navigate(`/pharmacy/suppliers/${supplier._id}/catalogue`)}
                          title="Catalogue"
                        >
                          <Book size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-foreground/70 hover:text-primary hover:bg-primary/10"
                          onClick={() => openEditDialog(supplier)}
                        >
                          <Edit2 size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-foreground/70 hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(supplier._id!)}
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
        </CardContent>
      </Card>

    </div>
  );
};

export default Suppliers;
