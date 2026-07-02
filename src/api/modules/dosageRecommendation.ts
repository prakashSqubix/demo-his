/**
 * Dosage Recommendation API Module
 * 
 * This module handles communication with the AI Dosage Recommendation service.
 * It provides decision support for clinicians - NOT automation.
 * The doctor stays in control, AI is reference-only.
 */

import axios from 'axios';
import { SQUMED_AI_CONFIG } from '../config';

/**
 * Patient details required for dosage recommendation
 */
export interface DosagePatientDetails {
  age: number | string;
  weight?: number | string;
  gender?: string;
  medicalHistory?: string[];
  allergies?: string[];
  currentMedications?: string[];
  vitals?: {
    name: string;
    value: string | number;
    unit: string;
  }[];
  [key: string]: unknown; // Allow additional patient fields from EMR
}

/**
 * Medicine details from pharmacy array
 */
export interface DosageMedicineInput {
  medicineName: string;
  dosageAmount?: number | string;
  dosageUnit?: string;
  frequency?: string;
  duration?: string | number;
  durationType?: string;
  instructions?: string;
}

/**
 * Request payload for dosage recommendation API
 */
export interface DosageRecommendationRequest {
  patient: DosagePatientDetails;
  pharmacy: DosageMedicineInput[];
}

/**
 * AI-suggested dosage for a single medicine
 */
export interface DosageSuggestion {
  medicineName: string;
  suggestedDosageAmount?: number | string;
  suggestedDosageUnit?: string;
  suggestedFrequency?: string;
  suggestedDuration?: number | string;
  suggestedDurationType?: string;
  suggestedInstructions?: string;
  confidence?: string; // e.g., "high", "medium", "low"
  rationale?: string; // Why this dosage is suggested
  warnings?: string[]; // Any warnings or precautions
}

/**
 * Response from dosage recommendation API
 */
export type DosageRecommendationResponse = DosageSuggestion[];

interface DosageRecommendationApiItem {
  medicineName?: string;
  dosageAmount?: number | string;
  dosageUnit?: string;
  frequency?: string;
  duration?: number | string;
  durationType?: string;
  instructions?: string;
  confidence?: string;
  rationale?: string;
  note?: string;
  warnings?: string[];
  recommendedDosage?: {
    dosageAmount?: number | string;
    dosageUnit?: string;
    frequency?: string;
    duration?: number | string;
    durationType?: string;
    instructions?: string;
    note?: string;
  };
}

type DosageRecommendationApiResponse =
  | { dosageRecommendations?: DosageRecommendationApiItem[] }
  | DosageRecommendationApiItem[];

const hasValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
};

const mapRecommendationToSuggestion = (item: DosageRecommendationApiItem): DosageSuggestion | null => {
  const medicineName = item.medicineName?.trim();

  if (!medicineName) {
    return null;
  }

  const directAmount = item.dosageAmount;
  const directUnit = item.dosageUnit;
  const directFrequency = item.frequency;
  const directDuration = item.duration;
  const directDurationType = item.durationType;
  const directInstructions = item.instructions;

  return {
    medicineName,
    suggestedDosageAmount: hasValue(directAmount) ? directAmount : item.recommendedDosage?.dosageAmount,
    suggestedDosageUnit: hasValue(directUnit) ? directUnit : item.recommendedDosage?.dosageUnit,
    suggestedFrequency: hasValue(directFrequency) ? directFrequency : item.recommendedDosage?.frequency,
    suggestedDuration: hasValue(directDuration) ? directDuration : item.recommendedDosage?.duration,
    suggestedDurationType: hasValue(directDurationType) ? directDurationType : item.recommendedDosage?.durationType,
    suggestedInstructions: hasValue(directInstructions) ? directInstructions : item.recommendedDosage?.instructions,
    confidence: item.confidence,
    rationale: item.rationale || item.note || item.recommendedDosage?.note,
    warnings: Array.isArray(item.warnings) ? item.warnings : undefined,
  };
};

/**
 * Create a dedicated axios instance for Dosage Recommendation API
 * Uses the same base URL as SquMed AI
 */
const createDosageClient = () => {
  // Use the configured AI API Key from environment variables
  const token = SQUMED_AI_CONFIG.API_KEY;
  const baseURL = SQUMED_AI_CONFIG.BASE_URL || 'https://ai.squbix.com';

  return axios.create({
    baseURL: baseURL,
    timeout: 30000, // 30 seconds timeout
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
};

/**
 * Dosage Recommendation API functions
 */
export const dosageRecommendationApi = {
  /**
   * Get dosage recommendations for medicines with missing dosage information
   * 
   * This is a reference-only API call. The response provides suggestions
   * that the doctor can accept, modify, or ignore.
   * 
   * @param payload - Patient details and pharmacy list
   * @returns Array of dosage suggestions (empty array if none)
   */
  recommendDosage: async (
    payload: DosageRecommendationRequest
  ): Promise<DosageRecommendationResponse> => {
    // Clean the pharmacy payload: remove keys with empty values, null, or undefined
    const cleanedPharmacy = payload.pharmacy.map(med => {
      const cleanedMed: Partial<DosageMedicineInput> = {};
      (Object.entries(med) as [keyof DosageMedicineInput, DosageMedicineInput[keyof DosageMedicineInput]][]).forEach(([key, value]) => {
        // Only keep the key if it has a non-empty value
        if (value !== "" && value !== null && value !== undefined) {
          (cleanedMed as any)[key] = value;
        }
      });
      return cleanedMed;
    });

    const cleanedPayload = {
      ...payload,
      pharmacy: cleanedPharmacy
    };

    const client = createDosageClient();

    try {
      const response = await client.post<DosageRecommendationApiResponse>(
        '/dosage/recommend',
        cleanedPayload
      );

      // Handle current response structure: { dosageRecommendations: [...] }
      if (response.data && 'dosageRecommendations' in response.data && Array.isArray(response.data.dosageRecommendations)) {
        return response.data.dosageRecommendations
          .map((item: DosageRecommendationApiItem) => mapRecommendationToSuggestion(item))
          .filter((item): item is DosageSuggestion => item !== null);
      }
      
      // Fallback: Return raw data if it's already an array (backward compatibility)
      if (Array.isArray(response.data)) {
        return response.data
          .map((item: DosageRecommendationApiItem | DosageSuggestion) => {
            if ('suggestedDosageAmount' in item || 'suggestedFrequency' in item) {
              return item as DosageSuggestion;
            }
            return mapRecommendationToSuggestion(item as DosageRecommendationApiItem);
          })
          .filter((item): item is DosageSuggestion => item !== null);
      }

      return [];
    } catch (error: unknown) {
      // Fail silently but safely
      // Log the error for debugging but don't throw
      const axiosError = axios.isAxiosError(error) ? error : null;
      console.warn('Dosage recommendation API failed:', {
        status: axiosError?.response?.status,
        message: axiosError?.response?.data || (error instanceof Error ? error.message : 'Unknown error'),
        payload: payload,
      });

      // Return empty array on error - prescription flow must continue normally
      return [];
    }
  },

  /**
   * Check if a medicine has missing dosage fields
   * 
   * A medicine is considered to have missing dosage if ANY of these fields are empty:
   * - dosageAmount
   * - dosageUnit
   * - frequency
   * - duration
   * - durationType
   * - instructions
   * 
   * @param medicine - Medicine object to check
   * @returns true if any dosage field is missing
   */
  hasMissingDosage: (medicine: DosageMedicineInput): boolean => {
    return !(
      hasValue(medicine.dosageAmount) &&
      hasValue(medicine.dosageUnit) &&
      hasValue(medicine.frequency) &&
      hasValue(medicine.duration) &&
      hasValue(medicine.durationType) &&
      hasValue(medicine.instructions)
    );
  },

  /**
   * Filter medicines that need dosage recommendations
   * Only include medicines with:
   * - A valid medicine name
   * - At least one missing dosage field
   * 
   * @param pharmacy - Array of medicines
   * @returns Filtered array of medicines needing recommendations
   */
  filterMedicinesNeedingDosage: (
    pharmacy: DosageMedicineInput[]
  ): DosageMedicineInput[] => {
    return pharmacy.filter(
      (med) =>
        med.medicineName?.trim() && // Must have a medicine name
        dosageRecommendationApi.hasMissingDosage(med) // Must have missing dosage
    );
  },
};
