import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export async function uploadSingleFile({ bucketName, folderName, file }) {
  const formData = new FormData();
  formData.append('bucketName', bucketName);
  formData.append('folderName', folderName);
  formData.append('file', file);

  const response = await apiClient.post(API_ENDPOINTS.FILE_UPLOAD.UPLOAD_SINGLE, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    withCredentials: true,
  });
  return response.data;
}

export async function getSignedFileUrl({ bucket, key }) {
  const response = await apiClient.get(API_ENDPOINTS.FILE_UPLOAD.SIGNED_URL, {
    params: { bucket, key },
    withCredentials: true,
  });
  return response.data;
}

export async function uploadLabRecords({
  registrationId,
  files,
}: {
  registrationId: string;
  files: File[];
}) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await apiClient.post(API_ENDPOINTS.FILE_UPLOAD.LAB_RECORDS, formData, {
    params: { registrationId },
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    withCredentials: true,
  });

  return response.data as {
    message?: string;
    data?: Array<{ fileName: string; fileKey: string }>;
    status?: number;
  };
}
