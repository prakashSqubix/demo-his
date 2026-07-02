/**
 * Services API Module
 * 
 * Handles service management operations including listing, searching,
 * and retrieving service details.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export interface Service {
  _id: string;
  serviceType: string;
  serviceSubType: string;
  serviceName: string;
  serviceCode: string;
  description: string;
  departmentId: string;
  departmentName: string;
  careSetting: string;
  chargeType: string;
  uom: string;
  basePrice: number;
  currency: string;
  taxCategory: string;
  codeSystem: string;
  requiredAppointment: boolean;
  durationInMinutes: number;
  payerAdmissibilityClass: string;
  doseForm?: string;
  strengthValue?: number;
  strengthUnit?: string;
  route?: string[];
  packSize?: number;
  isDeleted: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GetServicesParams {
  page?: number;
  limit?: number;
  search?: string;
  serviceType?: string;
  serviceSubType?: string;
  departmentId?: string;
  isActive?: boolean;
  isPharmacy?: boolean;
}

export interface CreateServiceRequest {
  serviceType: string;
  serviceSubType: string;
  serviceName: string;
  serviceCode: string;
  description: string;
  departmentId: string;
  departmentName: string;
  careSetting: string;
  chargeType: string;
  uom: string;
  basePrice: number;
  currency: string;
  taxCategory: string;
  codeSystem: string;
  requiredAppointment: boolean;
  durationInMinutes: number;
  payerAdmissibilityClass: string;
  doseForm?: string;
  strengthValue?: number;
  strengthUnit?: string;
  route?: string[];
  packSize?: number;
  isActive?: boolean;
}
export interface GetServicesResponse {
  data?: Service[];
  services?: Service[]; // Alternative structure
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  count?: number; // Alternative total field
}



export const servicesApi = {
  /**
   * Get all services with pagination, search, and filters
   * @param params Query parameters for filtering and pagination
   * @returns Paginated list of services
   */
  getAllServices: async (params?: GetServicesParams): Promise<any> => {
    const response = await apiClient.get(
      API_ENDPOINTS.SERVICES.GET,
      {
        params
      }
    );
    return response.data;
  },

  /**
   * Get service details by ID
   * @param id Service ObjectId
   * @returns Service details
   */
  getServiceById: async (id: string): Promise<any> => {
    const response = await apiClient.get(
      `${API_ENDPOINTS.SERVICES.GET}/${id}`
    );
    return response.data;
  },

  /**
   * Search services by name or code
   * @param params Search parameters
   * @returns Filtered services
   */
  searchServices: async (params: { search: string; page?: number; limit?: number }): Promise<any> => {
    const response = await apiClient.get(
      API_ENDPOINTS.SERVICES.SEARCH,
      {
        params
      }
    );
    return response.data;
  },

  /**
   * Create a new service
   * @param data Service creation data
   * @returns Created service response
   */
  createService: async (data: CreateServiceRequest): Promise<any> => {
    const response = await apiClient.post(
      API_ENDPOINTS.SERVICES.CREATE,
      data
    );
    return response.data;
  },

  /**
   * Update an existing service
   * @param id Service ID
   * @param data Service update data
   * @returns Updated service response
   */
  updateService: async (id: string, data: Partial<CreateServiceRequest>): Promise<any> => {
    const response = await apiClient.patch(
      `${API_ENDPOINTS.SERVICES.UPDATE}/${id}`,
      data
    );
    return response.data;
  },

  /**
   * Check if a service code already exists
   * @param code Service code to check
   * @returns Check result
   */
  checkServiceCode: async (code: string): Promise<any> => {
    const response = await apiClient.get(
      `${API_ENDPOINTS.SERVICES.CHECK_CODE}/${code}`
    );
    return response.data;
  },

  /**
   * Bulk create services
   * @param data Object containing array of services
   * @returns Helper response
   */
  bulkCreateServices: async (data: { services: any[] }): Promise<any> => {
    const response = await apiClient.post(
      API_ENDPOINTS.SERVICES.BULK,
      data
    );
    return response.data;
  },
};