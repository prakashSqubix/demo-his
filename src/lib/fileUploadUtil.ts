import { apiClient } from '@/api/client';
import { API_CONFIG } from '@/api/config';

export async function uploadFile({ bucketName, folderName, file }: { bucketName: string; folderName: string; file: File }) {
  const formData = new FormData();
  formData.append('bucketName', bucketName);
  formData.append('folderName', folderName);
  formData.append('file', file);

  const response = await apiClient.post(`${API_CONFIG.BASE_URL}/file-upload/upload-single`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
}

export async function getSignedUrl(bucketName: string, key: string): Promise<string | null> {
  try {
    // Encode key to handle slashes correctly
    const encodedKey = encodeURIComponent(key);
    const url = `${API_CONFIG.BASE_URL}/file-upload/signed-url?bucket=${bucketName}&key=${encodedKey}`;

    const response = await apiClient.get(url);

    // The endpoint returns the signed URL as a string response body
    return response.data;
  } catch (error) {
    console.error('Failed to get signed URL:', error);
    return null;
  }
}
