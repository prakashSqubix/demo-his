/**
 * Patient Module API Functions
 * 
 * Provides typed functions for patient-related operations.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type { PatientSearchRequest, PatientSearchResponse } from '../types';
import type { Patient } from '@/types/fhir/patient';
import type { PatientRegistrationRequest, PatientRegistrationResponse, FileAttachment, IdentityItem } from '@/types/patientRegistration';
import { uploadFile } from '@/lib/fileUploadUtil';
import { uploadMultipleFiles } from '@/lib/multiFileUploadUtil';

/**
 * Search for patients based on various criteria
 * 
 * @param params - Search parameters (name, ID, phone, etc.)
 * @returns Promise resolving to paginated patient search results
 */
const searchPatients = async (params: PatientSearchRequest): Promise<PatientSearchResponse> => {
  const response = await apiClient.get<PatientSearchResponse>(
    API_ENDPOINTS.PATIENT.SEARCH,
    { params }
  );
  return response.data;
};

/**
 * Get a single patient by ID
 * 
 * @param id - The unique identifier of the patient
 * @returns Promise resolving to the patient data
 */
import { getSignedFileUrl } from '@/lib/getSignedFileUrl';
import { getFile } from '@/lib/getFile';
import { API_CONFIG } from '@/api/config';

/**
 * Get signed URL for an attachment (on click)
 * @param key - file key
 * @returns signed URL string
 */
export const getAttachmentSignedUrl = async (key: string): Promise<string> => {
  const signedRes = await getSignedFileUrl({
    bucket: API_CONFIG.FILE_UPLOAD_BUCKET,
    key,
  });
  return signedRes?.data?.url ?? signedRes?.url ?? '';
};

const getPatientById = async (id: string): Promise<Patient> => {
  const response = await apiClient.get<Patient>(`${API_ENDPOINTS.PATIENT.GET_BY_ID}/${id}`);
  const patient = response.data;

  // If patient has profilePic (string key), fetch the file content for UI display
  if (patient.profilePic && typeof patient.profilePic === 'string') {
    try {
      const fileRes = await getFile({
        bucket: API_CONFIG.FILE_UPLOAD_BUCKET,
        key: patient.profilePic,
      });
      
      // store a thumbnail/data URL and also populate FHIR `photo` for existing UI
      if (fileRes.base64) {
        patient.photo = patient.photo || [];
        patient.photo[0] = { contentType: fileRes.contentType || 'image/jpeg', data: fileRes.base64 } as any;
      }
    } catch (e) {
      // fallback
    }
  }
  // Do NOT fetch signed URL for attachments here
  return patient;
};

/**
 * Update patient information
 * 
 * @param id - The unique identifier of the patient
 * @param data - Updated patient data
 * @returns Promise resolving to the updated patient
 */
const updatePatient = async (id: string, data: Partial<Patient>): Promise<Patient> => {
  const response = await apiClient.patch<Patient>(
    `${API_ENDPOINTS.PATIENT.UPDATE}/${id}`,
    data
  );
  return response.data;
};

/**
 * Register a new patient with profilePic and attachments file upload
 *
 * @param data - Patient registration data (profilePic and attachments as File objects)
 * @returns Promise resolving to the registration response
 */
/**
 * Register a new patient with profilePic and attachments file upload
 *
 * @param data - Patient registration data (profilePic and attachments as File objects)
 * @returns Promise resolving to the registration response
 */
const registerPatient = async (
  data: Omit<PatientRegistrationRequest, 'profilePic' | 'attachments' | 'identityProofs'> & {
    profilePic?: File;
    attachments?: File[];
    identityProofs?: Array<{
      proofType: string;
      idDocument: string;
      idNumber: string;
      attachment?: File | FileAttachment;
      isVerified?: boolean;
    }>;
  },
  onProgress?: (message: string) => void
): Promise<PatientRegistrationResponse> => {
  let profilePicKey: string | undefined;
  const attachmentsArr: FileAttachment[] = [];
  const identityProofsArr: IdentityItem[] = [];

  if (data.profilePic) {
    onProgress?.("Uploading profile picture...");
    const uploadRes = await uploadFile({
      bucketName: API_CONFIG.FILE_UPLOAD_BUCKET,
      folderName: 'test1', // TODO: consider making folder configurable
      file: data.profilePic,
    });
    profilePicKey = uploadRes.data.key;
  }

  if (data.attachments && data.attachments.length > 0) {
    onProgress?.(`Uploading ${data.attachments.length} additional documents...`);
    try {
      const uploadRes = await uploadMultipleFiles(data.attachments, 'attachments');
      
      // Map the returned keys to FileAttachment objects
      // We assume the order of keys in response matches the order of files in request
      if (uploadRes.data && uploadRes.data.keys) {
        data.attachments.forEach((file, index) => {
          const key = uploadRes.data.keys[index];
          if (key) {
            attachmentsArr.push({
              filename: file.name,
              url: key,
              size: file.size,
              mimeType: file.type,
            });
          }
        });
      }
    } catch (error) {
      console.error('Failed to upload attachments:', error);
      throw error;
    }
  }

  // Handle Identity Items
  if (data.identityProofs && data.identityProofs.length > 0) {
    onProgress?.("Uploading identity proofs...");
    for (const item of data.identityProofs) {
      let attachmentData: FileAttachment | string | undefined = undefined;
      
      if (item.attachment instanceof File) {
        try {
          const uploadRes = await uploadFile({
            bucketName: API_CONFIG.FILE_UPLOAD_BUCKET,
            folderName: 'identity-proofs',
            file: item.attachment,
          });
          // Backend expects a URL string for attachment in the new schema??
          attachmentData = uploadRes.data.key; 
        } catch (error) {
          console.error(`Failed to upload identity proof for ${item.idDocument}:`, error);
          // We continue but log error - or could throw
        }
      } else if (item.attachment) {
        // Already a string or FileAttachment
        if (typeof item.attachment === 'string') {
          attachmentData = item.attachment;
        } else {
           attachmentData = item.attachment.url;
        }
      }

      identityProofsArr.push({
        proofType: item.proofType,
        idDocument: item.idDocument,
        idNumber: item.idNumber,
        attachment: attachmentData,
        isVerified: item.isVerified
      });
    }
  }

  onProgress?.("Registering patient...");
  const payload: PatientRegistrationRequest = {
    ...data,
    profilePic: profilePicKey,
    attachments: attachmentsArr,
    identityProofs: identityProofsArr,
  };
  const response = await apiClient.post<PatientRegistrationResponse>(
    API_ENDPOINTS.PATIENT.CREATE_REGISTRATION,
    payload
  );
  return response.data;
};

/**
 * Get all patients with search and pagination
 * 
 * @param params - Search parameters (prefix, page, limit)
 * @returns Promise resolving to paginated patient list
 */
const getAllPatients = async (params: { prefix?: string; page?: number; limit?: number }) => {
  const response = await apiClient.get(API_ENDPOINTS.PATIENT.GET_ALL_PATIENTS, { params });
  return response.data;
};

/**
 * Get patient by ID with facility
 * 
 * @param patientId - Patient ID
 * @returns Promise resolving to patient data
 */
const getPatientByIdWithFacility = async (patientId: string) => {
  const response = await apiClient.get(
    `${API_ENDPOINTS.PATIENT.GET_BY_ID}/${patientId}`
  );

  // Extract patient data from response
  const responseData = response.data;
  const patient = responseData?.data || responseData;

  // Try to fetch signed URL + file for profilePic if present
  if (patient && patient.profilePic && typeof patient.profilePic === 'string') {
    try {
      const fileRes = await getFile({ 
        bucket: API_CONFIG.FILE_UPLOAD_BUCKET, 
        key: patient.profilePic
      });
      
      if (fileRes.base64) {
        // also populate FHIR-style photo for existing UI expectations
        patient.photo = patient.photo || [];
        patient.photo[0] = { 
          contentType: fileRes.contentType || 'image/jpeg', 
          data: fileRes.base64 
        } as any;
      }
    } catch (err) {
      // ignore errors and return patient data as-is
      console.warn('Failed to fetch profile picture:', err);
    }
  }

  return responseData;
};

/**
 * Update patient by ID
 * 
 * @param patientId - Patient ID
 * @param facilityId - Facility ID
 * @param data - Updated patient data (only modified fields)
 * @param onProgress - Optional callback for progress updates
 * @returns Promise resolving to update response
 */
const updatePatientById = async (
  patientId: string, 
  facilityId: number, 
  data: Partial<PatientRegistrationRequest> & { 
    profilePic?: File | string; 
    attachments?: (File | FileAttachment)[];
    identityProofs?: Array<{
      proofType: string;
      idDocument: string;
      idNumber: string;
      attachment?: File | FileAttachment | string;
      isVerified?: boolean;
    }>;
  },
  onProgress?: (message: string) => void
) => {
  const payload = { ...data };

  // Handle Profile Pic Upload
  if (payload.profilePic && (payload.profilePic as any) instanceof File) {
    onProgress?.("Uploading profile picture...");
    const uploadRes = await uploadFile({
      bucketName: API_CONFIG.FILE_UPLOAD_BUCKET,
      folderName: 'test1', // Consistent with register
      file: payload.profilePic as File,
    });
    payload.profilePic = uploadRes.data.key;
  }

  // Handle Attachments Upload
  if (payload.attachments && payload.attachments.length > 0) {
    const processedAttachments: FileAttachment[] = [];
    const filesToUpload: File[] = [];

    // Identify files that need uploading
    payload.attachments.forEach((item) => {
      if (item instanceof File) {
        filesToUpload.push(item);
      }
    });

    let uploadedKeys: string[] = [];
    // Batch upload new files
    if (filesToUpload.length > 0) {
      onProgress?.(`Uploading ${filesToUpload.length} new additional documents...`);
      const uploadRes = await uploadMultipleFiles(filesToUpload, 'attachments');
      uploadedKeys = uploadRes.data.keys;
    }

    let uploadPointer = 0;
    // Construct the final list preserving order
    for (const item of payload.attachments) {
      if (item instanceof File) {
        if (uploadPointer < uploadedKeys.length) {
          processedAttachments.push({
            filename: item.name,
            url: uploadedKeys[uploadPointer],
            size: item.size,
            mimeType: item.type,
          });
          uploadPointer++;
        }
      } else {
        processedAttachments.push(item as FileAttachment);
      }
    }
    payload.attachments = processedAttachments;
  }

  // Handle Identity Items Upload
  if (payload.identityProofs && payload.identityProofs.length > 0) {
    const processedIdentityItems: IdentityItem[] = [];
    
    // Check if any files need upload
    const hasFiles = payload.identityProofs.some(item => item.attachment instanceof File);
    if (hasFiles) onProgress?.("Uploading identity proofs...");
    
    for (const item of payload.identityProofs) {
      let attachmentData: FileAttachment | string | undefined = undefined;
      
      if (item.attachment instanceof File) {
        try {
          const uploadRes = await uploadFile({
            bucketName: API_CONFIG.FILE_UPLOAD_BUCKET,
            folderName: 'identity-proofs',
            file: item.attachment,
          });
          // Assuming user wants straight URL string as per request example
          attachmentData = uploadRes.data.key; 
        } catch (error) {
          console.error(`Failed to upload identity proof for ${item.idDocument}:`, error);
        }
      } else if (item.attachment) {
         if (typeof item.attachment === 'string') {
          attachmentData = item.attachment;
        } else {
           attachmentData = item.attachment.url;
        }
      }

      processedIdentityItems.push({
        proofType: item.proofType,
        idDocument: item.idDocument,
        idNumber: item.idNumber,
        attachment: attachmentData,
        isVerified: item.isVerified
      });
    }
    payload.identityProofs = processedIdentityItems;
  }

  onProgress?.("Updating patient details...");
  const response = await apiClient.put(
    `${API_ENDPOINTS.PATIENT.UPDATE}/${patientId}`,
    payload,
    { params: { facilityId } }
  );
  return response.data;
};

/**
 * Patient API module
 */
export const patientApi = {
  searchPatients,
  getPatientById,
  updatePatient,
  registerPatient,
  getAllPatients,
  getPatientByIdWithFacility,
  updatePatientById,
  getVisitList: async (params: { from: string; to: string; page?: number; limit?: number }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMR.GET_VISIT_LIST, { params });
    return response.data;
  },
  /**
   * Get EMR data for a patient visit
   * 
   * @param params - Query parameters containing registrationId, visitId, and facilityId
   * @returns Promise resolving to EMR data
   */
  getEmrData: async (params: { registrationId: string; visitId: string; facilityId: number }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMR.GET_EMR_DATA, { params });
    return response.data;
  },
  /**
   * Save EMR data for a patient visit
   * 
   * @param params - Query parameters containing registrationId, visitId, and facilityId
   * @param data - EMR data to save
   * @returns Promise resolving to save response
   */
  saveEmrData: async (
    params: { registrationId: string; visitId: string; facilityId: number },
    data: {
      allergies?: Array<{ 
        allergenName: string; 
        reaction: string; 
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      chiefComplaint?: Array<{ 
        complaintName: string; 
        duration: number | string; 
        durationType: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      diagnosis?: Array<{ 
        diagnosisName: string; 
        icdCode: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      familyHistory?: string;
      instructions?: Array<{ 
        generalInstructions: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      patientHistory?: string;
      pharmacy?: Array<{
        medicineName: string;
        dosageAmount: number | string;
        dosageUnit: string;
        frequency: string;
        duration: number | string;
        durationType: string;
        instructions: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      service?: Array<{ 
        testOrServiceName: string; 
        dateAndTime: string; 
        instructions: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      patientCondition?: Array<{ 
        condition: string;
        updatedBy?: { id: string; name: string };
        updatedAt?: string;
      }>;
      summary?: string;
      surgicalHistory?: string;
      transcription?: string;
      aiNote?: {
        content: string;
        originalContent: string;
        isGenerated: boolean;
        timestamp: string;
        lastEditedBy?: string;
      };
      druviStatus?: {
        isChecked: boolean;
        isCertified: boolean;
        checkedAt?: string;
        medicationsHash?: string;
        summary?: string;
        interactionCount?: number;
        highestSeverity?: 'none' | 'mild' | 'moderate' | 'severe' | 'major' | 'contraindicated';
      };
      labRecords?: Array<{
        fileName: string;
        fileKey: string;
        sourceFileKey?: string;
        sourceBucket?: string;
        annotation?: {
          type: 'pdf' | 'image';
          version: number;
          data: unknown;
          updatedAt?: string;
        };
      }>;
      labReportAiInsights?: Array<{
        filename?: string;
        success?: boolean;
        error?: string | null;
        data?: {
          total_rows?: number;
          rows?: Array<Record<string, unknown>>;
          observations?: Array<Record<string, unknown>>;
          notes?: string[];
        };
      }>;
    }
  ) => {
    const response = await apiClient.post(API_ENDPOINTS.EMR.SAVE_EMR_DATA, data, { params });
    return response.data;
  },
  /**
   * Update EMR visit status
   * 
   * @param params - Query parameters containing visitId and visitStatus
   * @returns Promise resolving to update response
   */
  updateVisitStatus: async (params: { visitId: string; visitStatus: 'DRAFT' | 'SIGNED' }) => {
    const response = await apiClient.patch(API_ENDPOINTS.EMR.UPDATE_VISIT_STATUS,{}, { params });
    return response.data;
  },
  /**
   * Get visit history for a patient
   * 
   * @param params - Query parameters containing registrationId and optional visitId to exclude current visit
   * @returns Promise resolving to visit history list
   */
  getVisitHistory: async (params: { registrationId: string; page?: number; limit?: number; visitId?: string }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMR.GET_VISIT_HISTORY, { params });
    return response.data;
  },
  /**
   * Get section-wise visit history for a patient
   * 
   * @param params - Query parameters containing registrationId, section and optional visitId to exclude current visit
   * @returns Promise resolving to section visit history list
   */
  getSectionVisitHistory: async (params: { registrationId: string; section: string; page?: number; limit?: number; visitId?: string }) => {
    const response = await apiClient.get(API_ENDPOINTS.EMR.GET_SECTION_VISIT_HISTORY, { params });
    return response.data;
  },
  /**
   * Get latest visit history for a patient
   * 
   * @param registrationId - Patient registration ID
   * @returns Promise resolving to latest visit history
   */
  getLatestVisitHistory: async (registrationId: string) => {
    const response = await apiClient.get(`${API_ENDPOINTS.PATIENT.GET_LATEST_VISIT_HISTORY}/${registrationId}`);
    return response.data;
  },
  fetchPayerList: async () => {
    const response = await apiClient.get<any>(
      API_ENDPOINTS.PATIENT.FETCH_PAYER_LIST
    );
    // Handle wrapped response { message, statusCode, data: [...] }
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data as Array<{ payerId: string; payerName: string }>;
    }
    // Handle direct array response
    if (Array.isArray(response.data)) {
      return response.data as Array<{ payerId: string; payerName: string }>;
    }
    return [];
  },
};
