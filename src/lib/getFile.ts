import axios from 'axios';
import { getSignedFileUrl } from './getSignedFileUrl';
import { API_CONFIG } from '@/api/config';

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof window !== 'undefined' ? window.btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
}

// In-memory cache for the current session
const memoryCache = new Map<string, string>();

/**
 * Evicts a cached file from both the in-memory cache and sessionStorage.
 * Call this before uploading a replacement file so the next `getFile` call
 * fetches the fresh version instead of serving the stale cached one.
 */
export function clearFileCache(key: string): void {
  memoryCache.delete(key);
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(`file_cache_${key}`);
  }
}

export async function getFile({ bucket, key, token }: { bucket?: string; key: string; token?: string }) {
  const cacheKey = `file_cache_${key}`;

  // 1. Check Memory Cache
  if (memoryCache.has(key)) {
    return { dataUrl: memoryCache.get(key)!, contentType: '', base64: '', signedUrl: '', blob: new Blob() };
  }

  // 2. Check Session Storage (persists across refreshes)
  // Only check if we are in a browser environment
  if (typeof window !== 'undefined') {
    const cachedData = sessionStorage.getItem(cacheKey);
    if (cachedData) {
      memoryCache.set(key, cachedData); // Hydrate memory cache
      return { dataUrl: cachedData, contentType: '', base64: '', signedUrl: '', blob: new Blob() };
    }
  }

  const useBucket = bucket || API_CONFIG.FILE_UPLOAD_BUCKET;
  const signedRes = await getSignedFileUrl({ bucket: useBucket, key, token });
  
  // signedRes may have different shapes depending on which helper returned it
  const signedUrl = signedRes?.data?.url ?? signedRes?.url ?? signedRes;
  if (!signedUrl) {
    throw new Error('Failed to obtain signed URL for file');
  }

  // Use a clean axios instance or direct axios call to avoid default interceptors/headers
  // that might interfere with S3 signed URLs (e.g. Authorization header)
  const response = await axios.get(signedUrl, {
    responseType: 'blob',
    // Ensure no auth headers are sent to S3
    headers: {},
    transformRequest: (data, headers) => {
        // Strip common headers if necessary, though passing empty headers obj above usually suffices for per-request
        if (headers && typeof headers.delete === 'function') {
           headers.delete('Authorization');
        }
        return data;
    }
  });

  const blob = response.data;
  const contentType = blob.type || '';
  const arrayBuffer = await blob.arrayBuffer();
  const base64 = arrayBufferToBase64(arrayBuffer);
  const dataUrl = `data:${contentType};base64,${base64}`;

  // 3. Save to Caches
  memoryCache.set(key, dataUrl);
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(cacheKey, dataUrl);
    } catch (e) {
      console.warn('Failed to cache image in sessionStorage (quota exceeded?)', e);
    }
  }

  return {
    signedUrl,
    blob,
    contentType,
    base64,
    dataUrl,
  };
}
