import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Edit2, Copy, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { SupplierColumnMapping } from '@/types/pharmacy';

interface SupplierMappingManagementProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId: string;
  onMappingSelected?: (mapping: SupplierColumnMapping) => void;
}

export const SupplierMappingManagement: React.FC<SupplierMappingManagementProps> = ({
  isOpen,
  onOpenChange,
  supplierId,
  onMappingSelected
}) => {
  const [mappings, setMappings] = useState<SupplierColumnMapping[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMappings = async () => {
    if (!supplierId) return;
    setLoading(true);
    try {
      const data = await pharmacyApi.getSupplierMappings(supplierId);
      setMappings(data);
    } catch (error) {
      toast.error('Failed to load supplier mappings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMappings();
    }
  }, [isOpen, supplierId]);

  const handleDelete = async (mappingId: string) => {
    if (!confirm('Are you sure you want to delete this mapping?')) return;
    try {
      await pharmacyApi.deleteSupplierMapping(supplierId, mappingId);
      toast.success('Mapping deleted successfully');
      fetchMappings();
    } catch (error) {
      toast.error('Failed to delete mapping');
    }
  };

  const handleSetDefault = async (mapping: any) => {
    try {
      const updatedMapping = { isActive: true }; // Assuming isActive corresponds to the default in the new API context, though the API doesn't support a specific "isDefault" flag.
      await pharmacyApi.updateSupplierMapping(supplierId, mapping._id || mapping.id!, updatedMapping);
      toast.success('Mapping updated');
      fetchMappings();
    } catch (error) {
      toast.error('Failed to update mapping');
    }
  };

  const handleSelect = (mapping: SupplierColumnMapping) => {
    if (onMappingSelected) {
      onMappingSelected(mapping);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Supplier Mappings</DialogTitle>
          <DialogDescription>
            View and manage saved column mappings for this supplier.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : mappings.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2 border-2 border-dashed rounded-lg">
              <AlertCircle className="h-8 w-8 text-muted-foreground/50" />
              <p>No saved mappings found for this supplier.</p>
              <p className="text-xs">Upload a CSV/Excel file to create a mapping.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {mappings.map((mapping) => (
                <div key={mapping._id || mapping.id} className={`border rounded-lg p-4 transition-colors ${mapping.isDefault ? 'border-primary/50 bg-primary/5' : 'hover:border-primary/30'}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-base">{mapping.mappingName}</h3>
                        {mapping.isDefault && (
                          <Badge variant="default" className="text-[10px] h-5">Default</Badge>
                        )}
                        <Badge variant="outline" className="text-[10px] h-5 uppercase">{mapping.fileType || 'CSV'}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Last updated: {mapping.updatedAt ? new Date(mapping.updatedAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {onMappingSelected && (
                        <Button variant="secondary" size="sm" onClick={() => handleSelect(mapping)}>
                          Use This
                        </Button>
                      )}
                      {!mapping.isDefault && (
                        <Button variant="ghost" size="icon" onClick={() => handleSetDefault(mapping)} title="Set as Default">
                          <CheckCircle className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(mapping._id || mapping.id!)} className="text-destructive hover:bg-destructive/10" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="bg-background rounded border p-2 text-xs font-mono grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1">
                    <div className="truncate"><span className="text-muted-foreground">Medicine:</span> {(mapping.columnMappings || mapping.mappings)?.medicineName}</div>
                    <div className="truncate"><span className="text-muted-foreground">Qty:</span> {(mapping.columnMappings || mapping.mappings)?.quantity}</div>
                    <div className="truncate"><span className="text-muted-foreground">Price:</span> {(mapping.columnMappings || mapping.mappings)?.unitPrice}</div>
                    {(mapping.columnMappings || mapping.mappings)?.batchNumber && <div className="truncate"><span className="text-muted-foreground">Batch:</span> {(mapping.columnMappings || mapping.mappings)?.batchNumber}</div>}
                    {(mapping.columnMappings || mapping.mappings)?.expiryDate && <div className="truncate"><span className="text-muted-foreground">Expiry:</span> {(mapping.columnMappings || mapping.mappings)?.expiryDate}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
