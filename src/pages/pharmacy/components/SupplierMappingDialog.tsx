import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { pharmacyApi } from '@/api/modules/pharmacy';
import { SupplierColumnMapping } from '@/types/pharmacy';

interface SupplierMappingDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId: string;
  supplierName: string;
  fileHeaders: string[];
  fileType: 'csv' | 'xlsx';
  onMappingSaved: (mapping: SupplierColumnMapping) => void;
}

const SYSTEM_COLUMNS = [
  { key: 'medicineName', label: 'Medicine Name', required: true },
  { key: 'quantity', label: 'Quantity', required: true },
  { key: 'unitPrice', label: 'Unit Price', required: true },
  { key: 'purchaseUnit', label: 'Purchase Unit', required: false },
  { key: 'saleUnit', label: 'Sale Unit', required: false },
  { key: 'conversionFactor', label: 'Conversion Factor', required: false },
  { key: 'moq', label: 'MOQ', required: false },
  { key: 'packFormula', label: 'Pack Formula', required: false },
  { key: 'composition', label: 'Composition', required: false },
  { key: 'expiryDate', label: 'Expiry Date', required: false },
  { key: 'batchNumber', label: 'Batch Number', required: false },
  { key: 'mrp', label: 'MRP', required: false },
];

export const SupplierMappingDialog: React.FC<SupplierMappingDialogProps> = ({
  isOpen,
  onOpenChange,
  supplierId,
  supplierName,
  fileHeaders,
  fileType,
  onMappingSaved,
}) => {
  const [mappingName, setMappingName] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Initialize or reset state when opened
  useEffect(() => {
    if (isOpen) {
      setMappingName('Default Mapping');
      setMappings({});
      setIsDefault(true);
      
      // Auto-map where possible based on common header names
      const initialMappings: Record<string, string> = {};
      fileHeaders.forEach((header) => {
        const lowerHeader = header.toLowerCase().replace(/['"]/g, '').trim();
        SYSTEM_COLUMNS.forEach((col) => {
          if (lowerHeader === col.key.toLowerCase() || lowerHeader.includes(col.key.toLowerCase()) || lowerHeader.replace(/\s+/g, '') === col.key.toLowerCase()) {
            if (!initialMappings[col.key]) {
              initialMappings[col.key] = header;
            }
          }
        });
      });
      setMappings(initialMappings);
    }
  }, [isOpen, fileHeaders]);

  const handleMappingChange = (systemKey: string, fileHeader: string) => {
    setMappings((prev) => {
      // If the user selects "none", remove the mapping
      if (fileHeader === 'none') {
        const newMappings = { ...prev };
        delete newMappings[systemKey];
        return newMappings;
      }

      // Check if this fileHeader is already mapped to another systemKey
      const existingKey = Object.keys(prev).find(key => prev[key] === fileHeader);
      if (existingKey && existingKey !== systemKey) {
        toast.error(`Column "${fileHeader}" is already mapped to "${SYSTEM_COLUMNS.find(c => c.key === existingKey)?.label}".`);
        return prev;
      }

      return {
        ...prev,
        [systemKey]: fileHeader,
      };
    });
  };

  const handleSave = async () => {
    // Validation
    if (!mappingName.trim()) {
      toast.error('Please provide a mapping name.');
      return;
    }

    const missingRequired = SYSTEM_COLUMNS.filter(col => col.required && !mappings[col.key]);
    if (missingRequired.length > 0) {
      toast.error(`Missing required mappings: ${missingRequired.map(c => c.label).join(', ')}`);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        supplierId,
        supplierName,
        mappingType: 'PURCHASE_ORDER', // As per API docs
        columnMappings: mappings
      };
      
      const savedMapping = await pharmacyApi.saveSupplierMapping(payload);
      toast.success('Mapping saved successfully!');
      onMappingSaved(savedMapping);
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving mapping:', error);
      toast.error('Failed to save mapping.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Map Supplier Columns</DialogTitle>
          <DialogDescription>
            The uploaded file has columns that don't match our standard format. 
            Please map the supplier's columns to our system columns.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4 py-4">
          <div className="space-y-4 border-b pb-4">
            <div className="grid gap-2">
              <Label>Mapping Name</Label>
              <Input 
                value={mappingName} 
                onChange={(e) => setMappingName(e.target.value)} 
                placeholder="e.g. MedPlus Default"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input 
                type="checkbox" 
                id="isDefault" 
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-gray-300"
              />
              <Label htmlFor="isDefault">Set as default for this supplier</Label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 pb-2 border-b text-sm font-semibold text-muted-foreground">
              <div>System Column</div>
              <div>File Column</div>
            </div>
            
            {SYSTEM_COLUMNS.map((col) => (
              <div key={col.key} className="grid grid-cols-2 gap-4 items-center">
                <Label className="flex items-center gap-1">
                  {col.label} 
                  {col.required && <span className="text-destructive">*</span>}
                </Label>
                <Select 
                  value={mappings[col.key] || 'none'} 
                  onValueChange={(val) => handleMappingChange(col.key, val)}
                >
                  <SelectTrigger className={!mappings[col.key] && col.required ? 'border-destructive' : ''}>
                    <SelectValue placeholder="Select Column" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="text-muted-foreground italic">-- Do Not Map --</SelectItem>
                    {fileHeaders.map((header) => (
                      <SelectItem key={header} value={header}>{header}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save & Continue Import'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
