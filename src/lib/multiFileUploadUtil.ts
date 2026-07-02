import { apiClient } from '@/api/client';
import { API_CONFIG } from '@/api/config';

export interface UploadMultipleResponse {
  message: string;
  statusCode: number;
  data: {
    keys: string[];
  };
}

export interface GetSignedUrlsResponse {
  message: string;
  statusCode: number;
  data: {
    urls: string[];
  };
}

export async function uploadMultipleFiles(
  files: File[],
  folderName?: string,
  isReference?: string
): Promise<UploadMultipleResponse> {
  const formData = new FormData();
  
  files.forEach((file) => {
    formData.append('files', file);
  });

  if (folderName) {
    formData.append('folderName', folderName);
  }

  if (isReference) {
    formData.append('isReference', isReference);
  }

  const response = await apiClient.post<UploadMultipleResponse>(
    '/file-upload/upload',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );

  return response.data;
}

export async function getMultipleSignedUrls(
  keys: string[],
  bucket?: string
): Promise<GetSignedUrlsResponse> {
  const payload = {
    keys,
    bucket,
  };

  const response = await apiClient.post<GetSignedUrlsResponse>(
    '/file-upload/signed-urls',
    payload
  );

  return response.data;
}
