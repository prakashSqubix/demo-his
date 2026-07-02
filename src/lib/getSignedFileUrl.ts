import { apiClient } from '@/api/client';
import { API_CONFIG } from '@/api/config';

export async function getSignedFileUrl({ bucket, key, token }: { bucket: string; key: string; token?: string }) {
  const url = `${API_CONFIG.BASE_URL}/file-upload/signed-url?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(key)}`;

  const config = token 
    ? { headers: { Authorization: `Bearer ${token}` } }
    : undefined;

  const response = await apiClient.get(url, config);
  return response.data;
}
