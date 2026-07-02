/**
 * Facility API Module
 * 
 * Handles facility operations including registration
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type {
  ApiResponse,
  CreateFacilityRequest,
  CreateFacilityResponse,
  FacilityData,
  UpdateFacilityRequest,
  UpdateFacilityResponse,
  UpdateFacilityStatusRequest,
  UpdateFacilityStatusResponse,
  DeleteFacilityResponse,
} from '../types';

/**
 * Register a new facility
 * @param data - Facility registration data
 * @param tenantId - Optional tenant ID to pass as query parameter
 */
const register = async (data: CreateFacilityRequest, tenantId?: number | string): Promise<CreateFacilityResponse> => {
  // Build URL with optional tenantId query parameter
  const url = tenantId 
    ? `${API_ENDPOINTS.FACILITY.REGISTER}?tenantId=${tenantId}`
    : API_ENDPOINTS.FACILITY.REGISTER;
    
  const response = await apiClient.post<CreateFacilityResponse>(
    url,
    data
  );

  return response.data;
};

/**
 * Get all facilities
 */
const getAll = async (): Promise<FacilityData[]> => {
  const response = await apiClient.get<ApiResponse<FacilityData[]>>(
    API_ENDPOINTS.FACILITY.GET_ALL
  );

  return response.data.data;
};

/**
 * Get facility by ID
 */
const getById = async (facilityId: number): Promise<FacilityData> => {
  const response = await apiClient.get<ApiResponse<FacilityData[]>>(
    `${API_ENDPOINTS.FACILITY.GET_BY_ID}/${facilityId}`
  );

  // API returns array with single item, extract first element
  return response.data.data[0];
};

/**
 * Update facility by ID
 */
const update = async (
  facilityId: number,
  data: UpdateFacilityRequest
): Promise<UpdateFacilityResponse> => {
  const response = await apiClient.patch<UpdateFacilityResponse>(
    `${API_ENDPOINTS.FACILITY.UPDATE}/${facilityId}`,
    data
  );

  return response.data;
};

/**
 * Update facility status (active/inactive)
 */
const updateStatus = async (
  facilityId: number,
  isActive: boolean
): Promise<UpdateFacilityStatusResponse> => {
  const response = await apiClient.patch<UpdateFacilityStatusResponse>(
    `${API_ENDPOINTS.FACILITY.UPDATE_STATUS}/${facilityId}`,
    { isActive }
  );

  return response.data;
};

/**
 * Delete facility (soft delete)
 */
const deleteFacility = async (facilityId: number): Promise<DeleteFacilityResponse> => {
  const response = await apiClient.patch<DeleteFacilityResponse>(
    `${API_ENDPOINTS.FACILITY.DELETE}/${facilityId}`
  );

  return response.data;
};

/**
 * Facility API module
 * Exported object containing all facility-related API functions
 */
export const facilityApi = {
  register,
  getAll,
  getById,
  update,
  updateStatus,
  delete: deleteFacility,
};
