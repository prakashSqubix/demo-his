/**
 * DruVI (Drug-Drug & Drug-Food Interaction Checker) API Module
 * 
 * This module handles communication with the DruVI API for checking
 * drug-drug and drug-food interactions.
 * 
 * Endpoint: POST https://ai.squbix.com/dichecker
 * Authentication: Bearer Token
 */

import axios, { AxiosError } from 'axios';
import { SQUMED_AI_CONFIG } from '../config';

/**
 * Request payload for DruVI API
 */
export interface DruVICheckRequest {
  /** List of drug names - at least 1 required */
  drugs: string[];
  /** Optional list of foods to check for drug-food interactions */
  food?: string | string[];
}

export interface DrugInteractionDetail {
    clinical_advice: string;
    confidence: number;
    contraindications: string[];
    drug_a: string;
    drug_b: string;
    evidence: string;
    mechanism: string;
    precautions: string[];
    severity: "Major" | "Minor" | "Moderate" | "None" | "Unknown";
    source_urls: string[];
    summary: string;
    timing: string;
}

export interface InteractionCounts {
  "drug-drug": number;
  "drug-food": number;
  total: number;
}

export interface SeverityCounts {
  Major: number;
  Minor: number;
  Moderate: number;
  None: number;
  Unknown: number;
}

/**
 * API Response from DruVI service
 */
export interface DruVICheckResponse {
  success: boolean;
  message?: string;
  interaction_counts?: InteractionCounts;
  interactions?: {
    "drug-drug": DrugInteractionDetail[];
    "drug-food": any[]; 
  };
  severity_counts?: SeverityCounts;
}

/**
 * DruVI Check Status for EMR persistence
 */
export interface DruVIStatus {
  /** Whether the check has been performed */
  isChecked: boolean;
  /** Whether the prescription is certified (no severe interactions) */
  isCertified: boolean;
  /** Timestamp of last check */
  checkedAt?: string;
  /** Hash of medications at time of check - used to detect changes */
  medicationsHash?: string;
  /** Summary of check result */
  summary?: string;
  /** Number of interactions found */
  interactionCount?: number;
  /** Highest severity found */
  highestSeverity?: 'none' | 'mild' | 'moderate' | 'severe' | 'major' | 'contraindicated';
}

/**
 * Rate limiting state
 */
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 6000; // 6 seconds between requests (10 req/min = 1 every 6s)
let requestCount = 0;
let windowStart = Date.now();

/**
 * Check if rate limit allows a new request
 */
const checkRateLimit = (): { allowed: boolean; waitTime: number } => {
  const now = Date.now();
  
  // Reset window after 60 seconds
  if (now - windowStart >= 60000) {
    requestCount = 0;
    windowStart = now;
  }
  
  // Check if we've exceeded 10 requests in the current window
  if (requestCount >= 10) {
    const waitTime = 60000 - (now - windowStart);
    return { allowed: false, waitTime };
  }
  
  // Check minimum interval between requests
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    return { allowed: false, waitTime: MIN_REQUEST_INTERVAL - timeSinceLastRequest };
  }
  
  return { allowed: true, waitTime: 0 };
};

/**
 * Create a hash of medication names for change detection
 */
export const createMedicationsHash = (medications: { medicineName: string }[]): string => {
  const names = medications
    .map(m => m.medicineName?.toLowerCase().trim())
    .filter(Boolean)
    .sort()
    .join('|');
  
  // Simple hash using btoa
  try {
    return btoa(names);
  } catch {
    return names;
  }
};

/**
 * Create DruVI API client
 */
const createDruVIClient = () => {
  const token = SQUMED_AI_CONFIG.API_KEY;
  const baseURL = SQUMED_AI_CONFIG.BASE_URL || 'https://ai.squbix.com';

  return axios.create({
    baseURL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
};

/**
 * DruVI API functions
 */
export const druviApi = {
  /**
   * Check drug-drug and drug-food interactions
   * 
   * @param request - List of drugs and optional foods
   * @returns DruVI check response with interactions
   */
  checkInteractions: async (request: DruVICheckRequest): Promise<DruVICheckResponse> => {
    // Validate input
    if (!request.drugs || request.drugs.length === 0) {
      return {
        success: false,
        message: 'At least 1 drug is required',
      };
    }

    // Filter out empty drug names
    const validDrugs = request.drugs.filter(d => d?.trim());
    if (validDrugs.length === 0) {
      return {
        success: false,
        message: 'No valid drug names provided',
      };
    }

    // Check rate limit
    const rateCheck = checkRateLimit();
    if (!rateCheck.allowed) {
      console.warn(`[DruVI] Rate limited. Wait ${Math.ceil(rateCheck.waitTime / 1000)}s`);
      return {
        success: false,
        message: `Rate limit exceeded. Please wait ${Math.ceil(rateCheck.waitTime / 1000)} seconds.`,
      };
    }

    const client = createDruVIClient();

    try {
      // Update rate limiting state
      lastRequestTime = Date.now();
      requestCount++;

      const payload: DruVICheckRequest = {
        drugs: validDrugs,
      };

      // Add food if provided
      if (request.food) {
        const foods = Array.isArray(request.food) ? request.food : [request.food];
        const validFoods = foods.filter(f => f?.trim());
        if (validFoods.length > 0) {
          payload.food = validFoods;
        }
      }

      console.log('[DruVI] Making API request:', payload);

      const response = await client.post<any>('/dichecker', payload);

      console.log('[DruVI] API response:', response.data);

      const data = response.data;
      
      if (data && (data.interactions || data.interaction_counts)) {
          return {
              success: true,
              interaction_counts: data.interaction_counts,
              interactions: data.interactions,
              severity_counts: data.severity_counts,
              message: "Check successful"
          };
      }

      return {
        success: true,
        message: 'No interactions found',
        interaction_counts: { "drug-drug": 0, "drug-food": 0, total: 0 },
        interactions: { "drug-drug": [], "drug-food": [] },
        severity_counts: { Major: 0, Minor: 0, Moderate: 0, None: 0, Unknown: 0 }
      };

    } catch (error) {
      const axiosError = error as AxiosError<any>;
      
      // Handle specific error codes
      if (axiosError.response?.status === 429) {
        console.warn('[DruVI] Rate limit exceeded (429)');
        return {
          success: false,
          message: 'Rate limit exceeded. Please try again later.',
        };
      }

      if (axiosError.response?.status === 400) {
        console.warn('[DruVI] Bad request (400):', axiosError.response.data);
        return {
          success: false,
          message: axiosError.response.data?.message || 'Invalid request',
        };
      }

      if (axiosError.response?.status === 500) {
        console.error('[DruVI] Server error (500)');
        return {
          success: false,
          message: 'DruVI service is temporarily unavailable',
        };
      }

      console.error('[DruVI] API error:', error);
      return {
        success: false,
        message: 'Failed to check drug interactions',
      };
    }
  },

  /**
   * Determine if medications have changed since last check
   * 
   * @param currentMedications - Current list of medications
   * @param previousHash - Hash from previous check
   * @returns true if medications have changed
   */
  haveMedicationsChanged: (
    currentMedications: { medicineName: string }[],
    previousHash?: string
  ): boolean => {
    if (!previousHash) return true; // No previous check, consider as changed
    
    const currentHash = createMedicationsHash(currentMedications);
    return currentHash !== previousHash;
  },

  /**
   * Create a DruVI status object from check response
   * 
   * @param response - API response
   * @param medications - List of medications checked
   * @returns DruVI status for persistence
   */
  createStatus: (
    response: DruVICheckResponse,
    medications: { medicineName: string }[]
  ): DruVIStatus => {
    if (!response.success) {
      return {
        isChecked: false,
        isCertified: false,
        summary: response.message || 'Check failed',
      };
    }

    const interactionCount = response.interaction_counts?.total || 0;
    const severityCounts = response.severity_counts;
    
    // Determine highest severity based on counts
    let highestSeverity: DruVIStatus['highestSeverity'] = 'none';
    
    if (severityCounts) {
        if (severityCounts.Major > 0) {
             highestSeverity = 'major';
        } else if (severityCounts.Moderate > 0) {
            highestSeverity = 'moderate';
        } else if (severityCounts.Minor > 0) {
            highestSeverity = 'mild';
        }
    }

    // Certified if no Major interactions
    const isCertified = highestSeverity === 'none' || 
                        highestSeverity === 'mild' || 
                        highestSeverity === 'moderate';

    // Generate summary
    let summary = 'No interactions found';
    if (interactionCount > 0) {
      summary = `${interactionCount} interaction${interactionCount > 1 ? 's' : ''} found`;
      if (highestSeverity !== 'none') {
        summary += ` (${highestSeverity} severity)`;
      }
    }

    return {
      isChecked: true,
      isCertified,
      checkedAt: new Date().toISOString(),
      medicationsHash: createMedicationsHash(medications),
      summary,
      interactionCount,
      highestSeverity,
    };
  },
};
