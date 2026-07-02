import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type { PayerType, PayerCategory, ClaimSubmissionMode, RemittanceMode, Payer, GetAllPayersResponse } from '@/types/payer';


export interface CreatePayerRequest {
  payerCode: string;
  payerName: string;
  payerType: PayerType;
  payerCategory: PayerCategory;
  supportsCashless: boolean;
  supportsReimbursement: boolean;
  preauthRequiredDefault: boolean;
  claimSubmissionMode: ClaimSubmissionMode;
  ediPayerId?: string;
  clearinghouseRequired: boolean;
  contactPhone?: string;
  contactEmail?: string;
  paymentTermsDays: number;
  remittanceMode?: RemittanceMode;
  notes?: string;
  isActive: boolean;
}

export interface CreatePayerServiceRuleRequest {
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  serviceCode: string;
  admissible: 'PAYABLE' | 'NON_PAYABLE' | 'PAYABLE_WITH_LIMIT' | 'REQUIRES_PREAUTH';
  percentPayable: number;
  maxAmount: number;
  requiresPreauth: boolean;
  effectiveFrom: string;
  isActive: boolean;
  notes?: string;
}

export interface PayerServiceRule {
  _id: string;
  payerServiceRuleId: string;
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  serviceCode: string;
  admissible: string;
  percentPayable: number;
  maxAmount: number;
  requiresPreauth: boolean;
  effectiveFrom: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface GetAllPayerServiceRulesResponse {
  message: string;
  statusCode: number;
  data: PayerServiceRule[];
}

export const payerApi = {
  getAll: async (): Promise<GetAllPayersResponse> => {
    const response = await apiClient.get<GetAllPayersResponse>(API_ENDPOINTS.PAYER.GET_ALL);
    return response.data;
  },
  create: async (data: CreatePayerRequest) => {
    const response = await apiClient.post(API_ENDPOINTS.PAYER.CREATE, data);
    return response.data;
  },
  getById: async (id: string) => {
    const response = await apiClient.get(`${API_ENDPOINTS.PAYER.GET_BY_ID}/${id}`);
    return response.data;
  },
  update: async (id: string, data: Partial<CreatePayerRequest>) => {
    const response = await apiClient.put(`${API_ENDPOINTS.PAYER.UPDATE}/${id}`, data);
    return response.data;
  },
  setDefault: async (id: string) => {
    const response = await apiClient.put(`${API_ENDPOINTS.PAYER.SET_DEFAULT}/${id}/set-default`);
    return response.data;
  },
  getDefault: async () => {
    const response = await apiClient.get(API_ENDPOINTS.PAYER.GET_DEFAULT);
    return response.data;
  },
  serviceRules: {
    create: async (data: CreatePayerServiceRuleRequest) => {
      const response = await apiClient.post(API_ENDPOINTS.PAYER.SERVICE_RULE.CREATE, data);
      return response.data;
    },
    getAll: async (payerId?: string) => {
      const response = await apiClient.get<GetAllPayerServiceRulesResponse>(API_ENDPOINTS.PAYER.SERVICE_RULE.GET_ALL, {
        params: payerId ? { payerId } : undefined
      });
      return response.data;
    },
    update: async (ruleId: string, data: Partial<CreatePayerServiceRuleRequest>) => {
      const response = await apiClient.put(`${API_ENDPOINTS.PAYER.SERVICE_RULE.UPDATE}/${ruleId}`, data);
      return response.data;
    },
  },
  getTariffPlans: async () => {
    const response = await apiClient.get(API_ENDPOINTS.TARIFF.PLAN.GET_ALL);
    return response.data;
  },
};

