import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Building2, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Facility } from '@/api/types';
import { SecureImage } from '@/components/ui/secure-image';

export const FacilitySwitcher = () => {
  const { user, setSelectedFacility } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const handleFacilityChange = (facilityId: number) => {
    setSelectedFacility(facilityId);
    setIsOpen(false);
  };

  if (!user?.facilities || user.facilities.length <= 1 || user.selectedFacilityId === undefined) {
    return null;
  }

  const currentFacility = user.facilities.find(f => f.facilityId === user.selectedFacilityId);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 bg-background pl-2">
          <SecureImage
            path={currentFacility?.facilityImage}
            alt={currentFacility?.name || 'Facility'}
            className="h-5 w-5 rounded-sm object-cover"
            fallback={<Building2 className="h-4 w-4" />}
          />
          <span className="max-w-[150px] truncate">{currentFacility?.name || 'Select Facility'}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[280px] bg-background z-50">
        <DropdownMenuLabel>Switch Facility</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.facilities.map((facility) => (
          <DropdownMenuItem
            key={facility.facilityId}
            onClick={() => handleFacilityChange(facility.facilityId)}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full gap-2">
              <SecureImage // Added SecureImage
                path={facility.facilityImage}
                alt={facility.name}
                className="h-8 w-8 rounded-sm object-cover bg-muted shrink-0"
                fallback={<div className="h-8 w-8 rounded-sm bg-primary/10 flex items-center justify-center shrink-0"><Building2 className="h-4 w-4 text-primary" /></div>}
              />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{facility.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  ID: {facility.facilityId}
                </div>
              </div>
              {user.selectedFacilityId === facility.facilityId && (
                <Check className="h-4 w-4 text-primary shrink-0" />
              )}
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
