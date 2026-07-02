import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Layout,
  MoreHorizontal,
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
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { Rack } from '@/types/pharmacy';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { useNavigate } from 'react-router-dom';

const RackManagement = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [racks, setRacks] = useState<Rack[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentRack, setCurrentRack] = useState<Partial<Rack>>({
    rackName: '',
    rackCode: '',
    description: ''
  });

  const fetchRacks = async () => {
    setLoading(true);
    try {
      const data = await pharmacyApi.getRacks();
      setRacks(data);
    } catch (error) {
      toast.error('Failed to fetch racks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRacks();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentRack._id) {
        await pharmacyApi.updateRack(currentRack._id, currentRack);
        toast.success('Rack updated successfully');
      } else {
        await pharmacyApi.createRack(currentRack as Rack);
        toast.success('Rack created successfully');
      }
      setIsDialogOpen(false);
      fetchRacks();
      resetForm();
    } catch (error) {
      toast.error('Failed to save rack');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this rack?')) {
      try {
        await pharmacyApi.deleteRack(id);
        toast.success('Rack deleted');
        fetchRacks();
      } catch (error) {
        toast.error('Failed to delete rack');
      }
    }
  };

  const resetForm = () => {
    setCurrentRack({ rackName: '', rackCode: '', description: '' });
  };

  const openEditDialog = (rack: Rack) => {
    setCurrentRack(rack);
    setIsDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-6 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <PageHeader 
          title={t('pharmacy.racks.title')} 
          description="Manage physical storage locations in the pharmacy" 
          onBack={() => navigate('/pharmacy')}
        />
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
              <Plus size={18} />
              {t('pharmacy.racks.add')}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>{currentRack._id ? 'Edit Rack' : 'Add New Rack'}</DialogTitle>
                <DialogDescription>
                  Define a new physical storage rack or shelf.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">{t('pharmacy.racks.fields.name')}</Label>
                  <Input 
                    id="name" 
                    value={currentRack.rackName} 
                    onChange={e => setCurrentRack({...currentRack, rackName: e.target.value})}
                    placeholder="e.g., Rack A, Shelf 1, Cold Storage"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="code">Rack Code</Label>
                  <Input 
                    id="code" 
                    value={currentRack.rackCode} 
                    onChange={e => setCurrentRack({...currentRack, rackCode: e.target.value})}
                    placeholder="e.g., R-A-1"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">{t('pharmacy.racks.fields.description')}</Label>
                  <Input 
                    id="description" 
                    value={currentRack.description} 
                    onChange={e => setCurrentRack({...currentRack, description: e.target.value})}
                    placeholder="Brief description of the location"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">{currentRack._id ? 'Update' : 'Save'} Rack</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-border/50 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-4 border-b">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input className="pl-10" placeholder="Search racks..." />
              </div>
              <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => fetchRacks()}>
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/20">
                  <TableHead className="w-12"></TableHead>
                  <TableHead>{t('pharmacy.racks.fields.name')}</TableHead>
                  <TableHead>{t('pharmacy.racks.fields.description')}</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                      Loading racks...
                    </TableCell>
                  </TableRow>
                ) : racks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                      No racks defined yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  racks.map((rack) => (
                    <TableRow key={rack._id} className="group">
                      <TableCell>
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                          <Layout size={16} />
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{rack.rackName} <span className="text-muted-foreground text-xs ml-2">({rack.rackCode})</span></TableCell>
                      <TableCell className="text-muted-foreground text-sm">{rack.description || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(rack)}>
                            <Edit2 size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(rack._id!)}>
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
            <CardTitle className="text-lg">Storage Info</CardTitle>
            <CardDescription>Tips for efficient rack management</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-teal-100 flex-shrink-0 flex items-center justify-center text-teal-600 font-bold">1</div>
              <p>Organize medicines alphabetically within racks for faster retrieval.</p>
            </div>
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-teal-100 flex-shrink-0 flex items-center justify-center text-teal-600 font-bold">2</div>
              <p>Use dedicated racks for refrigerated items (Cold Chain).</p>
            </div>
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-teal-100 flex-shrink-0 flex items-center justify-center text-teal-600 font-bold">3</div>
              <p>Keep fast-moving medicines at eye level or in front racks.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RackManagement;
