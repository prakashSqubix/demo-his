/**
 * API Configuration
 * 
 * Centralized configuration for API client settings including base URL,
 * timeout values, and other HTTP client configurations.
 */

export const API_CONFIG = {
  /**
   * Base URL for all API requests
   * Can be overridden via VITE_API_BASE_URL environment variable
   */
  BASE_URL: import.meta.env.VITE_API_BASE_URL,
  PRESCRIPTION_SERVICE_URL: import.meta.env.VITE_PRESCRIPTION_SERVICE_URL || import.meta.env.VITE_API_BASE_URL,
  
  /**
   * Request timeout in milliseconds (30 seconds)
   */
  TIMEOUT: 30000,
  FILE_UPLOAD_BUCKET: import.meta.env.VITE_FILE_UPLOAD_BUCKET || 'test',
  
  /**
   * Secret key for HMAC request signing
   * Can be overridden via `VITE_HMAC_SECRET` env var
   */
  HMAC_SECRET: import.meta.env.VITE_HMAC_SECRET || '',
} as const;

/**
 * SquMed AI Configuration
 * 
 * Settings for the SquMed Conversational AI feature.
 * This feature is optional and can be enabled/disabled via environment variables.
 * 
 * Environment Variables:
 * - VITE_SQUMED_AI: Set to 'true' to enable the AI feature
 * - VITE_SQUMED_AI_URL: Base URL for the SquMed AI API
 * - VITE_SQUMED_AI_API_KEY: API key for authentication
 */
export const SQUMED_AI_CONFIG = {
  /**
   * Whether SquMed AI feature is enabled
   * Set VITE_SQUMED_AI=true to enable
   */
  ENABLED: import.meta.env.VITE_SQUMED_AI === 'true',
  
  /**
   * Base URL for SquMed AI API
   */
  BASE_URL: import.meta.env.VITE_SQUMED_AI_URL || 'https://ai.squbix.com',
  
  /**
   * API Key for SquMed AI authentication
   */
  API_KEY: import.meta.env.VITE_SQUMED_AI_API_KEY || '',
} as const;
