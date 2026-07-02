/**
 * Users API Module
 * 
 * Handles user management operations including create, read, update, delete,
 * and role assignment functionality.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import {
  CreateUserRequest,
  CreateUserResponse,
  GetAllUsersParams,
  GetAllUsersResponse,
  GetUserByIdResponse,
  UpdateUserRequest,
  UpdateUserResponse,
  DeleteUserResponse,
  UserData,
  UserRole,
  Facility,
} from '../types';

export const usersApi = {
  /**
   * Create a new user with roles and facility associations
   * @param data User creation data
   * @returns Created user response
   */
  createUser: async (data: CreateUserRequest): Promise<CreateUserResponse> => {
    const response = await apiClient.post<CreateUserResponse>(
      API_ENDPOINTS.USERS.CREATE,
      data
    );
    return response.data;
  },

  /**
   * Get all users with pagination, search, and filters
   * @param params Query parameters for filtering and pagination
   * @returns Paginated list of users
   */
  getAllUsers: async (params?: GetAllUsersParams): Promise<GetAllUsersResponse> => {
    const response = await apiClient.get<GetAllUsersResponse>(
      API_ENDPOINTS.USERS.GET_ALL,
      { params }
    );
    return response.data;
  },

  /**
   * Get user details by ID
   * @param id User ObjectId
   * @returns User details
   */
  getUserById: async (id: string): Promise<GetUserByIdResponse> => {
    const response = await apiClient.get<GetUserByIdResponse>(
      `${API_ENDPOINTS.USERS.GET_BY_ID}/${id}`
    );
    return response.data;
  },

  /**
   * Get own user details
   * @returns User details
   */
  getOwnData: async (): Promise<GetUserByIdResponse> => {
    const response = await apiClient.get<GetUserByIdResponse>(
      API_ENDPOINTS.USERS.GET_OWN_DATA
    );
    return response.data;
  },

  /**
   * Update user by ID (partial update using PATCH)
   * @param id User ObjectId
   * @param data Fields to update
   * @returns Updated user data
   */
  updateUser: async (
    id: string,
    data: UpdateUserRequest,
    params?: Record<string, string | number | boolean>,
  ): Promise<UpdateUserResponse> => {
    const response = await apiClient.patch<UpdateUserResponse>(
      `${API_ENDPOINTS.USERS.UPDATE}/${id}`,
      data,
      params ? { params } : undefined,
    );
    return response.data;
  },

  /**
   * Update user by ID (full update using PUT)
   * @param id User ObjectId
   * @param data Fields to update
   * @returns Updated user data
   */
  replaceUser: async (id: string, data: UpdateUserRequest): Promise<UserData> => {
    const response = await apiClient.put<UserData>(
      `${API_ENDPOINTS.USERS.UPDATE}/${id}`,
      data
    );
    return response.data;
  },

  /**
   * Soft delete user by ID
   * @param id User ObjectId
   * @returns Deletion confirmation
   */
  deleteUser: async (id: string): Promise<DeleteUserResponse> => {
    const response = await apiClient.delete<DeleteUserResponse>(
      `${API_ENDPOINTS.USERS.DELETE}/${id}`
    );
    return response.data;
  },

  /**
   * Update user roles
   * @param id User ObjectId
   * @param roles Array of role objects
   * @returns Updated user data
   */
  updateUserRoles: async (id: string, roles: UserRole[]): Promise<UpdateUserResponse> => {
    return usersApi.updateUser(id, { roles });
  },

  /**
   * Update user facilities
   * @param id User ObjectId
   * @param facilities Array of facility objects
   * @returns Updated user data
   */
  updateUserFacilities: async (id: string, facilities: Facility[]): Promise<UpdateUserResponse> => {
    return usersApi.updateUser(id, { facilities });
  },

  /**
   * Toggle user active status
   * @param id User ObjectId
   * @param isActive Active status
   * @returns Updated user data
   */
  updateUserStatus: async (id: string, isActive: boolean): Promise<UpdateUserResponse> => {
    return usersApi.updateUser(id, { isActive });
  },
};
