/**
 * SquMed AI API Module
 * 
 * This module handles communication with the SquMed AI service for
 * context extraction and JSON modification utilities.
 */

import axios from 'axios';
import { SQUMED_AI_CONFIG } from '../config';

/**
 * Types for SquMed AI API
 */
export interface SquMedAllergy {
  allergyName?: string;
  allergiesName?: string;
  icdCode: string;
}

export interface SquMedChiefComplaint {
  complaintName: string;
  duration: number | string;
  durationType: string;
}

export interface SquMedDiagnosis {
  diagnosisName: string;
  icdCode: string;
}

export interface SquMedService {
  testOrServiceName: string;
  dateAndTime: string;
  instructions: string;
}

export interface SquMedInstruction {
  generalInstructions: string;
}

export interface SquMedPharmacy {
  medicineName: string;
  dosageAmount: number | string;
  dosageUnit: string;
  frequency: string;
  duration: number | string;
  durationType: string;
  instructions: string;
  ItemId: string;
}

export interface SquMedConversationResponse {
  status: 'completed';
  transcription: string;
  fullTranscript?: string;
  allergies: SquMedAllergy[];
  chiefComplaint: SquMedChiefComplaint[];
  diagnosis: SquMedDiagnosis[];
  service: SquMedService[];
  summary: string;
  patientHistory: string;
  medical_history?: string;
  familyHistory: string;
  surgicalHistory: string;
  instructions: SquMedInstruction[];
  pharmacy: SquMedPharmacy[];
  vitals?: unknown[];
}

export interface SquMedErrorResponse {
  error: string;
  transcription?: string;
}

/**
 * Context Extraction API Types
 * Used for voice-based navigation
 */
export interface ContextExtractionRequest {
  query: string;
}

export interface PatientListFilter {
  status?: string;
  search?: string;
  admission_date?: string;
}

export interface ExtractedContextData {
  message?: string;
  patient_list_filter?: PatientListFilter | null;
  [key: string]: unknown;
}

export interface ExtractedMetadata {
  time?: string;
  date?: string;
  speciality?: string;
  doctor?: string;
  facility?: string;
}

export interface ContextExtractionResponse {
  context: string;
  data: ExtractedContextData;
  extracted_data: ExtractedMetadata;
  confidence: 'high' | 'low';
  original_text: string;
}

/**
 * Dynamic JSON Modification Types
 */
export interface ModifyResponseRequest {
  original_json: Record<string, unknown>;
  audio_b64: string;
  base_json?: Record<string, unknown>;
}

export interface ModifyResponseResponse {
  success: boolean;
  modified_json: Record<string, unknown>;
  transcription: string;
  error: string | null;
}



/**
 * Create a dedicated axios instance for SquMed AI
 * This uses a different base URL and API key than the main API
 */
const createSquMedClient = () => {
  if (!SQUMED_AI_CONFIG.ENABLED) {
    return null;
  }

  return axios.create({
    baseURL: SQUMED_AI_CONFIG.BASE_URL.replace(/\/$/, ''),
    timeout: 60000, // 60 seconds timeout for audio processing
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': SQUMED_AI_CONFIG.API_KEY,
    },
  });
};

/**
 * SquMed AI API functions
 */
export const squmedAIApi = {
  /**
   * Check if SquMed AI is enabled
   */
  isEnabled: (): boolean => {
    return SQUMED_AI_CONFIG.ENABLED;
  },

  /**
   * Convert audio Blob to Base64 string
   * Utility function for frontend audio recording
   * 
   * @param blob - Audio Blob from MediaRecorder
   * @returns Base64 encoded string
   */
  blobToBase64: (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Remove the data URL prefix (e.g., "data:audio/webm;base64,")
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  /**
   * Extract navigation context from natural language query
   * Used for voice-based and text-based navigation
   * 
   * @param user_text - Natural language query (from voice or text input)
   * @returns Structured navigation context
   */
  extractContext: async (user_text: string): Promise<ContextExtractionResponse> => {
    const client = createSquMedClient();
    
    if (!client) {
      throw new Error('SquMed AI is not enabled. Please check your environment configuration.');
    }

    try {
      const response = await client.post<ContextExtractionResponse>('/context_extraction', {
        user_text,
      });

      return response.data;
    } catch (error: unknown) {
      // Handle specific error cases
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 400) {
          throw new Error((error.response.data as { message?: string } | undefined)?.message || 'Invalid query');
        }
        
        if (error.response?.status === 500) {
          throw new Error((error.response.data as { message?: string } | undefined)?.message || 'Context extraction failed');
        }
      }

      // Return fallback response for unknown errors
      return {
        context: 'WELCOME',
        data: {
          message: "Sorry, I didn't understand your request. Please try again.",
        },
        extracted_data: {},
        confidence: 'low',
        original_text: user_text
      };
    }
  },
  modifyJson: async (originalJson: Record<string, unknown>, audioB64: string, baseJson?: Record<string, unknown>): Promise<{ modified: Record<string, unknown>, transcription: string }> => {
    const client = createSquMedClient();
    
    if (!client) {
      throw new Error('SquMed AI is not enabled. Please check your environment configuration.');
    }

    try {
      const response = await client.post<ModifyResponseResponse>('/modify-response', {
        original_json: originalJson,
        audio_b64: audioB64,
        ...(baseJson && Object.keys(baseJson).length > 0 ? { base_json: baseJson } : {}),
      });

      if (!response.data.success) {
         throw new Error(response.data.error || 'Modification failed');
      }

      return {
        modified: response.data.modified_json,
        transcription: response.data.transcription
      };
    } catch (error: unknown) {
      // Handle specific error cases
      if (axios.isAxiosError(error)) {
        const errorData = error.response?.data as SquMedErrorResponse | { error?: string } | undefined;

        if (error.response?.status === 400) {
          throw new Error(errorData?.error || 'Invalid input or modification request');
        }
        
        if (error.response?.status === 429) {
           // Handle Rate Limit specifically as requested
           throw new Error('Rate limit exceeded. Please try again in a moment.');
        }

        if (error.response?.status === 500) {
           // Provide transcription in error if available, as per API docs example
           const transcription = (errorData as any)?.transcription;
           if (transcription) {
               throw new Error(`${errorData?.error || 'Modification failed'}. Transcription: "${transcription}"`);
           }
           throw new Error(errorData?.error || 'Modification failed');
        }
      }

      throw error;
    }
  },
};
