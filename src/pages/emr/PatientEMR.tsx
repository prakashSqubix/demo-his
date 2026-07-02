import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ArrowLeft,
  User,
  Activity,
  Pill,
  FlaskConical,
  FileText,
  AlertTriangle,
  Heart,
  Stethoscope,
  ClipboardList,
  MessageSquare,
  Save,
  Printer,
  Clock,
  Edit2,
  X,
  Loader2,
  Unlock,
  FileCheck,
  CalendarDays,
  History as HistoryIcon,
  X as XIcon,
  PenTool,
  ImagePlus,
  Sparkles,
  PlusCircle,
  Copy,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';

import { VitalsCard } from '@/components/emr/VitalsCard';
import { VitalsHistoryCard } from '@/components/emr/VitalsHistoryCard';
import { toast as sonnerToast } from 'sonner';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { EMRData, ChiefComplaint, Diagnosis, Medication, Service, Instruction, EmrSection, LabRecord, LabReportInsightResult } from '@/types/emr';
import type { PrescriptionGenerateRequest } from '@/types/reportBuilder';
import { AppLayout } from '@/components/layout/AppLayout';
import { patientApi } from '@/api/modules/patient';
import { reportBuilderApi } from '@/api/modules/reportBuilder';
import { RoleType } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SquMedConversationResponse } from '@/api/modules/squmedAI';
import { usePatientDemographics } from '@/hooks/usePatientDemographics';
import { usePermissions } from '@/hooks/usePermissions';
import { dosageRecommendationApi, DosageSuggestion, DosagePatientDetails } from '@/api/modules/dosageRecommendation';
import { druviApi, DruVIStatus, DruVICheckResponse } from '@/api/modules/druvi';
import { AIDosageSuggestions } from '@/components/emr/AIDosageSuggestions';

import { MedicineSearch } from '@/components/emr/MedicineSearch';
import { FrequencySelect } from '@/components/emr/FrequencySelect';
import { DurationInput } from '@/components/emr/DurationInput';
import { ServiceSearch } from '@/components/emr/ServiceSearch';
import { SectionAIModifier } from '@/components/emr/SectionAIModifier';
import { VisitHistory } from '@/components/patient-registration/VisitHistory';
import { apiClient } from '@/api/client';
import { incrementMedPrescriptionCount } from '@/lib/db';

const AIAssistant = lazy(() => import('@/components/ai/AIAssistant').then((module) => ({ default: module.AIAssistant })));
const MedicalIllustrationsTab = lazy(() => import('@/components/emr/MedicalIllustrationsTab').then((module) => ({ default: module.MedicalIllustrationsTab })));
const LabDocumentsTab = lazy(() => import('@/components/emr/LabDocumentsTab').then((module) => ({ default: module.LabDocumentsTab })));
const DruVIInteractionViewer = lazy(() => import('@/components/emr/DruVIInteractionViewer').then((module) => ({ default: module.DruVIInteractionViewer })));
const PrescriptionPreview = lazy(() => import('@/components/emr/PrescriptionPreview'));


// Initial Empty EMR State
const initialEMRData: EMRData = {
  chiefComplaint: [],
  diagnosis: [],
  vitals: [],
  allergies: [],
  patientHistory: '',
  familyHistory: '',
  surgicalHistory: '',
  pharmacy: [],
  service: [],
  instructions: [],
  status: 'Stable',

  summary: '',
  transcription: '',
  illustrations: [],
  labRecords: [],
  labReportAiInsights: [],
};


// Mock EMR data fallback
const mockEMRFallback: EMRData = {
  chiefComplaint: [
    {
      complaintName: 'hair loss',
      duration: 2,
      durationType: 'months',
    },
    {
      complaintName: 'tiredness',
      duration: '',
      durationType: '',
    },
  ],
  diagnosis: [
    {
      diagnosisName: 'hypothyroidism',
      icdCode: 'E03.9',
    },
    {
      diagnosisName: "Hashimoto's thyroiditis",
      icdCode: 'E03.1',
    },
  ],
  vitals: [],
  allergies: [],
  patientHistory:
    "The patient has a history of Hashimoto's thyroiditis.",
  familyHistory: '',
  surgicalHistory: '',
  pharmacy: [
    {
      medicineName: 'Levothyroxine',
      dosageAmount: 50,
      dosageUnit: 'MCG',
      frequency: 'every day',
      duration: '',
      durationType: '',
      instructions: 'take on an empty stomach, 30 minutes before breakfast',
    },
  ],
  service: [
    {
      testOrServiceName: 'RURA lab',
      dateAndTime: '',
      instructions: '',
    },
    {
      testOrServiceName: 'TSH level',
      dateAndTime: 'in the last six weeks',
      instructions: 'schedule a call on 5 August 2025',
    },
  ],
  instructions: [
    {
      generalInstructions:
        'schedule a call on 5 August 2025 if you feel any unusual anxiety or anxiety in your heart',
    },
  ],

  status: 'Stable',
  summary:
    'The patient is experiencing hair loss and tiredness.',
  transcription:
    "Patient reports hair loss and tiredness...",
  illustrations: [],
};


// Mock patient info
const mockPatientInfo = {
  id: '1',
  name: 'Jessica Williams',
  mrn: 'MRN-2024-001',
  age: 34,
  gender: 'Female',
  dob: '1990-05-15',
  phone: '+1 (555) 123-4567',
  visitDate: format(new Date(), 'yyyy-MM-dd'),
  visitTime: '09:30 AM',
  doctor: 'Dr. Chen',
  department: 'Endocrinology',
};

// Valid enum values for API validation
const validDosageUnits = ['mg', 'mcg', 'g', 'ml', 'IU', 'tablet', 'capsule'];

// Helper to normalize dosage unit to valid enum
const normalizeDosageUnit = (val: string | undefined): string => {
  if (!val) return '';
  const normalized = val.toLowerCase().trim();
  // Handle common variations
  if (normalized === 'mg' || normalized === 'milligram' || normalized === 'milligrams') return 'mg';
  if (normalized === 'mcg' || normalized === 'microgram' || normalized === 'micrograms') return 'mcg';
  if (normalized === 'g' || normalized === 'gram' || normalized === 'grams') return 'g';
  if (normalized === 'ml' || normalized === 'milliliter' || normalized === 'milliliters') return 'ml';
  if (normalized === 'iu') return 'IU';
  if (normalized === 'tablet' || normalized === 'tablets' || normalized === 'tab') return 'tablet';
  if (normalized === 'capsule' || normalized === 'capsules' || normalized === 'cap') return 'capsule';
  return validDosageUnits.includes(normalized) ? normalized : '';
};

const normalizeMedicineNameForMatch = (value: string | undefined): string => {
  if (!value) return '';

  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
};

const findMedicineIndex = (pharmacy: Medication[], medicineName: string): number => {
  const exactName = medicineName.trim().toLowerCase();
  const exactIndex = pharmacy.findIndex(
    med => med.medicineName?.trim().toLowerCase() === exactName
  );

  if (exactIndex !== -1) {
    return exactIndex;
  }

  const normalizedTarget = normalizeMedicineNameForMatch(medicineName);
  if (!normalizedTarget) {
    return -1;
  }

  return pharmacy.findIndex((med) => {
    const normalizedCurrent = normalizeMedicineNameForMatch(med.medicineName);

    return normalizedCurrent === normalizedTarget ||
      normalizedCurrent.includes(normalizedTarget) ||
      normalizedTarget.includes(normalizedCurrent);
  });
};

export default function PatientEMR() {
  const { visitId } = useParams(); // visitId from URL param - this is registrationId
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasAnyRole } = useAuth();
  const { t } = useTranslation();
  const { canReadSection, canWriteSection, canReadSubModule } = usePermissions();
  const [isPrescriptionOpen,setIsPrescriptionOpen] = useState(false);
  const [prescriptionProperties, setPrescriptionProperties] = useState({
    emrData: null,
    layout: null,
    patientDemographic: null,
    employeeDetails: null,
    facilityDetails: null,
    tenantDetails: null,
  });
  useEffect(() => {
    // Block ADMIN from viewing EMR
    if (hasAnyRole(['ADMIN'])) {
      navigate('/appointments'); // Or go back/home
      toast({
        title: "Access Denied",
        description: "Admins are not allowed to view Patient EMR.",
        variant: "destructive",
      });
      return;
    }

    if (!canReadSubModule('EMR', 'EMR_FORM')) {
      navigate('/emr');
      toast({
        title: t('emr.messages.accessDenied'),
        description: t('emr.messages.noPermission'),
        variant: "destructive",
      });
    }
  }, [canReadSubModule, navigate, hasAnyRole]);

  // Define Section Permissions
  // Map UI categories to RBAC sections for consistent permission checking
  const UICategoryToSection: Record<string, EmrSection> = {
    vitals: EmrSection.VITALS,
    chiefComplaint: EmrSection.CHIEF_COMPLAINT,
    diagnosis: EmrSection.DIAGNOSIS,
    history: EmrSection.HISTORY, // Covers allergies, patient history, family history, surgical history, visit summary
    prescriptions: EmrSection.PRESCRIPTIONS, // Covers pharmacy
    services: EmrSection.SERVICES,
    instructions: EmrSection.INSTRUCTIONS,

    transcript: EmrSection.TRANSCRIPT,
    illustrations: EmrSection.ILLUSTRATIONS,
  };


  /**
   * Helper to get permissions for a UID section
   * Uses the centralized mapping to resolve the correct RBAC section
   */
  const getSectionPerms = (uiCategory: keyof typeof UICategoryToSection) => {
    const section = UICategoryToSection[uiCategory];
    return {
      read: canReadSection('EMR', 'EMR_FORM', section),
      write: canWriteSection('EMR', 'EMR_FORM', section)
    };
  };

  // Define Section Permissions using the mapping
  const perms = {
    vitals: getSectionPerms('vitals'),
    chiefComplaint: getSectionPerms('chiefComplaint'),
    diagnosis: getSectionPerms('diagnosis'),
    history: getSectionPerms('history'),
    prescriptions: getSectionPerms('prescriptions'),
    services: getSectionPerms('services'),
    instructions: getSectionPerms('instructions'),

    transcript: getSectionPerms('transcript'),
    illustrations: getSectionPerms('illustrations'),
  };

  // Determine Tab Visibility based on contained sections
  const showOverview = false; // Hidden per user request

  const showPrescriptions = perms.prescriptions.read;
  const showHistory = false; // Hidden per user request
  const showTranscript = false; // Hidden per user request
  const showIllustrations = false; // Hidden per user request
  const showLab = canReadSubModule('EMR', 'EMR_FORM');
  const canSignEmr = user?.selectedRoleType === RoleType.DOCTOR;

  // Set default active tab to prescriptions since overview is hidden
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [isEditing, setIsEditing] = useState(false);

  // Fetch patient demographics using the centralized hook
  // visitId from params is currently acting as registrationId based on legacy routing
  const { patient: apiPatient, loading: patientLoading } = usePatientDemographics(visitId);

  // Get visit data from navigation state if available
  const visitFromState = (location.state as { visit?: any })?.visit;

  // Data States
  const [visitInfo, setVisitInfo] = useState<any>(visitFromState || null);
  const [emrData, setEmrData] = useState<EMRData>(initialEMRData);
  const [visitStatus, setVisitStatus] = useState<'DRAFT' | 'SIGNED'>('DRAFT');
  const [isLoading, setIsLoading] = useState(false);

  // History State
  const [historyVisits, setHistoryVisits] = useState<any[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedHistoryVisit, setSelectedHistoryVisit] = useState<any>(null);
  const [historySection, setHistorySection] = useState<string | null>(null); // null = all, or section name
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);

  // AI Dosage Suggestions State
  // CRITICAL: Keep this SEPARATE from prescription data
  // This is the "AI suggestion data" - distinct from "original prescription data" and "doctor-edited final data"
  const [aiDosageSuggestions, setAiDosageSuggestions] = useState<DosageSuggestion[]>([]);
  const [isFetchingDosageSuggestions, setIsFetchingDosageSuggestions] = useState(false);
  const [hasShownDosageToast, setHasShownDosageToast] = useState(false); // Prevent duplicate toasts

  // DruVI State
  const [isCheckingDruVI, setIsCheckingDruVI] = useState(false);
  const [druviData, setDruviData] = useState<DruVICheckResponse | null>(null);
  const [isDruviViewerOpen, setIsDruviViewerOpen] = useState(false);
  const [isGeneratingPrescription, setIsGeneratingPrescription] = useState(false);
  // Index of the medication row that should auto-focus its medicine search (-1 = none)
  // Index of the medication row that should auto-focus its medicine search (-1 = none)
  const [autoFocusMedIdx, setAutoFocusMedIdx] = useState<number>(-1);
  // Index of the medication row that should auto-focus its frequency select (-1 = none)
  const [autoFocusFreqIdx, setAutoFocusFreqIdx] = useState<number>(-1);
  // Index of the medication row that should auto-focus its duration input (-1 = none)
  const [autoFocusDurIdx, setAutoFocusDurIdx] = useState<number>(-1);
  const [isImportingMeds, setIsImportingMeds] = useState(false);

  /**
   * Handle DruVI Check
   */
  const handleDruVICheck = async () => {
    const pharmacy = emrData.pharmacy;
    const drugs = pharmacy.filter(p => p.medicineName?.trim()).map(p => p.medicineName.trim());

    if (drugs.length === 0) {
      sonnerToast.error(t('emr.druvi.error.medicationRequired'));
      return;
    }

    setIsCheckingDruVI(true);
    try {
      // Optional: Get food from diet instructions if available (not strictly required by requirements but good to have)
      // For now we just check drugs as per requirements

      const response = await druviApi.checkInteractions({ drugs });
      setDruviData(response); // Store response for viewer

      if (response.success) {
        const newStatus = druviApi.createStatus(response, pharmacy);

        setEmrData(prev => ({
          ...prev,
          druviStatus: newStatus
        }));

        if (newStatus.isCertified) {
          sonnerToast.success(
            t('emr.messages.druviCertified'),
            {
              description: t('emr.druvi.success.noInteractions'),
              action: {
                label: t('emr.druvi.actions.viewReport'),
                onClick: () => setIsDruviViewerOpen(true)
              }
            }
          );
        } else {
          sonnerToast.warning(
            t('emr.messages.druviAlert', { count: newStatus.interactionCount }),
            {
              description: t('emr.druvi.alert.severity', { severity: newStatus.highestSeverity }),
              duration: 5000,
              action: {
                label: t('emr.druvi.actions.viewReport'),
                onClick: () => setIsDruviViewerOpen(true)
              }
            }
          );
        }
      } else {
        sonnerToast.error(response.message || t('emr.druvi.error.failed'));
      }
    } catch (error) {
      console.error("DruVI Check error:", error);
      sonnerToast.error(t('emr.druvi.error.requestFailed'));
    } finally {
      setIsCheckingDruVI(false);
    }
  };

  /**
   * Invalidate DruVI status if medications change
   */
  useEffect(() => {
    if (emrData.druviStatus?.isChecked) {
      // Check if current medications match the hash from the last check
      const currentMedications = emrData.pharmacy.filter(p => p.medicineName?.trim());
      const hasChanged = druviApi.haveMedicationsChanged(
        currentMedications,
        emrData.druviStatus.medicationsHash
      );

      if (hasChanged) {
        // Invalidate status silently
        setEmrData(prev => ({
          ...prev,
          druviStatus: undefined // Remove status entirely to force re-check
        }));

        // Optional: Notify user
        // sonnerToast.info("Medications changed - Plan DruVI Re-check");
      }
    }
  }, [emrData.pharmacy]);

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  // Download prescription handler
  const handleDownloadPrescription = async () => {
    if (!visitInfo || !apiPatient) {
      sonnerToast.error(t('emr.extraActions.missingData'));
      return;
    }

    const visitRecordId = String(visitFromState?.visitId || visitInfo?.visitId || '');
    const regId = String(
      apiPatient?.registrationId ||
      visitInfo?.registrationId ||
      visitFromState?.registrationId ||
      visitId ||
      ''
    );

    if (!visitRecordId || !regId) {
      sonnerToast.error('Missing visit or registration id for prescription generation');
      return;
    }

    setIsGeneratingPrescription(true);
    try {
      const patientData = getPrescriptionPatientData();
      const filename = `Prescription-${patientData.name.replace(/\s+/g, '-')}-${format(new Date(), 'yyyyMMdd')}.pdf`;
      const payload: PrescriptionGenerateRequest = {
        visitId: visitRecordId,
        regId,
      };

      const pdfBlob = await reportBuilderApi.generatePrescriptionPdf(payload);
      if (!pdfBlob || pdfBlob.size === 0) {
        throw new Error('Empty PDF response received from prescription service');
      }
      downloadBlob(pdfBlob, filename);
      sonnerToast.success(t('emr.extraActions.downloaded'));
    } catch (error) {
      console.error('Error downloading prescription:', error);
      sonnerToast.error(t('emr.extraActions.downloadFailed'));
    } finally {
      setIsGeneratingPrescription(false);
    }
  };

  /**
   * Handle AI-extracted data
   * Maps SquMed AI response to EMRData format and updates the form
   */
  const handleAIDataExtracted = useCallback((data: SquMedConversationResponse) => {
    setEmrData(prev => {
      const newData: EMRData = {
        ...prev,
        transcription: data.fullTranscript || data.transcription || prev.transcription,
        summary: data.summary || prev.summary,
        patientHistory: data.medical_history || data.patientHistory || prev.patientHistory,
        familyHistory: data.familyHistory || prev.familyHistory,
        surgicalHistory: data.surgicalHistory || prev.surgicalHistory,
        // Map chief complaints
        chiefComplaint: data.chiefComplaint
          .filter(cc => cc.complaintName)
          .map(cc => ({
            complaintName: cc.complaintName,
            duration: cc.duration,
            durationType: cc.durationType,
          })),
        // Map diagnosis
        diagnosis: data.diagnosis
          .filter(d => d.diagnosisName)
          .map(d => ({
            diagnosisName: d.diagnosisName,
            icdCode: d.icdCode,
          })),
        // Map vitals if available from AI (assuming AI response supports it or leaves it empty)
        vitals: prev.vitals,
        // Map allergies
        allergies: data.allergies
          .filter(a => a.allergyName || a.allergiesName)
          .map(a => ({
            allergyName: a.allergyName || a.allergiesName,
            severity: 'moderate' as const,
            reaction: a.icdCode,
          })),
        // Map pharmacy/medications
        pharmacy: data.pharmacy
          .filter(p => p.medicineName)
          .map(p => ({
            medicineName: p.medicineName,
            dosageAmount: p.dosageAmount,
            dosageUnit: normalizeDosageUnit(p.dosageUnit),
            frequency: p.frequency,
            duration: String(p.duration || ''),
            durationType: p.durationType,
            instructions: p.instructions,
          })),
        // Map services
        service: data.service
          .filter(s => s.testOrServiceName)
          .map(s => ({
            testOrServiceName: s.testOrServiceName,
            dateAndTime: s.dateAndTime,
            instructions: s.instructions,
          })),
        // Map instructions
        instructions: data.instructions
          .filter(i => i.generalInstructions)
          .map(i => ({
            generalInstructions: i.generalInstructions,
          })),
      };
      return newData;
    });

    // Auto-enable edit mode when data is applied
    setIsEditing(true);

    toast({
      title: t('emr.messages.aiApplied'),
      description: t('emr.messages.aiAppliedDesc'),
    });

    // **TRIGGER DOSAGE RECOMMENDATION API**
    // This happens after the final audio summary response is received.
    // Call this as an extension, not a rewrite
    fetchDosageRecommendations(data);
  }, []);

  /**
   * Fetch AI Dosage Recommendations
   * 
   * Trigger ONLY IF ALL CONDITIONS MATCH:
   * 1. The final audio summary response has successfully returned
   * 2. response.pharmacy exists
   * 3. At least one medicine has missing dosage fields
   * 
   * If dosage is already present → skip that medicine entirely
   * No partial overrides. No "AI knows better" logic.
   */
  const fetchDosageRecommendations = useCallback(async (conversationData: SquMedConversationResponse) => {
    try {
      // CONDITION 1: the final audio summary response has successfully returned (implied by this function being called)

      // CONDITION 2: response.pharmacy exists
      if (!conversationData.pharmacy || conversationData.pharmacy.length === 0) {
        console.log('[Dosage AI] No pharmacy data in conversation response - skipping');
        return;
      }

      // CONDITION 3: At least one medicine has missing dosage fields
      const medicinesNeedingDosage = dosageRecommendationApi.filterMedicinesNeedingDosage(
        conversationData.pharmacy
      );

      if (medicinesNeedingDosage.length === 0) {
        console.log('[Dosage AI] All medicines have complete dosage - skipping');
        return;
      }

      console.log(`[Dosage AI] Found ${medicinesNeedingDosage.length} medicines needing dosage recommendations`);

      // Build patient details - pass as-is from EMR state
      // NO MASSAGING. Use exactly as specified.
      const patientDetails: DosagePatientDetails = {
        age: apiPatient?.age || visitInfo?.age || 0,
        weight: undefined, // Add if available in your system
        gender: apiPatient?.gender || visitInfo?.gender,
        medicalHistory: conversationData.patientHistory ? [conversationData.patientHistory] : [],
        allergies: conversationData.allergies.map(a => a.allergyName || a.allergiesName).filter(Boolean),
        currentMedications: conversationData.pharmacy.map(p => p.medicineName).filter(Boolean),
        vitals: (conversationData.vitals || []).map((v: any) => ({
          name: v.name || '',
          value: v.value || '',
          unit: v.unit || ''
        })),
      };

      setIsFetchingDosageSuggestions(true);
      setHasShownDosageToast(false);

      // **SINGLE API CALL** per prescription flow
      const suggestions = await dosageRecommendationApi.recommendDosage({
        patient: patientDetails,
        pharmacy: medicinesNeedingDosage, // Pass exactly as received, no renaming
      });

      // Response handling
      if (suggestions && suggestions.length > 0) {
        // SUCCESS (200) - Store suggestions in SEPARATE state
        setAiDosageSuggestions(suggestions);
        console.log(`[Dosage AI] Received ${suggestions.length} dosage suggestions`);

        sonnerToast.success(
          t('emr.ai.dosage.available', { count: suggestions.length }),
          { description: t('emr.ai.dosage.acceptedDesc') }
        );
      } else {
        // EMPTY ARRAY - Do nothing, no banners, no placeholders
        console.log('[Dosage AI] API returned empty suggestions');
        setAiDosageSuggestions([]);
      }

    } catch (error) {
      // ERRORS (400 / 422 / 500) - Fail silently but safely
      console.warn('[Dosage AI] Failed to fetch dosage recommendations:', error);

      // Show a non-blocking toast
      if (!hasShownDosageToast) {
        sonnerToast.info(t('emr.ai.dosage.unavailable'), {
          description: t('emr.ai.dosage.continueNormal'),
        });
        setHasShownDosageToast(true);
      }

      // Clear any partial suggestions
      setAiDosageSuggestions([]);
    } finally {
      setIsFetchingDosageSuggestions(false);
    }
  }, [apiPatient, visitInfo, hasShownDosageToast]);

  /**
   * Manual Dosage Check
   * Triggered by user button click. 
   * checks ALL valid medicines regardless of current dosage status.
   */
  const checkDosageManually = useCallback(async () => {
    const pharmacySource = emrData.pharmacy;

    if (!pharmacySource || pharmacySource.length === 0) {
      sonnerToast.info(t('emr.ai.dosage.noMeds'));
      return;
    }

    // "Regardless" rule: Check all medicines that have a name
    const medicinesToCheck = pharmacySource.filter(m => m.medicineName?.trim());

    if (medicinesToCheck.length === 0) {
      sonnerToast.info(t('emr.ai.dosage.noValidMeds'));
      return;
    }

    // Build patient details from current state
    const patientDetails: DosagePatientDetails = {
      age: apiPatient?.age || visitInfo?.age || 0,
      weight: undefined,
      gender: apiPatient?.gender || visitInfo?.gender,
      medicalHistory: emrData.patientHistory ? [emrData.patientHistory] : [],
      allergies: emrData.allergies.map(a => a.allergyName).filter(Boolean),
      currentMedications: pharmacySource.map((m: any) => m.medicineName).filter(Boolean),
      vitals: (emrData.vitals || []).map(v => ({
        name: v.name,
        value: v.value,
        unit: v.unit
      })),
    };

    setIsFetchingDosageSuggestions(true);
    setAiDosageSuggestions([]); // Clear previous to force fresh render
    sonnerToast.loading(t('emr.ai.dosage.fetching'));
    setHasShownDosageToast(false); // Reset toast prevention for manual action

    try {
      const suggestions = await dosageRecommendationApi.recommendDosage({
        patient: patientDetails,
        pharmacy: medicinesToCheck as any, // Cast to match expected input (compatible fields)
      });

      sonnerToast.dismiss();

      if (suggestions && suggestions.length > 0) {
        setAiDosageSuggestions(suggestions);
        sonnerToast.success(
          t('emr.ai.dosage.available', { count: suggestions.length }),
          { description: t('emr.ai.dosage.acceptedDesc') }
        );
      } else {
        sonnerToast.info(t('emr.ai.dosage.noRecommendations'));
        setAiDosageSuggestions([]);
      }
    } catch (error) {
      console.warn('[Dosage AI] Manual check failed:', error);
      sonnerToast.dismiss();
      sonnerToast.error("Failed to fetch dosage recommendations");
      setAiDosageSuggestions([]);
    } finally {
      setIsFetchingDosageSuggestions(false);
    }
  }, [emrData, apiPatient, visitInfo]);



  /**
   * Fetch EMR data when we have visit information
   */
  useEffect(() => {
    const fetchEMRData = async () => {
      // We need registrationId (from URL param or visit), visitId (from visit state), and facilityId
      const registrationId = visitId || visitFromState?.registrationId;
      const visitRecordId = visitFromState?.visitId; // Use visitId field from visit-list
      const facilityId = user?.selectedFacilityId;

      if (!registrationId || !facilityId) {
        // If we don't have visit data from state and only have registrationId,
        // we can still show the page but won't have EMR data
        return;
      }

      // If we have visit data from state, set it
      if (visitFromState && !visitInfo) {
        setVisitInfo(visitFromState);
      }

      // Only fetch EMR data if we have the visitId (from visit state)
      if (!visitRecordId) {
        // No visit ID means we can't fetch EMR data yet
        // Open in edit mode for new visits
        setIsEditing(true);
        return;
      }

      try {
        setIsLoading(true);
        const response = await patientApi.getEmrData({
          registrationId: String(registrationId),
          visitId: visitRecordId, // Use visitId from visit-list
          facilityId: Number(facilityId),
        });

        if (response) {
          // Check if there's no existing EMR data - response contains "No visit found" message
          if (response.data?.message === 'No visit found' || response.message === 'No visit found') {
            // No existing EMR data, open in edit mode for new entry
            setIsEditing(true);
            setVisitStatus('DRAFT');
            return;
          }

          // Try to get visitStatus from response
          // The API response structure is: { data: { visitStatus: "SIGNED", emrData: {...} } }
          const status = response.data?.data?.visitStatus || response.data?.visitStatus || response.visitStatus || 'DRAFT';
          setVisitStatus(status);

          // Map API response to EMRData format
          // The actual EMR data is in response.data.data.emrData or response.data.emrData
          const apiData = response.data?.data?.emrData || response.data?.emrData || response;

          // Check if we actually have EMR fields (not just a wrapper response)
          if (apiData.chiefComplaint || apiData.diagnosis || apiData.pharmacy || apiData.summary || apiData.vitals) {
            setEmrData({
              chiefComplaint: apiData.chiefComplaint || [],
              diagnosis: apiData.diagnosis || [],
              vitals: apiData.vitals || [],
              allergies: (apiData.allergies || []).map((a: any) => ({
                allergyName: a.allergenName || a.allergiesName || a.allergyName || '',
                severity: a.severity || 'moderate',
                reaction: a.reaction || a.icdCode || '',
              })),
              patientHistory: apiData.patientHistory || '',
              familyHistory: apiData.familyHistory || '',
              surgicalHistory: apiData.surgicalHistory || '',
              pharmacy: (apiData.pharmacy || []).map((p: any) => ({
                ...p,
                dosageUnit: normalizeDosageUnit(p.dosageUnit) || p.dosageUnit,
              })),
              service: apiData.service || [],
              instructions: apiData.instructions || [],
              status: apiData.patientCondition?.[0]?.condition || 'Stable',
              summary: apiData.summary || '',
              transcription: apiData.transcription || '',
              druviStatus: apiData.druviStatus, // Restore persisted DruVI status
              illustrations: apiData.illustrations || [],
              labRecords: apiData.labRecords || [],
              labReportAiInsights: apiData.labReportAiInsights || [],
            });
          } else {
            // No meaningful EMR data, open in edit mode
            setIsEditing(true);
          }

          // Update visitInfo with complete visit data from response
          if (response.data?.data) {
            setVisitInfo((prev: any) => ({
              ...prev,
              ...response.data.data,
              visitId: response.data.data.encounterId || prev?.visitId,
              visitDate: response.data.data.visitDate || prev?.visitDate,
              visitStatus: status,
            }));
          }
        }
      } catch (error) {
        console.error("Failed to fetch EMR data", error);
        // EMR data might not exist yet for this visit, which is okay
        // Open in edit mode for new entry
        setIsEditing(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEMRData();
  }, [visitId, visitFromState, user?.selectedFacilityId]);
  // Saving state
  const [isSaving, setIsSaving] = useState(false);

  const buildEmrSaveData = useCallback((source: EMRData) => {
    const validDurationTypes = ['days', 'weeks', 'months', 'years'];

    const parseDuration = (val: string | number | undefined): number | null => {
      if (val === undefined || val === null || val === '') return null;
      const num = typeof val === 'number' ? val : parseFloat(String(val));
      return !isNaN(num) && num >= 0 ? num : null;
    };

    const normalizeDurationType = (val: string | undefined): string | null => {
      if (!val) return null;
      const normalized = val.toLowerCase().trim();
      if (normalized === 'day' || normalized === 'days') return 'days';
      if (normalized === 'week' || normalized === 'weeks') return 'weeks';
      if (normalized === 'month' || normalized === 'months') return 'months';
      if (normalized === 'year' || normalized === 'years') return 'years';
      return validDurationTypes.includes(normalized) ? normalized : null;
    };

    return {
      allergies: source.allergies
        .filter(a => a.allergyName?.trim())
        .map(a => ({
          allergenName: a.allergyName.trim(),
          severity: a.severity || 'moderate',
          reaction: a.reaction?.trim() || t('emr.labels.unknownReaction'),
          ...(a.updatedBy && { updatedBy: a.updatedBy }),
          ...(a.updatedAt && { updatedAt: a.updatedAt }),
        })),
      chiefComplaint: source.chiefComplaint
        .filter(cc => cc.complaintName?.trim())
        .map(cc => {
          const duration = parseDuration(cc.duration);
          const durationType = normalizeDurationType(cc.durationType);

          return {
            complaintName: cc.complaintName.trim(),
            duration: duration !== null ? duration : 0,
            durationType: durationType || 'days',
            ...(cc.updatedBy && { updatedBy: cc.updatedBy }),
            ...(cc.updatedAt && { updatedAt: cc.updatedAt }),
          };
        }),
      diagnosis: source.diagnosis
        .filter(d => d.diagnosisName?.trim())
        .map(d => ({
          diagnosisName: d.diagnosisName.trim(),
          icdCode: d.icdCode || '',
          ...(d.updatedBy && { updatedBy: d.updatedBy }),
          ...(d.updatedAt && { updatedAt: d.updatedAt }),
        })),
      vitals: source.vitals
        ?.filter(v => v.name?.trim())
        .map(v => ({
          name: v.name.trim(),
          value: v.value,
          unit: v.unit || '',
          timestamp: v.timestamp || new Date().toISOString(),
          ...(v.updatedBy && { updatedBy: v.updatedBy }),
          ...(v.updatedAt && { updatedAt: v.updatedAt }),
        })) || [],
      familyHistory: source.familyHistory || '',
      instructions: source.instructions
        .filter(i => i.generalInstructions?.trim())
        .map(i => ({
          generalInstructions: i.generalInstructions.trim(),
          ...(i.updatedBy && { updatedBy: i.updatedBy }),
          ...(i.updatedAt && { updatedAt: i.updatedAt }),
        })),
      patientHistory: source.patientHistory || '',
      pharmacy: source.pharmacy
        .filter(p => p.medicineName?.trim())
        .map(p => {
          const dosageAmount = parseDuration(p.dosageAmount);
          const dosageUnit = normalizeDosageUnit(p.dosageUnit);
          const duration = parseDuration(p.duration);
          const durationType = normalizeDurationType(p.durationType);

          return {
            medicineName: p.medicineName.trim(),
            dosageAmount: dosageAmount !== null ? dosageAmount : 0,
            dosageUnit: dosageUnit || 'mg',
            frequency: p.frequency?.trim() || 'as needed',
            duration: duration !== null ? duration : 0,
            durationType: durationType || 'days',
            instructions: p.instructions || '',
            ...(p.updatedBy && { updatedBy: p.updatedBy }),
            ...(p.updatedAt && { updatedAt: p.updatedAt }),
          };
        }),
      service: source.service
        .filter(s => s.testOrServiceName?.trim())
        .map(s => ({
          testOrServiceName: s.testOrServiceName.trim(),
          serviceType: s.serviceType,
          serviceCode: s.serviceCode,
          dateAndTime: s.dateAndTime || '',
          instructions: s.instructions || '',
          ...(s.updatedBy && { updatedBy: s.updatedBy }),
          ...(s.updatedAt && { updatedAt: s.updatedAt }),
        })),
      patientCondition: (source.patientCondition || [{ condition: source.status || 'Stable' }]).map(pc => ({
        condition: pc.condition || source.status || 'Stable',
        ...(pc.updatedBy && { updatedBy: pc.updatedBy }),
        ...(pc.updatedAt && { updatedAt: pc.updatedAt }),
      })),
      summary: source.summary || '',
      surgicalHistory: source.surgicalHistory || '',
      transcription: source.transcription || '',
      druviStatus: source.druviStatus,
      aiNote: source.aiNote,
      labRecords: source.labRecords || [],
      labReportAiInsights: (source.labReportAiInsights as any[]) || [],
    };
  }, [t]);

  const persistLabData = useCallback(async ({
    labRecords,
    labReportAiInsights,
  }: {
    labRecords: LabRecord[];
    labReportAiInsights: LabReportInsightResult[];
  }) => {
    const registrationId = visitId || visitFromState?.registrationId;
    const visitRecordId = visitFromState?.visitId;
    const facilityId = user?.selectedFacilityId;

    if (!registrationId || !visitRecordId || !facilityId) {
      throw new Error('Missing visit context for lab save');
    }

    const nextEmrData: EMRData = {
      ...emrData,
      labRecords,
      labReportAiInsights,
    };

    await patientApi.saveEmrData(
      {
        registrationId: String(registrationId),
        visitId: visitRecordId,
        facilityId: Number(facilityId),
      },
      buildEmrSaveData(nextEmrData)
    );

    setEmrData(nextEmrData);
  }, [buildEmrSaveData, emrData, user?.selectedFacilityId, visitFromState?.registrationId, visitFromState?.visitId, visitId]);

  const handleSubmit = async (targetStatus: 'DRAFT' | 'SIGNED') => {
    // Validate we have required data
    const registrationId = visitId || visitFromState?.registrationId;
    const visitRecordId = visitFromState?.visitId; // Use visitId field from visit-list
    const facilityId = user?.selectedFacilityId;

    if (!registrationId || !visitRecordId || !facilityId) {
      toast({
        title: t('emr.extraActions.saveError'),
        description: t('emr.extraActions.saveErrorDesc'),
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      await patientApi.saveEmrData(
        {
          registrationId: String(registrationId),
          visitId: visitRecordId, // Use visitId from visit-list
          facilityId: Number(facilityId),
        },
        buildEmrSaveData(emrData)
      );

      await patientApi.updateVisitStatus({
        visitId: visitRecordId,
        visitStatus: targetStatus
      });

      setVisitStatus(targetStatus);
      setIsEditing(false);
      toast({
        title: targetStatus === 'SIGNED' ? t('emr.extraActions.signed') : t('emr.extraActions.draftSaved'),
        description: targetStatus === 'SIGNED' ? t('emr.extraActions.signedDesc') : t('emr.extraActions.draftSavedDesc'),
      });
    } catch (error: any) {
      console.error("Failed to save EMR data", error);
      toast({
        title: t('emr.extraActions.saveFailed'),
        description: error?.response?.data?.message || error?.message || t('emr.extraActions.saveFailedDesc'),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnsign = async () => {
    const visitRecordId = visitFromState?.visitId;
    if (!visitRecordId) return;

    setIsSaving(true);
    try {
      await patientApi.updateVisitStatus({
        visitId: visitRecordId,
        visitStatus: 'DRAFT'
      });
      setVisitStatus('DRAFT');
      toast({ title: t('emr.extraActions.unsigned'), description: t('emr.extraActions.unsignedDesc') });
    } catch (error) {
      console.error("Failed to unsign", error);
      toast({ title: t('emr.extraActions.unsignFailed'), description: t('emr.extraActions.unsignFailedDesc'), variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handle Accept AI Dosage Suggestion
   * 
   * Copies the AI suggestion into the editable prescription fields
   * This is NOT auto-fill - it's a doctor action
   */
  const handleAcceptDosageSuggestion = useCallback((medicineName: string, suggestion: DosageSuggestion) => {
    setEmrData(prev => {
      // Find the medicine in the pharmacy array
      const medicineIndex = findMedicineIndex(prev.pharmacy, medicineName);

      if (medicineIndex === -1) {
        console.warn(`[Dosage AI] Medicine "${medicineName}" not found in pharmacy array`);
        return prev;
      }

      const updatedPharmacy = [...prev.pharmacy];
      const currentMedicine = updatedPharmacy[medicineIndex];

      // Copy suggestion fields into the editable fields
      // PRIORITIZE suggestion values (since doctor explicitly accepted them)
      // Fallback to current values if suggestion is empty
      updatedPharmacy[medicineIndex] = {
        ...currentMedicine,
        dosageAmount: suggestion.suggestedDosageAmount ?? currentMedicine.dosageAmount,
        dosageUnit: normalizeDosageUnit(suggestion.suggestedDosageUnit) || currentMedicine.dosageUnit,
        frequency: suggestion.suggestedFrequency ?? currentMedicine.frequency,
        duration: suggestion.suggestedDuration ?? currentMedicine.duration,
        durationType: suggestion.suggestedDurationType ?? currentMedicine.durationType,
        instructions: suggestion.suggestedInstructions ?? currentMedicine.instructions,
      };

      return {
        ...prev,
        pharmacy: updatedPharmacy,
      };
    });

    sonnerToast.success(t('emr.ai.dosage.accepted'), {
      description: t('emr.ai.dosage.acceptedDesc'),
    });
  }, []);

  /**
   * Handle Dismiss AI Dosage Suggestion
   * 
   * Removes the suggestion from the UI
   * No side effects on prescription data
   */
  const handleDismissDosageSuggestion = useCallback((medicineName: string) => {
    setAiDosageSuggestions(prev =>
      prev.filter(suggestion => suggestion.medicineName !== medicineName)
    );

    console.log(`[Dosage AI] Suggestion dismissed for "${medicineName}"`);
  }, []);

  /**
   * Handle Modify (Doctor Takes Manual Control)
   * 
   * Dismisses the suggestion as doctor is manually editing
   * Could also be used to focus / scroll to the relevant medicine input
   */
  const handleModifyDosageSuggestion = useCallback((medicineName: string) => {
    // Dismiss the suggestion
    handleDismissDosageSuggestion(medicineName);

    // Optional: Scroll to or highlight the medicine in the edit form
    // You could add focus/scroll logic here if needed
    sonnerToast.info(t('emr.ai.dosage.manual'), {
      description: t('emr.ai.dosage.manualDesc', { name: medicineName }),
    });
  }, [handleDismissDosageSuggestion]);


  const getPatientNames = (fullName?: string) => {
    if (!fullName) return { firstName: '', lastName: '' };
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return { firstName: parts[0], lastName: '' };
    return {
      firstName: parts.slice(0, -1).join(' '),
      lastName: parts[parts.length - 1]
    };
  };

  // Get first name initial for avatar
  const getInitials = (name?: string) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name[0]?.toUpperCase() || '?';
  };

  const getPrescriptionPatientData = () => {
    // 1. Name: Prefer API Full Name with salutation, fallback to visitInfo name
    const name = apiPatient
      ? `${apiPatient.salutation || ''} ${apiPatient.fullName}`.trim()
      : (visitInfo?.patientName || visitInfo?.name || '');

    // 2. ID: Prefer API Registration ID -> Visit Registration ID -> Visit MRN
    const id = apiPatient?.registrationId || visitInfo?.registrationId || visitInfo?.mrn || '';

    // 3. Gender: Prefer API
    const gender = apiPatient?.gender || visitInfo?.gender || '';

    // 4. DOB & Age
    const dob = apiPatient?.dob || visitInfo?.dob;
    let age = apiPatient?.age ?? visitInfo?.age;

    if (!age && dob) {
      try {
        const birthDate = new Date(dob);
        const today = new Date();
        age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
      } catch (e) { /* ignore */ }
    }

    // 5. Phone: Prefer visit info as API might lack it
    const phone = visitInfo?.patientPhone || visitInfo?.phone || visitInfo?.patientId?.phone || '';

    // 6. Address
    const address = apiPatient?.address || visitInfo?.address || '';

    return {
      name,
      id,
      gender,
      age: age || '-',
      dob,
      phone,
      address
    };
  };



  const fetchVisitHistory = async (section: string | null = null) => {
    const registrationId = visitId || visitFromState?.registrationId;
    const currentVisitId = visitFromState?.visitId; // Get current visit ID to exclude from history
    if (!registrationId || isFetchingHistory) return;

    setIsFetchingHistory(true);
    setHistorySection(section);
    setHistoryVisits([]); // Reset previous history
    setSelectedHistoryVisit(null);

    try {
      let response;
      if (section) {
        response = await patientApi.getSectionVisitHistory({
          registrationId: String(registrationId),
          section,
          page: 1,
          limit: 50,
          ...(currentVisitId && { visitId: currentVisitId }) // Pass current visit ID to exclude it
        });
      } else {
        response = await patientApi.getVisitHistory({
          registrationId: String(registrationId),
          page: 1,
          limit: 50,
          ...(currentVisitId && { visitId: currentVisitId }) // Pass current visit ID to exclude it
        });
      }

      if (response?.data?.data) {
        setHistoryVisits(response.data.data);
        if (response.data.data.length > 0) {
          setSelectedHistoryVisit(response.data.data[0]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch visit history", error);
    } finally {
      setIsFetchingHistory(false);
    }
  };

  const getVisitDate = (visit: any) => {
    if (visit.visitDate) return format(new Date(visit.visitDate), 'PPP');
    if (visit.createdAt) return format(new Date(visit.createdAt), 'PPP');
    return 'Unknown Date';
  };

  const handleCopyMedications = (medications: any[]) => {
    if (!medications || medications.length === 0) return;

    // Check if user has write permission for prescriptions
    if (!perms.prescriptions.write) {
      toast({
        title: t('emr.messages.permissionDenied'),
        description: t('emr.messages.noPrescriptionPermission'),
        variant: "destructive",
      });
      return;
    }

    setEmrData(prev => ({
      ...prev,
      pharmacy: [
        ...prev.pharmacy,
        ...medications.map(med => ({
          medicineName: med.medicineName,
          dosageAmount: med.dosageAmount,
          dosageUnit: normalizeDosageUnit(med.dosageUnit) || med.dosageUnit,
          frequency: med.frequency,
          duration: med.duration,
          durationType: med.durationType,
          instructions: med.instructions,
        }))
      ]
    }));
    setIsEditing(true);
    toast({
      title: t('emr.messages.medicationsCopied'),
      description: `${medications.length} ${t('emr.messages.medicationsAdded')}`
    });
  };

  const handleImportPreviousMedications = async () => {
    const regId = String(
      apiPatient?.registrationId ||
      visitInfo?.registrationId ||
      visitFromState?.registrationId ||
      visitId ||
      ''
    );

    if (!regId) return;

    const currentVisitId = visitFromState?.visitId || visitInfo?.visitId;

    setIsImportingMeds(true);
    try {
      const response = await patientApi.getVisitHistory({
        registrationId: regId,
        page: 1,
        limit: 10,
        ...(currentVisitId && { visitId: currentVisitId })
      });

      const visits = response?.data?.data || response?.data?.visits || response?.data || [];
      const pastVisitWithPharmacy = visits.find((v: any) => v.emrData?.pharmacy && v.emrData.pharmacy.length > 0);

      if (!pastVisitWithPharmacy) {
        toast({
          title: "No Previous Medications",
          description: "No previously prescribed medications were found for this patient.",
          variant: "destructive",
        });
        return;
      }

      handleCopyMedications(pastVisitWithPharmacy.emrData.pharmacy);
      
    } catch (error) {
      console.error("Failed to fetch previous medications", error);
      toast({
        title: "Import Error",
        description: "Failed to import previous medications.",
        variant: "destructive",
      });
    } finally {
      setIsImportingMeds(false);
    }
  };

  const renderHistoricalData = (visit: any) => {
    if (!visit || !visit.emrData) return <div className="text-center text-muted-foreground py-10">{t('emr.messages.noData')}</div>;

    const { emrData } = visit;
    const showAll = !historySection; // if null, show all sections

    return (
      <div className="space-y-6 pb-20">
        {/* Vitals */}
        {(showAll || historySection === 'vitals') && perms.vitals.read && emrData.vitals && emrData.vitals.length > 0 && (
          <VitalsHistoryCard vitals={emrData.vitals} />
        )}

        {/* Summary */}
        {showAll && perms.history.read && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{t('emr.sections.summary')}</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">{emrData.summary || t('emr.labels.noSummary')}</p></CardContent>
          </Card>
        )}

        {/* Chief Complaint */}
        {(showAll || historySection === 'chiefComplaint') && perms.chiefComplaint.read && emrData.chiefComplaint?.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{t('emr.sections.chiefComplaints')}</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {emrData.chiefComplaint.map((cc: any, i: number) => (
                  <li key={i} className="text-sm border-b last:border-0 pb-1">
                    <span className="font-medium">{cc.complaintName}</span>
                    {cc.duration && <span className="text-muted-foreground ml-2">({cc.duration} {cc.durationType})</span>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Diagnosis */}
        {(showAll || historySection === 'diagnosis') && perms.diagnosis.read && emrData.diagnosis?.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{t('emr.sections.diagnosis')}</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-1">
                {emrData.diagnosis.map((d: any, i: number) => (
                  <li key={i} className="text-sm">
                    {d.diagnosisName} <Badge variant="outline" className="ml-2">{d.icdCode}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Medications */}
        {(showAll || historySection === 'pharmacy') && perms.prescriptions.read && emrData.pharmacy?.length > 0 && (
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">{t('emr.sections.medications')}</CardTitle>
              {perms.prescriptions.write && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleCopyMedications(emrData.pharmacy)}
                >
                  <Copy className="h-3 w-3 mr-2" />
                  {t('emr.extraActions.copyAll')}
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {emrData.pharmacy.map((med: any, i: number) => (
                  <div key={i} className="text-sm border-b last:border-0 pb-2 group flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-medium">{med.medicineName}</div>
                      <div className="text-muted-foreground text-xs">
                        {med.dosageAmount} {med.dosageUnit} - {med.frequency} ({med.duration} {med.durationType})
                      </div>
                      {med.instructions && <div className="text-xs italic mt-1">{med.instructions}</div>}
                    </div>
                    {perms.prescriptions.write && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2"
                        onClick={() => handleCopyMedications([med])}
                        title={t('emr.extraActions.copyToCurrent')}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Services/Tests */}
        {(showAll || historySection === 'service') && perms.services.read && emrData.service?.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{t('emr.sections.services')}</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {emrData.service.map((s: any, i: number) => (
                  <li key={i} className="text-sm">
                    <div className="font-medium">{s.testOrServiceName}</div>
                    {s.dateAndTime && <div className="text-xs text-muted-foreground">{s.dateAndTime}</div>}
                    {s.instructions && <div className="text-xs italic">{s.instructions}</div>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Allergies - Controlled by HISTORY permission */}
        {(showAll || historySection === 'allergies') && perms.history.read && emrData.allergies?.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{t('emr.sections.allergies')}</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {emrData.allergies.map((a: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-muted/30 rounded border">
                    <div>
                      <div className="font-medium">{a.allergenName || a.allergiesName || a.allergyName}</div>
                      {a.reaction && <div className="text-xs text-muted-foreground">{t('emr.labels.reaction')} {a.reaction}</div>}
                    </div>
                    {a.severity && (
                      <Badge variant={a.severity === 'severe' ? 'destructive' : a.severity === 'moderate' ? 'default' : 'secondary'}>
                        {a.severity}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Patient History */}
        {(showAll || historySection === EmrSection.HISTORY) && perms.history.read && emrData.patientHistory && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Patient History</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{emrData.patientHistory}</p>
            </CardContent>
          </Card>
        )}

        {/* Family History */}
        {(showAll || historySection === EmrSection.HISTORY) && perms.history.read && emrData.familyHistory && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Family History</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{emrData.familyHistory}</p>
            </CardContent>
          </Card>
        )}

        {/* Surgical History */}
        {(showAll || historySection === EmrSection.HISTORY) && perms.history.read && emrData.surgicalHistory && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Surgical History</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{emrData.surgicalHistory}</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  const HistoryButton = ({ section }: { section: string }) => (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 ml-auto"
      title={t('emr.extraActions.viewHistory')}
      onClick={() => {
        setIsHistoryOpen(true);
        fetchVisitHistory(section);
      }}
    >
      <HistoryIcon className="h-4 w-4" />
    </Button>
  );

  async function handlePrescriptionClick() {
    try {
      setIsGeneratingPrescription(true);
      const registrationId = visitId || visitFromState?.registrationId;
      const visitRecordId = visitFromState?.visitId; // Use visitId field from visit-list
      const facilityId = user?.selectedFacilityId;
      const getReportData = await apiClient.get(`emr/resolve-template?regId=${String(registrationId)}&visitId=${visitRecordId}`)
      const { layout } = getReportData?.data?.data ?? {};
      const getEmrData = await patientApi.getEmrData({
        registrationId: String(registrationId),
        visitId: visitRecordId, // Use visitId from visit-list
        facilityId: Number(facilityId),
      });
      const { data, statusCode } = getEmrData ?? {};
      const { emrData, employeeDetails, facilityDetails, tenantDetails, ...rest } = data ?? {};
      if (statusCode !== 200) {
        return;
      }
      setPrescriptionProperties(prev => ({
        ...prev,
        emrData: emrData,
        employeeDetails: employeeDetails,
        facilityDetails: facilityDetails,
        tenantDetails: tenantDetails,
        layout: layout,
        patientDemographic: { ...rest },
      }))
      setIsPrescriptionOpen(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPrescription(false);
    }
  }
  return (
    <AppLayout>
      <div className="space-y-6 max-w-7xl mx-auto p-4">
        {/* Patient Header - Enhanced & Responsive */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between bg-card/95 backdrop-blur-sm p-4 rounded-xl border shadow-sm sticky top-0 z-30 mb-6 transition-all duration-200">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <Button variant="ghost" size="icon" onClick={() => navigate('/emr')} title={t('emr.extraActions.backSearch')} className="shrink-0 h-9 w-9 -ml-2 text-muted-foreground hover:text-foreground rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>

            {isLoading || patientLoading ? (
              <div className="space-y-2">
                <div className="h-5 w-48 bg-muted animate-pulse rounded" />
                <div className="h-3 w-32 bg-muted animate-pulse rounded" />
              </div>
            ) : (apiPatient || visitInfo) ? (
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="h-10 w-10 border ring-2 ring-background shadow-sm transition-transform hover:scale-105">
                  <AvatarImage src={apiPatient?.profilePicUrl} alt={apiPatient?.fullName || visitInfo?.patientName} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                    {getInitials(apiPatient?.fullName || visitInfo?.patientName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  {/* Row 1: Name + Encounter Badge */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg font-bold tracking-tight text-foreground truncate">
                      {apiPatient ? (
                        <>
                          <span className="text-muted-foreground mr-1 font-normal text-base">{apiPatient.salutation}</span>
                          {apiPatient.fullName}
                        </>
                      ) : (visitInfo?.patientName)}
                    </h1>
                    {visitInfo?.encounterId && (
                      <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-secondary/30 text-secondary-foreground border-transparent font-mono">
                        {visitInfo.encounterId}
                      </Badge>
                    )}
                  </div>

                  {/* Row 2: Demographics + Visit Info */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    {/* Demographics Group */}
                    <div className="flex items-center gap-1.5">
                      <User className="h-3 w-3" />
                      <span>{apiPatient?.gender || visitInfo?.gender}</span>
                      {(apiPatient?.age || visitInfo?.age) && (
                        <>
                          <span className="text-border">•</span>
                          <span>{apiPatient?.age || visitInfo?.age} Yrs</span>
                        </>
                      )}
                    </div>

                    <span className="text-border">|</span>

                    {/* Reg ID */}
                    <div className="flex items-center gap-1.5 font-mono">
                      <FileText className="h-3 w-3" />
                      <span>{apiPatient?.registrationId || visitInfo?.registrationId || visitInfo?.mrn}</span>
                    </div>

                    {/* Blood Group */}
                    {apiPatient?.bloodGroup && (
                      <>
                        <span className="text-border">|</span>
                        <div className="flex items-center gap-1.5">
                          <Activity className="h-3 w-3" />
                          <span className="text-red-500 font-medium">{apiPatient.bloodGroup}</span>
                        </div>
                      </>
                    )}

                    {/* Phone */}
                    {(visitInfo?.patientPhone || visitInfo?.phone || visitInfo?.patientId?.phone || apiPatient?.phone) && (
                      <>
                        <span className="text-border">|</span>
                        <span className="truncate" title="Phone">
                          {visitInfo?.patientPhone || visitInfo?.phone || visitInfo?.patientId?.phone || apiPatient?.phone}
                        </span>
                      </>
                    )}

                    {/* Time (from VisitInfo) */}
                    {(visitInfo?.scheduledTime || visitInfo?.visitDate) && (
                      <>
                        <span className="text-border">|</span>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3 w-3" />
                          <span>
                            {visitInfo.scheduledTime ||
                              (visitInfo.visitDate.includes('T')
                                ? new Date(visitInfo.visitDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : '00:00' /* Fallback if date only */)
                            }
                          </span>
                        </div>
                      </>
                    )}

                    {/* Doctor */}
                    {(visitInfo?.doctorName || visitInfo?.doctor) && (
                      <>
                        <span className="text-border hidden sm:inline">|</span>
                        <div className="flex items-center gap-1.5 hidden sm:flex">
                          <Stethoscope className="h-3 w-3 text-primary" />
                          <span className="font-medium text-foreground/80">
                            {(() => {
                              const name = visitInfo.doctorName || visitInfo.doctor;
                              if (!name) return null;
                              const normalized = name.trim().toLowerCase();
                              return normalized.startsWith('dr.') || normalized.startsWith('dr ')
                                ? name
                                : `Dr. ${name}`;
                            })()}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Row 3: Last Visit History */}
                  {(apiPatient?.registrationId || visitInfo?.registrationId) && (
                    <div className="mt-1">
                      <VisitHistory 
                        registrationId={String(apiPatient?.registrationId || visitInfo?.registrationId || visitId || '')}
                        currentVisitId={visitFromState?.visitId || visitInfo?.visitId}
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : visitId ? (
              <div className="flex items-center gap-4">
                <Avatar className="h-10 w-10 border">
                  <AvatarFallback className="bg-primary/10 text-primary">?</AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-lg font-bold">{t('emr.labels.patientDataUnavailable')}</h1>
                  <p className="text-xs text-muted-foreground">ID: {visitId}</p>
                </div>
              </div>
            ) : (
              <div className="text-destructive font-medium px-2">{t('emr.labels.patientNotFound')}</div>
            )}
          </div>

          <div className="flex flex-col items-end gap-2 w-full md:w-auto">
            {/* Top Row: AI & History */}
            {/* 
            <div className="flex items-center gap-2">
              <Suspense fallback={null}>
                <AIAssistant
                  onDataExtracted={handleAIDataExtracted}
                  existingData={emrData}
                />
              </Suspense>

              {perms.history.read && (
                <Sheet open={isHistoryOpen} onOpenChange={(open) => {
                  setIsHistoryOpen(open);
                  if (open) fetchVisitHistory(null);
                }}>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="h-9 shadow-sm border-dashed hover:border-solid">
                      <HistoryIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                      {t('emr.actions.visitHistory')}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-full sm:w-[540px] md:w-[700px] p-0 flex flex-col">
                    <SheetHeader className="px-6 py-4 border-b">
                      <SheetTitle>
                        {historySection ? (
                          `${historySection === 'pharmacy' ? t('emr.sections.medications') :
                            historySection === 'service' ? t('emr.sections.services') :
                              historySection === 'chiefComplaint' ? t('emr.sections.chiefComplaints') :
                                t(`emr.sections.${historySection}`, { defaultValue: historySection })} ${t('emr.actions.visitHistory')}`
                        ) : t('emr.history.title')}
                      </SheetTitle>
                      <SheetDescription>
                        {historySection ?
                          t('emr.history.sectionDescription', {
                            section: historySection === 'pharmacy' ? t('emr.sections.medications') :
                              historySection === 'service' ? t('emr.sections.services') :
                                historySection === 'chiefComplaint' ? t('emr.sections.chiefComplaints') :
                                  t(`emr.sections.${historySection}`, { defaultValue: historySection })
                          })
                          : t('emr.history.description')}
                      </SheetDescription>
                    </SheetHeader>

                    <div className="border-b bg-muted/20">
                      <ScrollArea className="w-full whitespace-nowrap">
                        <div className="flex p-4 gap-3">
                          {historyVisits.length === 0 ? (
                            <div className="text-sm text-muted-foreground px-2">{t('emr.empty.noHistory')}</div>
                          ) : (
                            historyVisits.map((visit, idx) => {
                              const dateStr = getVisitDate(visit);
                              const isSelected = selectedHistoryVisit?._id === visit._id;
                              return (
                                <Button
                                  key={visit._id || idx}
                                  variant={isSelected ? "default" : "outline"}
                                  className={`flex-shrink-0 flex flex-col items-start gap-1 h-auto py-2 px-4 ${isSelected ? 'border-primary' : ''}`}
                                  onClick={() => setSelectedHistoryVisit(visit)}
                                >
                                  <div className="flex items-center gap-2">
                                    <CalendarDays className="h-3 w-3" />
                                    <span className="font-medium text-xs">{dateStr}</span>
                                  </div>
                                </Button>
                              );
                            })
                          )}
                        </div>
                        <ScrollBar orientation="horizontal" />
                      </ScrollArea>
                    </div>

                    <ScrollArea className="flex-1 p-6">
                      {selectedHistoryVisit ? (
                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                          <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold">
                              Visit Details: {getVisitDate(selectedHistoryVisit)}
                            </h3>
                          </div>
                          {renderHistoricalData(selectedHistoryVisit)}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-[50vh] text-muted-foreground gap-2">
                          <HistoryIcon className="h-12 w-12 opacity-20" />
                          <p>{t('emr.empty.selectVisit')}</p>
                        </div>
                      )}
                    </ScrollArea>
                  </SheetContent>
                </Sheet>
              )}
            </div>
            */}

            {/* Bottom Row: Actions */}
            <div className="flex items-center gap-2">
              {!isGeneratingPrescription && isPrescriptionOpen && (
                <Suspense fallback={null}>
                  <PrescriptionPreview
                    emrData={prescriptionProperties?.emrData}
                    layout={prescriptionProperties?.layout}
                    patientDemographic={prescriptionProperties.patientDemographic}
                    employeeDetails={prescriptionProperties.employeeDetails}
                    facilityDetails={prescriptionProperties.facilityDetails}
                    tenantDetails={prescriptionProperties.tenantDetails}
                    open={isPrescriptionOpen}
                    onOpenChange={setIsPrescriptionOpen}
                  />
                </Suspense>
              )}
              {!isLoading && !patientLoading && (!isEditing ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-foreground hidden sm:flex"
                    onClick={handlePrescriptionClick}
                    disabled={isGeneratingPrescription}
                  >
                    {isGeneratingPrescription ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Printer className="h-4 w-4 mr-2" />
                    )}
                    {isGeneratingPrescription ? 'Generating...' : t('emr.buttons.downloadPrescription')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="sm:hidden text-muted-foreground"
                    onClick={handleDownloadPrescription}
                    disabled={isGeneratingPrescription}
                  >
                    {isGeneratingPrescription ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Printer className="h-5 w-5" />
                    )}
                  </Button>

                  {visitStatus === 'SIGNED' ? (
                    <Button variant="outline" size="sm" onClick={handleUnsign} disabled={isSaving} className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 hover:border-amber-300 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-400">
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 mr-2" />
                      )}
                      {t('emr.buttons.unsign')}
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setIsEditing(true)} className="bg-primary shadow-sm hover:shadow transition-all hover:scale-[1.02]">
                      <Edit2 className="h-3.5 w-3.5 mr-2" />
                      {t('emr.buttons.edit')}
                    </Button>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2 bg-muted/40 p-1 rounded-lg border">
                  <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)} disabled={isSaving} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 px-3">
                    <X className="h-3.5 w-3.5 mr-2" />
                    {t('emr.buttons.cancel')}
                  </Button>

                  <Button variant="outline" size="sm" onClick={() => handleSubmit('DRAFT')} disabled={isSaving} className="h-8 border-transparent bg-background shadow-sm hover:border-input">
                    {isSaving ? (
                      <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5 mr-2 text-orange-500" />
                    )}
                    {t('emr.buttons.draft')}
                  </Button>

                  {canSignEmr && (
                    <Button size="sm" onClick={() => handleSubmit('SIGNED')} disabled={isSaving} className="h-8 bg-green-600 hover:bg-green-700 text-white shadow-sm">
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                      ) : (
                        <FileCheck className="h-3.5 w-3.5 mr-2" />
                      )}
                      {t('emr.buttons.sign')}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="h-auto w-full flex justify-start overflow-x-auto gap-2 no-scrollbar">
            {showOverview && <TabsTrigger value="overview" className="flex-shrink-0">{t('emr.tabs.overview')}</TabsTrigger>}
            {showPrescriptions && <TabsTrigger value="prescriptions" className="flex-shrink-0">{t('emr.tabs.prescriptions')}</TabsTrigger>}
            {showHistory && <TabsTrigger value="history" className="flex-shrink-0">{t('emr.tabs.history')}</TabsTrigger>}
            {showTranscript && <TabsTrigger value="transcript" className="flex-shrink-0">{t('emr.tabs.transcript')}</TabsTrigger>}
            {showIllustrations && <TabsTrigger value="illustrations" className="flex-shrink-0">{t('emr.tabs.illustrations')}</TabsTrigger>}
            {showLab && <TabsTrigger value="lab" className="flex-shrink-0">{t('emr.tabs.lab')}</TabsTrigger>}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Summary Card */}
            {perms.history.read && (
              <Card className="bg-primary/5 border-primary/20">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{t('emr.sections.summary')}</CardTitle>
                  </div>
                  <div className="flex items-center gap-1">
                    {isEditing && perms.history.write && (
                      <SectionAIModifier
                        sectionName="Summary"
                        data={{ summary: emrData.summary }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <Textarea
                      value={emrData.summary}
                      onChange={(e) => setEmrData({ ...emrData, summary: e.target.value })}
                      placeholder={t('emr.labels.enterSummary')}
                      className="min-h-[100px] bg-background"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed">{emrData.summary || t('emr.labels.noSummary')}</p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Vitals Card */}
            {perms.vitals.read && (
              <VitalsCard
                vitals={emrData.vitals || []}
                isEditing={isEditing && perms.vitals.write}
                onUpdate={(newVitals) => setEmrData({ ...emrData, vitals: newVitals })}
                onHistoryClick={() => {
                  setIsHistoryOpen(true);
                  fetchVisitHistory('vitals');
                }}
              />
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {perms.chiefComplaint.read && (
                <Card>
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{t('emr.sections.chiefComplaints')}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1">
                      {isEditing && perms.chiefComplaint.write && (
                        <SectionAIModifier
                          sectionName="Chief Complaints"
                          data={{ chiefComplaint: emrData.chiefComplaint }}
                          onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                        />
                      )}
                      <HistoryButton section="chiefComplaint" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.chiefComplaint.write ? (
                      <div className="space-y-2">
                        {/* Headers */}
                        <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground pb-1 border-b">
                          <div className="col-span-5">{t('emr.labels.complaint')}</div>
                          <div className="col-span-2">{t('emr.labels.duration')}</div>
                          <div className="col-span-4">{t('emr.labels.type')}</div>
                          <div className="col-span-1"></div>
                        </div>
                        {emrData.chiefComplaint.map((cc, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2">
                            <Input value={cc.complaintName} onChange={(e) => {
                              const newCC = [...emrData.chiefComplaint];
                              newCC[idx].complaintName = e.target.value;
                              setEmrData({ ...emrData, chiefComplaint: newCC });
                            }} placeholder={t('emr.labels.complaint')} className="col-span-5" />
                            <Input value={cc.duration} onChange={(e) => {
                              const newCC = [...emrData.chiefComplaint];
                              newCC[idx].duration = e.target.value;
                              setEmrData({ ...emrData, chiefComplaint: newCC });
                            }} placeholder={t('emr.labels.duration')} type="number" className="col-span-2" />
                            <select
                              value={cc.durationType}
                              onChange={(e) => {
                                const newCC = [...emrData.chiefComplaint];
                                newCC[idx].durationType = e.target.value;
                                setEmrData({ ...emrData, chiefComplaint: newCC });
                              }}
                              className="col-span-4 px-3 py-2 border rounded-md text-sm"
                            >
                              <option value="">{t('emr.labels.durationType')}</option>
                              <option value="days">{t('emr.labels.durationUnit.days')}</option>
                              <option value="weeks">{t('emr.labels.durationUnit.weeks')}</option>
                              <option value="months">{t('emr.labels.durationUnit.months')}</option>
                              <option value="years">{t('emr.labels.durationUnit.years')}</option>
                            </select>
                            <Button variant="ghost" size="icon" className="col-span-1" onClick={() => {
                              const newCC = emrData.chiefComplaint.filter((_, i) => i !== idx);
                              setEmrData({ ...emrData, chiefComplaint: newCC });
                            }}><X className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => setEmrData({
                          ...emrData,
                          chiefComplaint: [...emrData.chiefComplaint, { complaintName: '', duration: '', durationType: '' }]
                        })}>{t('emr.buttons.addComplaint')}</Button>
                      </div>
                    ) : (
                      emrData.chiefComplaint.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noComplaints')}</p> : (
                        <div className="space-y-2">
                          {/* Table Headers */}
                          <div className="flex justify-between text-xs font-medium text-muted-foreground pb-1 border-b">
                            <span>{t('emr.labels.complaint')}</span>
                            <span>{t('emr.labels.duration')}</span>
                          </div>
                          {emrData.chiefComplaint.map((cc, i) => (
                            <div key={i} className="flex justify-between border-b pb-2 last:border-0">
                              <span className="font-medium">{cc.complaintName}</span>
                              <span className="text-sm text-muted-foreground">{cc.duration} {cc.durationType}</span>
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </CardContent>
                </Card>
              )}

              {perms.diagnosis.read && (
                <Card>
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{t('emr.sections.diagnosis')}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1">
                      {isEditing && perms.diagnosis.write && (
                        <SectionAIModifier
                          sectionName="Diagnosis"
                          data={{ diagnosis: emrData.diagnosis }}
                          onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                        />
                      )}
                      <HistoryButton section="diagnosis" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.diagnosis.write ? (
                      <div className="space-y-2">
                        {/* Headers */}
                        <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground pb-1 border-b">
                          <div className="col-span-7">{t('emr.labels.diagnosisName')}</div>
                          <div className="col-span-4">{t('emr.labels.icdCode')}</div>
                          <div className="col-span-1"></div>
                        </div>
                        {emrData.diagnosis.map((d, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2">
                            <Input value={d.diagnosisName} onChange={(e) => {
                              const newDiag = [...emrData.diagnosis];
                              newDiag[idx].diagnosisName = e.target.value;
                              setEmrData({ ...emrData, diagnosis: newDiag });
                            }} placeholder={t('emr.labels.diagnosisName')} className="col-span-7" />
                            <Input value={d.icdCode} onChange={(e) => {
                              const newDiag = [...emrData.diagnosis];
                              newDiag[idx].icdCode = e.target.value;
                              setEmrData({ ...emrData, diagnosis: newDiag });
                            }} placeholder={t('emr.labels.icdCode')} className="col-span-4" />
                            <Button variant="ghost" size="icon" className="col-span-1" onClick={() => {
                              const newDiag = emrData.diagnosis.filter((_, i) => i !== idx);
                              setEmrData({ ...emrData, diagnosis: newDiag });
                            }}><X className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => setEmrData({
                          ...emrData,
                          diagnosis: [...emrData.diagnosis, { diagnosisName: '', icdCode: '' }]
                        })}>{t('emr.buttons.addDiagnosis')}</Button>
                      </div>
                    ) : (
                      emrData.diagnosis.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noDiagnosis')}</p> : (
                        <div className="space-y-2">
                          {/* Table Headers */}
                          <div className="grid grid-cols-2 gap-4 text-xs font-medium text-muted-foreground pb-1 border-b">
                            <span>{t('emr.labels.diagnosisName')}</span>
                            <span>{t('emr.labels.icdCode')}</span>
                          </div>
                          {emrData.diagnosis.map((d, i) => (
                            <div key={i} className="grid grid-cols-2 gap-4 items-center p-2 bg-muted/50 rounded">
                              <span className="font-medium">{d.diagnosisName}</span>
                              <Badge variant="outline">{d.icdCode}</Badge>
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Second Row: Allergies and Instructions */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Allergies Card */}
              {/* Allergies Card - Governed by HISTORY section */}
              {perms.history.read && (
                <Card>
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                      <CardTitle className="text-lg">{t('emr.sections.allergies')}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1">
                      {isEditing && perms.history.write && (
                        <SectionAIModifier
                          sectionName="Allergies"
                          data={{ allergies: emrData.allergies }}
                          onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                        />
                      )}
                      <HistoryButton section="allergies" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.history.write ? (
                      <div className="space-y-2">
                        {/* Headers */}
                        <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground pb-1 border-b">
                          <div className="col-span-4">{t('emr.labels.allergen')}</div>
                          <div className="col-span-4">{t('emr.labels.reaction')}</div>
                          <div className="col-span-3">{t('emr.labels.severity')}</div>
                          <div className="col-span-1"></div>
                        </div>
                        {emrData.allergies.map((allergy, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2">
                            <Input
                              value={allergy.allergyName}
                              onChange={(e) => {
                                const newAllergies = [...emrData.allergies];
                                newAllergies[idx].allergyName = e.target.value;
                                setEmrData({ ...emrData, allergies: newAllergies });
                              }}
                              placeholder={t('emr.labels.allergen')}
                              className="col-span-4"
                            />
                            <Input
                              value={allergy.reaction || ''}
                              onChange={(e) => {
                                const newAllergies = [...emrData.allergies];
                                newAllergies[idx].reaction = e.target.value;
                                setEmrData({ ...emrData, allergies: newAllergies });
                              }}
                              placeholder={t('emr.labels.reaction')}
                              className="col-span-4"
                            />
                            <select
                              value={allergy.severity}
                              onChange={(e) => {
                                const newAllergies = [...emrData.allergies];
                                newAllergies[idx].severity = e.target.value as 'mild' | 'moderate' | 'severe';
                                setEmrData({ ...emrData, allergies: newAllergies });
                              }}
                              className="col-span-3 px-3 py-2 border rounded-md text-sm"
                            >
                              <option value="mild">{t('emr.labels.severityLevels.mild')}</option>
                              <option value="moderate">{t('emr.labels.severityLevels.moderate')}</option>
                              <option value="severe">{t('emr.labels.severityLevels.severe')}</option>
                            </select>
                            <Button variant="ghost" size="icon" className="col-span-1" onClick={() => {
                              const newAllergies = emrData.allergies.filter((_, i) => i !== idx);
                              setEmrData({ ...emrData, allergies: newAllergies });
                            }}><X className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => setEmrData({
                          ...emrData,
                          allergies: [...emrData.allergies, { allergyName: '', severity: 'moderate', reaction: '' }]
                        })}>{t('emr.buttons.addAllergy')}</Button>
                      </div>
                    ) : (
                      emrData.allergies.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noAllergies')}</p> : (
                        <div className="space-y-2">
                          {/* Table Headers */}
                          <div className="grid grid-cols-3 gap-4 text-xs font-medium text-muted-foreground pb-1 border-b">
                            <span>{t('emr.labels.allergen')}</span>
                            <span>{t('emr.labels.reaction')}</span>
                            <span>{t('emr.labels.severity')}</span>
                          </div>
                          {emrData.allergies.map((allergy, i) => (
                            <div key={i} className="grid grid-cols-3 gap-4 p-2 bg-destructive/10 rounded items-center">
                              <span className="font-medium">{allergy.allergyName}</span>
                              <span className="text-sm text-muted-foreground">{allergy.reaction || '-'}</span>
                              <Badge variant={allergy.severity === 'severe' ? 'destructive' : allergy.severity === 'moderate' ? 'default' : 'secondary'}>
                                {allergy.severity}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Instructions Card */}
              {perms.instructions.read && (
                <Card>
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{t('emr.sections.instructions')}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1">
                      {isEditing && perms.instructions.write && (
                        <SectionAIModifier
                          sectionName="Instructions"
                          data={{ instructions: emrData.instructions }}
                          onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                        />
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.instructions.write ? (
                      <div className="space-y-2">
                        {emrData.instructions.map((inst, idx) => (
                          <div key={idx} className="flex gap-2">
                            <Textarea
                              value={inst.generalInstructions}
                              onChange={(e) => {
                                const newInstructions = [...emrData.instructions];
                                newInstructions[idx].generalInstructions = e.target.value;
                                setEmrData({ ...emrData, instructions: newInstructions });
                              }}
                              placeholder={t('emr.labels.instructionText')}
                              className="min-h-[60px]"
                            />
                            <Button variant="ghost" size="icon" onClick={() => {
                              const newInstructions = emrData.instructions.filter((_, i) => i !== idx);
                              setEmrData({ ...emrData, instructions: newInstructions });
                            }}><X className="h-4 w-4" /></Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => setEmrData({
                          ...emrData,
                          instructions: [...emrData.instructions, { generalInstructions: '' }]
                        })}>{t('emr.buttons.addInstruction')}</Button>
                      </div>
                    ) : (
                      emrData.instructions.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noInstructions')}</p> : (
                        <div className="space-y-2">
                          {emrData.instructions.map((inst, i) => (
                            <div key={i} className="p-2 bg-muted/50 rounded text-sm">
                              {inst.generalInstructions}
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Services Card - Full Width */}
            {perms.services.read && (
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{t('emr.sections.services')}</CardTitle>
                  </div>
                  <div className="flex items-center gap-1">
                    {isEditing && perms.services.write && (
                      <SectionAIModifier
                        sectionName="Services"
                        data={{ service: emrData.service }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                    <HistoryButton section="service" />
                  </div>
                </CardHeader>
                <CardContent>
                  {isEditing && perms.services.write ? (
                    <div className="space-y-3">
                      {/* Headers */}
                      <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground pb-1 border-b">
                        <div className="col-span-7">{t('emr.labels.serviceName')}</div>
                        <div className="col-span-4">{t('emr.labels.instructionText')}</div>
                        <div className="col-span-1"></div>
                      </div>
                      {emrData.service.map((svc, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2">
                          <ServiceSearch
                            value={svc.testOrServiceName}
                            onSelect={(item) => {
                              const newServices = [...emrData.service];
                              newServices[idx].testOrServiceName = item.serviceName;
                              newServices[idx].serviceType = item.serviceType;
                              newServices[idx].serviceCode = item.serviceCode;
                              setEmrData({ ...emrData, service: newServices });
                            }}
                            className="col-span-7 h-10"
                          />
                          <Input
                            value={svc.instructions}
                            onChange={(e) => {
                              const newServices = [...emrData.service];
                              newServices[idx].instructions = e.target.value;
                              setEmrData({ ...emrData, service: newServices });
                            }}
                            placeholder={t('emr.labels.instructionText')}
                            className="col-span-4"
                          />
                          <Button variant="ghost" size="icon" className="col-span-1" onClick={() => {
                            const newServices = emrData.service.filter((_, i) => i !== idx);
                            setEmrData({ ...emrData, service: newServices });
                          }}><X className="h-4 w-4" /></Button>
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setEmrData({
                        ...emrData,
                        service: [...emrData.service, { testOrServiceName: '', dateAndTime: '', instructions: '' }]
                      })}>{t('emr.buttons.addService')}</Button>
                    </div>
                  ) : (
                    emrData.service.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noServices')}</p> : (
                      <div className="space-y-2">
                        {/* Table Headers */}
                        <div className="grid grid-cols-3 gap-4 text-xs font-medium text-muted-foreground pb-1 border-b">
                          <span>{t('emr.labels.serviceName')}</span>
                          <span>{t('emr.labels.instructionText')}</span>
                        </div>
                        {emrData.service.map((svc, i) => (
                          <div key={i} className="grid grid-cols-3 gap-4 items-center p-3 border rounded">
                            <span className="font-medium">{svc.testOrServiceName}</span>
                            <span className="text-xs text-muted-foreground">{svc.instructions || '-'}</span>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Prescriptions Tab */}
          <TabsContent value="prescriptions" className="space-y-6">
            {perms.prescriptions.read && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Pill className="h-5 w-5 text-primary" />
                    <CardTitle>{t('emr.sections.medications')}</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    {isEditing && perms.prescriptions.write && (
                      <SectionAIModifier
                        sectionName="Medications"
                        data={{ pharmacy: emrData.pharmacy }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                    <HistoryButton section="pharmacy" />
                  </div>

                </CardHeader>
                <CardContent>
                  {/* DruVI Status Banner - Show if checked */}
                  {emrData.druviStatus?.isChecked && (
                    <div className={`mb-4 p-3 rounded-lg border flex items-center justify-between ${emrData.druviStatus.isCertified
                      ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
                      : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300'
                      }`}>
                      <div className="flex items-center gap-3">
                        {emrData.druviStatus.isCertified ? (
                          <ShieldCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
                        ) : (
                          <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        )}
                        <div>
                          <div className="font-semibold text-sm">
                            {emrData.druviStatus.isCertified ? "DruVI Certified" : "DruVI Analysis Complete"}
                          </div>
                          <div className="text-xs opacity-90">
                            {emrData.druviStatus.summary || (emrData.druviStatus.isCertified ? "No severe interactions found." : "Interactions detected.")}
                          </div>
                        </div>
                      </div>

                      {/* Show check time or re-check hint */}
                      <div className="text-xs opacity-75 hidden sm:block">
                        Checked: {new Date(emrData.druviStatus.checkedAt!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  )}

                  {isEditing && perms.prescriptions.write ? (
                    <div className="space-y-4">
                      {/* Toolbar Actions: DruVI Check & AI Dosage */}
                      <div className="flex flex-wrap gap-2 mb-2 justify-end">
                        {/* DruVI Check Button */}
                        <Button
                          type="button"
                          variant="outline" // Use outline to differentiate from main actions
                          size="sm"
                          onClick={handleDruVICheck}
                          disabled={isCheckingDruVI || emrData.pharmacy.filter(p => p.medicineName?.trim()).length === 0}
                          className={`
                            gap-2 border transition-all
                            ${emrData.druviStatus?.isCertified
                              ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800 dark:bg-green-900/10 dark:text-green-400 dark:border-green-800'
                              : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 dark:bg-blue-900/10 dark:text-blue-400 dark:border-blue-800'
                            }
                          `}
                          title="Run DruVI (Drug-Drug Interaction) Check"
                        >
                          {isCheckingDruVI ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : emrData.druviStatus?.isChecked ? (
                            <RefreshCw className="h-3.5 w-3.5" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          <span className="font-medium text-xs">
                            {isCheckingDruVI ? t('emr.buttons.checking') : emrData.druviStatus?.isChecked ? t('emr.buttons.reCheck') : t('emr.buttons.check')}
                          </span>
                        </Button>

                        {/* View Report Button */}
                        {emrData.druviStatus?.isChecked && (
                          <Button
                            type="button"
                            variant="outline" // Use outline instead of ghost for better visibility
                            size="sm"
                            onClick={() => setIsDruviViewerOpen(true)}
                            className="gap-2 border-dashed border-gray-300 dark:border-gray-700 text-muted-foreground hover:text-foreground hover:border-solid transition-all"
                            title="View Detailed DruVI Report"
                            disabled={!druviData}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span className="font-medium text-xs hidden sm:inline">{t('emr.buttons.report')}</span>
                          </Button>
                        )}

                        {/* Existing AI Dosage Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1 text-purple-700 bg-purple-50 hover:text-purple-900 hover:bg-purple-100 border border-purple-200"
                          onClick={checkDosageManually}
                          disabled={isFetchingDosageSuggestions}
                          title="Get AI Dosage Recommendations"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline text-xs font-medium">{t('emr.buttons.recDosage')}</span>
                        </Button>
                      </div>

                      <div className="rounded-md border">
                        <Table className="min-w-[1000px] table-fixed">
                          <TableHeader>
                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                              <TableHead className="w-[25%] h-9">{t('emr.labels.medicineName')}</TableHead>
                              <TableHead className="w-[20%] h-9">{t('emr.labels.dosage')}</TableHead>
                              <TableHead className="w-[15%] h-9">{t('emr.labels.frequency')}</TableHead>
                              <TableHead className="w-[15%] h-9">{t('emr.labels.duration')}</TableHead>
                              <TableHead className="w-[20%] h-9">{t('emr.labels.instructionText')}</TableHead>
                              <TableHead className="w-[5%] h-9"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {emrData.pharmacy.map((med, idx) => (
                              <TableRow key={idx} className="hover:bg-muted/5">
                                <TableCell className="p-2 align-top">
                                  <MedicineSearch
                                    value={med.medicineName}
                                    autoFocus={autoFocusMedIdx === idx}
                                    onSelect={(item) => {
                                      const newMeds = [...emrData.pharmacy];
                                      newMeds[idx].medicineName = item.serviceName;
                                      // Auto-fill dosage amount from strengthValue (only when API returns a real value)
                                      if (item.strengthValue > 0) {
                                        newMeds[idx].dosageAmount = String(item.strengthValue);
                                      }
                                      // Auto-fill dosage unit from strengthUnit
                                      if (item.strengthUnit) {
                                        newMeds[idx].dosageUnit = normalizeDosageUnit(item.strengthUnit) || item.strengthUnit;
                                      }
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                      // Clear medicine auto-focus, and move focus to frequency
                                      setAutoFocusMedIdx(-1);
                                      setAutoFocusFreqIdx(idx);
                                      // Record the full ServiceItem to IndexedDB so dosage data is restored on re-selection
                                      incrementMedPrescriptionCount(item).catch(console.error);
                                    }}
                                    className="h-8"
                                  />
                                </TableCell>
                                <TableCell className="p-2 align-top">
                                  <div className="flex gap-1">
                                    <Input
                                      value={med.dosageAmount}
                                      onChange={(e) => {
                                        const newMeds = [...emrData.pharmacy];
                                        newMeds[idx].dosageAmount = e.target.value;
                                        setEmrData({ ...emrData, pharmacy: newMeds });
                                      }}
                                      placeholder={t('emr.labels.amt')}
                                      type="number"
                                      className="border-0 shadow-none focus-visible:ring-1 h-8 p-2 w-20"
                                    />
                                    <select
                                      value={med.dosageUnit}
                                      onChange={(e) => {
                                        const newMeds = [...emrData.pharmacy];
                                        newMeds[idx].dosageUnit = e.target.value;
                                        setEmrData({ ...emrData, pharmacy: newMeds });
                                      }}
                                      className="h-8 text-sm bg-transparent border-0 focus:ring-1 focus:ring-ring rounded-md"
                                      aria-label="Dosage Unit"
                                    >
                                      <option value="">{t('emr.labels.unit')}</option>
                                      <option value="mg">mg</option>
                                      <option value="mcg">mcg</option>
                                      <option value="g">g</option>
                                      <option value="ml">ml</option>
                                      <option value="IU">IU</option>
                                      <option value="tablet">tablet</option>
                                      <option value="capsule">capsule</option>
                                    </select>
                                  </div>
                                </TableCell>
                                <TableCell className="p-2 align-top">
                                  <FrequencySelect
                                    value={med.frequency}
                                    autoFocus={autoFocusFreqIdx === idx}
                                    onAutoFocusDone={() => setAutoFocusFreqIdx(-1)}
                                    onChange={(freq) => {
                                      const newMeds = [...emrData.pharmacy];
                                      newMeds[idx].frequency = freq;
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                      setAutoFocusDurIdx(idx);
                                    }}
                                    placeholder={t('emr.labels.frequency')}
                                    className="h-8"
                                  />
                                </TableCell>
                                <TableCell className="p-2 align-top">
                                  <DurationInput
                                    duration={String(med.duration ?? '')}
                                    durationType={med.durationType}
                                    autoFocus={autoFocusDurIdx === idx}
                                    onAutoFocusDone={() => setAutoFocusDurIdx(-1)}
                                    onChangeDuration={(val) => {
                                      const newMeds = [...emrData.pharmacy];
                                      newMeds[idx].duration = val;
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                    }}
                                    onChangeDurationType={(val) => {
                                      const newMeds = [...emrData.pharmacy];
                                      newMeds[idx].durationType = val;
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                    }}
                                  />
                                </TableCell>
                                <TableCell className="p-2 align-top">
                                  <Input
                                    value={med.instructions}
                                    onChange={(e) => {
                                      const newMeds = [...emrData.pharmacy];
                                      newMeds[idx].instructions = e.target.value;
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                    }}
                                    placeholder={t('emr.labels.instructionText')}
                                    className="border-0 shadow-none focus-visible:ring-1 h-8 p-2"
                                  />
                                </TableCell>
                                <TableCell className="p-2 align-top">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-transparent"
                                    onClick={() => {
                                      const newMeds = emrData.pharmacy.filter((_, i) => i !== idx);
                                      setEmrData({ ...emrData, pharmacy: newMeds });
                                    }}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                            {emrData.pharmacy.length === 0 && (
                              <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                  {t('emr.empty.noMedicationsAdd')}
                                </TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>

                      <div className="flex gap-2 w-full mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 border-dashed text-muted-foreground hover:text-primary hover:border-primary/50"
                          onClick={() => {
                            const newPharmacy = [
                              ...emrData.pharmacy,
                              { medicineName: '', dosageAmount: '', dosageUnit: '', frequency: '', duration: '', durationType: '', instructions: '' }
                            ];
                            setEmrData({ ...emrData, pharmacy: newPharmacy });
                            // Auto-focus the newly added row's medicine search
                            setAutoFocusMedIdx(newPharmacy.length - 1);
                          }}
                        >
                          <PlusCircle className="mr-2 h-4 w-4" />
                          {t('emr.buttons.addMedication')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 border-dashed text-muted-foreground hover:text-primary hover:border-primary/50"
                          onClick={handleImportPreviousMedications}
                          disabled={isImportingMeds || !perms.prescriptions.write}
                        >
                          {isImportingMeds ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Copy className="mr-2 h-4 w-4" />}
                          Import Previous Medications
                        </Button>
                      </div>

                      {/* AI Dosage Suggestions - Show ONLY when editing and suggestions are available */}
                      {aiDosageSuggestions.length > 0 && (
                        <div className="mt-6">
                          <AIDosageSuggestions
                            suggestions={aiDosageSuggestions}
                            currentMedications={emrData.pharmacy}
                            onAccept={handleAcceptDosageSuggestion}
                            onDismiss={handleDismissDosageSuggestion}
                            onModify={handleModifyDosageSuggestion}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    emrData.pharmacy.length === 0 ? <p className="text-muted-foreground text-sm">{t('emr.empty.noMedications')}</p> : (
                      <div className="space-y-3">
                        {/* Table Headers */}
                        <div className="grid grid-cols-4 gap-4 text-xs font-medium text-muted-foreground pb-2 border-b">
                          <span>{t('emr.labels.medicineName')}</span>
                          <span>{t('emr.labels.dosage')}</span>
                          <span>{t('emr.labels.frequency')} & {t('emr.labels.duration')}</span>
                          <span>{t('emr.labels.instructionText')}</span>
                        </div>
                        {emrData.pharmacy.map((med, i) => (
                          <div key={i} className="grid grid-cols-4 gap-4 p-3 border rounded shadow-sm items-start">
                            <div className="font-bold">{med.medicineName}</div>
                            <div className="text-sm">{med.dosageAmount} {med.dosageUnit}</div>
                            <div className="text-sm text-muted-foreground">
                              {med.frequency}{med.duration ? ` for ${med.duration} ${med.durationType}` : ''}
                            </div>
                            <div className="text-xs text-slate-600">{med.instructions || '-'}</div>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            {perms.history.read && (
              <div className="grid gap-6 md:grid-cols-1">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-primary" />
                      <CardTitle>Patient History</CardTitle>
                    </div>
                    {isEditing && perms.history.write && (
                      <SectionAIModifier
                        sectionName="Patient History"
                        data={{ patientHistory: emrData.patientHistory }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.history.write ? (
                      <Textarea
                        value={emrData.patientHistory}
                        onChange={(e) => setEmrData({ ...emrData, patientHistory: e.target.value })}
                        placeholder="Patient medical history..."
                        className="min-h-[100px]"
                      />
                    ) : (
                      <p className="text-sm">{emrData.patientHistory || "No history recorded."}</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Heart className="h-5 w-5 text-primary" />
                      <CardTitle>Family History</CardTitle>
                    </div>
                    {isEditing && perms.history.write && (
                      <SectionAIModifier
                        sectionName="Family History"
                        data={{ familyHistory: emrData.familyHistory }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.history.write ? (
                      <Textarea
                        value={emrData.familyHistory}
                        onChange={(e) => setEmrData({ ...emrData, familyHistory: e.target.value })}
                        placeholder="Family medical history (hereditary conditions, etc.)..."
                        className="min-h-[100px]"
                      />
                    ) : (
                      <p className="text-sm">{emrData.familyHistory || "No family history recorded."}</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-5 w-5 text-primary" />
                      <CardTitle>Surgical History</CardTitle>
                    </div>
                    {isEditing && perms.history.write && (
                      <SectionAIModifier
                        sectionName="Surgical History"
                        data={{ surgicalHistory: emrData.surgicalHistory }}
                        onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                      />
                    )}
                  </CardHeader>
                  <CardContent>
                    {isEditing && perms.history.write ? (
                      <Textarea
                        value={typeof emrData.surgicalHistory === 'string' ? emrData.surgicalHistory : ''}
                        onChange={(e) => setEmrData({ ...emrData, surgicalHistory: e.target.value })}
                        placeholder="Previous surgeries and procedures..."
                        className="min-h-[100px]"
                      />
                    ) : (
                      <p className="text-sm">{typeof emrData.surgicalHistory === 'string' ? emrData.surgicalHistory : "No surgical history recorded."}</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>



          {/* Transcript Tab */}
          <TabsContent value="transcript">
            {perms.transcript.read && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    <CardTitle>Consultation Transcript</CardTitle>
                  </div>
                  {isEditing && perms.transcript.write && (
                    <SectionAIModifier
                      sectionName="Transcript"
                      data={{ transcription: emrData.transcription }}
                      onUpdate={(newData) => setEmrData(prev => ({ ...prev, ...newData }))}
                    />
                  )}
                </CardHeader>
                <CardContent>
                  {isEditing && perms.transcript.write ? (
                    <Textarea value={emrData.transcription} onChange={(e) => setEmrData({ ...emrData, transcription: e.target.value })} className="min-h-[300px]" />
                  ) : (
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {emrData.transcription || "No transcript available."}
                        </p>
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>



          {/* Illustrations Tab */}
          <TabsContent value="illustrations">
            {perms.illustrations.read && (
              <Card>
                <CardContent className="pt-6">
                  <Suspense fallback={<div className="py-10 text-center text-sm text-muted-foreground">Loading illustrations...</div>}>
                    <MedicalIllustrationsTab
                      illustrations={emrData.illustrations}
                      isEditing={isEditing && perms.illustrations.write}
                      onUpdate={(newIllustrations) => setEmrData({ ...emrData, illustrations: newIllustrations })}
                    />
                  </Suspense>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="lab">
            {showLab && (
              <Suspense fallback={<div className="py-10 text-center text-sm text-muted-foreground">{t('emr.lab.loading')}</div>}>
                <LabDocumentsTab
                  registrationId={String(apiPatient?.registrationId || visitInfo?.registrationId || visitId || '')}
                  visitRecordId={visitFromState?.visitId || visitInfo?.visitId}
                  labRecords={emrData.labRecords || []}
                  labReportAiInsights={emrData.labReportAiInsights || []}
                  isEditing={isEditing}
                  onPersistLabData={persistLabData}
                />
              </Suspense>
            )}
          </TabsContent>


        </Tabs>
      </div>

      <Suspense fallback={null}>
        <DruVIInteractionViewer
          open={isDruviViewerOpen}
          onOpenChange={setIsDruviViewerOpen}
          data={druviData}
        />
      </Suspense>
    </AppLayout >
  );
}
