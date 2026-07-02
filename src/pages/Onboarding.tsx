import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TenantSelector } from '@/components/onboarding/TenantSelector';
import { FacilitySelector } from '@/components/onboarding/FacilitySelector';
import { RoleSelector } from '@/components/onboarding/RoleSelector';
import { useAuth } from '@/contexts/AuthContext';
import type { Facility, UserRole, Tenant } from '@/api/types';

type OnboardingStep = 'tenant' | 'facility' | 'role';

const Onboarding = () => {
  const navigate = useNavigate();
  const { user, setSelectedTenant, setSelectedFacility, setSelectedRole, isAuthenticated, logout } = useAuth();
  const [step, setStep] = useState<OnboardingStep>('tenant');

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!isAuthenticated || !user) {
      navigate('/auth');
      return;
    }

    // Redirect to dashboard if all selected
    if (user.selectedTenantId !== undefined && user.selectedFacilityId !== undefined && user.selectedRoleId !== undefined) {
      navigate('/home');
      return;
    }

    // Auto-select tenant if only one
    if (user.tenants && user.tenants.length === 1 && user.selectedTenantId === undefined) {
      setSelectedTenant(user.tenants[0].tenantId);
    }

    // Auto-select facility if only one (and tenant selected)
    if (user.selectedTenantId !== undefined && user.facilities && user.facilities.length === 1 && user.selectedFacilityId === undefined) {
      setSelectedFacility(user.facilities[0].facilityId);
    }

    // Auto-select role if only one (and facility selected)
    if (user.selectedTenantId !== undefined && user.selectedFacilityId !== undefined && user.roles && user.roles.length === 1 && user.selectedRoleId === undefined) {
      setSelectedRole(user.roles[0].id);
    }

    // Determine which step to show
    if (user.selectedTenantId === undefined) {
      setStep('tenant');
    } else if (user.selectedFacilityId === undefined) {
      setStep('facility');
    } else if (user.selectedRoleId === undefined || user.roleSelectionToken) {
      setStep('role');
    }
  }, [isAuthenticated, user, navigate, setSelectedTenant, setSelectedFacility, setSelectedRole]);

  const handleBackFromTenant = async () => {
    await logout();
    navigate('/auth');
  };

  const handleTenantSelect = async (tenant: Tenant) => {
    await setSelectedTenant(tenant.tenantId);
  };

  const handleTenantContinue = () => {
    if (user?.facilities && user.facilities.length > 0) {
      if (user.facilities.length === 1) {
        // Auto select facility
        setSelectedFacility(user.facilities[0].facilityId);
        // Check roles
        if (user.roles && user.roles.length === 1) {
          // Auto select role handled in AuthContext or next render
          // But we can force check here
        }
        // Next step will be determined by useEffect
      } else {
        setStep('facility');
      }
    } else {
      // Fallback if no facilities
      setStep('facility');
    }
  };

  const handleFacilitySelect = (facility: Facility) => {
    setSelectedFacility(facility.facilityId);
  };

  const handleFacilityContinue = () => {
    // Check if user has roles to select
    if (user?.roles && user.roles.length > 0) {
      // Auto-select if only one role
      if (user.roles.length === 1) {
        handleRoleSelect(user.roles[0]);
        handleRoleContinue();
      } else {
        setStep('role');
      }
    } else {
      navigate('/home');
    }
  };

  const handleRoleSelect = async (role: UserRole) => {
    await setSelectedRole(role.id || (role as any).roleId);
  };

  const handleRoleContinue = async () => {
    navigate('/home');
  };

  const handleBackToTenant = async () => {
    // If only one tenant (or no tenants list available), going back means logging out
    if (!user?.tenants || user.tenants.length <= 1) {
      await logout();
      navigate('/auth');
      return;
    }
    setStep('tenant');
  };

  const handleBackToFacility = async () => {
    // If only one facility, going back means going to tenant selection
    // But if tenant selection was skipped (1 tenant), then logout
    if (user?.facilities && user.facilities.length === 1) {
      await handleBackToTenant();
      return;
    }
    setStep('facility');
  };

  // Show loading or nothing while checking auth
  if (!user) {
    return null;
  }

  // Tenant selection step
  if (step === 'tenant') {
    if (!user.tenants || user.tenants.length === 0) {
      return null;
    }



    return (
      <TenantSelector
        tenants={user.tenants}
        selectedTenantId={user.selectedTenantId}
        onSelect={handleTenantSelect}
        onContinue={handleTenantContinue}
        onBack={handleBackFromTenant}
      />
    );
  }

  // Facility selection step
  if (step === 'facility') {
    if (!user.facilities || user.facilities.length === 0) {
      return null;
    }



    return (
      <FacilitySelector
        facilities={user.facilities}
        selectedFacilityId={user.selectedFacilityId}
        onSelect={handleFacilitySelect}
        onContinue={handleFacilityContinue}
        onBack={handleBackToTenant}
        tenantName={user.tenantName}
        tenantImage={user.tenantImage}
        facilitySelectionToken={user.facilitySelectionToken}
      />
    );
  }

  // Role selection step
  if (step === 'role') {
    if (!user.roles || user.roles.length === 0) {
      navigate('/home');
      return null;
    }



    return (
      <RoleSelector
        roles={user.roles}
        selectedRoleId={user.selectedRoleId}
        onSelect={handleRoleSelect}
        onContinue={handleRoleContinue}
        onBack={handleBackToFacility}
      />
    );
  }

  return null;
};

export default Onboarding;
