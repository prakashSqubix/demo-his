import { useState } from 'react';
import { squmedAIApi } from '@/api/modules/squmedAI';
import { toast } from '@/hooks/use-toast';

interface UseJsonModificationOptions {
  /**
   * Callback fired when modification is successful
   */
  onSuccess?: (modifiedJson: Record<string, unknown>, transcription: string) => void;
  
  /**
   * Callback fired when modification fails
   */
  onError?: (error: Error) => void;
  
  /**
   * Whether to show toast notifications automatically. Default: true
   */
  showToasts?: boolean;
}

/**
 * Hook to handle Dynamic JSON Modification using SquMed AI
 * 
 * Implements the following behaviors:
 * - Single source of truth (returns full replacement)
 * - Rate limit handling (via error state)
 * - Graceful error handling
 */
export function useJsonModification(options: UseJsonModificationOptions = {}) {
  const { showToasts = true } = options;
  const [isModifying, setIsModifying] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Send a modification request
   * 
   * @param originalJson - The current JSON object state (source of truth)
   * @param audioB64 - Base64 encoded audio instruction
   * @param baseJson - Optional structure schema for when originalJson is empty
   * @returns Promise resolving to the NEW JSON object. Caller MUST replace their state with this.
   */
  const modifyJson = async (originalJson: Record<string, unknown>, audioB64: string, baseJson?: Record<string, unknown>): Promise<{ modified: Record<string, unknown>, transcription: string } | null> => {
    if (!audioB64) {
      const msg = "Audio input is required";
      if (showToasts) {
        toast({
            title: "Input Error",
            description: msg,
            variant: "destructive"
        });
      }
      return null;
    }

    setIsModifying(true);
    setError(null);

    try {
      const { modified, transcription } = await squmedAIApi.modifyJson(originalJson, audioB64, baseJson);
      
      if (showToasts) {
        toast({
            title: "Modification Successful",
            description: `Updated: "${transcription}"`,
        });
      }

      options.onSuccess?.(modified, transcription);
      return { modified, transcription };
    } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      console.error("JSON Modification failed:", err);
      setError(err);
      
      const errorMessage = err.message || 'Failed to modify data';
      if (showToasts) {
        toast({
            title: "Modification Failed",
            description: errorMessage,
            variant: "destructive"
        });
      }
      
      options.onError?.(err);
      return null; // Return null on failure so caller knows not to update
    } finally {
      setIsModifying(false);
    }
  };

  return {
    modifyJson,
    isModifying,
    error
  };
}
