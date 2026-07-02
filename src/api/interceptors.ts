/**
 * API Interceptors
 * 
 * Request and response interceptors for the axios client.
 * Handles authentication token injection, automatic token refresh, and error transformation.
 */

import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosError, AxiosRequestConfig } from 'axios';
import axios from 'axios';
import { toast } from '@/hooks/use-toast';
import { tokenManager } from '@/lib/tokenManager';
import { API_CONFIG } from './config';
import { API_ENDPOINTS } from './endpoints';
import CryptoJS from 'crypto-js';

/**
 * API Error interface for standardized error handling
 */
export interface ApiError {
  code: string;
  message: string;
  status?: number;
  details?: any;
}

export interface AuthInterceptorRequestConfig extends AxiosRequestConfig {
  _skipAuthRefresh?: boolean;
  _skipSessionExpiredHandling?: boolean;
}

/**
 * Request queue to prevent multiple simultaneous refresh token requests
 */
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];
let manualLogoutInProgress = false;

export const setManualLogoutInProgress = (value: boolean): void => {
  manualLogoutInProgress = value;
};

const isLogoutRequest = (config?: AxiosRequestConfig): boolean => {
  const url = config?.url || '';
  return typeof url === 'string' && url.includes(API_ENDPOINTS.AUTH.LOGOUT);
};

const shouldSkipAuthRefresh = (config?: AuthInterceptorRequestConfig): boolean =>
  manualLogoutInProgress || Boolean(config?._skipAuthRefresh) || isLogoutRequest(config);

const shouldSkipSessionExpiredHandling = (config?: AuthInterceptorRequestConfig): boolean =>
  manualLogoutInProgress || Boolean(config?._skipSessionExpiredHandling) || isLogoutRequest(config);

const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach(callback => callback(token));
  refreshSubscribers = [];
};

const resetRefreshing = () => {
  isRefreshing = false;
};


/**
 * Setup request and response interceptors for the axios client
 * 
 * @param client - The axios instance to configure
 */
export function setupInterceptors(client: AxiosInstance): void {
  // Request interceptor - adds authentication token
  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const accessToken = tokenManager.getAccessToken();

      // Always attach Authorization header when available
      if (!config.headers) config.headers = {} as any;
      // Only attach default access token if no Authorization header is already present (allows overrides)
      if (accessToken && !config.headers.Authorization && !config.headers['Authorization']) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }

      // Ensure cookies (including refresh token cookie when present) are sent
      // Individual requests can still opt-out by explicitly setting withCredentials: false.
      if (config.withCredentials !== false) config.withCredentials = true;
      
      // HMAC Signing

      if (API_CONFIG.HMAC_SECRET) {
        const timestamp = Date.now().toString();
        const method = config.method?.toUpperCase() || 'GET';
        
        // Calculate full path to ensure we match what the server sees (excluding host)
        // client.getUri merges baseURL and url, and params.
        const fullUrl = client.getUri(config);
        let path = '';
        try {
          // Parse URL to get pathname (ignores query params)
          // We provide a dummy base for relative URLs
          const urlObj = new URL(fullUrl, 'http://dummy.com'); 
          path = urlObj.pathname;
        } catch (e) {
          path = fullUrl;
          // Clean up query params if manual parsing failed and they exist
          const qIdx = path.indexOf('?');
          if (qIdx !== -1) path = path.substring(0, qIdx);
        }

        // Ensure path starts with / logic has been handled by 'pathname' usually, 
        // but if getUri returned something odd (like empty), fix it.
        // However, standard URL pathname always starts with /.
        
        // Determine Body
        let body = '';
        if (method === 'GET' || method === 'DELETE') {
          body = '';
        } else if (config.data) {
          // If data is FormData, we assume it's not JSON signed.
          // If valid JSON payload, user wants it stringified.
          if (typeof config.data === 'string') {
            body = config.data;
          } else if (config.data instanceof FormData) {
            // FormData body is complex to sign exactly as browser sends. 
            // User example only covers JSON. We'll skip setting body for signature for FormData
            // or use empty string if that's the convention.
            // For now, assume empty for FormData or specific non-JSON types unless specific logic provided.
            body = '';
          } else if (typeof config.data === 'object' && Object.keys(config.data).length > 0) {
            // Only stringify objects that have actual content (matches backend logic)
            // Empty objects {} should be treated as empty string
            body = JSON.stringify(config.data);
            // CRITICAL: Ensure the request sends exactly this string
            config.data = body;
            // Explicitly set Content-Type to ensure backend parses the stringified body
            if (config.headers) {
              config.headers['Content-Type'] = 'application/json';
            }
          } else {
            // Handle empty objects {} and other cases as empty string
            body = '';
          }
        }
        
        const stringToSign = method + path + timestamp + body;

        
        const signature = CryptoJS.HmacSHA256(stringToSign, API_CONFIG.HMAC_SECRET).toString(CryptoJS.enc.Hex);
        
        (config.headers as any)['x-timestamp'] = timestamp;
        (config.headers as any)['x-signature'] = signature;
      }
      
      // Refresh token is handled via HttpOnly cookie, so we don't attach it as header
      // if (refreshToken) {
      //   config.headers['x-refresh-token'] = refreshToken;
      // }

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor - handles token refresh and errors
  client.interceptors.response.use(
    (response: AxiosResponse) => {
      // Check for new access token in response headers
      const newAccessToken = response.headers['x-access-token'] || response.headers['X-Access-Token'];
      const newRefreshToken = response.headers['x-refresh-token'] || response.headers['X-Refresh-Token'];
      if (newAccessToken) tokenManager.setAccessToken(String(newAccessToken));
      if (newRefreshToken) tokenManager.setRefreshToken(String(newRefreshToken));
      return response;
    },
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig &
        AuthInterceptorRequestConfig & { _retry?: boolean };

      // If 401, check if server returned a new access token in headers and retry.
      if (error.response?.status === 401 && !originalRequest._retry) {
        if (shouldSkipAuthRefresh(originalRequest)) {
          const apiError: ApiError = {
            code: 'UNAUTHORIZED',
            message: 'Request unauthorized.',
            status: 401,
            details: error.response?.data,
          };

          return Promise.reject(apiError);
        }

        originalRequest._retry = true;

        const respHeaders = error.response.headers || {};
        const newAccessToken = respHeaders['x-access-token'] || respHeaders['X-Access-Token'];
        const newRefreshToken = respHeaders['x-refresh-token'] || respHeaders['X-Refresh-Token'];

        if (newAccessToken) {
          // Server provided a refreshed access token in response headers — use it and retry once
          tokenManager.setAccessToken(String(newAccessToken));
          if (newRefreshToken) tokenManager.setRefreshToken(String(newRefreshToken));

          if (!originalRequest.headers) originalRequest.headers = {} as any;
          (originalRequest.headers as any).Authorization = `Bearer ${String(newAccessToken)}`;

          return client(originalRequest);
        }

        // Request queueing: if already refreshing, wait for completion
        if (isRefreshing) {
          return new Promise((resolve) => {
            subscribeTokenRefresh((token: string) => {
              if (!originalRequest.headers) originalRequest.headers = {} as any;
              (originalRequest.headers as any).Authorization = `Bearer ${token}`;
              resolve(client(originalRequest));
            });
          });
        }

        isRefreshing = true;

        // Attempt refresh using HttpOnly cookie (browser sends it automatically with withCredentials: true)
        // We don't check tokenManager.getRefreshToken() because HttpOnly cookies can't be accessed by JS
        console.log('[Auth Interceptor] 401 received. Attempting refresh via HttpOnly cookie...');
        
        try {
          const refreshUrl = `${API_CONFIG.BASE_URL}${API_ENDPOINTS.AUTH.REFRESH_TOKEN}`;
          const storedRefreshToken = tokenManager.getRefreshToken();

          const signRefreshHeaders = (headers: Record<string, string>) => {
            if (!API_CONFIG.HMAC_SECRET) return;
            const timestamp = Date.now().toString();
            const path = API_ENDPOINTS.AUTH.REFRESH_TOKEN;
            const body = '';
            const stringToSign = 'POST' + path + timestamp + body;
            const signature = CryptoJS.HmacSHA256(stringToSign, API_CONFIG.HMAC_SECRET).toString(CryptoJS.enc.Hex);
            headers['x-timestamp'] = timestamp;
            headers['x-signature'] = signature;
          };

          const postRefresh = async (sendHeaderToken: boolean) => {
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
            };

            // Prefer cookie; only send header token as an explicit fallback.
            // This avoids sending a stale sessionStorage token when the backend rotates the cookie on refresh.
            if (sendHeaderToken && storedRefreshToken) {
              headers['x-refresh-token'] = storedRefreshToken;
            }

            signRefreshHeaders(headers);

            // Use base axios to avoid interceptor recursion
            return axios.post(
              refreshUrl,
              {}, // Empty body - refresh token is in cookie
              {
                withCredentials: true,
                headers,
              }
            );
          };

          let refreshResponse;
          try {
            refreshResponse = await postRefresh(false);
          } catch (cookieFirstError: any) {
            const status = cookieFirstError?.response?.status;
            // If cookies aren't being sent/accepted (common on localhost / misconfigured SameSite/Secure),
            // retry once using the stored refresh token in a header.
            if ((status === 401 || status === 403) && storedRefreshToken) {
              console.warn('[Auth Interceptor] Cookie-based refresh failed. Retrying with x-refresh-token header fallback...', status);
              refreshResponse = await postRefresh(true);
            } else {
              throw cookieFirstError;
            }
          }
          
          const refreshedData = refreshResponse.data.data || refreshResponse.data;
          const refreshedAccessToken = refreshedData.accessToken || refreshResponse.headers['x-access-token'];
          const refreshedRefreshToken = refreshedData.refreshToken || refreshResponse.headers['x-refresh-token'];

          if (refreshedAccessToken) {
            console.log('[Auth Interceptor] Token refreshed successfully');
            tokenManager.setAccessToken(refreshedAccessToken);
            // If a new refresh token is returned in response (for rotation), store it
            if (refreshedRefreshToken) {
              tokenManager.setRefreshToken(refreshedRefreshToken);
            } else {
              // If backend rotates refresh token via HttpOnly cookie only (common), any stored/session refresh token
              // becomes stale. Clear it to avoid accidentally sending an old x-refresh-token later.
              tokenManager.clearRefreshToken();
            }

            // Update original request with new token
            if (!originalRequest.headers) originalRequest.headers = {} as any;
            (originalRequest.headers as any).Authorization = `Bearer ${refreshedAccessToken}`;
            
            // Notify all queued requests
            onRefreshed(refreshedAccessToken);
            resetRefreshing();
            
            return client(originalRequest);
          }
        } catch (refreshError: any) {
          // Refresh failed - could be expired refresh token or network error
          console.error('[Auth Interceptor] Token refresh failed:', refreshError?.response?.status || refreshError?.message);
          resetRefreshing();
        }

        // Refresh failed — session expired
        resetRefreshing();
        tokenManager.clearTokens();
        const apiError: ApiError = {
          code: 'UNAUTHORIZED',
          message: 'Session expired. Please log in again.',
          status: 401,
        };
        if (!shouldSkipSessionExpiredHandling(originalRequest)) {
          toast({ title: 'Session Expired', description: apiError.message, variant: 'destructive' });
          window.dispatchEvent(new CustomEvent('auth:session-expired'));
        }
        return Promise.reject(apiError);
      }

      // Transform error into standardized format
      const apiError: ApiError = {
        code: 'UNKNOWN_ERROR',
        message: 'An unexpected error occurred',
        status: error.response?.status,
        details: error.response?.data,
      };

      // Handle specific error scenarios
      if (error.response) {
        const status = error.response.status;

        switch (status) {
          case 403: {
            apiError.code = 'FORBIDDEN';
            apiError.message = "You don't have permission to perform this action.";
            break;
          }
          case 404: {
            apiError.code = 'NOT_FOUND';
            apiError.message = 'Resource not found.';
            break;
          }
          case 500: {
            apiError.code = 'SERVER_ERROR';
            apiError.message = 'Server error. Please try again later.';
            break;
          }
          default: {
            apiError.code = `HTTP_${status}`;
            const errData = error.response.data;
            apiError.message = (errData && typeof errData === 'object' && 'message' in errData && typeof (errData as { message?: unknown }).message === 'string')
              ? (errData as { message: string }).message
              : `Request failed with status ${status}`;
            break;
          }
        }
      } else if (error.code === 'ECONNABORTED' || (error.message && error.message.includes('timeout'))) {
        apiError.code = 'TIMEOUT';
        apiError.message = 'Request timeout. Please try again.';
      } else if (error.request) {
        apiError.code = 'NETWORK_ERROR';
        apiError.message = 'Network error. Please check your connection.';
      }

      return Promise.reject(apiError);
    }
  );
}
