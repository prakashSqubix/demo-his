/**
 * Axios Client Instance
 * 
 * Singleton axios instance configured with base URL, default headers,
 * and timeout settings. This instance should be used for all API requests
 * throughout the application.
 */

import axios from 'axios';
import { API_CONFIG } from './config';
import { setupInterceptors } from './interceptors';

/**
 * Configured axios instance for API requests
 * 
 * Features:
 * - Base URL from configuration
 * - Default JSON content type header
 * - 30 second timeout
 * - Credentials included for HttpOnly cookie support (when backend supports it)
 * - Request/response interceptors for auth and error handling
 * - Singleton pattern for consistent configuration
 */
export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
  // withCredentials disabled until backend supports CORS with credentials
  // Enable this when backend is ready for HttpOnly cookie refresh tokens
  withCredentials: true,
});

// Setup interceptors for authentication and error handling
setupInterceptors(apiClient);
