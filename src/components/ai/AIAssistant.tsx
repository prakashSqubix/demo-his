import { useState, useRef, useEffect, useCallback } from 'react';
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ClipboardList,
  Loader2,
  Mic,
  Pill,
  RefreshCw,
  Sparkles,
  Square,
  TestTube,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ServiceSearch } from '@/components/emr/ServiceSearch';
import {
  AI_ENABLED,
  audioService,
  AudioServiceError,
  createInitialEMRSessionState,
  generateSessionId,
  normalizeConversationResponse,
  type EMRSessionState,
} from '@/api/modules/audioService';
import { toast } from '@/hooks/use-toast';
import type { FinalResponse } from '@/api/modules/audioService';
import type { SquMedConversationResponse } from '@/api/modules/squmedAI';
import type { EMRData } from '@/types/emr';

interface AIAssistantProps {
  onDataExtracted?: (data: SquMedConversationResponse) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  existingData?: EMRData;
}

const CHUNK_TIMESLICE_MS = 15000;

function getSupportedMimeType(): string {
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
    return 'audio/webm;codecs=opus';
  }

  if (MediaRecorder.isTypeSupported('audio/webm')) {
    return 'audio/webm';
  }

  if (MediaRecorder.isTypeSupported('audio/mp4')) {
    return 'audio/mp4';
  }

  return 'audio/wav';
}

function appendTranscript(current: string, next?: string): string {
  const value = next?.trim();
  if (!value) {
    return current;
  }

  return `${current} ${value}`.trim();
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getUploadErrorMessage(error: Error, isFinal: boolean): string {
  if (error instanceof AudioServiceError) {
    if (error.status === 404) {
      return 'The audio session expired on the server. Please start a new recording.';
    }

    if (error.status === 400) {
      return error.message || 'Audio data was missing for this request.';
    }

    if (error.status === 500 && isFinal) {
      return error.message || 'The final summary could not be generated. You can retry finalization.';
    }

    if (error.status === 500) {
      return error.message || 'This audio chunk could not be transcribed.';
    }

    if (error.isNetworkError) {
      return 'Network error while uploading audio. Please check the connection and try again.';
    }
  }

  return error.message || 'Audio processing failed. Please try again.';
}

export function AIAssistant({ onDataExtracted, isOpen, onOpenChange, existingData }: AIAssistantProps) {
  const [sessionState, setSessionState] = useState<EMRSessionState>(() => createInitialEMRSessionState());
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [finalData, setFinalData] = useState<SquMedConversationResponse | null>(null);
  const [editableData, setEditableData] = useState<SquMedConversationResponse | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');
  const [selectedMeds, setSelectedMeds] = useState<Record<number, boolean>>({});
  const [selectedServices, setSelectedServices] = useState<Record<number, boolean>>({});
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const handleRecorderStopRef = useRef<((recorder: MediaRecorder) => Promise<void>) | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const chunkTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const uploadQueueRef = useRef<Promise<void>>(Promise.resolve());
  const shouldFinalizeRef = useRef(false);
  const isCancellingRef = useRef(false);
  const hasFatalUploadErrorRef = useRef(false);
  const lastChunkWasEmptyRef = useRef(false);
  const pendingFinalBlobRef = useRef<Blob | undefined>(undefined);
  const pendingFinalChunkIndexRef = useRef<number | undefined>(undefined);
  const finalChunkAcknowledgedRef = useRef(false);
  const mimeTypeRef = useRef('audio/webm');
  const activeUploadsRef = useRef(0);
  const nextChunkIndexRef = useRef(1);

  const isDialogOpen = isOpen !== undefined ? isOpen : internalOpen;
  const setDialogOpen = onOpenChange || setInternalOpen;
  const isRecorderActive = mediaRecorderRef.current?.state === 'recording';
  const isChunkedMode = AI_ENABLED;
  const hasPersistedRecording = recordedChunksRef.current.length > 0;
  const canRetryFinalization =
    sessionState.uploadStatus === 'error' &&
    !isRecorderActive &&
    (Boolean(sessionIdRef.current) || hasPersistedRecording);

  const clearLiveMonitoring = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    setAudioLevel(0);
  }, []);

  const clearChunkTimer = useCallback(() => {
    if (chunkTimerRef.current) {
      clearTimeout(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
  }, []);

  const cleanupMediaResources = useCallback(() => {
    clearChunkTimer();

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    mediaRecorderRef.current = null;
  }, [clearChunkTimer]);

  const resetState = useCallback(() => {
    setSessionState(createInitialEMRSessionState());
    setRecordingDuration(0);
    setAudioLevel(0);
    setFinalData(null);
    setEditableData(null);
    setActiveTab('summary');
    setSelectedMeds({});
    setSelectedServices({});
    setIsTranscriptOpen(false);
    recordedChunksRef.current = [];
    sessionIdRef.current = null;
    uploadQueueRef.current = Promise.resolve();
    shouldFinalizeRef.current = false;
    isCancellingRef.current = false;
    hasFatalUploadErrorRef.current = false;
    lastChunkWasEmptyRef.current = false;
    pendingFinalBlobRef.current = undefined;
    pendingFinalChunkIndexRef.current = undefined;
    finalChunkAcknowledgedRef.current = false;
    mimeTypeRef.current = 'audio/webm';
    activeUploadsRef.current = 0;
    nextChunkIndexRef.current = 1;
    if (chunkTimerRef.current) {
      clearTimeout(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
  }, []);

  const resetAssistant = useCallback(
    async (shouldCancelRemote = true) => {
      const activeSessionId = sessionIdRef.current;

      clearLiveMonitoring();
      cleanupMediaResources();

      if (shouldCancelRemote && activeSessionId) {
        try {
          await uploadQueueRef.current.catch(() => undefined);
          await audioService.cancelSession(activeSessionId);
        } catch (error) {
          console.warn('Failed to cancel audio session:', error);
        }
      }

      resetState();
    },
    [cleanupMediaResources, clearLiveMonitoring, resetState],
  );

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) {
      animationFrameRef.current = null;
      return;
    }

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
    setAudioLevel(Math.min(100, (average / 128) * 100));

    if (mediaRecorderRef.current?.state === 'recording') {
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
      return;
    }

    animationFrameRef.current = null;
  }, []);

  const handleCompletedResponse = useCallback((data: FinalResponse) => {
    const normalized = normalizeConversationResponse(data);

    finalChunkAcknowledgedRef.current = true;
    pendingFinalBlobRef.current = undefined;
    pendingFinalChunkIndexRef.current = undefined;
    sessionIdRef.current = null;

    setFinalData(normalized);
    setSessionState((prev) => ({
      ...prev,
      sessionId: null,
      uploadStatus: 'completed',
      finalTranscript: normalized.fullTranscript || normalized.transcription,
      summaryPayload: data,
      errorMessage: null,
    }));

    toast({
      title: 'Audio Processed Successfully',
      description: 'Medical information has been extracted from the recording.',
    });
  }, []);

  const handleUploadError = useCallback(async (rawError: unknown, isFinal: boolean) => {
    const error =
      rawError instanceof Error
        ? rawError
        : new Error('Audio processing failed. Please try again.');
    const message = getUploadErrorMessage(error, isFinal);
    const shouldDropSession =
      error instanceof AudioServiceError &&
      error.status === 404;

    if (!isFinal && error instanceof AudioServiceError && error.status === 500) {
      setSessionState((prev) => ({
        ...prev,
        errorMessage: message,
        uploadStatus: mediaRecorderRef.current?.state === 'recording' ? 'recording' : prev.uploadStatus,
      }));

      toast({
        title: 'Chunk Transcription Warning',
        description: message,
      });

      return;
    }

    setSessionState((prev) => ({
      ...prev,
      sessionId: shouldDropSession ? null : prev.sessionId,
      uploadStatus: 'error',
      errorMessage: message,
    }));

    if (shouldDropSession) {
      sessionIdRef.current = null;
    }

    toast({
      title: isFinal ? 'Finalization Failed' : 'Chunk Upload Failed',
      description: message,
      variant: 'destructive',
    });

    if (!isFinal) {
      hasFatalUploadErrorRef.current = true;

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        clearChunkTimer();
        mediaRecorderRef.current.stop();
        return;
      }

      const failedSessionId = sessionIdRef.current;
      if (failedSessionId) {
        try {
          await audioService.cancelSession(failedSessionId);
        } catch (cancelError) {
          console.warn('Failed to cancel audio session after upload error:', cancelError);
        }
      }

      sessionIdRef.current = null;
      setSessionState((prev) => ({
        ...prev,
        sessionId: null,
      }));
    }
  }, [clearChunkTimer]);

  const performUpload = useCallback(
    async (blob: Blob | undefined, isFinal: boolean, chunkIndex?: number) => {
      const sessionId = sessionIdRef.current;
      if (!sessionId) {
        throw new AudioServiceError('Missing audio session id.');
      }

      activeUploadsRef.current += 1;
      setSessionState((prev) => ({
        ...prev,
        uploadStatus: isFinal ? 'finalizing' : 'uploading',
        errorMessage: isFinal ? null : prev.errorMessage,
      }));

      try {
        const data = await audioService.uploadChunk({
          sessionId,
          blob,
          isFinal,
          chunkIndex,
          existingData: isFinal ? existingData : undefined,
        });

        if (data.status === 'in_progress') {
          setSessionState((prev) => ({
            ...prev,
            partialTranscript: appendTranscript(prev.partialTranscript, data.transcription),
            errorMessage: null,
          }));
          return;
        }

        handleCompletedResponse(data);
      } catch (error) {
        await handleUploadError(error, isFinal);
      } finally {
        activeUploadsRef.current = Math.max(0, activeUploadsRef.current - 1);

        if (activeUploadsRef.current === 0) {
          setSessionState((prev) => {
            if (prev.uploadStatus === 'completed' || prev.uploadStatus === 'error') {
              return prev;
            }

            if (shouldFinalizeRef.current) {
              return {
                ...prev,
                uploadStatus: 'finalizing',
              };
            }

            if (mediaRecorderRef.current?.state === 'recording') {
              return {
                ...prev,
                uploadStatus: 'recording',
              };
            }

            return prev;
          });
        }
      }
    },
    [existingData, handleCompletedResponse, handleUploadError],
  );

  const enqueueUpload = useCallback(
    async (blob: Blob | undefined, isFinal: boolean, chunkIndex?: number) => {
      const nextUpload = uploadQueueRef.current
        .catch(() => undefined)
        .then(() => performUpload(blob, isFinal, chunkIndex));

      uploadQueueRef.current = nextUpload;
      await nextUpload;
    },
    [performUpload],
  );

  const reserveChunkIndex = useCallback(() => {
    const chunkIndex = nextChunkIndexRef.current;
    nextChunkIndexRef.current += 1;
    return chunkIndex;
  }, []);

  const getPersistedRecordingBlob = useCallback((): Blob | null => {
    if (recordedChunksRef.current.length === 0) {
      return null;
    }

    const persistedBlob = new Blob(recordedChunksRef.current, { type: mimeTypeRef.current });
    return persistedBlob.size > 0 ? persistedBlob : null;
  }, []);

  const processSingleUpload = useCallback(async () => {
    const audioBlob = getPersistedRecordingBlob();

    if (!audioBlob) {
      const message = 'No audio recorded. Please try again.';
      setSessionState((prev) => ({
        ...prev,
        uploadStatus: 'error',
        errorMessage: message,
      }));

      toast({
        title: 'Recording Failed',
        description: message,
        variant: 'destructive',
      });

      return;
    }

    pendingFinalBlobRef.current = audioBlob;
    const chunkIndex = reserveChunkIndex();
    pendingFinalChunkIndexRef.current = chunkIndex;
    finalChunkAcknowledgedRef.current = false;

    setSessionState((prev) => ({
      ...prev,
      chunkIndex,
    }));

    await enqueueUpload(audioBlob, true, chunkIndex);
  }, [enqueueUpload, getPersistedRecordingBlob, reserveChunkIndex]);

  const handleDataAvailable = useCallback(
    async (event: BlobEvent) => {
      if (isCancellingRef.current) {
        return;
      }

      if (!isChunkedMode) {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
        return;
      }

      const isFinalChunk = shouldFinalizeRef.current;
      const chunkBlob = new Blob([event.data], { type: mimeTypeRef.current });

      if (chunkBlob.size === 0) {
        if (isFinalChunk) {
          lastChunkWasEmptyRef.current = true;
        }
        return;
      }

      // Preserve every chunk locally so we can recover the full recording if the server session fails.
      recordedChunksRef.current.push(chunkBlob);
      lastChunkWasEmptyRef.current = false;
      const chunkIndex = reserveChunkIndex();

      if (isFinalChunk) {
        pendingFinalBlobRef.current = chunkBlob;
        pendingFinalChunkIndexRef.current = chunkIndex;
        finalChunkAcknowledgedRef.current = false;
      }

      setSessionState((prev) => ({
        ...prev,
        chunkIndex,
      }));

      await enqueueUpload(chunkBlob, isFinalChunk, chunkIndex);
    },
    [enqueueUpload, isChunkedMode, reserveChunkIndex],
  );

  const startChunkRecorder = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) {
      return;
    }

    lastChunkWasEmptyRef.current = true;

    const mediaRecorder = new MediaRecorder(stream, { mimeType: mimeTypeRef.current });
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      void handleDataAvailable(event);
    };

    mediaRecorder.onstop = () => {
      const onStop = handleRecorderStopRef.current;
      if (onStop) {
        void onStop(mediaRecorder);
      }
    };

    mediaRecorder.start();
    clearChunkTimer();
    chunkTimerRef.current = window.setTimeout(() => {
      if (
        mediaRecorderRef.current === mediaRecorder &&
        mediaRecorder.state === 'recording' &&
        !shouldFinalizeRef.current &&
        !isCancellingRef.current
      ) {
        mediaRecorder.stop();
      }
    }, CHUNK_TIMESLICE_MS);

    if (animationFrameRef.current === null) {
      updateAudioLevel();
    }
  }, [clearChunkTimer, handleDataAvailable, updateAudioLevel]);

  const handleRecorderStop = useCallback(async (recorder: MediaRecorder) => {
    clearChunkTimer();

    if (mediaRecorderRef.current === recorder) {
      mediaRecorderRef.current = null;
    }

    if (isChunkedMode && !isCancellingRef.current && !hasFatalUploadErrorRef.current && !shouldFinalizeRef.current) {
      setSessionState((prev) => {
        if (prev.uploadStatus === 'completed' || prev.uploadStatus === 'error') {
          return prev;
        }

        return {
          ...prev,
          uploadStatus: activeUploadsRef.current > 0 ? 'uploading' : 'recording',
        };
      });

      startChunkRecorder();
      return;
    }

    clearLiveMonitoring();
    cleanupMediaResources();

    await uploadQueueRef.current.catch(() => undefined);

    if (isCancellingRef.current) {
      const activeSessionId = sessionIdRef.current;
      if (activeSessionId) {
        try {
          await audioService.cancelSession(activeSessionId);
        } catch (error) {
          console.warn('Failed to cancel session:', error);
        }
      }

      resetState();
      return;
    }

    if (hasFatalUploadErrorRef.current) {
      const failedSessionId = sessionIdRef.current;
      if (failedSessionId) {
        try {
          await audioService.cancelSession(failedSessionId);
        } catch (error) {
          console.warn('Failed to cancel failed session:', error);
        }
      }

      sessionIdRef.current = null;
      setSessionState((prev) => ({
        ...prev,
        sessionId: null,
      }));
      return;
    }

    if (!shouldFinalizeRef.current) {
      resetState();
      return;
    }

    if (isChunkedMode) {
      if (lastChunkWasEmptyRef.current && sessionIdRef.current) {
        await enqueueUpload(undefined, true);
      }
      return;
    }

    await processSingleUpload();
  }, [
    cleanupMediaResources,
    clearChunkTimer,
    clearLiveMonitoring,
    enqueueUpload,
    isChunkedMode,
    processSingleUpload,
    resetState,
    startChunkRecorder,
  ]);

  handleRecorderStopRef.current = handleRecorderStop;

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      const message = 'Audio recording is not supported in this browser.';
      setSessionState((prev) => ({
        ...prev,
        uploadStatus: 'error',
        errorMessage: message,
      }));
      return;
    }

    try {
      await resetAssistant();

      const sessionId = generateSessionId();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 256;

      const mimeType = getSupportedMimeType();
      mimeTypeRef.current = mimeType;

      sessionIdRef.current = sessionId;
      recordedChunksRef.current = [];
      shouldFinalizeRef.current = false;
      isCancellingRef.current = false;
      hasFatalUploadErrorRef.current = false;
      lastChunkWasEmptyRef.current = true;
      pendingFinalBlobRef.current = undefined;
      pendingFinalChunkIndexRef.current = undefined;
      finalChunkAcknowledgedRef.current = false;
      uploadQueueRef.current = Promise.resolve();
      nextChunkIndexRef.current = 1;

      setSessionState({
        sessionId,
        uploadStatus: 'recording',
        partialTranscript: '',
        finalTranscript: '',
        summaryPayload: null,
        errorMessage: null,
        chunkIndex: 0,
      });

      if (isChunkedMode) {
        startChunkRecorder();
      } else {
        const mediaRecorder = new MediaRecorder(stream, { mimeType });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event) => {
          void handleDataAvailable(event);
        };

        mediaRecorder.onstop = () => {
          void handleRecorderStop(mediaRecorder);
        };

        mediaRecorder.start();
      }

      setRecordingDuration(0);
      timerRef.current = window.setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);

      updateAudioLevel();
    } catch (error) {
      console.error('Failed to start recording:', error);
      clearLiveMonitoring();
      cleanupMediaResources();
      sessionIdRef.current = null;

      const message =
        error instanceof Error && error.name === 'NotAllowedError'
          ? 'Microphone access denied. Please allow microphone access to use AI Assistant.'
          : 'Failed to start recording. Please check your microphone.';

      setSessionState((prev) => ({
        ...prev,
        sessionId: null,
        uploadStatus: 'error',
        errorMessage: message,
      }));
    }
  }, [cleanupMediaResources, clearLiveMonitoring, handleDataAvailable, handleRecorderStop, isChunkedMode, resetAssistant, startChunkRecorder, updateAudioLevel]);

  const finishRecording = useCallback(() => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      return;
    }

    shouldFinalizeRef.current = true;
    isCancellingRef.current = false;
    lastChunkWasEmptyRef.current = true;

    clearLiveMonitoring();
    clearChunkTimer();
    setSessionState((prev) => ({
      ...prev,
      uploadStatus: 'finalizing',
      errorMessage: null,
    }));

    mediaRecorderRef.current.stop();
  }, [clearChunkTimer, clearLiveMonitoring]);

  const cancelRecording = useCallback(async () => {
    shouldFinalizeRef.current = false;
    isCancellingRef.current = true;
    clearLiveMonitoring();
    clearChunkTimer();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      return;
    }

    await resetAssistant();
  }, [clearChunkTimer, clearLiveMonitoring, resetAssistant]);

  const retryFinalization = useCallback(async () => {
    let sessionId = sessionIdRef.current;
    let retryBlob = finalChunkAcknowledgedRef.current ? undefined : pendingFinalBlobRef.current;
    let retryChunkIndex = finalChunkAcknowledgedRef.current ? undefined : pendingFinalChunkIndexRef.current;

    if (!sessionId) {
      const persistedBlob = getPersistedRecordingBlob();
      if (!persistedBlob) {
        setSessionState((prev) => ({
          ...prev,
          uploadStatus: 'error',
          errorMessage: 'The audio session is no longer available. Please start again.',
        }));
        return;
      }

      sessionId = generateSessionId();
      sessionIdRef.current = sessionId;
      pendingFinalBlobRef.current = persistedBlob;
      pendingFinalChunkIndexRef.current = 1;
      finalChunkAcknowledgedRef.current = false;
      retryBlob = persistedBlob;
      retryChunkIndex = 1;
      nextChunkIndexRef.current = 2;
    }

    if (!sessionId) {
      setSessionState((prev) => ({
        ...prev,
        uploadStatus: 'error',
        errorMessage: 'The audio session is no longer available. Please start again.',
      }));
      return;
    }

    setSessionState((prev) => ({
      ...prev,
      sessionId,
      chunkIndex: retryChunkIndex ?? prev.chunkIndex,
      uploadStatus: 'finalizing',
      errorMessage: null,
    }));

    await enqueueUpload(retryBlob, true, retryChunkIndex);
  }, [enqueueUpload, getPersistedRecordingBlob]);

  const handleApplyData = useCallback(() => {
    if (!editableData || !onDataExtracted) {
      return;
    }

    const filteredData: SquMedConversationResponse = {
      ...editableData,
      pharmacy: editableData.pharmacy.filter((_, index) => selectedMeds[index]),
      service: editableData.service.filter((_, index) => selectedServices[index]),
    };

    onDataExtracted(filteredData);
    setDialogOpen(false);

    toast({
      title: 'Data Applied',
      description: `${filteredData.pharmacy.length} medications and ${filteredData.service.length} orders applied.`,
    });
  }, [editableData, onDataExtracted, selectedMeds, selectedServices, setDialogOpen]);

  useEffect(() => {
    if (!finalData) {
      return;
    }

    setEditableData(JSON.parse(JSON.stringify(finalData)) as SquMedConversationResponse);

    const initialMeds: Record<number, boolean> = {};
    finalData.pharmacy.forEach((_, index) => {
      initialMeds[index] = true;
    });
    setSelectedMeds(initialMeds);

    const initialServices: Record<number, boolean> = {};
    finalData.service.forEach((_, index) => {
      initialServices[index] = true;
    });
    setSelectedServices(initialServices);

    if (finalData.pharmacy.length > 0 || finalData.service.length > 0) {
      setActiveTab('orders');
    } else {
      setActiveTab('summary');
    }

    setIsTranscriptOpen(false);
  }, [finalData]);

  useEffect(() => {
    return () => {
      void resetAssistant();
    };
  }, [resetAssistant]);

  useEffect(() => {
    if (!isDialogOpen) {
      void resetAssistant();
    }
  }, [isDialogOpen, resetAssistant]);

  const liveTranscript = sessionState.partialTranscript.trim();
  const transcriptText =
    finalData?.fullTranscript ||
    finalData?.transcription ||
    sessionState.finalTranscript ||
    liveTranscript;
  const isReviewMode = Boolean(editableData && sessionState.uploadStatus === 'completed');

  return (
    <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-200 hover:border-purple-300 hover:bg-gradient-to-r hover:from-purple-500/20 hover:to-blue-500/20"
        >
          <Sparkles className="h-4 w-4 text-purple-500" />
          <span>AI Assistant</span>
        </Button>
      </DialogTrigger>

      <DialogContent
        className={`sm:max-w-[900px] w-[95vw] flex flex-col p-0 gap-0 overflow-hidden ${
          isReviewMode ? 'h-[90vh] max-h-[90vh]' : 'h-auto max-h-[90vh]'
        }`}
      >
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg shadow-sm">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span>SquMed AI Assistant</span>
              <span className="text-xs font-normal text-muted-foreground">Voice-to-Data Clinical Engine</span>
            </div>
          </DialogTitle>
          <DialogDescription>
            {isChunkedMode
              ? 'Record your clinical conversation and let the AI prepare a structured clinical summary.'
              : 'Record your clinical conversation. Audio will be uploaded for processing after you stop recording.'}
          </DialogDescription>
        </DialogHeader>

        <div className={`${isReviewMode ? 'flex-1 min-h-0' : 'h-auto max-h-[70vh]'} overflow-hidden relative`}>
          <ScrollArea className="h-full w-full">
            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {(sessionState.uploadStatus !== 'completed' || !editableData) && (
                <div className="flex flex-col items-center justify-start sm:justify-center p-4 sm:p-6 bg-muted/30 rounded-xl border-2 border-dashed border-muted-foreground/20 transition-all duration-300 ease-in-out">
                  {sessionState.uploadStatus === 'idle' && (
                    <div className="text-center space-y-4 sm:space-y-5 max-w-md">
                      <div className="relative inline-flex">
                        <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl" />
                        <div
                          className="p-4 sm:p-5 bg-background rounded-full shadow-lg relative cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => void startRecording()}
                        >
                          <Mic className="h-8 w-8 sm:h-9 sm:w-9 text-primary" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-semibold text-base sm:text-lg">Ready to Record</h3>
                        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                          Tap the microphone to start. AI will prepare a structured visit summary after finalization.
                        </p>
                      </div>

                      <Button
                        onClick={() => void startRecording()}
                        className="rounded-full px-6 gap-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 shadow-lg shadow-purple-500/20"
                      >
                        <Mic className="h-4 w-4" />
                        Start Recording
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Supported: webm, mp4, wav
                      </p>
                    </div>
                  )}

                  {(sessionState.uploadStatus === 'recording' || sessionState.uploadStatus === 'uploading') && (
                    <div className="text-center space-y-4 sm:space-y-6 w-full max-w-2xl">
                      <div className="relative inline-flex mb-2 sm:mb-4">
                        <div className="absolute inset-0 animate-ping">
                          <div className="p-4 sm:p-6 bg-red-500/20 rounded-full" />
                        </div>
                        <div className="p-4 sm:p-6 bg-red-500 rounded-full shadow-lg relative z-10 transition-all duration-300">
                          <Mic className="h-8 w-8 sm:h-10 sm:w-10 text-white animate-pulse" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Badge variant="destructive" className="animate-pulse px-3 py-1 text-sm">
                          REC {formatDuration(recordingDuration)}
                        </Badge>
                        <p className="text-sm text-muted-foreground">
                          {sessionState.uploadStatus === 'uploading'
                            ? 'Listening...'
                            : isChunkedMode
                              ? 'Listening...'
                              : 'Listening...'}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Volume</span>
                          <span>{Math.round(audioLevel)}%</span>
                        </div>
                        <Progress value={audioLevel} className="h-2 w-full transition-all duration-100" />
                      </div>

                      {sessionState.errorMessage && (
                        <p className="text-xs text-amber-600">{sessionState.errorMessage}</p>
                      )}

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <Button variant="outline" onClick={() => void cancelRecording()}>
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={finishRecording}
                          className="gap-2 shadow-lg shadow-red-500/20"
                        >
                          <Square className="h-4 w-4 fill-current" />
                          Stop & Finalize
                        </Button>
                      </div>
                    </div>
                  )}

                  {sessionState.uploadStatus === 'finalizing' && (
                    <div className="text-center space-y-4 sm:space-y-6 w-full max-w-2xl">
                      <div className="p-4 sm:p-6 bg-blue-500/10 rounded-full inline-block">
                        <Loader2 className="h-8 w-8 sm:h-10 sm:w-10 text-blue-500 animate-spin" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-semibold text-lg">Processing Final Summary</h3>
                        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                          Generating the structured clinical summary...
                        </p>
                      </div>
                    </div>
                  )}

                  {sessionState.uploadStatus === 'error' && (
                    <div className="text-center space-y-4 w-full max-w-2xl">
                      <div className="p-4 bg-red-100 rounded-full inline-flex text-red-500">
                        <AlertCircle className="h-8 w-8" />
                      </div>
                      <Alert variant="destructive" className="text-left">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Audio Processing Failed</AlertTitle>
                        <AlertDescription>{sessionState.errorMessage}</AlertDescription>
                      </Alert>

                      <div className="flex gap-3 justify-center">
                        <Button variant="outline" onClick={() => void resetAssistant()}>
                          Record Again
                        </Button>
                        {canRetryFinalization && (
                          <Button
                            onClick={() => void retryFinalization()}
                            className="gap-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 shadow-md px-6"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Retry Finalization
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {editableData && sessionState.uploadStatus === 'completed' && (
                <div className="space-y-6">
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
                    <div className="bg-green-500 rounded-full p-1">
                      <CheckCircle className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="font-medium text-green-700">Analysis Complete</p>
                      <p className="text-sm text-green-600/80">Review the structured summary before applying it to the EMR.</p>
                    </div>
                  </div>

                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 h-auto sm:h-10 gap-1">
                      <TabsTrigger value="summary">Summary & History</TabsTrigger>
                      <TabsTrigger value="orders">Orders & Plan</TabsTrigger>
                      <TabsTrigger value="transcript">Transcript</TabsTrigger>
                    </TabsList>

                    <TabsContent value="summary" className="space-y-4 mt-4">
                      {editableData.summary && (
                        <Card>
                          <CardHeader className="py-3">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                              <ClipboardList className="h-4 w-4 text-primary" />
                              Clinical Summary
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="py-3 text-sm leading-relaxed">
                            {editableData.summary}
                          </CardContent>
                        </Card>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card>
                          <CardHeader className="py-3">
                            <CardTitle className="text-sm font-medium">Chief Complaints</CardTitle>
                          </CardHeader>
                          <CardContent className="py-3">
                            {editableData.chiefComplaint.some((item) => item.complaintName) ? (
                              <div className="flex flex-wrap gap-2">
                                {editableData.chiefComplaint
                                  .filter((item) => item.complaintName)
                                  .map((item, index) => (
                                    <Badge key={index} variant="secondary">
                                      {item.complaintName} {item.duration && `(${item.duration} ${item.durationType})`}
                                    </Badge>
                                  ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">No chief complaints detected.</p>
                            )}
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="py-3">
                            <CardTitle className="text-sm font-medium">Diagnosis</CardTitle>
                          </CardHeader>
                          <CardContent className="py-3">
                            {editableData.diagnosis.some((item) => item.diagnosisName) ? (
                              <div className="flex flex-wrap gap-2">
                                {editableData.diagnosis
                                  .filter((item) => item.diagnosisName)
                                  .map((item, index) => (
                                    <Badge key={index} variant="outline" className="border-primary/30">
                                      {item.diagnosisName} {item.icdCode && `[${item.icdCode}]`}
                                    </Badge>
                                  ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">No diagnosis detected.</p>
                            )}
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="py-3">
                            <CardTitle className="text-sm font-medium">Allergies</CardTitle>
                          </CardHeader>
                          <CardContent className="py-3">
                            {editableData.allergies.some((item) => item.allergyName || item.allergiesName) ? (
                              <div className="flex flex-wrap gap-2">
                                {editableData.allergies
                                  .filter((item) => item.allergyName || item.allergiesName)
                                  .map((item, index) => (
                                    <Badge key={index} variant="destructive" className="bg-red-50 text-red-700 hover:bg-red-50">
                                      {item.allergyName || item.allergiesName}
                                    </Badge>
                                  ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">No allergies detected.</p>
                            )}
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="py-3">
                            <CardTitle className="text-sm font-medium">Patient Instructions</CardTitle>
                          </CardHeader>
                          <CardContent className="py-3">
                            {editableData.instructions.some((item) => item.generalInstructions) ? (
                              <ul className="space-y-2 text-sm list-disc pl-4">
                                {editableData.instructions
                                  .filter((item) => item.generalInstructions)
                                  .map((item, index) => (
                                    <li key={index}>{item.generalInstructions}</li>
                                  ))}
                              </ul>
                            ) : (
                              <p className="text-sm text-muted-foreground">No patient instructions detected.</p>
                            )}
                          </CardContent>
                        </Card>
                      </div>

                      <Card>
                        <CardHeader className="py-3">
                          <CardTitle className="text-sm font-medium">History</CardTitle>
                        </CardHeader>
                        <CardContent className="py-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Patient History</Label>
                            <p className="leading-relaxed">{editableData.patientHistory || 'Not provided.'}</p>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Family History</Label>
                            <p className="leading-relaxed">{editableData.familyHistory || 'Not provided.'}</p>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Surgical History</Label>
                            <p className="leading-relaxed">{editableData.surgicalHistory || 'Not provided.'}</p>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="orders" className="space-y-6 mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Pill className="h-4 w-4 text-purple-600" />
                          <h4 className="font-semibold text-sm">Prescription</h4>
                        </div>

                        {editableData.pharmacy.length === 0 ? (
                          <div className="p-4 border rounded-lg bg-muted/40 text-center text-sm text-muted-foreground">
                            No medications detected.
                          </div>
                        ) : (
                          <>
                            <div className="space-y-3 md:hidden">
                              {editableData.pharmacy.map((med, index) => (
                                <Card key={index}>
                                  <CardContent className="p-4 space-y-3">
                                    <div className="flex items-start gap-3">
                                      <Checkbox
                                        checked={selectedMeds[index]}
                                        onCheckedChange={(checked) => {
                                          setSelectedMeds((prev) => ({
                                            ...prev,
                                            [index]: Boolean(checked),
                                          }));
                                        }}
                                        className="mt-2"
                                      />
                                      <div className="flex-1 space-y-2">
                                        <Label className="text-xs text-muted-foreground">Medicine</Label>
                                        <ServiceSearch
                                          value={med.medicineName}
                                          isPharmacy={true}
                                          onSelect={(item) => {
                                            const nextMeds = [...editableData.pharmacy];
                                            nextMeds[index] = {
                                              ...nextMeds[index],
                                              medicineName: item.serviceName,
                                              ItemId: item.serviceCode,
                                            };
                                            setEditableData({
                                              ...editableData,
                                              pharmacy: nextMeds,
                                            });
                                            setSelectedMeds((prev) => ({
                                              ...prev,
                                              [index]: true,
                                            }));
                                          }}
                                          className="h-9"
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                      <div>
                                        <Label className="text-xs text-muted-foreground">Dose</Label>
                                        <p>{med.dosageAmount || '-'} {med.dosageUnit || ''}</p>
                                      </div>
                                      <div>
                                        <Label className="text-xs text-muted-foreground">Frequency</Label>
                                        <p>{med.frequency || '-'}</p>
                                      </div>
                                      <div>
                                        <Label className="text-xs text-muted-foreground">Duration</Label>
                                        <p>{med.duration || '-'} {med.durationType || ''}</p>
                                      </div>
                                      <div>
                                        <Label className="text-xs text-muted-foreground">Instructions</Label>
                                        <p className="line-clamp-2">{med.instructions || '-'}</p>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>

                            <div className="hidden md:block rounded-lg border overflow-x-auto">
                              <Table className="min-w-[760px]">
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="w-[56px]">Use</TableHead>
                                    <TableHead>Medicine</TableHead>
                                    <TableHead>Dose</TableHead>
                                    <TableHead>Frequency</TableHead>
                                    <TableHead>Duration</TableHead>
                                    <TableHead>Instructions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {editableData.pharmacy.map((med, index) => (
                                    <TableRow key={index}>
                                      <TableCell>
                                        <Checkbox
                                          checked={selectedMeds[index]}
                                          onCheckedChange={(checked) => {
                                            setSelectedMeds((prev) => ({
                                              ...prev,
                                              [index]: Boolean(checked),
                                            }));
                                          }}
                                        />
                                      </TableCell>
                                      <TableCell className="min-w-[220px]">
                                        <ServiceSearch
                                          value={med.medicineName}
                                          isPharmacy={true}
                                          onSelect={(item) => {
                                            const nextMeds = [...editableData.pharmacy];
                                            nextMeds[index] = {
                                              ...nextMeds[index],
                                              medicineName: item.serviceName,
                                              ItemId: item.serviceCode,
                                            };
                                            setEditableData({
                                              ...editableData,
                                              pharmacy: nextMeds,
                                            });
                                            setSelectedMeds((prev) => ({
                                              ...prev,
                                              [index]: true,
                                            }));
                                          }}
                                          className="h-9"
                                        />
                                      </TableCell>
                                      <TableCell>{med.dosageAmount || '-'} {med.dosageUnit || ''}</TableCell>
                                      <TableCell>{med.frequency || '-'}</TableCell>
                                      <TableCell>{med.duration || '-'} {med.durationType || ''}</TableCell>
                                      <TableCell className="max-w-[260px]">{med.instructions || '-'}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <TestTube className="h-4 w-4 text-blue-600" />
                          <h4 className="font-semibold text-sm">Lab Orders & Services</h4>
                        </div>

                        {editableData.service.length === 0 ? (
                          <div className="p-4 border rounded-lg bg-muted/40 text-center text-sm text-muted-foreground">
                            No services or procedures detected.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {editableData.service.map((service, index) => (
                              <Card key={index}>
                                <CardContent className="p-4 flex items-start gap-3">
                                  <Checkbox
                                    checked={selectedServices[index]}
                                    onCheckedChange={(checked) => {
                                      setSelectedServices((prev) => ({
                                        ...prev,
                                        [index]: Boolean(checked),
                                      }));
                                    }}
                                    className="mt-2"
                                  />
                                  <div className="flex-1 space-y-2">
                                    <div className="flex flex-col gap-1">
                                      <Label className="text-xs text-muted-foreground">Service/Test Name</Label>
                                      <ServiceSearch
                                        value={service.testOrServiceName}
                                        isPharmacy={false}
                                        onSelect={(item) => {
                                          const nextServices = [...editableData.service];
                                          nextServices[index] = {
                                            ...nextServices[index],
                                            testOrServiceName: item.serviceName,
                                          };
                                          setEditableData({
                                            ...editableData,
                                            service: nextServices,
                                          });
                                          setSelectedServices((prev) => ({
                                            ...prev,
                                            [index]: true,
                                          }));
                                        }}
                                        className="h-9"
                                      />
                                    </div>
                                    <div className="flex flex-wrap gap-2 text-xs">
                                      {service.dateAndTime && <Badge variant="outline">{service.dateAndTime}</Badge>}
                                      {service.instructions && <Badge variant="secondary">{service.instructions}</Badge>}
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="transcript" className="mt-4">
                      <Collapsible open={isTranscriptOpen} onOpenChange={setIsTranscriptOpen}>
                        <Card>
                          <CardHeader className="py-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <CardTitle className="text-sm font-medium">Full Transcript</CardTitle>
                                <CardDescription>
                                  View the full conversation transcript returned after finalization.
                                </CardDescription>
                              </div>
                              <CollapsibleTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-2">
                                  {isTranscriptOpen ? 'Hide' : 'Show'} Transcript
                                  <ChevronDown className={`h-4 w-4 transition-transform ${isTranscriptOpen ? 'rotate-180' : ''}`} />
                                </Button>
                              </CollapsibleTrigger>
                            </div>
                          </CardHeader>
                          <CollapsibleContent>
                            <CardContent className="pt-0 pb-4">
                              <div className="bg-muted/30 p-4 rounded-lg border text-sm leading-relaxed whitespace-pre-wrap font-mono text-muted-foreground">
                                {transcriptText || 'No transcript available.'}
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="p-4 sm:p-6 pt-2 border-t mt-auto flex-col-reverse sm:flex-row gap-2">
          <Button variant="ghost" onClick={() => setDialogOpen(false)} className="w-full sm:w-auto sm:mr-auto">
            Cancel
          </Button>
          {finalData && sessionState.uploadStatus === 'completed' && (
            <>
              <Button variant="outline" onClick={() => void resetAssistant(false)} className="w-full sm:w-auto">
                Record Again
              </Button>
              <Button onClick={handleApplyData} className="w-full sm:w-auto gap-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 shadow-md">
                <CheckCircle className="h-4 w-4" />
                Apply Selected Data
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
