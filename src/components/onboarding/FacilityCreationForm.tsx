import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { facilityApi } from '@/api/modules';
import type { CreateFacilityRequest } from '@/api/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAuth } from '@/contexts/AuthContext';

interface FacilityCreationFormProps {
  onSuccess: () => void;
  onBack: () => void;
}

export const FacilityCreationForm = ({
  onSuccess,
  onBack,
}: FacilityCreationFormProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateFacilityRequest>({
    name: '',
    email: '',
    phone: '',
    address: {
      addressLine: '',
      city: '',
      state: '',
      country: '',
      pinCode: '',
    },
    properties: {
      bedCount: undefined,
      emergencyAvailable: false,
    },
    isActive: true,
    isDeleted: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await facilityApi.register(formData, user?.selectedTenantId);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create facility');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-6 py-8">
        <PageHeader
          title="Create New Facility"
          description="Register a new facility in the system"
          onBack={onBack}
          titleIcon={<div className="p-3 rounded-lg bg-primary/10"><Building2 className="h-8 w-8 text-primary" /></div>}
        />

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-4 pb-4 border-b">
              <div className="p-3 rounded-lg bg-primary/10">
                <Building2 className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Facility Information</h2>
                <p className="text-sm text-muted-foreground">
                  Fill in the details below
                </p>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Facility Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter facility name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="facility@example.com"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="7787041144"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bedCount">Bed Count</Label>
                  <Input
                    id="bedCount"
                    type="number"
                    min="0"
                    value={formData.properties?.bedCount || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        properties: {
                          ...formData.properties,
                          bedCount: e.target.value ? parseInt(e.target.value) : undefined,
                        },
                      })
                    }
                    placeholder="15"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressLine">Address Line</Label>
                <Input
                  id="addressLine"
                  value={formData.address?.addressLine || ''}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address!, addressLine: e.target.value } })}
                  placeholder="Street address, P.O. box, etc."
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.address?.city || ''}
                    onChange={(e) => setFormData({ ...formData, address: { ...formData.address!, city: e.target.value } })}
                    placeholder="City"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.address?.state || ''}
                    onChange={(e) => setFormData({ ...formData, address: { ...formData.address!, state: e.target.value } })}
                    placeholder="State"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={formData.address?.country || ''}
                    onChange={(e) => setFormData({ ...formData, address: { ...formData.address!, country: e.target.value } })}
                    placeholder="Country"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pinCode">Pin Code</Label>
                  <Input
                    id="pinCode"
                    value={formData.address?.pinCode || ''}
                    onChange={(e) => setFormData({ ...formData, address: { ...formData.address!, pinCode: e.target.value } })}
                    placeholder="Pin Code"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emergencyAvailable"
                  checked={formData.properties?.emergencyAvailable}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      properties: {
                        ...formData.properties,
                        emergencyAvailable: checked === true,
                      },
                    })
                  }
                />
                <Label
                  htmlFor="emergencyAvailable"
                  className="text-sm font-normal cursor-pointer"
                >
                  Emergency services available
                </Label>
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1"
              >
                {isSubmitting ? 'Creating...' : 'Create Facility'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};
