import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { getCachedDepartments, setCachedDepartments, clearCachedDepartments } from '@/lib/db';

export interface Department {
  _id?: string; // departmentId
  type: 'Clinical' | 'Diagnostic';
  name: string;
  sub?: string;
  departmentImage?: string;
}

export interface DepartmentConfig {
  _id: string;
  departments: Department[];
}

export interface CreateDepartmentPayload {
  departments: Department[];
}

export interface AddDepartmentPayload {
  departments: Department[];
}

export const departmentApi = {
  /**
   * Get all departments
   * Caches results in IndexedDB
   */
  getAll: async (): Promise<DepartmentConfig> => {
    // 1. Try to get from Cache
    const cached = await getCachedDepartments();
    if (cached) {
      return cached as DepartmentConfig;
    }

    // 2. Fetch from API
    const response = await apiClient.get(API_ENDPOINTS.DEPARTMENT.GET_ALL);
    const data = response.data.data || response.data;

    let result: DepartmentConfig;

    if (Array.isArray(data)) {
       result = {
         _id: '', 
         departments: data
       };
    } else {
      result = {
          _id: data._id || data.id,
          departments: data.departments || [],
      };
    }

    // 3. Store in Cache
    await setCachedDepartments(result);
    return result;
  },

  /**
   * Create departments (First Time Only)
   */
  create: async (payload: CreateDepartmentPayload) => {
    const response = await apiClient.post(API_ENDPOINTS.DEPARTMENT.CREATE, payload);
    await clearCachedDepartments(); // Invalidate cache
    return response.data;
  },

  /**
   * Add New Department (Incremental Add)
   */
  add: async (docId: string, departments: Department[]) => {
    const payload: AddDepartmentPayload = { departments };
    const response = await apiClient.patch(`${API_ENDPOINTS.DEPARTMENT.ADD}/${docId}`, payload);
    await clearCachedDepartments(); // Invalidate cache
    return response.data;
  },

  /**
   * Update a Department (Single Item Update)
   */
  update: async (docId: string, department: Department) => {
    const response = await apiClient.put(`${API_ENDPOINTS.DEPARTMENT.UPDATE}/${docId}`, department);
    await clearCachedDepartments(); // Invalidate cache
    return response.data;
  },

  /**
   * Remove a Department
   */
  delete: async (docId: string, departmentId: string) => {
    const response = await apiClient.delete(`${API_ENDPOINTS.DEPARTMENT.DELETE}/${docId}/${departmentId}`);
    await clearCachedDepartments(); // Invalidate cache
    return response.data;
  },
};
