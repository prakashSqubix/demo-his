/**
 * Voice Navigation Hook
 * 
 * This hook provides voice-based navigation functionality using React Speech Recognition.
 * It listens for the wake word "Clinica", constructs a command, and sends it to the
 * Context Extraction API for navigation context resolution.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { useNavigate } from 'react-router-dom';
import { squmedAIApi, ContextExtractionResponse } from '@/api/modules/squmedAI';
import { SQUMED_AI_CONFIG } from '@/api/config';
import { toast } from '@/hooks/use-toast';

export type VoiceNavigationStatus = 
  | 'idle' 
  | 'listening' 
  | 'processing' 
  | 'navigating' 
  | 'error' 
  | 'unsupported';

export interface UseVoiceNavigationOptions {
  debounceDelay?: number;
  onContextExtracted?: (context: ContextExtractionResponse) => void;
  autoNavigate?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface UseVoiceNavigationReturn {
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
  status: VoiceNavigationStatus;
  transcript: string;
  isListening: boolean;
  isSupported: boolean;
  isEnabled: boolean;
  error: string | null;
  lastContext: ContextExtractionResponse | null;
  reset: () => void;
  sendQuery: (query: string) => Promise<void>;
  isAwake: boolean;
  conversationHistory: ChatMessage[];
  isModalOpen: boolean;
  closeModal: () => void;
  setModalOpen: (open: boolean) => void;
}

/**
 * Navigation context to route mapping
 */
const CONTEXT_ROUTE_MAP: Record<string, string> = {
  'NAVIGATE_DASHBOARD': '/dashboard',
  'NAVIGATE_CONFIGURE_DASHBOARD': '/dashboard/settings',
  'NAVIGATE_PATIENT_REGISTRATION': '/patient-registration',
  'NAVIGATE_USER_MANAGEMENT': '/admin/users',
  'NAVIGATE_ROLE_MANAGEMENT': '/admin/roles',
  'NAVIGATE_FACILITY_MANAGEMENT': '/admin/facilities',
  'NAVIGATE_TENANT_CONFIGURATION': '/admin/tenant',
  'NAVIGATE_EMPLOYEE_MANAGEMENT': '/admin/employees',
  'NAVIGATE_MEDICAL_RECORDS': '/emr',
  'NAVIGATE_APPOINTMENTS': '/appointments',
  'NAVIGATE_BILLING': '/billing',
  'NAVIGATE_MY_PROFILE': '/profile',
  'NAVIGATE_HOME': '/home',
  'NAVIGATE_PATIENT_LIST': '/patient-search',
  'NAVIGATE_ADMIT_PATIENT': '/patient-search',
  'NAVIGATE_PRESCRIPTION': '/prescriptions',
  'NAVIGATE_ACTIVITY_LOG': '/admin/audit-logs',
  'BOOK_APPOINTMENT': '/appointments/create',
  'WELCOME': '',
  'INVALID_CONTEXT': '',
};

const WAKE_WORD = 'clinica';
const WAKE_TIMEOUT_MS = 15000; // Increased timeout for conversation

export function useVoiceNavigation(
  options: UseVoiceNavigationOptions = {}
): UseVoiceNavigationReturn {
  const {
    debounceDelay = 2000, // Reduced delay for snappier conversation
    onContextExtracted,
    autoNavigate = true,
  } = options;

  const navigate = useNavigate();
  
  // State
  const [status, setStatus] = useState<VoiceNavigationStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastContext, setLastContext] = useState<ContextExtractionResponse | null>(null);
  const [isAwake, setIsAwake] = useState(false);
  
  // Conversation & Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<ChatMessage[]>([]);
  const [pendingIntent, setPendingIntent] = useState<ContextExtractionResponse | null>(null);
  
  // Refs
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wakeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTranscriptRef = useRef<string>('');
  const isActiveRef = useRef(false);
  
  // Speech recognition hook
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
  } = useSpeechRecognition();

  // Check if feature is enabled, check microphone availability logging
  useEffect(() => {
    if (typeof isMicrophoneAvailable === 'boolean' && !isMicrophoneAvailable) {
        console.warn('[Voice] Microphone is not available.');
    }
  }, [isMicrophoneAvailable]);

  // Restart listener if it stops unexpectedly
  useEffect(() => {
    if (!listening && isActiveRef.current && isMicrophoneAvailable !== false) {
      console.log('[Voice] Restarting listener...');
      try {
        SpeechRecognition.startListening({ 
          continuous: true,
          language: 'en-US',
        });
      } catch (e) {
        console.error('[Voice] Failed to restart:', e);
      }
    }
  }, [listening, isMicrophoneAvailable]);

  // Check if feature is enabled
  const isEnabled = SQUMED_AI_CONFIG.ENABLED;
  const isSupported = browserSupportsSpeechRecognition;

  /**
   * Handle navigation based on context
   */
  const handleNavigation = useCallback((context: ContextExtractionResponse) => {
    if (context.confidence === 'low') {
      // Don't navigate on low confidence
      return;
    }

    if (context.context === 'INVALID_CONTEXT') {
      return; // Already handled in conversation flow
    }

    const route = CONTEXT_ROUTE_MAP[context.context];
    
    if (route && autoNavigate) {
      setStatus('navigating');
      
      try {
        if (context.context === 'NAVIGATE_PATIENT_LIST' && context.data?.patient_list_filter) {
          const filters = context.data.patient_list_filter;
          const params = new URLSearchParams();
          
          if (filters.status) params.set('status', filters.status);
          if (filters.search) params.set('search', filters.search);
          if (filters.admission_date) params.set('date', filters.admission_date);
          
          const queryString = params.toString();
          navigate(queryString ? `${route}?${queryString}` : route);
          
        } else if (context.context === 'BOOK_APPOINTMENT') {
          navigate(route, { state: context.extracted_data });
        } else {
          navigate(route);
        }

        toast({
          title: 'Navigating...',
          description: `Going to ${context.context.replace('NAVIGATE_', '').replace(/_/g, ' ').toLowerCase()}`,
        });
        
        // Close modal after successful navigation
        setIsModalOpen(false);
        setPendingIntent(null);
        setConversationHistory([]);

      } catch (e) {
        console.error('Navigation error:', e);
        setStatus('error');
      }
      
      setTimeout(() => setStatus('idle'), 1000);
    } 
  }, [navigate, autoNavigate]);

  /**
   * Process the transcript and send to API
   */
  const processTranscript = useCallback(async (text: string) => {
    console.log('[Voice] Processing transcript:', text);
    if (!text.trim()) {
      setStatus('idle');
      return;
    }

    // Add user message to history
    setConversationHistory(prev => [...prev, { role: 'user', text }]);
    setStatus('processing');
    setError(null);

    try {
      let queryToSend = text;
      
      // If we have a pending intent (conversation context), append new text to original
      if (pendingIntent) {
        queryToSend = `${pendingIntent.original_text} ${text}`;
        console.log('[Voice] Contextual Query:', queryToSend);
      }

      const response = await squmedAIApi.extractContext(queryToSend);
      console.log('[Voice] API Response:', response);
      setLastContext(response);
      
      if (onContextExtracted) {
        onContextExtracted(response);
      }
      
      // Logic to check for missing slots
      let isComplete = true;
      let missingField = '';

      if (response.context === 'BOOK_APPOINTMENT') {
        const { date, time } = response.extracted_data;
        // Simple heuristic: if appointment but missing date/time, ask for it
        if (!time) {
          isComplete = false;
          missingField = 'time';
        } else if (!date) {
          isComplete = false;
          missingField = 'date';
        }
      }

      if (!isComplete && response.context !== 'INVALID_CONTEXT') {
        // Ask for missing data
        setPendingIntent(response); // Store incomplete state
        const question = missingField === 'time' 
          ? "What time would you like to book?" 
          : "For which date?";
        
        setConversationHistory(prev => [...prev, { role: 'assistant', text: question }]);
        setStatus('listening'); // Go back to listening
        
      } else if (response.context === 'INVALID_CONTEXT' || response.confidence === 'low') {
         // Handle confusion
         setConversationHistory(prev => [...prev, { 
           role: 'assistant', 
           text: response.data.message || "I didn't quite catch that. Could you say it again?" 
         }]);
         setStatus('listening');
      } else {
         // Success!
         if (response.context === 'WELCOME') {
            setConversationHistory(prev => [...prev, { role: 'assistant', text: "Hello! How can I help you?" }]);
         } else {
             handleNavigation(response);
         }
      }
      
    } catch (err: any) {
      console.error('[Voice] Error:', err);
      setError(err.message || 'Failed to process voice command');
      setStatus('error');
      setConversationHistory(prev => [...prev, { role: 'assistant', text: "Sorry, something went wrong. Please try again." }]);
    }
  }, [onContextExtracted, handleNavigation, pendingIntent]);

  /**
   * Reset sleep timeout
   */
  const resetWakeTimeout = useCallback(() => {
    if (wakeTimeoutRef.current) {
      clearTimeout(wakeTimeoutRef.current);
    }
    
    wakeTimeoutRef.current = setTimeout(() => {
      if (isAwake) {
        console.log('[Voice] Wake timeout reached due to inactivity');
        setIsAwake(false);
        // Do NOT close modal automatically on timeout? Or maybe reset only if no active conversation?
        // Let's close it to be safe and reset state
        if (isModalOpen) {
           setIsModalOpen(false);
           setPendingIntent(null);
        }
        
        setStatus('idle');
        resetTranscript();
        toast({
          title: 'Voice Assistant',
          description: 'Listening timed out.',
          duration: 2000,
        });
      }
    }, WAKE_TIMEOUT_MS);
  }, [isAwake, resetTranscript, isModalOpen]);

  /**
   * Main Voice Logic Effect
   */
  useEffect(() => {
    if (!listening) return;

    if (transcript) console.log('[Voice] Live Transcript:', transcript);

    const cleanTranscript = transcript.toLowerCase();
    
    // Fuzzy match for wake word
    const hasWakeWord = cleanTranscript.includes(WAKE_WORD) || 
                        cleanTranscript.includes('clinical') || 
                        cleanTranscript.includes('clinic a');
    
    // 1. Wake Detection (Passive -> Active)
    if (!isAwake && hasWakeWord) {
      console.log('[Voice] Wake word detected!', cleanTranscript);
      setIsAwake(true);
      setIsModalOpen(true); // Open modal immediately
      setPendingIntent(null); // Clear any old state
      setConversationHistory([{ role: 'assistant', text: "I'm listening..." }]); // Initial prompt
      
      setStatus('listening');
      resetWakeTimeout();
    }
    
    // 2. Garbage Collection in Passive Mode
    if (!isAwake && !hasWakeWord) {
      if (transcript.length > 200) {
        resetTranscript();
        lastTranscriptRef.current = '';
      }
      return;
    }

    // 3. Command Processing
    // If Modal is Open, we treat ALL input as command (excluding wake word if present)
    resetWakeTimeout();

    if (transcript && transcript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = transcript;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        const currentClean = transcript.toLowerCase();
        let commandText = transcript;

        // If we just woke up or user said wake word again, strip it
        let wakeIndex = currentClean.lastIndexOf(WAKE_WORD);
        if (wakeIndex === -1) wakeIndex = currentClean.lastIndexOf('clinical');
        if (wakeIndex === -1) wakeIndex = currentClean.lastIndexOf('clinic a');
        if (wakeIndex === -1 && currentClean.includes('hey ' + WAKE_WORD)) {
             wakeIndex = currentClean.lastIndexOf('hey ' + WAKE_WORD);
        }

        if (wakeIndex !== -1) {
            // Found wake word, strip it
             let wakeLen = WAKE_WORD.length;
             if (currentClean.substr(wakeIndex, 8) === 'clinical') wakeLen = 8;
             if (currentClean.substr(wakeIndex, 8) === 'clinic a') wakeLen = 8;
             if (currentClean.substr(wakeIndex, 11) === 'hey ' + WAKE_WORD) wakeLen = 11;

             const cmdStart = wakeIndex + wakeLen; 
             commandText = transcript.slice(cmdStart).trim();
        }

        console.log('[Voice] Debounce finished. Command text:', commandText);

        if (commandText) {
          processTranscript(commandText);
          
          resetTranscript();
          lastTranscriptRef.current = '';
          // We stay awake/modal open until navigation or close
          if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
        } else {
           // Just wake word
           resetTranscript();
           lastTranscriptRef.current = '';
        }
      }, debounceDelay);
    }
  }, [
    transcript, 
    listening, 
    isAwake, 
    debounceDelay, 
    processTranscript, 
    resetTranscript, 
    resetWakeTimeout
  ]);

  /**
   * Update status based on listening state
   */
  useEffect(() => {
    if (listening && status === 'idle' && isAwake) {
      setStatus('listening');
    }
  }, [listening, status, isAwake]);

  /**
   * Start listening for voice input
   */
  const startListening = useCallback(() => {
    if (!isSupported) {
      setStatus('unsupported');
      setError('Speech recognition is not supported in this browser');
      return;
    }

    if (!isEnabled) {
      console.warn('[Voice] Feature disabled');
      setError('Voice navigation is not enabled');
      return;
    }

    // Check availability explicitly on start
    const checkAudioHardware = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasAudioInput = devices.some(device => device.kind === 'audioinput');
        
        if (!hasAudioInput) {
           setError('No microphone detected. Please connect a microphone.');
           toast({
             title: 'Microphone Error',
             description: 'No microphone detected. Please check your connection.',
             variant: 'destructive'
           });
           setStatus('error');
           return false;
        }
        return true;
      } catch (e) {
        return true;
      }
    };

    if (isMicrophoneAvailable === false) {
       setError('Microphone is not available. Check permissions.');
       return;
    }

    checkAudioHardware().then((hasHardware) => {
        if (!hasHardware) return;

        console.log('[Voice] Starting listening... Mic available:', isMicrophoneAvailable);
        isActiveRef.current = true; // MARK ACTIVE
        setError(null);
        setStatus('idle');
        resetTranscript();
        lastTranscriptRef.current = '';
        setIsAwake(false);
        
        try {
          SpeechRecognition.startListening({ 
            continuous: true,
            language: 'en-US',
          });
        } catch (err) {
          console.error('[Voice] Failed to start SpeechRecognition:', err);
        }
    });

  }, [isSupported, isEnabled, isMicrophoneAvailable, resetTranscript]);

  const stopListening = useCallback(() => {
    isActiveRef.current = false;
    SpeechRecognition.stopListening();
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    
    if (wakeTimeoutRef.current) {
      clearTimeout(wakeTimeoutRef.current);
    }

    setIsAwake(false);
    setIsModalOpen(false); // Close modal on stop
    setStatus('idle');
  }, []);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  }, [listening, startListening, stopListening]);

  const reset = useCallback(() => {
    SpeechRecognition.stopListening();
    resetTranscript();
    setStatus('idle');
    setError(null);
    setLastContext(null);
    setIsAwake(false);
    setIsModalOpen(false);
    setPendingIntent(null);
    setConversationHistory([]);
    lastTranscriptRef.current = '';
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (wakeTimeoutRef.current) {
      clearTimeout(wakeTimeoutRef.current);
    }
  }, [resetTranscript]);

  const sendQuery = useCallback(async (query: string) => {
    if (!isEnabled) {
      setError('Voice navigation is not enabled');
      return;
    }
    await processTranscript(query);
  }, [isEnabled, processTranscript]);

  // Cleanup
  useEffect(() => {
    return () => {
      SpeechRecognition.stopListening();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (wakeTimeoutRef.current) clearTimeout(wakeTimeoutRef.current);
    };
  }, []);

  const closeModal = useCallback(() => {
      setIsModalOpen(false);
      setPendingIntent(null); // Reset pending intent when user manually closes
      setConversationHistory([]);
      setIsAwake(false); // Go back to passive
  }, []);

  const setModalOpen = useCallback((open: boolean) => {
      setIsModalOpen(open);
      if (open) {
          setIsAwake(true);
          setConversationHistory([{ role: 'assistant', text: "I'm listening..." }]);
      } else {
          setIsAwake(false);
          setConversationHistory([]);
      }
  }, []);

  return {
    startListening,
    stopListening,
    toggleListening,
    status,
    transcript,
    isListening: listening,
    isSupported,
    isEnabled,
    error,
    lastContext,
    reset,
    sendQuery,
    isAwake,
    conversationHistory,
    isModalOpen,
    closeModal,
    setModalOpen,
  };
}
