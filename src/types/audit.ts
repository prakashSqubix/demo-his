
import { ApiResponse, PaginationMeta } from './index';

export interface AuditLog {
  id?: string;
  _id?: string;
  action: string;
  module?: string;
  method?: string;
  path?: string;
  userId: string;
  userName?: string;
  roles?: string[];
  tenantId?: string;
  facilityId?: number;
  timestamp?: string;
  createdAt?: string;
  ipAddress?: string;
  userAgent?: string;
  oldValue?: any;
  newValue?: any;
  isSensitive?: boolean;
  details?: string;
}

export interface AuditLogFilter {
  action?: string;
  module?: string;
  userId?: string;
  isSensitive?: boolean;
  from?: string; // Start date
  to?: string;   // End date
}

export interface AuditLogData {
  total: number;
  page: number;
  limit: number;
  data: AuditLog[];
}

export interface GetAuditLogsResponse {
  message: string;
  data: AuditLogData;
}

export interface AuditSummaryData {
  total: number;
  read: number;
  create: number;
  update: number;
  delete: number;
  sensitive: number;
}

export interface GetAuditSummaryResponse {
  message: string;
  data: AuditSummaryData;
}
