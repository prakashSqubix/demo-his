import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { 
  CreateTariffPlanPayload, 
  TariffPlanResponse, 
  TariffPlanListResponse, 
  UpdateTariffPlanPayload, 
  TariffPlan,
  TariffRate,
  CreateTariffRatePayload,
  UpdateTariffRatePayload,
  TariffRateResponse,
  TariffRule,
  CreateTariffRulePayload,
  UpdateTariffRulePayload,
  TariffRuleResponse
} from '@/types/tariff';

export const tariffApi = {
  create: async (data: CreateTariffPlanPayload): Promise<TariffPlanResponse> => {
    const response = await apiClient.post<TariffPlanResponse>(API_ENDPOINTS.TARIFF.PLAN.CREATE, data);
    return response.data;
  },

  getAll: async (): Promise<TariffPlanListResponse> => {
    const response = await apiClient.get<TariffPlanListResponse>(API_ENDPOINTS.TARIFF.PLAN.GET_ALL);
    return response.data;
  },

  getById: async (id: string): Promise<{ message: string; statusCode: number; data: TariffPlan }> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: TariffPlan }>(`${API_ENDPOINTS.TARIFF.PLAN.GET_BY_ID}/${id}`);
    return response.data;
  },

  update: async (id: string, data: UpdateTariffPlanPayload): Promise<TariffPlanResponse> => {
    const response = await apiClient.put<TariffPlanResponse>(`${API_ENDPOINTS.TARIFF.PLAN.UPDATE}/${id}`, data);
    return response.data;
  },

  // Sub-modules
  rate: {
    // RATE (Price List)
    create: async (data: CreateTariffRatePayload): Promise<TariffRateResponse> => {
        const response = await apiClient.post<TariffRateResponse>(API_ENDPOINTS.TARIFF.RATE.CREATE, data);
        return response.data;
    },
    update: async (id: string, data: UpdateTariffRatePayload): Promise<TariffRateResponse> => {
        const response = await apiClient.put<TariffRateResponse>(`${API_ENDPOINTS.TARIFF.RATE.UPDATE}/${id}`, data);
        return response.data;
    },
    getAll: async (tariffPlanId: string): Promise<{ message: string; statusCode: number; data: TariffRate[] }> => {
        const response = await apiClient.get(API_ENDPOINTS.TARIFF.RATE.GET_ALL, { params: { tariffPlanId }});
        return response.data;
    },
    getById: async (id: string): Promise<{ message: string; statusCode: number; data: TariffRate }> => {
        // Fallback to GET endpoint
        const response = await apiClient.get<{ message: string; statusCode: number; data: TariffRate }>(`${API_ENDPOINTS.TARIFF.RATE.GET}/${id}`);
        return response.data;
    }
  },

  rules: {
      // RULES (Policy Logic)
      create: async (data: CreateTariffRulePayload): Promise<TariffRuleResponse> => {
          const response = await apiClient.post<TariffRuleResponse>(API_ENDPOINTS.TARIFF.RULES.CREATE, data);
          return response.data;
      },
      update: async (id: string, data: UpdateTariffRulePayload): Promise<TariffRuleResponse> => {
          const response = await apiClient.put<TariffRuleResponse>(`${API_ENDPOINTS.TARIFF.RULES.UPDATE}/${id}`, data);
          return response.data;
      },
      getAll: async (tariffPlanId: string): Promise<{ message: string; statusCode: number; data: TariffRule[] }> => {
          const response = await apiClient.get(API_ENDPOINTS.TARIFF.RULES.GET_ALL, { params: { tariffPlanId }});
          return response.data;
      },
      getById: async (id: string): Promise<{ message: string; statusCode: number; data: TariffRule }> => {
          const response = await apiClient.get(`${API_ENDPOINTS.TARIFF.RULES.GET_BY_ID}/${id}`);
          return response.data;
      }
  }
};
