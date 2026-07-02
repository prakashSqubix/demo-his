/**
 * Permission Hook
 * 
 * Provides utilities for checking user permissions based on modules and access types.
 * Supports READ and WRITE access levels for all modules.
 */

import { useAuth } from '@/contexts/AuthContext';

export type ModuleId = 
  | 'USERS'
  | 'TENANCY'
  | 'PATIENTS'
  | 'EMPLOYEES'
  | 'APPOINTMENT'
  | 'EMR'
  | 'IMS'
  | 'BILLING'
  | 'DASHBOARD'
  | 'FACILITIES'
  | 'ROLES'
  | 'RBAC'
  | 'MEDICAL_RECORDS'
  | 'LMS'
  | 'ALL';

export type AccessLevel = 'READ' | 'WRITE';

export interface ModuleAccess {
  canRead: boolean;
  canWrite: boolean;
  hasAnyAccess: boolean;
}

/**
 * Hook for checking user permissions
 */
export const usePermissions = () => {
  const { hasPermission, hasAnyPermission, hasSubModulePermission, hasSectionPermission } = useAuth();

  /**
   * Check if user has READ access to a module
   */
  const canRead = (module: ModuleId): boolean => {
    return hasPermission(module, 'READ');
  };

  /**
   * Check if user has WRITE access to a module
   * WRITE access implies CREATE, UPDATE, and DELETE operations
   */
  const canWrite = (module: ModuleId): boolean => {
    return hasPermission(module, 'WRITE');
  };

  const canReadSubModule = (module: ModuleId, subModule: string): boolean => {
    return hasSubModulePermission(module, subModule, 'READ');
  };

  const canWriteSubModule = (module: ModuleId, subModule: string): boolean => {
    return hasSubModulePermission(module, subModule, 'WRITE');
  };

  const canReadSection = (module: ModuleId, subModule: string, section: string): boolean => {
    return hasSectionPermission(module, subModule, section, 'READ');
  };

  const canWriteSection = (module: ModuleId, subModule: string, section: string): boolean => {
    return hasSectionPermission(module, subModule, section, 'WRITE');
  };

  /**
   * Get complete access information for a module
   */
  const getModuleAccess = (module: ModuleId): ModuleAccess => {
    const read = canRead(module);
    const write = canWrite(module);
    
    return {
      canRead: read,
      canWrite: write,
      hasAnyAccess: read || write,
    };
  };

  /**
   * Check if user has any access (READ or WRITE) to a module
   */
  const hasAnyAccess = (module: ModuleId): boolean => {
    return hasAnyPermission(module, ['READ', 'WRITE']);
  };

  /**
   * Check if user has access to multiple modules
   */
  const hasAccessToAny = (modules: ModuleId[]): boolean => {
    return modules.some(module => hasAnyAccess(module));
  };

  /**
   * Check if user has access to all specified modules
   */
  const hasAccessToAll = (modules: ModuleId[]): boolean => {
    return modules.every(module => hasAnyAccess(module));
  };

  return {
    canRead,
    canWrite,
    canReadSubModule,
    canWriteSubModule,
    canReadSection,
    canWriteSection,
    getModuleAccess,
    hasAnyAccess,
    hasAccessToAny,
    hasAccessToAll,
  };
};
