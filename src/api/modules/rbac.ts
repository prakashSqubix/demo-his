/**
 * RBAC Module API Functions
 * 
 * Provides typed functions for Role-Based Access Control operations.
 * All functions use the configured apiClient instance and return typed responses.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type { ApiResponse, CreateRoleRequest, CreateRoleResponse, Role } from '../types';

/**
 * Create a new role with specified permissions
 * 
 * @param data - Role creation request containing roleName and permissions
 * @returns Promise resolving to the created role data
 * @throws ApiError if the request fails
 */
const createRole = async (data: CreateRoleRequest): Promise<CreateRoleResponse> => {
  const response = await apiClient.post<CreateRoleResponse>(
    API_ENDPOINTS.RBAC.CREATE_ROLE,
    data
  );
  return response.data;
};

/**
 * Fetch a single role by ID
 * 
 * @param id - The unique identifier of the role to fetch
 * @returns Promise resolving to the role data
 * @throws ApiError if the request fails
 */
const getRole = async (id: string): Promise<Role> => {
  const response = await apiClient.get<ApiResponse<Role>>(`${API_ENDPOINTS.RBAC.GET_ROLE}/${id}`);
  return response.data.data;
};

/**
 * Fetch all roles assigned to the authenticated user
 * Uses the access token to determine the user's roles
 * 
 * @returns Promise resolving to the user's role list
 * @throws ApiError if the request fails
 */
const getOwnRoles = async (): Promise<Role[]> => {
  const response = await apiClient.get<ApiResponse<{ total: number; totalPages: number; page: number; limit: number; data: Role[] }>>(
    API_ENDPOINTS.RBAC.GET_OWN_ROLE
  );
  
  const roles = response.data.data.data;
  return roles || [];
};

/**
 * Fetch all roles from the system
 * 
 * @returns Promise resolving to an array of all roles
 * @throws ApiError if the request fails
 */
const getAllRoles = async (): Promise<Role[]> => {
  const response = await apiClient.get<Role[]>(API_ENDPOINTS.RBAC.GET_ALL_ROLES);
  return response.data;
};

/**
 * Update an existing role
 * 
 * @param id - The unique identifier of the role to update
 * @param data - Role data to update (roleName and/or permissions)
 * @returns Promise resolving to the updated role data
 * @throws ApiError if the request fails
 */
const updateRole = async (
  id: string,
  data: CreateRoleRequest
): Promise<CreateRoleResponse> => {
  const response = await apiClient.patch<CreateRoleResponse>(
    `${API_ENDPOINTS.RBAC.UPDATE_ROLE}/${id}`,
    data
  );
  return response.data;
};

/**
 * Delete a role from the system
 * 
 * @param id - The unique identifier of the role to delete
 * @returns Promise resolving when the role is successfully deleted
 * @throws ApiError if the request fails
 */
const deleteRole = async (id: string): Promise<void> => {
  await apiClient.delete(`${API_ENDPOINTS.RBAC.DELETE_ROLE}/${id}`);
};

/**
 * RBAC API module
 * Exported object containing all RBAC-related API functions
 */
export const rbacApi = {
  createRole,
  getRole,
  getOwnRoles,
  getAllRoles,
  updateRole,
  deleteRole,
};
