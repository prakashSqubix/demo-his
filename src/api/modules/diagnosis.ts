import { apiClient } from '../client';
import type { DiagnosisMaster } from '../../types/masters';

const BASE_PATH = '/diagnosis';

export interface DiagnosisSearchParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface DiagnosisResponse {
  data: DiagnosisMaster[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const diagnosisApi = {
  getAll: async (params?: DiagnosisSearchParams) => {
    const response = await apiClient.get<any>(BASE_PATH, { params });
    // Normalize response: if nested data found, return inner data object
    if (response.data && response.data.data && Array.isArray(response.data.data.data)) {
        return response.data.data;
    }
    // If response.data matches DiagnosisResponse structure directly
    if (response.data && Array.isArray(response.data.data)) {
        return response.data;
    }
    return response.data;
  },

  getById: async (_id: string) => {
    const response = await apiClient.get<DiagnosisMaster>(`${BASE_PATH}/${_id}`);
    return response.data;
  },

  create: async (data: { icdCode: string; diagnosisName: string }) => {
    const response = await apiClient.post<DiagnosisMaster>(BASE_PATH, data);
    return response.data;
  },

  update: async (_id: string, data: { diagnosisName: string }) => {
    const response = await apiClient.patch<DiagnosisMaster>(`${BASE_PATH}/${_id}`, data);
    return response.data;
  },

  delete: async (_id: string) => {
    const response = await apiClient.delete(`${BASE_PATH}/${_id}`);
    return response.data;
  },
};
