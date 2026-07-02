import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { TenantData, Facility } from '@/api/types';
import { tenantApi } from '@/api/modules/tenant';
import { useAuth } from './AuthContext';
import { tokenManager } from '@/lib/tokenManager';

interface TenantContextType {
  tenant: TenantData;
  facility?: Facility;
  user?: {
    id: string;
    name: string;
    roles: string[];
  };
}

interface TenantProviderProps {
  children: ReactNode;
}

const TenantContext = createContext<{
  context: TenantContextType | null;
  setTenant: (tenant: TenantData) => void;
  setFacility: (facility: Facility) => void;
  clearFacility: () => void;
  isLoading: boolean;
} | undefined>(undefined);

export const TenantProvider = ({ children }: TenantProviderProps) => {
  const [context, setContext] = useState<TenantContextType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  // Load from API on mount or when user changes
  useEffect(() => {
    const initTenant = async () => {
      try {
        const token = tokenManager.getAccessToken();

        if (user?.selectedTenantId && token) {
          setIsLoading(true);
          // Fetch full tenant details if we have an ID
          // Note: API might need to be adjusted if getTenantById takes a string vs number
          // Assuming string for now based on types, but user.selectedTenantId is number?
          // We will cast to string
          const response = await tenantApi.getTenantById(String(user.selectedTenantId));
          if (response?.data) {
            setContext(prev => ({
              tenant: response.data,
              facility: prev?.facility, // Keep facility if already set, or it might be set by facility selection logic
              user: {
                id: user.id,
                name: user.fullName,
                roles: user.roles?.map(r => r.roleName || r.id) || []
              }
            }));
          }
        } else {
          // Not logged in or no tenant selected yet
          // We can check if there's a stored facility to infer tenant, or just wait
          const stored = localStorage.getItem('facility-context');
          if (stored) {
            try {
              const facility = JSON.parse(stored);
              if (facility.tenantId) {
                // Only try to fetch if we have a token, otherwise we can't authenticate
                const currentToken = tokenManager.getAccessToken();
                if (currentToken) {
                  const response = await tenantApi.getTenantById(facility.tenantId);
                  if (response?.data) {
                    setContext({
                      tenant: response.data,
                      facility: facility,
                      user: undefined
                    });
                  }
                }
              }
            } catch (e) {
              console.error("Failed to restore context", e);
            }
          }
        }
      } catch (error) {
        console.error('Failed to init tenant context:', error);
        // Fallback or error state
      } finally {
        setIsLoading(false);
      }
    };

    initTenant();
  }, [user?.selectedTenantId, user?.selectedFacilityId, user?.id]);

  // Save to localStorage when facility changes
  useEffect(() => {
    if (context?.facility) {
      localStorage.setItem('facility-context', JSON.stringify(context.facility));
    } else {
      localStorage.removeItem('facility-context');
    }
  }, [context?.facility]);

  const setTenant = (tenant: TenantData) => {
    setContext(prev => ({
      tenant,
      facility: prev?.facility,
      user: prev?.user
    }));
  };

  const setFacility = (facility: Facility) => {
    setContext(prev => ({
      tenant: prev?.tenant as TenantData, // Keep existing tenant
      facility,
      user: prev?.user,
    }));
  };

  const clearFacility = () => {
    setContext(prev => ({
      tenant: prev?.tenant as TenantData, // Keep existing tenant
      facility: undefined,
      user: prev?.user,
    }));
  };

  return (
    <TenantContext.Provider
      value={{
        context,
        setTenant,
        setFacility,
        clearFacility,
        isLoading,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
};

export const useTenantContext = () => {
  const ctx = useContext(TenantContext);
  if (ctx === undefined) {
    throw new Error('useTenantContext must be used within TenantProvider');
  }
  return ctx;
};
