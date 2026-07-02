import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Mic, Square } from "lucide-react";
import { useJsonModification } from "@/hooks/useJsonModification";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { squmedAIApi } from "@/api/modules/squmedAI";
import { toast } from "@/hooks/use-toast";

interface SectionAIModifierProps {
  sectionName: string;
  data: Record<string, unknown>; // Should be the object wrapping the section array/object
  onUpdate: (newData: Record<string, unknown>) => void;
  className?: string;
  placeholder?: string;
}

/**
 * Check if all values in the data object are empty.
 * Used to decide between Case 1 (fresh creation via base_json) vs Case 2 (modify existing via original_json).
 */
const isDataEmpty = (obj: Record<string, unknown>): boolean => {
  return Object.values(obj).every((val) => {
    if (Array.isArray(val)) return val.length === 0;
    if (typeof val === "string") return val.trim() === "";
    if (val === null || val === undefined) return true;
    if (typeof val === "object") return Object.keys(val as object).length === 0;
    return false;
  });
};

const SECTION_BASE_JSON_TEMPLATES: Record<string, unknown> = {
  summary: "",
  chiefComplaint: [{ complaintName: "", duration: "", durationType: "" }],
  diagnosis: [{ diagnosisName: "", icdCode: "" }],
  allergies: [{ allergyName: "", reaction: "", severity: "" }],
  instructions: [{ generalInstructions: "" }],
  service: [{ testOrServiceName: "", dateAndTime: "", instructions: "" }],
  pharmacy: [
    {
      medicineName: "",
      dosageAmount: "",
      dosageUnit: "",
      frequency: "",
      duration: "",
      durationType: "",
      instructions: "",
      ItemId: "",
    },
  ],
  patientHistory: "",
  familyHistory: "",
  surgicalHistory: "",
  transcription: "",
  vitals: [
    { name: "BP Systolic", value: "", unit: "mmHg" },
    { name: "BP Diastolic", value: "", unit: "mmHg" },
    { name: "Heart Rate", value: "", unit: "bpm" },
    { name: "Temperature", value: "", unit: "°F" },
    { name: "Respiratory Rate", value: "", unit: "bpm" },
    { name: "SpO2", value: "", unit: "%" },
    { name: "Height", value: "", unit: "cm" },
    { name: "Weight", value: "", unit: "kg" },
  ],
};

const getSectionAwareBaseJson = (
  obj: Record<string, unknown>,
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};

  Object.entries(obj).forEach(([key, value]) => {
    const template = SECTION_BASE_JSON_TEMPLATES[key];
    if (template !== undefined) {
      result[key] = template;
      return;
    }

    // Fallback for unexpected keys: preserve type shape as best effort.
    if (Array.isArray(value)) {
      result[key] = [];
      return;
    }
    if (typeof value === "string") {
      result[key] = "";
      return;
    }
    if (value && typeof value === "object") {
      result[key] = {};
      return;
    }
    result[key] = value ?? "";
  });

  return result;
};

export function SectionAIModifier({
  sectionName,
  data,
  onUpdate,
  className,
  placeholder,
}: SectionAIModifierProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const { modifyJson, isModifying } = useJsonModification();

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Determine MIME type
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());

        if (audioBlob.size > 0) {
          await handleProcessAudio(audioBlob);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording:", error);
      toast({
        title: "Recording Failed",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleProcessAudio = async (blob: Blob) => {
    try {
      const base64Audio = await squmedAIApi.blobToBase64(blob);

      // Determine if data is empty to decide the API flow:
      // Case 1: Data is empty → original_json: {}, base_json: section-aware template (provides structure to AI)
      // Case 2: Data has values → original_json: data (normal modify flow)
      const empty = isDataEmpty(data);
      const originalJson = empty ? {} : data;
      const baseJson = empty ? getSectionAwareBaseJson(data) : undefined;

      const result = await modifyJson(originalJson, base64Audio, baseJson);

      if (result) {
        onUpdate(result.modified);
        setIsOpen(false);
      }
    } catch (error) {
      // Error handling is done in useJsonModification hook
      console.error(error);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        if (!isModifying && !isRecording) setIsOpen(open);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-50 transition-colors ${className}`}
          title={`AI Modification for ${sectionName}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Sparkles className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-3"
        align="end"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              {isRecording ? "Listening..." : "Voice Instruction"}
            </span>
            {isRecording && (
              <span className="flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            )}
          </div>

          <Button
            variant={isRecording ? "destructive" : "outline"}
            className={`w-full justify-center gap-2 ${isRecording ? "animate-pulse" : ""}`}
            onClick={toggleRecording}
            disabled={isModifying}
          >
            {isModifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : isRecording ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Stop & Process</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                <span>Start Recording</span>
              </>
            )}
          </Button>

          <p className="text-[10px] text-muted-foreground text-center px-1">
            {placeholder || `Speak instructions to modify ${sectionName} data.`}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
