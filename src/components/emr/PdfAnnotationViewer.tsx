import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eraser, Highlighter, PenLine, RotateCcw } from 'lucide-react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

type AnnotationTool = 'pen' | 'highlight' | 'erase';

interface AnnotationPoint {
  x: number;
  y: number;
}

interface PdfStroke {
  id: string;
  tool: Exclude<AnnotationTool, 'erase'>;
  color: string;
  width: number;
  points: AnnotationPoint[];
}

interface PdfAnnotationDocument {
  version: 1;
  pages: Record<string, PdfStroke[]>;
}

interface PdfPageMetric {
  pageNumber: number;
  width: number;
  height: number;
  scale: number;
}

interface PdfAnnotationViewerProps {
  fileUrl: string;
  storageKey: string;
  annotationMode: boolean;
  onAutosave?: () => void;
}

const defaultAnnotationDocument: PdfAnnotationDocument = {
  version: 1,
  pages: {},
};

const TOOL_STYLE: Record<Exclude<AnnotationTool, 'erase'>, { color: string; width: number }> = {
  pen: { color: '#0f172a', width: 2.4 },
  highlight: { color: 'rgba(250, 204, 21, 0.35)', width: 12 },
};

const parseStoredAnnotations = (storageKey: string): PdfAnnotationDocument => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaultAnnotationDocument;
    const parsed = JSON.parse(raw) as PdfAnnotationDocument;
    if (!parsed?.pages) return defaultAnnotationDocument;
    return parsed;
  } catch {
    return defaultAnnotationDocument;
  }
};

const createStrokeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `stroke-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const getCanvasPoint = (event: PointerEvent | React.PointerEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
};

const drawStroke = (
  context: CanvasRenderingContext2D,
  stroke: PdfStroke,
  width: number,
  height: number
) => {
  if (stroke.points.length === 0) return;

  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = stroke.color;
  context.lineWidth = stroke.width;
  context.globalAlpha = stroke.tool === 'highlight' ? 0.8 : 1;

  if (stroke.tool === 'highlight') {
    context.globalCompositeOperation = 'multiply';
  }

  context.beginPath();
  stroke.points.forEach((point, index) => {
    const x = point.x * width;
    const y = point.y * height;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
  context.restore();
};

const getCursorClassName = (annotationMode: boolean, tool: AnnotationTool) => {
  if (!annotationMode) return 'pointer-events-none';

  switch (tool) {
    case 'highlight':
      return 'cursor-copy';
    case 'erase':
      return 'cursor-cell';
    case 'pen':
    default:
      return 'cursor-crosshair';
  }
};

export function PdfAnnotationViewer({
  fileUrl,
  storageKey,
  annotationMode,
  onAutosave,
}: PdfAnnotationViewerProps) {
  const { t } = useTranslation();
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  const [pageMetrics, setPageMetrics] = useState<PdfPageMetric[]>([]);
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState<AnnotationTool>('pen');
  const [annotations, setAnnotations] = useState<PdfAnnotationDocument>(() => parseStoredAnnotations(storageKey));
  const pdfCanvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const annotationCanvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const renderTasksRef = useRef<Record<number, RenderTask | null>>({});
  const currentStrokeRef = useRef<{ pageNumber: number; stroke: PdfStroke } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    setAnnotations(parseStoredAnnotations(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const updateWidth = () => {
      setViewportWidth(node.clientWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    let nextDocument: PDFDocumentProxy | null = null;
    const loadingTask = getDocument({ url: fileUrl, isImageDecoderSupported: false });

    setPdfDocument(null);
    setPageMetrics([]);
    currentStrokeRef.current = null;
    Object.values(renderTasksRef.current).forEach((task) => task?.cancel());
    renderTasksRef.current = {};

    const loadDocument = async () => {
      const document = await loadingTask.promise;
      nextDocument = document;
      if (!active) return;
      setPdfDocument(document);
    };

    loadDocument().catch((error) => {
      if (error?.name === 'AbortException' || error?.message === 'Loading aborted') {
        return; // Ignore intentional aborts on unmount
      }
      console.error('Failed to load PDF document', error);
      if (active) {
        setPdfDocument(null);
        setPageMetrics([]);
      }
    });

    return () => {
      active = false;
      currentStrokeRef.current = null;
      void loadingTask.destroy();
    };
  }, [fileUrl]);

  useEffect(() => {
    let active = true;

    const computePageMetrics = async () => {
      if (!pdfDocument) {
        setPageMetrics([]);
        return;
      }

      const nextMetrics: PdfPageMetric[] = [];
      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
        const page = await pdfDocument.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(320, viewportWidth - 32);
        const fitScale = availableWidth / baseViewport.width;
        const pageScale = fitScale * zoom;
        const viewport = page.getViewport({ scale: pageScale });
        nextMetrics.push({
          pageNumber,
          width: viewport.width,
          height: viewport.height,
          scale: pageScale,
        });
      }

      if (active) setPageMetrics(nextMetrics);
    };

    computePageMetrics().catch((error) => {
      console.error('Failed to compute PDF page metrics', error);
      if (active) setPageMetrics([]);
    });

    return () => {
      active = false;
    };
  }, [pdfDocument, viewportWidth, zoom]);



  useEffect(() => {
    let cancelled = false;

    const renderPages = async () => {
      if (!pdfDocument || pageMetrics.length === 0) return;

      for (const metric of pageMetrics) {
        if (cancelled) break;

        const canvas = pdfCanvasRefs.current[metric.pageNumber];
        if (!canvas) continue;

        renderTasksRef.current[metric.pageNumber]?.cancel();
        renderTasksRef.current[metric.pageNumber] = null;

        try {
          const page = await pdfDocument.getPage(metric.pageNumber);
          if (cancelled) break;

          const viewport = page.getViewport({ scale: metric.scale });
          const context = canvas.getContext('2d', { alpha: false });
          if (!context) continue;

          const dpr = window.devicePixelRatio || 1;
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;

          context.setTransform(1, 0, 0, 1, 0, 0);
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);

          const renderTask = page.render({
            canvasContext: context,
            canvas: null,
            viewport,
            transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
            background: '#ffffff',
          });
          renderTasksRef.current[metric.pageNumber] = renderTask;
          await renderTask.promise;
        } catch (error) {
          if (!cancelled && error instanceof Error && error.name !== 'RenderingCancelledException') {
            console.error(`Failed to render PDF page ${metric.pageNumber}`, error);
          }
        } finally {
          if (renderTasksRef.current[metric.pageNumber]) {
            renderTasksRef.current[metric.pageNumber] = null;
          }
        }
      }
    };

    renderPages().catch((error) => {
      console.error('Failed to render PDF pages', error);
    });

    return () => {
      cancelled = true;
      Object.values(renderTasksRef.current).forEach((task) => task?.cancel());
      renderTasksRef.current = {};
    };
  }, [pageMetrics, pdfDocument, zoom]);

  const redrawAnnotationLayer = useCallback((pageNumber: number, previewStroke?: PdfStroke | null) => {
    const canvas = annotationCanvasRefs.current[pageNumber];
    const metric = pageMetrics.find((item) => item.pageNumber === pageNumber);
    if (!canvas || !metric) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(metric.width * dpr);
    canvas.height = Math.floor(metric.height * dpr);
    canvas.style.width = `${metric.width}px`;
    canvas.style.height = `${metric.height}px`;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, metric.width, metric.height);

    const strokes = annotations.pages[String(pageNumber)] || [];
    strokes.forEach((stroke) => drawStroke(context, stroke, metric.width, metric.height));
    if (previewStroke) drawStroke(context, previewStroke, metric.width, metric.height);
  }, [annotations.pages, pageMetrics]);

  useEffect(() => {
    pageMetrics.forEach((metric) => redrawAnnotationLayer(metric.pageNumber));
  }, [pageMetrics, redrawAnnotationLayer]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(annotations));
    onAutosave?.();
  }, [annotations, onAutosave, storageKey]);

  const removeStrokeAtPoint = useCallback((pageNumber: number, point: AnnotationPoint) => {
    setAnnotations((current) => {
      const pageKey = String(pageNumber);
      const pageStrokes = current.pages[pageKey] || [];
      const threshold = 0.025;
      const nextStrokes = pageStrokes.filter(
        (stroke) =>
          !stroke.points.some((existingPoint) => {
            const dx = existingPoint.x - point.x;
            const dy = existingPoint.y - point.y;
            return Math.sqrt(dx * dx + dy * dy) <= threshold;
          })
      );

      return {
        ...current,
        pages: {
          ...current.pages,
          [pageKey]: nextStrokes,
        },
      };
    });
  }, []);

  const handlePointerDown = (pageNumber: number, event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotationMode) return;

    const canvas = event.currentTarget;
    const point = getCanvasPoint(event, canvas);

    if (tool === 'erase') {
      removeStrokeAtPoint(pageNumber, point);
      return;
    }

    canvas.setPointerCapture(event.pointerId);
    const style = TOOL_STYLE[tool];
    currentStrokeRef.current = {
      pageNumber,
      stroke: {
        id: createStrokeId(),
        tool,
        color: style.color,
        width: style.width,
        points: [point],
      },
    };
    redrawAnnotationLayer(pageNumber, currentStrokeRef.current.stroke);
  };

  const handlePointerMove = (pageNumber: number, event: React.PointerEvent<HTMLCanvasElement>) => {
    const activeStroke = currentStrokeRef.current;
    if (!activeStroke || activeStroke.pageNumber !== pageNumber) return;

    const point = getCanvasPoint(event, event.currentTarget);
    activeStroke.stroke.points.push(point);
    redrawAnnotationLayer(pageNumber, activeStroke.stroke);
  };

  const finishStroke = (pageNumber: number) => {
    const activeStroke = currentStrokeRef.current;
    if (!activeStroke || activeStroke.pageNumber !== pageNumber) return;

    setAnnotations((current) => {
      const pageKey = String(pageNumber);
      return {
        ...current,
        pages: {
          ...current.pages,
          [pageKey]: [...(current.pages[pageKey] || []), activeStroke.stroke],
        },
      };
    });
    currentStrokeRef.current = null;
  };

  const clearAllAnnotations = () => {
    setAnnotations((current) => ({
      ...current,
      pages: {},
    }));
  };

  const totalAnnotationCount = useMemo(
    () => Object.values(annotations.pages).reduce((count, strokes) => count + strokes.length, 0),
    [annotations.pages]
  );
  const toolButtonsMuted = !annotationMode;

  return (
    <div className="flex h-full min-w-0 flex-col bg-slate-100" style={{ colorScheme: 'light' }}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-white/90 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={tool === 'pen' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTool('pen')}
            className={toolButtonsMuted ? 'border-dashed border-slate-300 text-slate-500' : undefined}
          >
            <PenLine className="mr-2 h-4 w-4" />
            {t('emr.lab.annotation.tools.pen')}
          </Button>
          <Button
            variant={tool === 'highlight' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTool('highlight')}
            className={toolButtonsMuted ? 'border-dashed border-slate-300 text-slate-500' : undefined}
          >
            <Highlighter className="mr-2 h-4 w-4" />
            {t('emr.lab.annotation.tools.highlight')}
          </Button>
          <Button
            variant={tool === 'erase' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTool('erase')}
            className={toolButtonsMuted ? 'border-dashed border-slate-300 text-slate-500' : undefined}
          >
            <Eraser className="mr-2 h-4 w-4" />
            {t('emr.lab.annotation.tools.erase')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearAllAnnotations}
            disabled={!annotationMode || pageMetrics.length === 0 || totalAnnotationCount === 0}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            {t('emr.lab.annotation.tools.clearAll')}
          </Button>
          {annotationMode ? (
            <Badge className="border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50">
              {t('emr.lab.annotation.modeActive')}
            </Badge>
          ) : (
            <span className="text-xs text-slate-500">{t('emr.lab.annotation.enableHint')}</span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-1">{totalAnnotationCount} marks</span>
        </div>
      </div>

      <div ref={viewportRef} className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mx-auto flex w-fit min-w-full flex-col gap-5">
          {pageMetrics.map((metric) => (
            <div
              key={metric.pageNumber}
              className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              style={{ width: `${metric.width}px` }}
            >
              <div className="border-b bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                Page {metric.pageNumber}
              </div>
              <div className="relative">
                <canvas ref={(node) => { pdfCanvasRefs.current[metric.pageNumber] = node; }} className="block bg-white" />
                <canvas
                  ref={(node) => { annotationCanvasRefs.current[metric.pageNumber] = node; }}
                  className={`absolute inset-0 ${getCursorClassName(annotationMode, tool)}`}
                  onPointerDown={(event) => handlePointerDown(metric.pageNumber, event)}
                  onPointerMove={(event) => handlePointerMove(metric.pageNumber, event)}
                  onPointerUp={() => finishStroke(metric.pageNumber)}
                  onPointerCancel={() => finishStroke(metric.pageNumber)}
                  onPointerLeave={() => finishStroke(metric.pageNumber)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
