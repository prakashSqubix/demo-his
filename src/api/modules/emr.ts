import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { EMRPatientDemographics } from '@/types/emr';
import { getFile } from '@/lib/getFile';
import { API_CONFIG } from '@/api/config';

export interface Visit {
  _id: string;
  patientId: {
    _id: string;
    firstName: string;
    lastName: string;
    uhid: string;
    registrationId: string;
    phone: string;
    email?: string;
    gender?: string;
    dob?: string;
    age?: number;
    address?: string;
    city?: string;
    state?: string;
  } | string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  visitDate: string; // ISO Date
  visitType: string;
  status: 'CHECKED_IN' | 'WAITING' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED';
  encounterId: string;
  queueNumber?: number;
  priority?: string;
}

export interface VisitListResponse {
  success: boolean;
  data: Visit[];
  count: number;
  page: number;
  totalPages: number;
  statusCode?: number;
}

export interface DoctorLabRecordFile {
  fileName: string;
  fileKey: string;
  bucket?: string;
  signedUrl?: string;
}

export interface DoctorLabRecord {
  _id: string | { $oid?: string };
  userId?: string;
  registrationId?: string;
  tenantId?: string;
  date?: string;
  profileName?: string;
  relationShip?: string;
  labDetails?: DoctorLabRecordFile[];
}

export interface DoctorLabRecordsResponse {
  message: string;
  statusCode: number;
  data?: {
    records?: DoctorLabRecord[];
    total?: number;
  };
}

export const emrApi = {
  getVisitList: async (params: { page: number; limit: number; status?: string; doctorId?: string; date?: string }) => {
    return apiClient.get<VisitListResponse>(API_ENDPOINTS.EMR.GET_VISIT_LIST, { params });
  },

  getVisitHistory: async (patientId: string) => {
    return apiClient.get(API_ENDPOINTS.EMR.GET_VISIT_HISTORY + '/' + patientId);
  },

  getPatientById: async (id: string) => {
    const response = await apiClient.get(`${API_ENDPOINTS.EMR.GET_PATIENT_BY_ID}/${id}`);
    // Extract patient data from the response wrapper
    // API returns { message, statusCode, data: { ... } }
    const patient = response.data?.data || response.data;

    // Handle Profile Picture Fetching
    if (patient && patient.profilePic && typeof patient.profilePic === 'string' && !patient.profilePic.startsWith('http')) {
      try {
        const fileRes = await getFile({
          bucket: API_CONFIG.FILE_UPLOAD_BUCKET,
          key: patient.profilePic,
        });

        if (fileRes.base64) {
          patient.profilePicUrl = `data:${fileRes.contentType || 'image/jpeg'};base64,${fileRes.base64}`;
        }
      } catch (e) {
        // Fallback or log only
        console.warn("Failed to fetch EMR patient profile pic", e);
      }
    }

    return patient;
  },

  getLabRecords: async (params: {
    registrationId: string;
    tenantId: string;
    visitId?: string;
  }) => {
    const response = await apiClient.get<DoctorLabRecordsResponse>(API_ENDPOINTS.EMR.GET_LAB_RECORDS, {
      params,
    });
    return response.data;
  },

  searchServices: async (query: string, isPharmacy: boolean = true) => {
    return apiClient.get<ServiceSearchResponse>(API_ENDPOINTS.EMR.SEARCH_SERVICES, {
      params: {
        search: query,
        page: 1,
        limit: 100,
        isPharmacy
      }
    });
  }
};

export interface ServiceItem {
  serviceCode: string;
  serviceType: string;
  serviceSubType: string;
  serviceName: string;
  description: string;
  departmentName: string;
  careSetting: string;
  chargeType: string;
  uom: string;
  basePrice: number;
  currency: string;
  taxCategory: string;
  codeSystem: string;
  requiredAppointment: boolean;
  doseForm: string;
  strengthValue: number;
  strengthUnit: string;
  packSize: number;
  route: string[];
  payerAdmissibilityClass: string;
}

export interface ServiceSearchResponse {
  message: string;
  statusCode: number;
  data: {
    totalPages: number;
    page: number;
    limit: number;
    data: ServiceItem[];
  };
}
