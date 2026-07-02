
import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { 
  AuditLog, 
  AuditLogFilter, 
  GetAuditLogsResponse, 
  GetAuditSummaryResponse,
  AuditSummaryData
} from '../../types/audit';

export interface AuditLogsParams extends AuditLogFilter {
  page?: number;
  limit?: number;
  tenantId?: string; // Kept for consistency, though API might handle it via context
}

const getAuditLogs = async (params: AuditLogsParams): Promise<GetAuditLogsResponse> => {
  const response = await apiClient.get<GetAuditLogsResponse>(
    API_ENDPOINTS.AUDIT.GET_LOGS,
    { params }
  );
  return response.data;
};

const getAuditSummary = async (tenantId?: string): Promise<AuditSummaryData> => {
  const params = tenantId ? { tenantId } : {};
  const response = await apiClient.get<GetAuditSummaryResponse>(
    API_ENDPOINTS.AUDIT.GET_SUMMARY,
    { params }
  );
  return response.data.data;
};

const getUserLogs = async (userId: string, params: AuditLogsParams): Promise<GetAuditLogsResponse> => {
  const response = await apiClient.get<GetAuditLogsResponse>(
    `${API_ENDPOINTS.AUDIT.GET_USER_LOGS}/${userId}`,
    { params }
  );
  return response.data;
};

const getSensitiveLogs = async (params: AuditLogsParams): Promise<GetAuditLogsResponse> => {
  const response = await apiClient.get<GetAuditLogsResponse>(
    API_ENDPOINTS.AUDIT.GET_SENSITIVE_LOGS,
    { params }
  );
  return response.data;
};

export const auditApi = {
  getAuditLogs,
  getAuditSummary,
  getUserLogs,
  getSensitiveLogs,
};
