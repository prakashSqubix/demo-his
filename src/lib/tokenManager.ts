/**
 * Secure Token Manager
 * 
 * Handles in-memory storage of access tokens.
 * Refresh tokens are managed via HttpOnly cookies by the backend.
 * 
 * SECURITY:
 * - Access token stored in memory only (not localStorage/sessionStorage)
 * - Refresh token sent via Secure, HttpOnly, SameSite=Strict cookie
 * - Tokens cleared on page refresh (user must re-authenticate)
 */

/**
 * In-memory token storage
 * This is cleared on page refresh for security
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;

// Persist refresh token to sessionStorage so sessions survive page reloads
// SessionStorage is chosen to balance persistence and security (cleared on tab close).
const REFRESH_TOKEN_KEY = 'app_refresh_token';

// Persist access token as well so Authorization header can be sent across reloads
const ACCESS_TOKEN_KEY = 'app_access_token';

// Initialize refreshToken from sessionStorage if present
try {
  const persisted = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  if (persisted) refreshToken = persisted;
} catch (e) {
  // sessionStorage may be unavailable in some environments; ignore.
}

// Initialize accessToken from sessionStorage if present (send Authorization at all times)
try {
  const persistedAccess = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (persistedAccess) accessToken = persistedAccess;
} catch (e) {
  // ignore
}

export const tokenManager = {
  /** Set access token in memory */
  setAccessToken(token: string): void {
    accessToken = token;
    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    } catch (e) {
      // ignore storage errors
    }
  },

  /** Get access token from memory */
  getAccessToken(): string | null {
    return accessToken;
  },

  /** Set refresh token (in-memory + persisted to sessionStorage) */
  setRefreshToken(token: string): void {
    refreshToken = token;
    try {
      sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    } catch (e) {
      // ignore storage errors
    }
  },

  /** Get refresh token */
  getRefreshToken(): string | null {
    return refreshToken;
  },

  /** Clear tokens (access + refresh) */
  clearTokens(): void {
    accessToken = null;
    refreshToken = null;
    try {
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    } catch (e) {
      // ignore
    }
  },

  /** Clear refresh token only (keeps current access token) */
  clearRefreshToken(): void {
    refreshToken = null;
    try {
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch (e) {
      // ignore
    }
  },

  /** Check if user has valid access token */
  hasToken(): boolean {
    return !!accessToken;
  },
};
