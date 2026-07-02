import { Suspense, lazy } from 'react';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { Loader2 } from 'lucide-react';

import type { ExcalidrawScene, LabDocumentEntry } from './types';
import { getAnnotationStorageKey } from './annotation';

const ExcalidrawWrapper = lazy(() => import('../ExcalidrawWrapper'));
const PdfAnnotationViewer = lazy(() =>
  import('../PdfAnnotationViewer').then((module) => ({ default: module.PdfAnnotationViewer }))
);

interface DocumentPreviewProps {
  annotationMode: boolean;
  canAnnotateWithExcalidraw: boolean;
  canEditAnnotations: boolean;
  document: LabDocumentEntry;
  hasSavedImageAnnotations: boolean;
  imageAnnotationScene: ExcalidrawScene | null;
  isDocumentLoading: boolean;
  isImageAnnotationSceneLoading: boolean;
  onApiInit: (api: ExcalidrawImperativeAPI | null) => void;
  selectedDocumentUrl: string | null;
  labels: {
    annotationLoading: string;
    error: string;
    loading: string;
    unsupported: string;
  };
}

const LoadingState = ({ label }: { label: string }) => (
  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
    {label}
  </div>
);

export function DocumentPreview({
  annotationMode,
  canAnnotateWithExcalidraw,
  canEditAnnotations,
  document,
  hasSavedImageAnnotations,
  imageAnnotationScene,
  isDocumentLoading,
  isImageAnnotationSceneLoading,
  onApiInit,
  selectedDocumentUrl,
  labels,
}: DocumentPreviewProps) {
  if (isDocumentLoading) {
    return <LoadingState label={labels.loading} />;
  }

  if (!selectedDocumentUrl) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed bg-muted/30 p-8 text-center text-muted-foreground">
        {labels.error}
      </div>
    );
  }

  if (document.kind === 'image') {
    if (annotationMode && canAnnotateWithExcalidraw) {
      if (isImageAnnotationSceneLoading) {
        return <LoadingState label={labels.annotationLoading} />;
      }

      if (!imageAnnotationScene) {
        return <img src={selectedDocumentUrl} alt={document.name} className="h-full w-full object-contain" />;
      }

      return (
        <Suspense fallback={<LoadingState label={labels.annotationLoading} />}>
          <ExcalidrawWrapper
            key={`${document.id}-${selectedDocumentUrl || 'no-url'}`}
            initialData={imageAnnotationScene}
            viewModeEnabled={!canEditAnnotations}
            onApiInit={onApiInit}
          />
        </Suspense>
      );
    }

    if (hasSavedImageAnnotations && imageAnnotationScene) {
      return (
        <Suspense fallback={<LoadingState label={labels.annotationLoading} />}>
          <ExcalidrawWrapper
            key={`${document.id}-${selectedDocumentUrl || 'no-url'}-readonly`}
            initialData={imageAnnotationScene}
            viewModeEnabled
            onApiInit={() => {}}
          />
        </Suspense>
      );
    }

    return <img src={selectedDocumentUrl} alt={document.name} className="h-full w-full object-contain" />;
  }

  if (document.kind === 'pdf') {
    return (
      <Suspense fallback={<LoadingState label={labels.loading} />}>
        <PdfAnnotationViewer
          fileUrl={selectedDocumentUrl}
          storageKey={getAnnotationStorageKey(document.id)}
          annotationMode={annotationMode}
        />
      </Suspense>
    );
  }

  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed bg-muted/30 p-8 text-center text-muted-foreground">
      {labels.unsupported}
    </div>
  );
}
