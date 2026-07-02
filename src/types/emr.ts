/**
 * Electronic Medical Record Types
 */

/**
 * Represents the user who last updated a record
 */
export interface UpdatedBy {
  id: string;
  name: string;
}

export interface ChiefComplaint {
  complaintName: string;
  duration: number | string;
  durationType: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface Diagnosis {
  diagnosisName: string;
  icdCode: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface Medication {
  medicineName: string;
  dosageAmount: number | string;
  dosageUnit: string;
  frequency: string;
  duration: string | number;
  durationType: string;
  instructions: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface Service {
  testOrServiceName: string;
  serviceType?: string;
  serviceCode?: string;
  dateAndTime: string;
  instructions: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface Instruction {
  generalInstructions: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface Allergy {
  allergyName: string;
  severity: 'mild' | 'moderate' | 'severe';
  reaction?: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface VitalSign {
  name: string;
  value: string | number;
  unit: string;
  timestamp?: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface PatientCondition {
  condition: string;
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

/**
 * DruVI (Drug-Drug & Drug-Food Interaction) Check Status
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


export interface MedicalIllustration {
  id: string;
  name: string;
  data: string; // JSON string of Excalidraw elements/state
  thumbnail?: string; // Optional base64 thumbnail
  updatedBy?: UpdatedBy;
  updatedAt?: string;
}

export interface LabRecord {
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
}

export interface LabReportInsightRow {
  test_name?: string;
  value?: string | number | null;
  value_text?: string | null;
  unit?: string | null;
  reference_range?: string | null;
  status?: string | null;
  target_organ?: string | null;
  system?: string | null;
  clinical_indication?: string | null;
  pathogen_type?: string | null;
  biomarker_type?: string | null;
}

export interface LabReportInsightObservation {
  test_name?: string | null;
  value_text?: string | null;
  note?: string | null;
  target_organ?: string | null;
  system?: string | null;
  clinical_indication?: string | null;
  pathogen_type?: string | null;
  biomarker_type?: string | null;
}

export interface LabReportInsightResult {
  filename?: string;
  success?: boolean;
  error?: string | null;
  data?: {
    total_rows?: number;
    rows?: LabReportInsightRow[];
    observations?: LabReportInsightObservation[];
    notes?: string[];
  };
}

export interface EMRData {
  chiefComplaint: ChiefComplaint[];
  diagnosis: Diagnosis[];
  allergies: Allergy[];
  patientHistory: string;
  familyHistory: string;
  surgicalHistory: string;
  pharmacy: Medication[];
  service: Service[];
  vitals?: VitalSign[];
  instructions: Instruction[];
  patientCondition?: PatientCondition[];
  status: string;
  summary: string;
  transcription: string;
  aiNote?: {
    content: string;
    originalContent: string;
    isGenerated: boolean;
    timestamp: string;
    lastEditedBy?: string;
  };
  druviStatus?: DruVIStatus;
  illustrations?: MedicalIllustration[];
  labRecords?: LabRecord[];
  labReportAiInsights?: LabReportInsightResult[];
}

export interface PatientVisit {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  age: number;
  gender: string;
  visitDate: string;
  visitTime: string;
  visitType: 'Consultation' | 'Follow-up' | 'Emergency' | 'Routine Check' | 'General' | string;
  status: 'Waiting' | 'In Progress' | 'Completed' | 'Cancelled' | 'DRAFT' | 'SIGNED' | string;
  doctor: string;
  department: string;
  chiefComplaint?: string;
  emrData?: EMRData;
}

export interface EMRPatientDemographics {
  profilePic?: string;
  profilePicUrl?: string;
  salutation?: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  gender: string;
  dob: string;
  bloodGroup?: string;
  address?: string;
  registrationId: string;
  // Optional / Helper fields
  age?: number;
  fullName?: string;
  phone?: string;
}

export enum EmrSection {
  VITALS = 'VITALS',
  CHIEF_COMPLAINT = 'CHIEF_COMPLAINT',
  DIAGNOSIS = 'DIAGNOSIS',
  HISTORY = 'HISTORY', // Composite: Allergies, Family History, Surgical History, Patient History
  PRESCRIPTIONS = 'PRESCRIPTIONS',
  SERVICES = 'SERVICES',
  INSTRUCTIONS = 'INSTRUCTIONS',
  TRANSCRIPT = 'TRANSCRIPT',
  ILLUSTRATIONS = 'ILLUSTRATIONS'
}
