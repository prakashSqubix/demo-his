import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type { 
  TenantData, 
  Facility, 
  ApiResponse, 
  Sequence,
  GetSequencesResponse,
  UpdateSequenceRequest,
  CreateSequenceRequest,
  CreateSequenceQueryParams
} from '@/api/types';

export const tenantApi = {
  getTenantById: async (tenantId: string): Promise<ApiResponse<TenantData>> => {
    // In a real multi-tenant app, we might just call /tenant/current if we are using subdomains
    // But here we use ID
    const response = await apiClient.get(`${API_ENDPOINTS.TENANT.GET_BY_ID}/${tenantId}`);
    return response.data;
  },

  updateTenant: async (tenantId: string, data: Partial<TenantData>): Promise<ApiResponse<TenantData>> => {
    const response = await apiClient.patch(`${API_ENDPOINTS.TENANT.UPDATE}/${tenantId}`, data);
    return response.data;
  },
  
  // Facilities are usually fetched relative to the tenant
  getFacilities: async (tenantId: string): Promise<ApiResponse<Facility[]>> => {
    const response = await apiClient.get(`/tenant/${tenantId}/facilities`);
    return response.data;
  },

  listSequences: async (): Promise<GetSequencesResponse> => {
    const response = await apiClient.get(API_ENDPOINTS.TENANT.LIST_SEQUENCES);
    return response.data;
  },

  createSequence: async (params: CreateSequenceQueryParams, body: CreateSequenceRequest): Promise<ApiResponse<Sequence>> => {
    const response = await apiClient.post(API_ENDPOINTS.TENANT.SET_SEQUENCE, body, { params });
    return response.data;
  },

  updateSequence: async (id: string, data: UpdateSequenceRequest): Promise<ApiResponse<Sequence>> => {
    const response = await apiClient.patch(`${API_ENDPOINTS.TENANT.UPDATE_SEQUENCE}/${id}`, data);
    return response.data;
  },

  deleteSequence: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`${API_ENDPOINTS.TENANT.DELETE_SEQUENCE}/${id}`);
    return response.data;
  }
};
