import { useTranslation } from 'react-i18next';
import { FileImage, FileText } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type { LabDocumentEntry } from './types';

interface DocumentListProps {
  documents: LabDocumentEntry[];
  draftInsightsByDocument: Record<string, unknown>;
  labReportAiInsights: Array<{ filename?: string }>;
  selectedDocumentId: string | null;
  onSelect: (documentId: string | null) => void;
}

export function DocumentList({
  documents,
  draftInsightsByDocument,
  labReportAiInsights,
  selectedDocumentId,
  onSelect,
}: DocumentListProps) {
  const { t } = useTranslation();

  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-white/60 bg-white/70 shadow-sm backdrop-blur-sm">
      <div className="border-b border-border/60 px-4 py-3">
        <div className="text-sm font-semibold">{t('emr.lab.documents.title')}</div>
      </div>
      <div className="divide-y">
        {documents.map((document) => {
          const isActive = selectedDocumentId === document.id;
          return (
            <button
              type="button"
              key={document.id}
              onClick={() => onSelect(isActive ? null : document.id)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                isActive ? 'bg-primary/5' : 'hover:bg-muted/40'
              }`}
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br ${
                  isActive ? 'border-primary/20 from-sky-100 to-violet-100' : 'border-border/60 from-slate-100 to-white'
                }`}
              >
                {document.kind === 'image' ? (
                  <FileImage className="h-6 w-6 text-slate-600" />
                ) : (
                  <FileText className="h-6 w-6 text-slate-600" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-foreground">{document.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{document.kind.toUpperCase()}</Badge>
                  {draftInsightsByDocument[document.id] ? (
                    <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                      {t('emr.lab.messages.unsavedInsights')}
                    </Badge>
                  ) : labReportAiInsights.some((item) => item.filename === document.name) ? (
                    <Badge variant="secondary">{t('emr.lab.messages.savedInsights')}</Badge>
                  ) : null}
                </div>
              </div>
              <div className={`h-2.5 w-2.5 rounded-full ${isActive ? 'bg-primary' : 'bg-muted-foreground/20'}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
