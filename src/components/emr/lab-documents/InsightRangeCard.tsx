import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';

import { STATUS_COLORS } from './constants';
import { BiomarkerBadge, TargetOrganBadge } from './InsightBadges';
import type { ExtractedInsightRow } from './types';
import { parseNumericValue, parseReferenceRange } from './utils';

export function InsightRangeCard({
  relatedNotes,
  row,
}: {
  relatedNotes: string[];
  row: ExtractedInsightRow;
}) {
  const { t } = useTranslation();
  const parsedValue = parseNumericValue(row.displayValue);
  const parsedRange = parseReferenceRange(row.referenceRange);
  const min = parsedRange.min ?? (parsedValue !== null ? Math.max(0, parsedValue * 0.7) : 0);
  const max = parsedRange.max ?? (parsedValue !== null ? parsedValue * 1.3 : 100);
  const span = Math.max(max - min, 1);
  const marker = parsedValue !== null ? Math.min(100, Math.max(0, ((parsedValue - min) / span) * 100)) : 50;
  const rangeStart = parsedRange.min !== null ? Math.min(100, Math.max(0, ((parsedRange.min - min) / span) * 100)) : 20;
  const rangeWidth =
    parsedRange.min !== null && parsedRange.max !== null
      ? Math.max(12, Math.min(100 - rangeStart, ((parsedRange.max - parsedRange.min) / span) * 100))
      : 60;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-slate-50/80 p-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t('emr.lab.insights.rangeCard.recorded')}</span>
          <span>
            {row.displayValue}
            {row.unit ? ` ${row.unit}` : ''}
          </span>
        </div>
        {parsedValue !== null && parsedRange.isExplicit ? (
          <div className="mt-4">
            <div className="relative h-3 rounded-full bg-slate-200">
              <div
                className="absolute top-0 h-3 rounded-full bg-emerald-300/80"
                style={{ left: `${rangeStart}%`, width: `${rangeWidth}%` }}
              />
              <div
                className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                style={{ left: `${marker}%`, backgroundColor: STATUS_COLORS[row.status] }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
              <span>{min.toFixed(1)}</span>
              <span>{max.toFixed(1)}</span>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white/70 px-3 py-2 text-xs text-muted-foreground">
            {row.referenceRange || t('emr.lab.insights.noReference')}
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.status')}
          </div>
          <div className="mt-1 text-sm font-semibold capitalize" style={{ color: STATUS_COLORS[row.status] }}>
            {row.rawStatus || row.status}
          </div>
        </div>
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.reference')}
          </div>
          <div className="mt-1 text-sm font-semibold">{row.referenceRange || '—'}</div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.system')}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {row.systems.length > 0 ? (
              row.systems.map((system) => (
                <Badge key={system} variant="outline">
                  {system}
                </Badge>
              ))
            ) : (
              <span className="text-sm font-semibold">—</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.organ')}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {row.targetOrgans.length > 0 ? (
              row.targetOrgans.map((organ) => <TargetOrganBadge key={organ} organ={organ} />)
            ) : (
              <span className="text-sm font-semibold">—</span>
            )}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.biomarker')}
          </div>
          <div className="mt-2">
            <BiomarkerBadge biomarkerType={row.biomarkerType} />
          </div>
        </div>
        <div className="rounded-xl border bg-white/80 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.indication')}
          </div>
          <div className="mt-1 text-sm font-semibold">{row.clinicalIndication || '—'}</div>
        </div>
      </div>
      {relatedNotes.length > 0 ? (
        <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {t('emr.lab.insights.rangeCard.notes')}
          </div>
          <div className="mt-2 space-y-2 text-sm text-slate-700">
            {relatedNotes.map((note, index) => (
              <p key={`${index}-${note.slice(0, 12)}`}>{note}</p>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
