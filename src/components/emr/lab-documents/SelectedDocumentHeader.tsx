import { useTranslation } from "react-i18next";
import {
  ExternalLink,
  Highlighter,
  Loader2,
  Save,
  Sparkles,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { LabDocumentEntry } from "./types";

interface SelectedDocumentHeaderProps {
  annotationMode: boolean;
  canAnnotateDocument: boolean;
  canEditAnnotations: boolean;
  hasUnsavedInsightDraft: boolean;
  isExtracting: boolean;
  selectedDocument: LabDocumentEntry;
  selectedDocumentUrl: string | null;
  selectedSavedInsight: unknown;
  onCloseDocument: () => void;
  onExtractInsights: () => void;
  onSaveAnnotation: () => void;
  onToggleAnnotationMode: () => void;
}

export function SelectedDocumentHeader({
  annotationMode,
  canAnnotateDocument,
  canEditAnnotations,
  hasUnsavedInsightDraft,
  isExtracting,
  selectedDocument,
  selectedDocumentUrl,
  selectedSavedInsight,
  onCloseDocument,
  onExtractInsights,
  onSaveAnnotation,
  onToggleAnnotationMode,
}: SelectedDocumentHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-background/80 px-4 py-3">
      <div className="min-w-0">
        <div className="min-w-0 truncate font-semibold">
          {selectedDocument.name}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{selectedDocument.kind.toUpperCase()}</Badge>
          {hasUnsavedInsightDraft ? (
            <Badge className="bg-amber-500 text-white hover:bg-amber-500">
              {t("emr.lab.messages.unsavedInsights")}
            </Badge>
          ) : selectedSavedInsight ? (
            <Badge variant="secondary">
              {t("emr.lab.messages.savedInsights")}
            </Badge>
          ) : null}
          <span className="truncate">{selectedDocument.fileKey}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex w-full items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {selectedDocument.kind === "pdf" && selectedDocumentUrl ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  window.open(selectedDocumentUrl, "_blank", "noopener,noreferrer")
                }
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                {t("emr.lab.actions.openPdf")}
              </Button>
            ) : null}
          <Button
            size="sm"
            className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 text-white shadow-lg shadow-fuchsia-500/20 hover:opacity-95"
            onClick={onExtractInsights}
            disabled={!canEditAnnotations || isExtracting || !selectedDocumentUrl}
          >
              {isExtracting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              {t("emr.lab.actions.aiInsights")}
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 self-start"
            onClick={onCloseDocument}
            title="Close document"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={annotationMode ? "default" : "outline"}
            size="sm"
            onClick={onToggleAnnotationMode}
            disabled={!canEditAnnotations || !canAnnotateDocument}
          >
            <Highlighter className="mr-2 h-4 w-4" />
            {t("emr.lab.actions.annotate")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onSaveAnnotation}
            disabled={
              !annotationMode || !canEditAnnotations || !canAnnotateDocument
            }
          >
            <Save className="mr-2 h-4 w-4" />
            {t("emr.lab.actions.saveAnnotation")}
          </Button>
        </div>
      </div>
    </div>
  );
}
