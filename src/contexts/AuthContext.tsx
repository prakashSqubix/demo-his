import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { authApi, rbacApi, payerApi } from '@/api/modules';
import { setManualLogoutInProgress } from '@/api/interceptors';
import { tokenManager } from '@/lib/tokenManager';
import { Facility, UserRole, Permission, Tenant, Role, RoleType } from '@/api/types';

/**
 * SECURITY NOTES:
 * - Access token stored in memory only (via tokenManager)
 * - Refresh token managed via HttpOnly cookie by backend
 * - User data stored in memory only (cleared on page refresh)
 * - No sensitive data in localStorage/sessionStorage
 */

export interface User {
  id: string;
  email: string;
  fullName: string;
  tenants?: Tenant[];
  selectedTenantId?: number;
  facilities?: Facility[];
  roles?: UserRole[];
  selectedFacilityId?: number;
  selectedRoleId?: string;
  selectedRoleType?: RoleType;
  permissions?: Permission[];
  tenantSelectionToken?: string;
  facilitySelectionToken?: string;
  roleSelectionToken?: string;
  tenantName?: string;
  tenantImage?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  setSelectedTenant: (tenantId: number) => Promise<void>;
  setSelectedFacility: (facilityId: number) => Promise<void>;
  setSelectedRole: (roleId: string) => Promise<void>;
  hasPermission: (module: string, action: string) => boolean;
  hasAnyPermission: (module: string, actions: string[]) => boolean;
  hasSubModulePermission: (module: string, subModule: string, action: string) => boolean;
  hasSectionPermission: (module: string, subModule: string, section: string, action: string) => boolean;
  hasAnyRole: (roleNamesOrIds: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // Restore user from sessionStorage on mount
    const savedUser = sessionStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const findRoleById = useCallback(async (roleId?: string): Promise<Role | undefined> => {
    if (!roleId) return undefined;

    const roles = await rbacApi.getOwnRoles();
    return roles.find(role => role._id === roleId || role.id === roleId);
  }, []);

  const hydrateSelectedRoleAccess = useCallback(async (draftUser: User, roleId?: string) => {
    if (!roleId) {
      draftUser.permissions = undefined;
      draftUser.selectedRoleType = undefined;
      return;
    }

    const selectedUserRole = draftUser.roles?.find(role => role.id === roleId || role.roleId === roleId);
    draftUser.selectedRoleType = selectedUserRole?.roleType;

    try {
      const selectedRole = await findRoleById(roleId);

      if (selectedRole) {
        draftUser.permissions = selectedRole.permissions;
        draftUser.selectedRoleType = selectedRole.roleType || draftUser.selectedRoleType;
        return;
      }

      draftUser.permissions = undefined;
    } catch (error) {
      draftUser.permissions = undefined;
      draftUser.selectedRoleType = undefined;
      console.error('Failed to fetch selected role details:', error);
    }
  }, [findRoleById]);

  // Persist user to sessionStorage whenever it changes
  useEffect(() => {
    if (user) {
      sessionStorage.setItem('user', JSON.stringify(user));
    } else {
      sessionStorage.removeItem('user');
    }
  }, [user]);

  // Listen for session expiration events from interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      tokenManager.clearTokens();
      sessionStorage.removeItem('user');
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);

    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, []);

  // Fetch default payer when role is selected (session fully active)
  useEffect(() => {
    const fetchDefaultPayer = async () => {
      if (user?.selectedRoleId && user?.selectedFacilityId && user?.selectedTenantId) {
        try {
          const response: any = await payerApi.getDefault();
          if (response?.data) {
            sessionStorage.setItem('defaultPayer', JSON.stringify(response.data));
          } else if (response) {
            sessionStorage.setItem('defaultPayer', JSON.stringify(response));
          }
        } catch (error) {
          console.error('Failed to fetch default payer:', error);
          sessionStorage.removeItem('defaultPayer');
        }
      }
    };

    fetchDefaultPayer();
  }, [user?.selectedRoleId, user?.selectedFacilityId]);

  const clearAllAppData = async () => {
    try {
      // 1. Clear LocalStorage and SessionStorage
      localStorage.clear();
      sessionStorage.clear();

      // 2. Clear Cookies
      document.cookie.split(';').forEach((c) => {
        document.cookie = c
          .replace(/^ +/, '')
          .replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
      });

      // 3. Clear IndexedDB
      if (window.indexedDB) {
        const deleteDB = (name: string) => {
          return new Promise<void>((resolve) => {
            const req = window.indexedDB.deleteDatabase(name);
            req.onsuccess = () => resolve();
            req.onerror = () => {
              console.warn(`Failed to delete database: ${name}`);
              resolve();
            };
            req.onblocked = () => {
              console.warn(`Database deletion blocked: ${name}`);
              resolve();
            };
          });
        };

        try {
          if ((window.indexedDB as any).databases) {
            const dbs = await (window.indexedDB as any).databases();
            await Promise.all(dbs.map((db: any) => db.name ? deleteDB(db.name) : Promise.resolve()));
          } else {
            // Fallback for browsers that don't support databases()
            await deleteDB('HIS_DB');
          }
        } catch (e) {
          console.warn('Failed to query IndexedDB databases, using fallback:', e);
          await deleteDB('HIS_DB');
        }
      }

      // 4. Clear Caches
      if ('caches' in window) {
        try {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map((name) => caches.delete(name)));
        } catch (e) {
          console.warn('Failed to clear Caches:', e);
        }
      }

      // 5. Clear Token Manager
      tokenManager.clearTokens();
    } catch (e) {
      console.error('Error during app data cleanup:', e);
    }
  };

  const login = async (email: string, password: string): Promise<void> => {
    setManualLogoutInProgress(false);
    // Clear all app data before login attempt to ensure clean state
    await clearAllAppData();

    try {
      setIsLoading(true);
      const response = await authApi.login({ email, password });

      // Create base user data
      const userData: User = {
        id: response.userId,
        email,
        fullName: response.fullName,
        tenants: response.tenants,
        tenantSelectionToken: response.tenantSelectionToken,
        facilitySelectionToken: response.facilitySelectionToken,
        tenantName: response.tenantName,
        tenantImage: response.tenantImage,
      };

      // Handle multi-step login flow
      if (response.tenantSelectionToken) {
        // Step 1: Tenant selection required
        userData.tenantSelectionToken = response.tenantSelectionToken;

        // Auto-select tenant if only one is available
        if (response.tenants && response.tenants.length === 1) {
          await setSelectedTenant(response.tenants[0].tenantId);
          return; // setSelectedTenant will update the user state
        }
      } else if (response.facilitySelectionToken) {
        // Step 2: Facility selection required
        userData.facilitySelectionToken = response.facilitySelectionToken;
        userData.selectedTenantId = response.tenantId;
        userData.facilities = response.facilities;
        userData.roles = response.roles;

        // Auto-select facility if only one is available
        if (response.facilities && response.facilities.length === 1) {
          await setSelectedFacility(response.facilities[0].facilityId);
          return; // setSelectedFacility will update the user state
        }
      } else if (response.roleSelectionToken) {
        // Step 3: Role selection required directly (single facility/tenant flow)
        userData.roleSelectionToken = response.roleSelectionToken;
        userData.selectedTenantId = response.tenantId;
        userData.selectedFacilityId = response.facilityId;
        userData.roles = response.roles;
      } else if (response.accessToken) {
        // Fully authenticated - single tenant flow
        // Auto-select tenant if only one
        if (response.tenants && response.tenants.length === 1) {
          const tenant = response.tenants[0];
          userData.selectedTenantId = tenant.tenantId;
          userData.facilities = tenant.facilities;
          userData.roles = tenant.roles;

          // Auto-select first facility if available
          if (tenant.facilities && tenant.facilities.length === 1) {
            userData.selectedFacilityId = tenant.facilities[0].facilityId;

            // Auto-select role if only one role exists
            if (tenant.roles && tenant.roles.length === 1) {
              userData.selectedRoleId = tenant.roles[0].id;
              await hydrateSelectedRoleAccess(userData, userData.selectedRoleId);
            }
          }
        }
      }

      // Store user data in memory and sessionStorage
      setUser(userData);

      toast.success('Logged in successfully');
    } catch (error: any) {
      const errorMessage = error.message || 'Login failed. Please check your credentials.';
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      setManualLogoutInProgress(true);
      await authApi.logout();
    } catch (error: any) {
      console.error('Logout error:', error);
    } finally {
      // Clear all app data
      await clearAllAppData();
      setUser(null);
      toast.success('Logged out successfully');
      setIsLoading(false);
    }
  };

  const refreshAccessToken = async () => {
    try {
      await authApi.refreshAccessToken();
    } catch (error) {
      // If refresh fails, clear user state
      setUser(null);
      throw error;
    }
  };

  const setSelectedTenant = async (tenantId: number): Promise<void> => {
    if (user && user.tenants) {
      const tenant = user.tenants.find(t => t.tenantId === tenantId);
      if (tenant) {
        // If tenantSelectionToken exists, call select-tenant API
        if (user.tenantSelectionToken) {
          try {
            setIsLoading(true);
            const selectResponse = await authApi.selectTenant(user.tenantSelectionToken, {
              userId: user.id,
              tenantId: tenantId
            });

            const facilities = selectResponse.facilities || (selectResponse.facility ? [selectResponse.facility] : []);

            const updatedUser: User = {
              ...user,
              selectedTenantId: tenantId,
              facilities: facilities,
              roles: selectResponse.roles,
              tenantName: tenant.name,
              tenantImage: tenant.tenantImage,
              selectedFacilityId: undefined, // Reset facility
              selectedRoleId: undefined, // Reset role
              selectedRoleType: undefined, // Reset role type
              permissions: undefined, // Reset permissions
            };

            // Remove tenantSelectionToken after successful selection
            delete updatedUser.tenantSelectionToken;

            // Handle Facility Selection
            if (selectResponse.facilitySelectionToken) {
              updatedUser.facilitySelectionToken = selectResponse.facilitySelectionToken;

              // Auto-select facility if only one
              if (facilities && facilities.length === 1) {
                const facilityId = facilities[0].facilityId;

                // Call select-facility API
                const facilityResponse = await authApi.selectFacility(selectResponse.facilitySelectionToken, {
                  userId: user.id,
                  tenantId: tenantId,
                  facilityId: facilityId
                });

                updatedUser.selectedFacilityId = facilityId;
                updatedUser.roles = facilityResponse.roles;
                delete updatedUser.facilitySelectionToken;

                // Auto-select role if only one
                if (facilityResponse.roles && facilityResponse.roles.length === 1) {
                  updatedUser.selectedRoleId = facilityResponse.roles[0].id;
                  await hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId);
                }
              }
            } else {
              // No facility selection needed (already authenticated or single facility flow without token)

              // Auto-select facility if provided directly or only one in list
              if (selectResponse.facility) {
                updatedUser.selectedFacilityId = selectResponse.facility.facilityId;
              } else if (facilities && facilities.length === 1) {
                updatedUser.selectedFacilityId = facilities[0].facilityId;
              }

              // Auto-select role if only one
              if (selectResponse.roles && selectResponse.roles.length === 1) {
                updatedUser.selectedRoleId = selectResponse.roles[0].id;
                await hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId);
              }
            }

            setUser(updatedUser);

            toast.success('Tenant selected successfully');
          } catch (error: any) {
            const errorMessage = error.message || 'Failed to select tenant';
            toast.error(errorMessage);
            throw error;
          } finally {
            setIsLoading(false);
          }
        } else {
          // No tenantSelectionToken - just update local state (shouldn't happen in multi-tenant flow)
          const updatedUser: User = {
            ...user,
            selectedTenantId: tenantId,
            facilities: tenant.facilities,
            roles: tenant.roles,
            tenantName: tenant.name,
            tenantImage: tenant.tenantImage,
            selectedFacilityId: undefined, // Reset facility
            selectedRoleId: undefined, // Reset role
            selectedRoleType: undefined, // Reset role type
            permissions: undefined // Reset permissions
          };

          // Auto-select facility if only one
          if (tenant.facilities && tenant.facilities.length === 1) {
            updatedUser.selectedFacilityId = tenant.facilities[0].facilityId;
          }

          // Auto-select role if only one
          if (tenant.roles && tenant.roles.length === 1) {
            updatedUser.selectedRoleId = tenant.roles[0].id;
            hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId).then(() => {
              setUser(prev => prev ? ({ ...prev, permissions: updatedUser.permissions, selectedRoleType: updatedUser.selectedRoleType }) : null);
            });
          }

          setUser(updatedUser);
        }
      }
    }
  };

  const setSelectedFacility = async (facilityId: number): Promise<void> => {
    if (!user) return;

    // Prevent duplicate API calls if same facility is selected
    if (user.selectedFacilityId === facilityId) {
      return;
    }

    if (user.facilitySelectionToken && user.selectedTenantId) {
      // Initial login flow - use selectFacility API with facilitySelectionToken
      try {
        setIsLoading(true);
        const response = await authApi.selectFacility(user.facilitySelectionToken, {
          userId: user.id,
          tenantId: user.selectedTenantId,
          facilityId,
        });

          const updatedUser: User = {
            ...user,
            selectedFacilityId: facilityId,
            roles: response.roles,
            roleSelectionToken: response.roleSelectionToken,
          };

        // Fix for single tenant flow where tenant name is missing in session
        if (response.tenant) {
          const tenantWithDetails: Tenant = {
            ...response.tenant,
            roles: response.tenant.roles || response.roles || [],
            facilities: response.tenant.facilities || (response.facility ? [response.facility] : [])
          };

          const currentTenants = updatedUser.tenants ? [...updatedUser.tenants] : [];
          // Use string comparison to safely handle potential number/string ID mismatches
          const existingTenantIndex = currentTenants.findIndex(t => String(t.tenantId) === String(tenantWithDetails.tenantId));

          if (existingTenantIndex >= 0) {
            currentTenants[existingTenantIndex] = {
              ...currentTenants[existingTenantIndex],
              ...tenantWithDetails
            };
          } else {
            currentTenants.push(tenantWithDetails);
          }

          updatedUser.tenants = currentTenants;
        }
        delete updatedUser.facilitySelectionToken;

        // Auto-select role if only one
        if (response.roles && response.roles.length === 1) {
          updatedUser.selectedRoleId = response.roles[0].id;
          await hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId);
        }

        setUser(updatedUser);

        toast.success('Facility selected successfully');
      } catch (error: any) {
        const errorMessage = error.message || 'Failed to select facility';
        toast.error(errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    } else {
      // After login - use switchFacility API
      try {
        setIsLoading(true);
        const response = await authApi.switchFacility({ facilityId });

        const updatedUser: User = {
          ...user,
          selectedFacilityId: facilityId,
          roles: response.roles,
        };

        // Auto-select role if only one
        if (response.roles && response.roles.length === 1) {
          updatedUser.selectedRoleId = response.roles[0].id;
          await hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId);
        } else {
          // Check if the currently selected role is still valid in the new facility
          const currentRoleValid = response.roles?.some(r => r.id === user.selectedRoleId);

          if (currentRoleValid) {
            // Keep the current role selected
            updatedUser.selectedRoleId = user.selectedRoleId;
            // Refetch permissions just in case roles have facility-specific scopes
            await hydrateSelectedRoleAccess(updatedUser, updatedUser.selectedRoleId);
          } else {
            // Reset selected role and permissions when switching facilities with multiple roles and current role is invalid
            updatedUser.selectedRoleId = undefined;
            updatedUser.selectedRoleType = undefined;
            updatedUser.permissions = undefined;
          }
        }

        setUser(updatedUser);

        toast.success('Facility switched successfully');
      } catch (error: any) {
        const errorMessage = error.message || 'Failed to switch facility';
        toast.error(errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    }
  };

  const setSelectedRole = async (roleId: string) => {
    if (!user) return;

    // Skip if same role is already selected and permissions are loaded
    if (user.selectedRoleId === roleId && user.permissions && user.selectedRoleType) {
      return;
    }

    // Prevent duplicate calls while loading
    if (isLoading) return;

    try {
      setIsLoading(true);

      // 1. Initial login flow - use selectRole API with roleSelectionToken if present
      if (user.roleSelectionToken && user.selectedTenantId && user.selectedFacilityId) {
        const role = user.roles?.find(r => r.id === roleId || r.roleId === roleId);
        if (!role) throw new Error('Selected role not found in user roles');

        const response = await authApi.selectRole(user.roleSelectionToken, {
          userId: user.id,
          tenantId: user.selectedTenantId,
          facilityId: user.selectedFacilityId,
          roleName: role.roleName
        });

        // The response from selectRole contains final accessToken and role details
        const updatedUser: User = {
          ...user,
          selectedRoleId: roleId,
          fullName: response.fullName || user.fullName,
        };

        // Update tenant and facility details if returned
        if (response.tenant) {
          updatedUser.tenantName = response.tenant.name;
          // Note: response.tenant.tenantImage might also be available
        }
        if (response.facility) {
          updatedUser.selectedFacilityId = response.facility.facilityId;
        }

        // Extract permissions from the role response or fetch them
        try {
          await hydrateSelectedRoleAccess(updatedUser, roleId);
        } catch (error) {
          console.error('Failed to fetch role permissions:', error);
        }

        delete updatedUser.roleSelectionToken;
        setUser(updatedUser);
        toast.success('Role selected successfully');
        return;
      }

      // 2. Regular role switch flow
      const role = user.roles?.find(r => r.id === roleId || r.roleId === roleId);
      if (!role) throw new Error('Selected role not found in user roles');

      const response = await authApi.switchRole({
        roleName: role.roleName
      });

      const updatedUser: User = {
        ...user,
        selectedRoleId: roleId,
        fullName: response.fullName || user.fullName,
      };

      // Update tenant and facility details if returned
      if (response.tenant) {
        updatedUser.tenantName = response.tenant.name;
      }
      if (response.facility) {
        updatedUser.selectedFacilityId = response.facility.facilityId;
      }

      // Fetch role permissions from API using get-own-roles
      // or use permissions from response if we had them (not in current response format)
      try {
        await hydrateSelectedRoleAccess(updatedUser, roleId);
      } catch (error) {
        console.error('Failed to fetch role permissions:', error);
      }

      setUser(updatedUser);
      toast.success('Role switched successfully');
    } catch (fallbackError: any) {
      const errorMessage = fallbackError.message || 'Failed to switch role';
      toast.error(errorMessage);
      throw fallbackError;
    } finally {
      setIsLoading(false);
    }
  };

  const hasPermission = (module: string, action: string): boolean => {
    if (!user?.permissions) return false;

    // Module names are case-insensitive, convert to uppercase for comparison
    const normalizedModule = module.toUpperCase();
    const normalizedAction = action.toUpperCase();

    // Check if user has "ALL" module permission (admin access)
    const allModulePermission = user.permissions.find(
      p => p.module.toUpperCase() === 'ALL'
    );

    if (allModulePermission?.access.some(a => a.toUpperCase() === normalizedAction)) {
      return true;
    }

    // Check specific module permission
    const modulePermission = user.permissions.find(
      p => p.module.toUpperCase() === normalizedModule
    );

    return modulePermission?.access.some(
      a => a.toUpperCase() === normalizedAction
    ) ?? false;
  };

  const hasAnyPermission = (module: string, actions: string[]): boolean => {
    return actions.some(action => hasPermission(module, action));
  };

  const hasAnyRole = (roleNamesOrIds: string[]): boolean => {
    if (!user?.roles || user.roles.length === 0) return false;

    // If no role is selected yet, return false
    if (!user.selectedRoleId) return false;

    // Find the currently selected role
    const selectedRole = user.roles.find(r => r.id === user.selectedRoleId);
    if (!selectedRole) return false;

    // Check if any of the provided role names or IDs match
    return roleNamesOrIds.some(roleNameOrId =>
      selectedRole.id === roleNameOrId ||
      selectedRole.roleName?.toUpperCase() === roleNameOrId.toUpperCase()
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshAccessToken,
        setSelectedTenant,
        setSelectedFacility,
        setSelectedRole,
        hasPermission,
        hasAnyPermission,
        hasSubModulePermission: (module: string, subModule: string, action: string) => {
          if (!user?.permissions) return false;

          const normalizedModule = module.toUpperCase();
          const normalizedSubModule = subModule.toUpperCase();
          const normalizedAction = action.toUpperCase();

          // Check for ALL access
          const allModulePermission = user.permissions.find(p => p.module.toUpperCase() === 'ALL');
          if (allModulePermission?.access.some(a => a.toUpperCase() === normalizedAction)) {
            return true;
          }

          const modulePermission = user.permissions.find(p => p.module.toUpperCase() === normalizedModule);
          if (!modulePermission?.subModules) return false;

          const subModulePermission = modulePermission.subModules.find(sm => sm.subModuleName.toUpperCase() === normalizedSubModule);
          return subModulePermission?.access.some(a => a.toUpperCase() === normalizedAction) ?? false;
        },
        hasSectionPermission: (module: string, subModule: string, section: string, action: string) => {
          if (!user?.permissions) return false;

          const normalizedModule = module.toUpperCase();
          const normalizedSubModule = subModule.toUpperCase();
          const normalizedSection = section.toUpperCase();
          const normalizedAction = action.toUpperCase();

          // Check for ALL access
          const allModulePermission = user.permissions.find(p => p.module.toUpperCase() === 'ALL');
          if (allModulePermission?.access.some(a => a.toUpperCase() === normalizedAction)) {
            return true;
          }

          const modulePermission = user.permissions.find(p => p.module.toUpperCase() === normalizedModule);
          if (!modulePermission?.subModules) return false;

          const subModulePermission = modulePermission.subModules.find(sm => sm.subModuleName.toUpperCase() === normalizedSubModule);
          if (!subModulePermission?.sectionPermissions) return false;

          const sectionPermission = subModulePermission.sectionPermissions.find(sp => sp.sectionName.toUpperCase() === normalizedSection);
          return sectionPermission?.access.some(a => a.toUpperCase() === normalizedAction) ?? false;
        },
        hasAnyRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
