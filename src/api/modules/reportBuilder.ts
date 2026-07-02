import axios from 'axios';

import { apiClient } from '@/api/client';
import { API_CONFIG } from '@/api/config';
import { API_ENDPOINTS } from '@/api/endpoints';
import { setupInterceptors } from '@/api/interceptors';
import type {
  PrescriptionGenerateRequest,
  ReportDefinition,
} from '@/types/reportBuilder';
import { buildDefaultReportLayout } from '@/types/reportBuilder';

const reportBuilderClient = axios.create({
  baseURL: API_CONFIG.PRESCRIPTION_SERVICE_URL || API_CONFIG.BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

setupInterceptors(reportBuilderClient);

interface BackendTemplate {
  _id: string;
  templateName: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  facilityIds?: string[];
  departmentIds?: string[];
  doctorIds?: string[];
  isDefaultForDoctor?: boolean | null;
  isDefaultForDepartment?: boolean | null;
  isDefaultForFacility?: boolean | null;
  isDefaultForTenant?: boolean | null;
  layout?: Record<string, unknown>;
  tenantId?: string;
  createdAt?: string;
  updatedAt?: string;
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : null;

const normalizeLayout = (layout: unknown) => {
  const defaults = buildDefaultReportLayout();
  const layoutRecord = asRecord(layout) || {};
  const columns = asRecord(layoutRecord.columns);

  return {
    ...defaults,
    ...layoutRecord,
    columns: {
      left: Array.isArray(columns?.left)
        ? (columns?.left as string[])
        : defaults.columns.left,
      right: Array.isArray(columns?.right)
        ? (columns?.right as string[])
        : defaults.columns.right,
    },
    marginsMm: {
      ...defaults.marginsMm,
      ...(asRecord(layoutRecord.marginsMm) || {}),
    },
  };
};

const toReportDefinition = (template: BackendTemplate): ReportDefinition => {
  const tenantIdParsed = Number(template.tenantId ?? 0);
  const isDefaultForDoctor = Boolean(template.isDefaultForDoctor);
  const isDefaultForDepartment = Boolean(template.isDefaultForDepartment);
  const isDefaultForFacility = Boolean(template.isDefaultForFacility);
  const isDefaultForTenant = Boolean(template.isDefaultForTenant);

  return {
    id: String(template._id),
    name: String(template.templateName || '').trim() || 'Unnamed Template',
    description: template.description || '',
    status: template.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    isDefaultForDoctor,
    isDefaultForDepartment,
    isDefaultForFacility,
    isDefaultForTenant,
    tags: {
      tenantId: Number.isNaN(tenantIdParsed) ? 0 : tenantIdParsed,
      facilityIds: (template.facilityIds || [])
        .map((facilityId) => Number(facilityId))
        .filter((facilityId) => !Number.isNaN(facilityId)),
      departmentIds: (template.departmentIds || []).map((departmentId) => String(departmentId)),
      doctorIds: (template.doctorIds || []).map((doctorId) => String(doctorId)),
    },
    layout: normalizeLayout(template.layout) as any,
    createdAt: template.createdAt || '',
    updatedAt: template.updatedAt || '',
  };
};

const extractTemplateList = (payload: unknown): BackendTemplate[] => {
  const root = asRecord(payload);
  if (!root) return [];

  const data = asRecord(root.data);
  const paged = data ? asRecord(data.data) : null;

  if (data && Array.isArray(data.data)) {
    return data.data as BackendTemplate[];
  }

  if (paged && Array.isArray(paged.data)) {
    return paged.data as BackendTemplate[];
  }

  if (Array.isArray(root.data)) {
    return root.data as BackendTemplate[];
  }

  return [];
};

const extractTemplate = (payload: unknown): BackendTemplate | null => {
  const root = asRecord(payload);
  if (!root) return null;

  const direct = asRecord(root.data);
  if (direct && typeof direct._id === 'string') {
    return direct as unknown as BackendTemplate;
  }

  if (typeof root._id === 'string') {
    return root as unknown as BackendTemplate;
  }

  return null;
};

const toTemplatePayload = (report: Omit<ReportDefinition, 'id' | 'createdAt' | 'updatedAt'>) => {
  const { isDefaultForDepartment, isDefaultForDoctor, isDefaultForFacility, isDefaultForTenant } = report ?? {};

  return {
    templateName: report.name,
    description: report.description || '',
    status: report.status,
    isDefaultForDepartment,
    isDefaultForDoctor,
    isDefaultForFacility,
    isDefaultForTenant,
    departmentIds: [...new Set(report.tags.departmentIds.map((id) => String(id)))],
    doctorIds: [...new Set(report.tags.doctorIds.map((id) => String(id)))],
    facilityIds: [...new Set(report.tags.facilityIds.map((id) => String(id)))],
    layout: {
      ...buildDefaultReportLayout(),
      ...report.layout,
    },
  };
};

export const reportBuilderApi = {
  listReports: async (params?: { page?: number; limit?: number }): Promise<ReportDefinition[]> => {
    const response = await reportBuilderClient.get(API_ENDPOINTS.REPORT_BUILDER.LIST, {
      params,
    });

    return extractTemplateList(response.data).map((template) => toReportDefinition(template));
  },

  getReportById: async (id: string): Promise<ReportDefinition | null> => {
    const response = await reportBuilderClient.get(`${API_ENDPOINTS.REPORT_BUILDER.LIST}/${id}`);
    const template = extractTemplate(response.data);
    return template ? toReportDefinition(template) : null;
  },

  createReport: async (
    report: Omit<ReportDefinition, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ReportDefinition | null> => {
    const response = await reportBuilderClient.post(
      API_ENDPOINTS.REPORT_BUILDER.LIST,
      toTemplatePayload(report)
    );

    const template = extractTemplate(response.data);
    return template ? toReportDefinition(template) : null;
  },

  updateReport: async (
    id: string,
    report: Omit<ReportDefinition, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ReportDefinition | null> => {
    const response = await reportBuilderClient.put(
      `${API_ENDPOINTS.REPORT_BUILDER.LIST}/${id}`,
      toTemplatePayload(report)
    );

    const template = extractTemplate(response.data);
    return template ? toReportDefinition(template) : null;
  },

  generatePrescriptionPdf: async (payload: PrescriptionGenerateRequest): Promise<Blob> => {
    const response = await apiClient.post(API_ENDPOINTS.REPORT_BUILDER.GENERATE_PDF, payload, {
      responseType: 'blob',
    });

    return response.data as Blob;
  },
};
