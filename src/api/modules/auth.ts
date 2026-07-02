/**
 * Authentication API Module
 * 
 * Handles user authentication operations including login, logout, and token refresh.
 * 
 * SECURITY:
 * - Access token stored in memory only
 * - Refresh token managed via HttpOnly cookie by backend
 * - All requests include credentials for cookie support
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type { AuthInterceptorRequestConfig } from '../interceptors';
import type { 
  ApiResponse, 
  LoginRequest, 
  LoginResponse, 
  SelectTenantRequest, 
  SelectTenantResponse,
  SelectFacilityRequest,
  SelectFacilityResponse,
  SelectRoleRequest,
  SelectRoleResponse,
  SwitchFacilityRequest,
  SwitchFacilityResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  SwitchRoleRequest,
  SwitchRoleResponse
} from '../types';
import { tokenManager } from '@/lib/tokenManager';

const getHeaderRefreshToken = (headers: any): string | undefined => {
  return (
    headers?.['x-refresh-token'] ||
    headers?.['X-Refresh-Token'] ||
    headers?.['X-REFRESH-TOKEN']
  );
};

const storeAuthTokens = (label: string, response: any, options?: { allowMissingAccessToken?: boolean }): void => {
  const data = response?.data?.data;
  const accessToken: string | undefined = data?.accessToken;
  const refreshToken: string | undefined = data?.refreshToken;
  const headerRefreshToken = getHeaderRefreshToken(response?.headers);

  if (accessToken) {
    tokenManager.setAccessToken(accessToken);
    console.log(`[Auth] ${label}: Access token stored from body`);
  } else if (!options?.allowMissingAccessToken) {
    console.log(`[Auth] ${label}: No access token in response`);
  }

  const refreshTokenValue = refreshToken || headerRefreshToken;
  if (refreshTokenValue) {
    tokenManager.setRefreshToken(refreshTokenValue);
    console.log(`[Auth] ${label}: Refresh token stored (from ${refreshToken ? 'body' : 'header'})`);
  } else {
    console.log(`[Auth] ${label}: No refresh token in response`, {
      hasBodyToken: !!refreshToken,
      hasHeaderToken: !!headerRefreshToken,
    });
  }
};

/**
 * Login user with email and password
 * Backend sets HttpOnly refresh token cookie and returns x-refresh-token header
 */
const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await apiClient.post<ApiResponse<LoginResponse>>(
    API_ENDPOINTS.AUTH.LOGIN,
    credentials
  );

  storeAuthTokens('Login', response, { allowMissingAccessToken: true });
  
  // Note: selection tokens are not stored in tokenManager as they're transient

  // Return the full response data including selection tokens if present
  return response.data.data;
};

/**
 * Logout user
 * Clears in-memory token and calls backend to clear HttpOnly cookie
 */
const logout = async (): Promise<void> => {
  try {
    // Call backend to clear HttpOnly refresh token cookie
    const logoutConfig: AuthInterceptorRequestConfig = {
      _skipAuthRefresh: true,
      _skipSessionExpiredHandling: true,
    };
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, undefined, logoutConfig);
  } catch (error) {
    // Continue with local cleanup even if backend call fails
    console.error('Logout API call failed:', error);
  } finally {
    // Clear in-memory access token
    tokenManager.clearTokens();
  }
};

/**
 * Refresh access token using HttpOnly refresh token cookie
 * Cookie is automatically sent with request via withCredentials: true
 */
/**
 * Refresh access token is not an explicit endpoint in this deployment.
 * The server will return `X-Access-Token` (and optionally `X-Refresh-Token`)
 * in responses when it issues a refreshed access token. This helper simply
 * returns the current in-memory access token or throws if none present.
 */
const refreshAccessToken = async (): Promise<string> => {
  const current = tokenManager.getAccessToken();
  if (!current) throw new Error('No access token available to refresh');
  return current;
};

/**
 * Select tenant using temp token
 * Backend sets HttpOnly refresh token cookie and returns x-refresh-token header
 */
const selectTenant = async (tempToken: string, data: SelectTenantRequest): Promise<SelectTenantResponse> => {
  const response = await apiClient.post<ApiResponse<SelectTenantResponse>>(
    API_ENDPOINTS.AUTH.SELECT_TENANT,
    data,
    {
      headers: {
        Authorization: `Bearer ${tempToken}`
      }
    }
  );

  storeAuthTokens('SelectTenant', response, { allowMissingAccessToken: true });

  return response.data.data;
};

/**
 * Select facility using facility selection token
 * Backend sets HttpOnly refresh token cookie and returns x-refresh-token header
 */
const selectFacility = async (facilitySelectionToken: string, data: SelectFacilityRequest): Promise<SelectFacilityResponse> => {
  const response = await apiClient.post<ApiResponse<SelectFacilityResponse>>(
    API_ENDPOINTS.AUTH.SELECT_FACILITY,
    data,
    {
      headers: {
        Authorization: `Bearer ${facilitySelectionToken}`
      }
    }
  );

  const { roleSelectionToken } = response.data.data;

  // In a multi-role flow the backend may return only `roleSelectionToken` (no final tokens yet).
  storeAuthTokens('SelectFacility', response, { allowMissingAccessToken: !!roleSelectionToken });

  return response.data.data;
};

/**
 * Select role using role selection token
 */
const selectRole = async (roleSelectionToken: string, data: SelectRoleRequest): Promise<SelectRoleResponse> => {
  const response = await apiClient.post<ApiResponse<SelectRoleResponse>>(
    API_ENDPOINTS.AUTH.SELECT_ROLE,
    data,
    {
      headers: {
        Authorization: `Bearer ${roleSelectionToken}`
      }
    }
  );

  storeAuthTokens('SelectRole', response);

  return response.data.data;
};

/**
 * Switch to a different role
 * Uses the current access token to authenticate
 * Returns new access token for the switched role
 */
const switchRole = async (data: SwitchRoleRequest): Promise<SwitchRoleResponse> => {
  const response = await apiClient.post<ApiResponse<SwitchRoleResponse>>(
    API_ENDPOINTS.AUTH.SWITCH_ROLE,
    data
  );

  storeAuthTokens('SwitchRole', response);

  return response.data.data;
};

/**
 * Switch to a different facility
 * Uses the current access token to authenticate
 * Returns new access token for the switched facility
 * Backend sets HttpOnly refresh token cookie and returns x-refresh-token header
 */
const switchFacility = async (data: SwitchFacilityRequest): Promise<SwitchFacilityResponse> => {
  const response = await apiClient.post<ApiResponse<SwitchFacilityResponse>>(
    API_ENDPOINTS.AUTH.SWITCH_FACILITY,
    data
  );
  storeAuthTokens('SwitchFacility', response);

  return response.data.data;
};

/**
 * Request password reset OTP
 */
const forgotPassword = async (data: ForgotPasswordRequest): Promise<ForgotPasswordResponse> => {
  const response = await apiClient.post<ApiResponse<ForgotPasswordResponse>>(
    API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
    data
  );
  return response.data.data;
};

/**
 * Reset password with OTP
 */
const resetPassword = async (data: ResetPasswordRequest): Promise<ResetPasswordResponse> => {
  const response = await apiClient.post<ApiResponse<ResetPasswordResponse>>(
    API_ENDPOINTS.AUTH.RESET_PASSWORD,
    data
  );
  return response.data.data;
};

/**
 * Authentication API module
 * Exported object containing all auth-related API functions
 */
export const authApi = {
  login,
  logout,
  refreshAccessToken,
  selectTenant,
  selectFacility,
  selectRole,
  switchFacility,
  switchRole,
  forgotPassword,
  resetPassword,
};
