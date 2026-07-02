import { useState } from 'react';
import { Shield, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/api/types';
import { useTranslation } from 'react-i18next';

interface RoleSelectorProps {
  roles: UserRole[];
  selectedRoleId?: string;
  onSelect: (role: UserRole) => Promise<void>;
  onContinue: () => Promise<void>;
  onBack: () => void;
}

export const RoleSelector = ({
  roles,
  selectedRoleId,
  onSelect,
  onContinue,
  onBack,
}: RoleSelectorProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useTranslation();

  const handleRoleSelect = async (role: UserRole) => {
    setIsLoading(true);
    try {
      await onSelect(role);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = async () => {
    setIsLoading(true);
    try {
      await onContinue();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onBack} disabled={isLoading}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-foreground">{t('onboarding.role.title')}</h1>
            <p className="text-muted-foreground">
              {t('onboarding.role.subtitle')}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => {
            const roleIdValue = role.id || (role as any).roleId;
            return (
              <Card
                key={roleIdValue}
                className={cn(
                  'p-6 cursor-pointer transition-all hover:shadow-lg border-2',
                  selectedRoleId === roleIdValue
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                )}
                onClick={() => handleRoleSelect(role)}
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-primary/10">
                    <Shield className="h-8 w-8 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-xl text-foreground">{role.roleName}</h3>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {selectedRoleId !== undefined && (
          <div className="flex justify-center pt-4">
            <Button size="lg" onClick={handleContinue} disabled={isLoading} className="gap-2">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('onboarding.role.loading')}
                </>
              ) : (
                <>
                  {t('onboarding.role.continue')}
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
