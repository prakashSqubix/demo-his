import { Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Tenant } from '@/api/types';
import { useTranslation } from 'react-i18next';

interface TenantSelectorProps {
  tenants: Tenant[];
  selectedTenantId?: number;
  onSelect: (tenant: Tenant) => void;
  onContinue: () => void;
  onBack: () => void;
}

export const TenantSelector = ({
  tenants,
  selectedTenantId,
  onSelect,
  onContinue,
  onBack,
}: TenantSelectorProps) => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-foreground">{t('onboarding.tenant.title')}</h1>
            <p className="text-muted-foreground">
              {t('onboarding.tenant.subtitle')}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {tenants.map((tenant) => (
            <Card
              key={tenant.tenantId}
              className={cn(
                'p-6 cursor-pointer transition-all hover:shadow-lg border-2',
                selectedTenantId === tenant.tenantId
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
              onClick={() => onSelect(tenant)}
            >
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <Building2 className="h-8 w-8 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-xl text-foreground">{tenant.name}</h3>
                  <p className="text-sm text-muted-foreground">{t('onboarding.tenant.id')}: {tenant.tenantId}</p>
                  <p className="text-sm text-muted-foreground">{t('onboarding.tenant.employeeId')}: {tenant.employeeId}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {selectedTenantId !== undefined && (
          <div className="flex justify-center pt-4">
            <Button size="lg" onClick={onContinue} className="gap-2">
              {t('onboarding.tenant.continue')}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
