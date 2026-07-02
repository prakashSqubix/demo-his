import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export interface CreateEmployeeRequest {
  employeeId?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  specialization?: string[];
  qualification: string;
  joiningDate: string;
  dob: string;
  address: string;
  country: string;
  city: string;
  state: string;
  pinCode: string;
  experience: string;
  facilities: { facilityId: number; name: string }[];
  isActive: boolean;
  employeeType: 'Doctor' | 'Nurse' | 'Frontdesk' | 'Pharmacist' | 'Admin' | 'Accountant';
  departments?: { departmentId: string; departmentName: string }[];
  profilePic?: string; // The key string returned from upload-single
}

import { getFile } from '@/lib/getFile';

export const employeeApi = {
  createEmployee: async (data: CreateEmployeeRequest) => {
    const response = await apiClient.post(API_ENDPOINTS.EMPLOYEE.CREATE, data);
    return response.data;
  },

  getAllEmployees: async (params?: { search?: string; page?: number; limit?: number; employeeType?: string }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMPLOYEE.GET_ALL, { params });
    return response.data;
  },

  getAllDoctors: async (params?: { search?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMPLOYEE.GET_ALL_DOCTORS, { params });
    return response.data;
  },

  getEmployeeById: async (id: string) => {
    const response = await apiClient.get(`${API_ENDPOINTS.EMPLOYEE.GET_BY_ID}/${id}`);
    
    let employeeData = null;
    if (response.data?.data && Array.isArray(response.data.data)) {
      employeeData = response.data.data[0];
    } else {
      employeeData = response.data?.data || response.data;
    }

    if (employeeData && employeeData.profilePic && typeof employeeData.profilePic === 'string') {
      try {
        const fileRes = await getFile({ 
          bucket: 'employee-photos', 
          key: employeeData.profilePic 
        });
        if (fileRes.dataUrl) {
          employeeData.profilePicData = fileRes.dataUrl;
        }
      } catch (error) {
        console.warn('Failed to fetch employee profile picture', error);
      }
    }

    return response.data;
  },

  updateEmployee: async (id: string, data: Partial<CreateEmployeeRequest>) => {
    const response = await apiClient.patch(`${API_ENDPOINTS.EMPLOYEE.UPDATE}/${id}`, data);
    return response.data;
  },

  deleteEmployee: async (id: string) => {
    const response = await apiClient.delete(`${API_ENDPOINTS.EMPLOYEE.DELETE}/${id}`);
    return response.data;
  },
};
