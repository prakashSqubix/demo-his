/**
 * Central export for all types
 */

// FHIR types
export * from './fhir/common';
export * from './fhir/patient';

// Application types
export * from './tenant';
export * from './masters';
export * from './form-config';
export * from './appointment';
export * from './lms';

// Common utility types
export type UUID = string;
export type ISODateTime = string;
export type ISODate = string;

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: PaginationMeta;
  };
}

export interface PaginationMeta {
  total: number;
  count: number;
  offset: number;
  limit: number;
  hasMore: boolean;
}

export interface SearchParams {
  query?: string;
  filters?: Record<string, any>;
  sort?: {
    field: string;
    order: 'asc' | 'desc';
  };
  pagination?: {
    offset: number;
    limit: number;
  };
}

// Audit log type
export interface AuditLog {
  id: string;
  tenantId: string;
  facilityId?: string;
  
  // What happened
  action: 'create' | 'read' | 'update' | 'delete' | 'login' | 'logout' | 'export' | 'import';
  resourceType: string;
  resourceId?: string;
  
  // Who did it
  userId: string;
  userName: string;
  userRoles: string[];
  
  // When and where
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  
  // Details
  changes?: {
    before?: any;
    after?: any;
  };
  metadata?: Record<string, any>;
  
  // Result
  success: boolean;
  errorMessage?: string;
}

// Role-based access control
export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: Permission[];
  tenantId?: string; // null for system roles
}

export interface Permission {
  resource: string; // e.g., 'Patient', 'Appointment', 'Master'
  actions: ('create' | 'read' | 'update' | 'delete' | 'export')[];
  conditions?: {
    field: string;
    operator: 'equals' | 'in' | 'notEquals';
    value: any;
  }[];
}
