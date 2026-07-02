import { SQUMED_AI_CONFIG } from '../config';
import type { EMRData } from '@/types/emr';
import type {
  SquMedAllergy,
  SquMedChiefComplaint,
  SquMedConversationResponse,
  SquMedDiagnosis,
  SquMedInstruction,
  SquMedPharmacy,
  SquMedService,
} from './squmedAI';

export type UploadStatus =
  | 'idle'
  | 'recording'
  | 'uploading'
  | 'finalizing'
  | 'completed'
  | 'error';

export interface ChunkResponse {
  status: 'in_progress';
  transcription?: string;
  [key: string]: unknown;
}

export interface FinalResponse {
  status: 'completed';
  fullTranscript?: string;
  transcription?: string;
  summary?: string;
  chiefComplaint?: SquMedChiefComplaint[];
  diagnosis?: SquMedDiagnosis[];
  pharmacy?: SquMedPharmacy[];
  service?: SquMedService[];
  instructions?: SquMedInstruction[];
  allergies?: SquMedAllergy[];
  patientHistory?: string;
  medical_history?: string;
  familyHistory?: string;
  surgicalHistory?: string;
  vitals?: unknown[];
  [key: string]: unknown;
}

export type AudioChunkResponse = ChunkResponse | FinalResponse;

export interface EMRSessionState {
  sessionId: string | null;
  uploadStatus: UploadStatus;
  partialTranscript: string;
  finalTranscript: string;
  summaryPayload: FinalResponse | null;
  errorMessage: string | null;
  chunkIndex: number;
}

export interface UploadChunkParams {
  sessionId: string;
  blob?: Blob;
  isFinal: boolean;
  chunkIndex?: number;
  existingData?: EMRData;
}

export class AudioServiceError extends Error {
  status?: number;
  detail?: string;
  isNetworkError: boolean;

  constructor(
    message: string,
    {
      status,
      detail,
      isNetworkError = false,
    }: {
      status?: number;
      detail?: string;
      isNetworkError?: boolean;
    } = {},
  ) {
    super(message);
    this.name = 'AudioServiceError';
    this.status = status;
    this.detail = detail;
    this.isNetworkError = isNetworkError;
  }
}

const BASE_URL = (SQUMED_AI_CONFIG.BASE_URL || '').replace(/\/$/, '');

export const AI_ENABLED = SQUMED_AI_CONFIG.ENABLED;

export const DEFAULT_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-API-Key': SQUMED_AI_CONFIG.API_KEY,
};

export function createInitialEMRSessionState(): EMRSessionState {
  return {
    sessionId: null,
    uploadStatus: 'idle',
    partialTranscript: '',
    finalTranscript: '',
    summaryPayload: null,
    errorMessage: null,
    chunkIndex: 0,
  };
}

export function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string | null;
      if (!result) {
        reject(new Error('Failed to read audio blob.'));
        return;
      }

      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError || error instanceof DOMException;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function parseJsonSafely(response: Response): Promise<Record<string, unknown> | null> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }

  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function requestJson<T>(path: string, init: RequestInit, retries = 2): Promise<T> {
  const url = `${BASE_URL}${path}`;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, init);
      const payload = await parseJsonSafely(response);

      if (!response.ok) {
        const detail =
          typeof payload?.detail === 'string'
            ? payload.detail
            : typeof payload?.error === 'string'
              ? payload.error
              : typeof payload?.message === 'string'
                ? payload.message
                : undefined;

        throw new AudioServiceError(detail || 'Audio request failed.', {
          status: response.status,
          detail,
        });
      }

      return (payload ?? {}) as T;
    } catch (error) {
      if (!isNetworkError(error)) {
        throw error;
      }

      if (attempt === retries) {
        throw new AudioServiceError('Network error while contacting the audio service.', {
          isNetworkError: true,
        });
      }

      await delay(500 * (attempt + 1));
    }
  }

  throw new AudioServiceError('Audio request failed.');
}

export function normalizeConversationResponse(data: FinalResponse): SquMedConversationResponse {
  const fullTranscript = data.fullTranscript ?? data.transcription ?? '';

  return {
    status: 'completed',
    transcription: fullTranscript,
    fullTranscript,
    summary: typeof data.summary === 'string' ? data.summary : '',
    allergies: Array.isArray(data.allergies) ? data.allergies : [],
    chiefComplaint: Array.isArray(data.chiefComplaint) ? data.chiefComplaint : [],
    diagnosis: Array.isArray(data.diagnosis) ? data.diagnosis : [],
    service: Array.isArray(data.service) ? data.service : [],
    patientHistory:
      typeof data.patientHistory === 'string'
        ? data.patientHistory
        : typeof data.medical_history === 'string'
          ? data.medical_history
          : '',
    medical_history:
      typeof data.medical_history === 'string'
        ? data.medical_history
        : typeof data.patientHistory === 'string'
          ? data.patientHistory
          : '',
    familyHistory: typeof data.familyHistory === 'string' ? data.familyHistory : '',
    surgicalHistory: typeof data.surgicalHistory === 'string' ? data.surgicalHistory : '',
    instructions: Array.isArray(data.instructions) ? data.instructions : [],
    pharmacy: Array.isArray(data.pharmacy) ? data.pharmacy : [],
    vitals: Array.isArray(data.vitals) ? data.vitals : [],
  };
}

export const audioService = {
  isEnabled(): boolean {
    return AI_ENABLED;
  },

  async uploadChunk({
    sessionId,
    blob,
    isFinal,
    chunkIndex,
    existingData,
  }: UploadChunkParams): Promise<AudioChunkResponse> {
    if (!sessionId) {
      throw new AudioServiceError('Missing audio session id.');
    }

    const body: Record<string, unknown> = {
      sessionId,
      isFinal,
    };

    if (typeof chunkIndex === 'number') {
      body.chunkIndex = chunkIndex;
    }

    if (isFinal && existingData) {
      body.existingData = existingData;
    }

    if (blob) {
      body.audioBase64 = await blobToBase64(blob);
    } else if (!isFinal) {
      throw new AudioServiceError('audioBase64 is required for non-final chunk uploads.', {
        status: 400,
      });
    }

    return requestJson<AudioChunkResponse>('/transcribe/chunk', {
      method: 'POST',
      headers: DEFAULT_HEADERS,
      body: JSON.stringify(body),
    });
  },

  async cancelSession(sessionId: string): Promise<void> {
    if (!sessionId) {
      return;
    }

    try {
      await requestJson<Record<string, unknown>>(`/transcribe/session/${sessionId}`, {
        method: 'DELETE',
        headers: DEFAULT_HEADERS,
      }, 0);
    } catch (error) {
      if (error instanceof AudioServiceError && error.status === 404) {
        return;
      }

      throw error;
    }
  },
};
