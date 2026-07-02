import type { BinaryFiles, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';

import type {
  LabRecord,
  LabReportInsightObservation as ExtractorObservation,
  LabReportInsightResult as ExtractorFileResult,
  LabReportInsightRow as ExtractorRow,
} from '@/types/emr';

export type ViewerMode = 'viewer' | 'split' | 'insights';
export type DocumentKind = 'pdf' | 'image' | 'unknown';
export type InsightStatus = 'normal' | 'elevated' | 'decreased' | 'diagnostic' | 'abnormal' | 'unknown';
export type InsightFilter = 'all' | InsightStatus;
export type ValueFilter = 'all' | 'numeric' | 'qualitative';
export type RangeDeviationDirection = 'high' | 'low' | 'within' | 'unknown';
export type RangeDeviationSeverity = 'critical' | 'abnormal' | 'normal' | 'unavailable';
export type InsightSectionId =
  | 'overview'
  | 'summary'
  | 'deviation'
  | 'signalMix'
  | 'distribution'
  | 'systems'
  | 'filters'
  | 'findings';

export interface ExtractedInsightRow {
  id: string;
  testName: string;
  value: number | null;
  valueText: string | null;
  displayValue: string;
  unit?: string | null;
  referenceRange?: string | null;
  rawStatus?: string | null;
  status: InsightStatus;
  targetOrgans: string[];
  systems: string[];
  clinicalIndication?: string | null;
  pathogenType?: string | null;
  biomarkerType?: string | null;
  isQualitative: boolean;
  isNumeric: boolean;
}

export interface InsightObservation {
  id: string;
  title: string;
  note: string | null;
  targetOrgans: string[];
  systems: string[];
  clinicalIndication?: string | null;
  biomarkerType?: string | null;
}

export interface ParsedRange {
  min: number | null;
  max: number | null;
  isExplicit: boolean;
}

export interface InsightRangeDeviation {
  approxSd: number | null;
  deviationFromRangeSd: number | null;
  direction: RangeDeviationDirection;
  severity: RangeDeviationSeverity;
  distanceFromRange: number | null;
  zScore: number | null;
}

export interface PriorityFinding {
  row: ExtractedInsightRow;
  metrics: InsightRangeDeviation;
  score: number;
  tier: 'critical' | 'abnormal' | 'diagnostic' | 'monitor';
  label: string;
  summary: string;
}

export interface LabDocumentEntry {
  id: string;
  name: string;
  fileKey: string;
  kind: DocumentKind;
  status: string;
  annotation?: LabRecord['annotation'];
}

export interface LabDocumentsTabProps {
  registrationId?: string;
  visitRecordId?: string;
  labRecords: LabRecord[];
  labReportAiInsights: ExtractorFileResult[];
  isEditing: boolean;
  onPersistLabData: (data: {
    labRecords: LabRecord[];
    labReportAiInsights: ExtractorFileResult[];
  }) => Promise<void>;
}

export interface StoredAnnotationScene {
  elements: NonNullable<ExcalidrawInitialDataState['elements']>;
  appState: Pick<
    NonNullable<ExcalidrawInitialDataState['appState']>,
    'viewBackgroundColor' | 'currentItemFontFamily'
  >;
  files: BinaryFiles;
}

export type ExcalidrawScene = ExcalidrawInitialDataState;

export type ExtractorRowInput = ExtractorRow;
export type ExtractorObservationInput = ExtractorObservation;
export type ExtractorFileResultInput = ExtractorFileResult;
