import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { 
  LabOrderListResponse, 
  LabOrderDetailsResponse, 
  CollectSampleRequest, 
  CollectSampleResponse,
  EnterResultRequest,
  UpdateResultRequest,
  VerifyResultRequest,
  ResultResponse,
  GenerateReportRequest,
  GenerateReportResponse,
  LabResultsByVisitResponse
} from '../../types/lms';

// Re-export types for backward compatibility if needed
export * from '../../types/lms';

export const lmsApi = {
  /**
   * Fetch all lab orders
   */
  getLabOrders: async (params?: { search?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get<LabOrderListResponse>(API_ENDPOINTS.LMS.LAB_ORDERS, { params });
    return response.data;
  },

  /**
   * Fetch lab orders pending sample collection
   * Filters: requiresSpecimen=true AND status=ORDERED
   */
  getPendingSamples: async (params?: { search?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get<LabOrderListResponse>(API_ENDPOINTS.LMS.PENDING_SAMPLES, { params });
    return response.data;
  },

  /**
   * Get details of a specific lab order
   */
  getLabOrderDetails: async (labOrderId: string) => {
    const response = await apiClient.get<LabOrderDetailsResponse>(`${API_ENDPOINTS.LMS.LAB_ORDERS}/${labOrderId}`);
    return response.data;
  },

  /**
   * Collect a sample for a lab order
   * Enforces state transition: ORDERED -> SAMPLE_COLLECTED
   * Backend should create an audit log for this action
   */
  collectSample: async (data: CollectSampleRequest) => {
    const response = await apiClient.post<CollectSampleResponse>(API_ENDPOINTS.LMS.COLLECT_SAMPLE, data);
    return response.data;
  },

  /**
   * Enter result for a lab order (test)
   * Enforces state transition: IN_ANALYSIS -> RESULT_ENTERED
   */
  enterResult: async (data: EnterResultRequest) => {
    const response = await apiClient.post<ResultResponse>(API_ENDPOINTS.LMS.ENTER_RESULT, data);
    return response.data;
  },

  /**
   * Update result before verification
   * Result cannot be updated if status is VERIFIED
   */
  updateResult: async (data: UpdateResultRequest) => {
    const { resultId, ...payload } = data;
    const response = await apiClient.put<ResultResponse>(`${API_ENDPOINTS.LMS.UPDATE_RESULT}/${resultId}`, payload);
    return response.data;
  },

  /**
   * Verify a result
   * Enforces:
   * - RBAC: Only 'Pathologist' can verify
   * - Locks result (isVerified = true)
   * - Triggers Lab Order status update to VERIFIED if all tests are verified
   */
  verifyResult: async (data: VerifyResultRequest) => {
    const response = await apiClient.post<ResultResponse>(API_ENDPOINTS.LMS.VERIFY_RESULT, data);
    return response.data;
  },

  /**
   * Generate Lab Report
   * Enforces:
   * - Order status must be VERIFIED
   * - Generates PDF
   * - Uploads to File Store
   * - Updates Order Status to REPORTED
   * - Links Report to OP Visit
   */
  generateReport: async (data: GenerateReportRequest) => {
    const response = await apiClient.post<GenerateReportResponse>(API_ENDPOINTS.LMS.GENERATE_REPORT, data);
    return response.data;
  },

  /**
   * Get Report URL
   */
  getReport: async (labOrderId: string) => {
    const response = await apiClient.get<GenerateReportResponse>(`${API_ENDPOINTS.LMS.GET_REPORT}/${labOrderId}`);
    return response.data;
  },

  /**
   * Get Lab Results by Visit ID
   * Used for EMR View to show results inline
   */
  getResultsByVisit: async (visitId: string) => {
    const response = await apiClient.get<LabResultsByVisitResponse>(`${API_ENDPOINTS.LMS.GET_BY_VISIT}/${visitId}`);
    return response.data;
  }
};
