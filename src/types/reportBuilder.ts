export type ReportSectionKey =
  | 'vitals'
  | 'investigation'
  | 'advice'
  | 'patient_demographic'
  | 'chief_complaints'
  | 'on_examination'
  | 'diagnosis'
  | 'rx_medication'
  | 'doctor_signature'
  | 'allergies'
  | 'patient_history'
  | 'family_history'
  | 'surgical_history'
  | 'patient_condition'
  | 'druvi_status'

export type ReportStatus = 'ACTIVE' | 'INACTIVE';

export interface ReportTagging {
  tenantId: number;
  facilityIds: number[];
  departmentIds: string[];
  doctorIds: string[];
}

export interface ReportLayoutConfig {
  pageSize: 'A4' | 'LETTER';
  fontSize: number;
  columnGapMm: number;
  contentPaddingMm: number;
  sectionPaddingPx: number;
  marginsMm: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  headerHeightMm: number;
  footerHeightMm: number;
  watermarkText?: string;
  watermarkImage?: string;
  watermarkOpacity?: number;
  columns: {
    left: ReportSectionKey[];
    right: ReportSectionKey[];
  };
  headerHtml: string;
  footerHtml: string;
  stylesCss?: string;
}

export interface ReportDefinition {
  id: string;
  name: string;
  description?: string;
  status: ReportStatus;
  isDefaultForDoctor?: boolean;
  isDefaultForDepartment?: boolean;
  isDefaultForFacility?: boolean;
  isDefaultForTenant?: boolean;
  tags: ReportTagging;
  layout: ReportLayoutConfig;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionGenerateRequest {
  visitId: string;
  regId: string;
}

export const REPORT_SECTION_LABELS: Record<ReportSectionKey, string> = {
  vitals: 'Vitals',
  investigation: 'Investigation',
  advice: 'Advice',
  patient_demographic: 'Patient Demographic',
  chief_complaints: 'Chief Complaints',
  on_examination: 'On Examination',
  diagnosis: 'Provisional Diagnosis / Diagnosis',
  rx_medication: 'Rx Medication',
  doctor_signature: 'Doctor Signature',
  allergies : 'Allergies',
  patient_history : 'Patient History',
  family_history : 'Family History',
  surgical_history : 'Surgical History',
  patient_condition : 'Patient Condition',
  druvi_status : 'Druvi Status',
};

export const REPORT_SECTION_TO_EMR_MAP: Record<ReportSectionKey, string> = {
  vitals: 'emrData.vitals',
  investigation: 'emrData.service',
  advice: 'emrData.instructions',
  patient_demographic: 'patientDemographic',
  chief_complaints: 'emrData.chiefComplaint',
  on_examination: 'emrData.summary',
  diagnosis: 'emrData.diagnosis',
  rx_medication: 'emrData.pharmacy',
  doctor_signature: 'employeeDetails',
  allergies : 'emrData.pharmacy',
  patient_history : 'emrData.patientHistory',
  family_history : 'emrData.familyHistory',
  surgical_history : 'emrData.surgicalHistory',
  patient_condition : 'emrData.patientCondition',
  druvi_status : 'emrData.druviStatus',
};

export const DEFAULT_REPORT_LEFT_SECTIONS: ReportSectionKey[] = [
  'vitals',
  'investigation',
  'advice',
  'allergies',
  'patient_history',
  'family_history',
  'surgical_history',
  'patient_condition',
  'druvi_status',
];

export const DEFAULT_REPORT_RIGHT_SECTIONS: ReportSectionKey[] = [
  'patient_demographic',
  'chief_complaints',
  'on_examination',
  'diagnosis',
  'rx_medication',
  'doctor_signature',
];

export const buildDefaultReportLayout = (): ReportLayoutConfig => ({
  pageSize: 'A4',
  fontSize: 10,
  columnGapMm: 8,
  contentPaddingMm: 0,
  sectionPaddingPx: 6,
  marginsMm: { top: 8, right: 8, bottom: 8, left: 8 },
  headerHeightMm: 16,
  footerHeightMm: 10,
  watermarkText: '',
  watermarkImage: '',
  watermarkOpacity: 0.12,
  columns: {
    left: [...DEFAULT_REPORT_LEFT_SECTIONS],
    right: [...DEFAULT_REPORT_RIGHT_SECTIONS],
  },
  headerHtml: '',
  footerHtml: '',
  stylesCss: `
    .section { margin-bottom: 8px; page-break-inside: avoid; }
    .section-title { font-size: 11px; font-weight: 700; border-bottom: 1px solid #e2e8f0; margin-bottom: 4px; padding-bottom: 2px; text-transform: uppercase; }
    .rx-title { font-family: "Times New Roman", serif; font-size: 24px; font-weight: 700; }
  `,
});

export const buildDefaultReportDraft = (
  tenantId: number,
  defaultFacilityId?: number
): Omit<ReportDefinition, 'id' | 'createdAt' | 'updatedAt'> => ({
  name: 'New Prescription Report',
  description: '',
  status: 'ACTIVE',
  isDefaultForDepartment: false,
  isDefaultForDoctor: false,
  isDefaultForFacility: false,
  isDefaultForTenant: false,
  tags: {
    tenantId,
    facilityIds: defaultFacilityId ? [defaultFacilityId] : [],
    departmentIds: [],
    doctorIds: [],
  },
  layout: buildDefaultReportLayout(),
});
