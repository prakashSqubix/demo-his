import { useEffect, useState } from 'react';
import { Hospital, ChevronLeft, ChevronRight, MapPin, Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Facility } from '@/api/types';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import { SecureImage } from '@/components/ui/secure-image';
import { useTranslation } from 'react-i18next';

interface FacilitySelectorProps {
  facilities: Facility[];
  selectedFacilityId?: number;
  onSelect: (facility: Facility) => void;
  onContinue: () => void;
  onBack: () => void;
  tenantName?: string;
  tenantImage?: string;
  facilitySelectionToken?: string;
}

export const FacilitySelector = ({
  facilities,
  selectedFacilityId,
  onSelect,
  onContinue,
  onBack,
  tenantName,
  tenantImage,
  facilitySelectionToken,
}: FacilitySelectorProps) => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon" onClick={onBack}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="space-y-1">
                <h1 className="text-3xl font-bold text-foreground">{t('onboarding.facility.title')}</h1>
                <p className="text-muted-foreground">
                  {t('onboarding.facility.subtitle')}
                </p>
              </div>
            </div>

            {/* Tenant Info Badge */}
            {(tenantName || tenantImage) && (
              <div className="flex items-center gap-3 bg-muted/50 px-4 py-2 rounded-full border">
                <SecureImage
                  path={tenantImage}
                  alt={tenantName || 'Tenant'}
                  className="h-8 w-8 rounded-full object-cover bg-white"
                  fallback={<div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">{tenantName?.substring(0, 2)?.toUpperCase() || 'T'}</div>}
                  token={facilitySelectionToken}
                />
                {tenantName && <span className="font-medium text-sm">{tenantName}</span>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-blue-50/50 p-3 rounded-md border border-blue-100 text-blue-700">
            <Info className="h-4 w-4" />
            <p>{t('onboarding.facility.info')}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {facilities.map((facility) => (
            <Tooltip key={facility.facilityId}>
              <TooltipTrigger asChild>
                <Card
                  className={cn(
                    'group relative p-6 cursor-pointer transition-all duration-200 hover:shadow-lg border-2 text-left',
                    selectedFacilityId === facility.facilityId
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border hover:border-primary/50'
                  )}
                  onClick={() => onSelect(facility)}
                >
                  {/* Selection Indicator */}
                  <div className={cn(
                    "absolute top-4 right-4 h-4 w-4 rounded-full border ring-2 ring-offset-2 transition-all",
                    selectedFacilityId === facility.facilityId
                      ? "bg-primary border-primary ring-primary/30"
                      : "border-muted-foreground/30 ring-transparent group-hover:border-primary/50"
                  )} />

                  <div className="flex items-start gap-4">
                    <SecureImage
                      path={facility.facilityImage}
                      alt={facility.name}
                      className="h-16 w-16 rounded-lg object-cover bg-background border shadow-sm shrink-0"
                      fallback={
                        <div className="h-16 w-16 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Hospital className="h-8 w-8 text-primary" />
                        </div>
                      }
                      token={facilitySelectionToken}
                    />

                    <div className="flex-1 space-y-2 min-w-0">
                      <div>
                        <h3 className="font-bold text-xl text-foreground truncate pr-6">{facility.name}</h3>
                        <p className="text-xs text-muted-foreground font-mono">{t('onboarding.tenant.id')}: {facility.facilityId}</p>
                      </div>

                      {(facility.city || facility.addressLine) && (
                        <div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span className="line-clamp-2">
                            {[facility.addressLine, facility.city, facility.state, facility.pinCode]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-[300px]">
                <p>{t('onboarding.facility.tooltip', { name: facility.name })}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        {selectedFacilityId !== undefined && (
          <div className="flex justify-center pt-4 animate-in fade-in slide-in-from-bottom-4">
            <Button size="lg" onClick={onContinue} className="gap-2 px-8 h-12 text-lg shadow-lg hover:shadow-xl transition-all">
              {t('onboarding.facility.continue')}
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
