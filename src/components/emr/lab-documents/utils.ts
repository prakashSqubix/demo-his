import type { LabReportInsightResult as ExtractorFileResult } from '@/types/emr';

import type {
  DocumentKind,
  ExtractedInsightRow,
  InsightRangeDeviation,
  ExtractorObservationInput,
  ExtractorRowInput,
  InsightObservation,
  PriorityFinding,
  InsightStatus,
  ParsedRange,
  StoredAnnotationScene,
} from './types';

export const getDocumentKind = (value: string): DocumentKind => {
  const normalized = value.toLowerCase();
  if (normalized.includes('.pdf')) return 'pdf';
  if (/\.(jpg|jpeg|png|webp|bmp|tiff|gif)(\?|$)/.test(normalized)) return 'image';
  return 'unknown';
};

export const normalizeOptionalText = (value?: string | null) => {
  if (value == null) return null;
  const normalized = value.trim();
  if (!normalized) return null;
  if (normalized.toLowerCase() === 'null') return null;
  return normalized;
};

export const parseStoredJson = <T,>(value: string | null, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const parseInsightStatus = (flag?: string | null, valueText?: string | null): InsightStatus => {
  const normalized = (flag || '').toLowerCase().trim();
  if (normalized.includes('elevated') || normalized.includes('high')) return 'elevated';
  if (normalized.includes('decreased') || normalized.includes('low')) return 'decreased';
  if (
    normalized.includes('diagnostic') ||
    normalized.includes('positive') ||
    normalized.includes('negative') ||
    normalized.includes('present') ||
    normalized.includes('absent')
  ) return 'diagnostic';
  if (normalized.includes('normal')) return 'normal';
  if (normalized) return 'abnormal';
  if (valueText) return 'diagnostic';
  return 'unknown';
};

const splitMultiValue = (value?: string | null) =>
  (normalizeOptionalText(value) || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export const normalizeRow = (
  documentId: string,
  row: ExtractorRowInput,
  index: number
): ExtractedInsightRow => {
  const value =
    typeof row.value === 'number'
      ? row.value
      : typeof row.value === 'string' && row.value.trim()
        ? Number(row.value)
        : null;
  const safeValue = Number.isFinite(value) ? value : null;
  const valueText = row.value_text || null;

  return {
    id: `${documentId}-${index}`,
    testName: normalizeOptionalText(row.test_name) || 'Unnamed test',
    value: safeValue,
    valueText,
    displayValue: safeValue !== null ? String(safeValue) : valueText || 'N/A',
    unit: normalizeOptionalText(row.unit),
    referenceRange: normalizeOptionalText(row.reference_range),
    rawStatus: normalizeOptionalText(row.status),
    status: parseInsightStatus(row.status, valueText),
    targetOrgans: splitMultiValue(row.target_organ),
    systems: splitMultiValue(row.system),
    clinicalIndication: normalizeOptionalText(row.clinical_indication),
    pathogenType: normalizeOptionalText(row.pathogen_type),
    biomarkerType: normalizeOptionalText(row.biomarker_type),
    isQualitative: safeValue === null && Boolean(valueText),
    isNumeric: safeValue !== null,
  };
};

export const normalizeObservation = (
  documentId: string,
  observation: ExtractorObservationInput,
  index: number
): InsightObservation => ({
  id: `${documentId}-observation-${index}`,
  title:
    normalizeOptionalText(observation.test_name) ||
    normalizeOptionalText(observation.clinical_indication) ||
    `Observation ${index + 1}`,
  note: normalizeOptionalText(observation.note) || normalizeOptionalText(observation.value_text) || null,
  targetOrgans: splitMultiValue(observation.target_organ),
  systems: splitMultiValue(observation.system),
  clinicalIndication: normalizeOptionalText(observation.clinical_indication),
  biomarkerType: normalizeOptionalText(observation.biomarker_type),
});

export const normalizeExtractorNote = (note?: string | null) => {
  const normalized = normalizeOptionalText(note);
  if (!normalized) return null;

  return normalized
    .replace(/Ÿ/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\d+\.\s*/, '')
    .trim();
};

const normalizeLookupText = (value?: string | null) =>
  (value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const isAdministrativeNote = (note: string) => {
  const normalized = note.toLowerCase();
  return [
    'customer care',
    'courts/forum',
    'medico legal',
    'computer generated medical diagnostic report',
    'report delivery may be delayed',
    'quality of the sample received',
    'test results released pertain to the specimen submitted',
    'laboratory investigations are only a tool',
    'interlaboratory variations',
    'sample drawn from outside source',
    'fax:',
    'e-mail:',
    'exclusive jurisdiction',
    'physical signature',
  ].some((pattern) => normalized.includes(pattern));
};

export const parseNumericValue = (value: string) => {
  const match = value.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
};

export const parseReferenceRange = (range?: string | null): ParsedRange => {
  const normalized = normalizeOptionalText(range)?.replace(/[–—]/g, '-').toLowerCase();
  if (!normalized) return { min: null, max: null, isExplicit: false };

  const betweenMatch = normalized.match(/(-?\d+(?:\.\d+)?)\s*(?:-|to)\s*(-?\d+(?:\.\d+)?)/i);
  if (betweenMatch) {
    const first = Number(betweenMatch[1]);
    const second = Number(betweenMatch[2]);
    return {
      min: Math.min(first, second),
      max: Math.max(first, second),
      isExplicit: true,
    };
  }

  const upperMatch =
    normalized.match(/(?:<=|<)\s*(-?\d+(?:\.\d+)?)/) ||
    normalized.match(/(?:up to|less than|under|below)\s*(-?\d+(?:\.\d+)?)/);
  if (upperMatch) {
    return { min: null, max: Number(upperMatch[1]), isExplicit: true };
  }

  const lowerMatch =
    normalized.match(/(?:>=|>)\s*(-?\d+(?:\.\d+)?)/) ||
    normalized.match(/(?:greater than|more than|above|over)\s*(-?\d+(?:\.\d+)?)/);
  if (lowerMatch) {
    return { min: Number(lowerMatch[1]), max: null, isExplicit: true };
  }

  return { min: null, max: null, isExplicit: false };
};

export const getRangeDeviationMetrics = (row: ExtractedInsightRow): InsightRangeDeviation => {
  const parsedRange = parseReferenceRange(row.referenceRange);
  if (row.value === null || parsedRange.min === null || parsedRange.max === null || !parsedRange.isExplicit) {
    return {
      approxSd: null,
      deviationFromRangeSd: null,
      direction: 'unknown',
      severity: 'unavailable',
      distanceFromRange: null,
      zScore: null,
    };
  }

  const span = parsedRange.max - parsedRange.min;
  if (span <= 0) {
    return {
      approxSd: null,
      deviationFromRangeSd: null,
      direction: 'unknown',
      severity: 'unavailable',
      distanceFromRange: null,
      zScore: null,
    };
  }

  const approxSd = span / 4;
  const midpoint = (parsedRange.min + parsedRange.max) / 2;
  const distanceFromRange =
    row.value < parsedRange.min
      ? parsedRange.min - row.value
      : row.value > parsedRange.max
        ? row.value - parsedRange.max
        : 0;
  const direction =
    row.value < parsedRange.min ? 'low' : row.value > parsedRange.max ? 'high' : 'within';
  const deviationFromRangeSd = approxSd > 0 ? distanceFromRange / approxSd : null;
  const zScore = approxSd > 0 ? (row.value - midpoint) / approxSd : null;

  return {
    approxSd,
    deviationFromRangeSd,
    direction,
    severity:
      deviationFromRangeSd === null
        ? 'unavailable'
        : deviationFromRangeSd >= 1
          ? 'critical'
          : deviationFromRangeSd > 0
            ? 'abnormal'
            : 'normal',
    distanceFromRange,
    zScore,
  };
};

const POSITIVE_QUALITATIVE_PATTERNS = [
  'positive',
  'present',
  'detected',
  'reactive',
  'significant',
] as const;

const NEGATIVE_QUALITATIVE_PATTERNS = [
  'negative',
  'absent',
  'not detected',
  'non reactive',
] as const;

const getPriorityTier = (
  row: ExtractedInsightRow,
  metrics: InsightRangeDeviation
): PriorityFinding['tier'] | null => {
  if (metrics.severity === 'critical') return 'critical';
  if (metrics.severity === 'abnormal') return 'abnormal';

  const qualitativeText = `${row.rawStatus || ''} ${row.valueText || ''}`.toLowerCase();
  if (
    row.status === 'diagnostic' &&
    POSITIVE_QUALITATIVE_PATTERNS.some((pattern) => qualitativeText.includes(pattern)) &&
    !NEGATIVE_QUALITATIVE_PATTERNS.some((pattern) => qualitativeText.includes(pattern))
  ) {
    return 'diagnostic';
  }

  if (['elevated', 'decreased', 'abnormal'].includes(row.status)) {
    return 'monitor';
  }

  return null;
};

const getPriorityScore = (
  row: ExtractedInsightRow,
  metrics: InsightRangeDeviation,
  tier: PriorityFinding['tier']
) => {
  const tierBaseScore = {
    critical: 1000,
    abnormal: 700,
    diagnostic: 500,
    monitor: 350,
  } as const;

  const deviationScore = (metrics.deviationFromRangeSd ?? 0) * 100;
  const abnormalStatusBonus = {
    abnormal: 60,
    elevated: 50,
    decreased: 50,
    diagnostic: 30,
    normal: 0,
    unknown: 0,
  } as const;

  return tierBaseScore[tier] + deviationScore + abnormalStatusBonus[row.status];
};

export const getPriorityFindings = (rows: ExtractedInsightRow[]): PriorityFinding[] => {
  return rows
    .map((row) => {
      const metrics = getRangeDeviationMetrics(row);
      const tier = getPriorityTier(row, metrics);
      if (!tier) return null;

      const label = tier === 'critical'
        ? 'Critical'
        : tier === 'abnormal'
          ? 'Abnormal'
          : tier === 'diagnostic'
            ? 'Diagnostic'
            : 'Needs Review';

      const summary =
        row.referenceRange && metrics.direction !== 'unknown' && metrics.deviationFromRangeSd !== null
          ? `${metrics.deviationFromRangeSd.toFixed(1)} SD ${
              metrics.direction === 'high' ? 'above' : metrics.direction === 'low' ? 'below' : 'within'
            } range`
          : row.rawStatus || row.valueText || row.status;

      return {
        row,
        metrics,
        score: getPriorityScore(row, metrics, tier),
        tier,
        label,
        summary,
      } satisfies PriorityFinding;
    })
    .filter((item): item is PriorityFinding => Boolean(item))
    .sort((left, right) => right.score - left.score || left.row.testName.localeCompare(right.row.testName));
};

export const getRelatedNotesForRow = (row: ExtractedInsightRow, observations: InsightObservation[]) => {
  const rowTokens = new Set(
    [
      normalizeLookupText(row.testName),
      normalizeLookupText(row.clinicalIndication),
      ...row.systems.map((item) => normalizeLookupText(item)),
      ...row.targetOrgans.map((item) => normalizeLookupText(item)),
    ].filter(Boolean)
  );

  return observations
    .filter((observation) => {
      if (!observation.note) return false;

      const observationTokens = [
        normalizeLookupText(observation.title),
        normalizeLookupText(observation.clinicalIndication),
        ...observation.systems.map((item) => normalizeLookupText(item)),
        ...observation.targetOrgans.map((item) => normalizeLookupText(item)),
      ].filter(Boolean);

      return observationTokens.some((token) => rowTokens.has(token));
    })
    .map((observation) => observation.note)
    .filter((note, index, collection): note is string => Boolean(note) && collection.indexOf(note) === index);
};

export const getInsightResultForDocument = (
  insights: ExtractorFileResult[],
  document?: { name: string } | null
) => {
  if (!document) return null;
  return insights.find((item) => item.filename === document.name) || null;
};

export const mergeInsightResult = (insights: ExtractorFileResult[], nextInsight: ExtractorFileResult) => {
  const filename = nextInsight.filename;
  if (!filename) return insights;

  const existingIndex = insights.findIndex((item) => item.filename === filename);
  if (existingIndex === -1) return [...insights, nextInsight];

  return insights.map((item, index) => (index === existingIndex ? nextInsight : item));
};

const sanitizeFileStem = (value: string) =>
  value
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'report';

const getFileExtension = (fileName: string) => {
  const match = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? `.${match[1]}` : '';
};

const buildNormalizedFileName = ({
  originalName,
  registrationId,
  index,
  total,
}: {
  originalName: string;
  registrationId: string;
  index: number;
  total: number;
}) => {
  const extension = getFileExtension(originalName);
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const stem = sanitizeFileStem(originalName);
  const suffix = total > 1 ? `-${String(index + 1).padStart(2, '0')}` : '';
  return `lab-record-${registrationId.toLowerCase()}-${stem}-${timestamp}${suffix}${extension}`;
};

export const normalizeUploadFiles = (files: File[], registrationId: string) =>
  files.map((file, index) => {
    const normalizedName = buildNormalizedFileName({
      originalName: file.name,
      registrationId,
      index,
      total: files.length,
    });

    return new File([file], normalizedName, {
      type: file.type,
      lastModified: file.lastModified,
    });
  });

export const parseStoredAnnotation = (value: string | null, fallback: StoredAnnotationScene): StoredAnnotationScene => {
  const parsed = parseStoredJson<Partial<StoredAnnotationScene> | null>(value, null);

  if (!parsed || typeof parsed !== 'object') {
    return fallback;
  }

  return {
    elements: Array.isArray(parsed.elements) ? parsed.elements : fallback.elements,
    appState:
      parsed.appState && typeof parsed.appState === 'object'
        ? {
            viewBackgroundColor:
              typeof parsed.appState.viewBackgroundColor === 'string'
                ? parsed.appState.viewBackgroundColor
                : fallback.appState.viewBackgroundColor,
            currentItemFontFamily:
              typeof parsed.appState.currentItemFontFamily === 'number'
                ? parsed.appState.currentItemFontFamily
                : fallback.appState.currentItemFontFamily,
          }
        : fallback.appState,
    files:
      parsed.files && typeof parsed.files === 'object' && !Array.isArray(parsed.files)
        ? parsed.files
        : fallback.files,
  };
};
