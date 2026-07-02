import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Activity,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  FlaskConical,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { toast } from "sonner";

import { getSignedFileUrl, uploadLabRecords } from "@/api/modules/fileUpload";
import { emrApi } from "@/api/modules/emr";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  buildImageAnnotationScene,
  getAnnotationStorageKey,
  stripImageBackgroundFromScene,
} from "./lab-documents/annotation";
import { CompactFilterGroup } from "./lab-documents/CompactFilterGroup";
import {
  LAB_EXTRACTOR_URL,
  STATUS_COLORS,
  defaultAnnotationScene,
} from "./lab-documents/constants";
import { DocumentList } from "./lab-documents/DocumentList";
import { DocumentPreview } from "./lab-documents/DocumentPreview";
import { TargetOrganBadge } from "./lab-documents/InsightBadges";
import { InsightRangeCard } from "./lab-documents/InsightRangeCard";
import { SelectedDocumentHeader } from "./lab-documents/SelectedDocumentHeader";
import type {
  ExcalidrawScene,
  ExtractedInsightRow,
  ExtractorFileResultInput,
  ExtractorObservationInput,
  ExtractorRowInput,
  InsightFilter,
  InsightObservation,
  InsightSectionId,
  LabDocumentEntry,
  LabDocumentsTabProps,
  StoredAnnotationScene,
  ValueFilter,
  ViewerMode,
} from "./lab-documents/types";
import { getBiomarkerIcon } from "./lab-documents/insight-icons";
import {
  getDocumentKind,
  getInsightResultForDocument,
  getPriorityFindings,
  getRelatedNotesForRow,
  isAdministrativeNote,
  mergeInsightResult,
  normalizeExtractorNote,
  normalizeObservation,
  normalizeRow,
  normalizeUploadFiles,
  getRangeDeviationMetrics,
  parseStoredAnnotation,
} from "./lab-documents/utils";

interface ExternalLabRecordOption {
  id: string;
  fileName: string;
  fileKey: string;
  bucket: string;
  date?: string;
  profileName?: string;
  relationShip?: string;
  kind: ReturnType<typeof getDocumentKind>;
  previewUrl: string | null;
  signedUrl?: string;
  alreadyImported: boolean;
}

export function LabDocumentsTab({
  registrationId,
  visitRecordId,
  labRecords,
  labReportAiInsights,
  isEditing,
  onPersistLabData,
}: LabDocumentsTabProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
    null,
  );
  const [viewerMode, setViewerMode] = useState<ViewerMode>("split");
  const [annotationMode, setAnnotationMode] = useState(false);
  const [excalidrawAPI, setExcalidrawAPI] =
    useState<ExcalidrawImperativeAPI | null>(null);
  const [annotationScene, setAnnotationScene] = useState<StoredAnnotationScene>(
    defaultAnnotationScene,
  );
  const [imageAnnotationScene, setImageAnnotationScene] =
    useState<ExcalidrawScene | null>(null);
  const [isImageAnnotationSceneLoading, setIsImageAnnotationSceneLoading] =
    useState(false);
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [insightRows, setInsightRows] = useState<ExtractedInsightRow[]>([]);
  const [insightObservations, setInsightObservations] = useState<
    InsightObservation[]
  >([]);
  const [insightNotes, setInsightNotes] = useState<string[]>([]);
  const [isSavingInsights, setIsSavingInsights] = useState(false);
  const [activeFilter, setActiveFilter] = useState<InsightFilter>("all");
  const [activeResultFilter, setActiveResultFilter] = useState<
    "all" | "normal" | "abnormal" | "diagnostic" | "unknown"
  >("all");
  const [activeSystemFilter, setActiveSystemFilter] = useState<string>("all");
  const [activeOrganFilter, setActiveOrganFilter] = useState<string>("all");
  const [activeValueFilter, setActiveValueFilter] =
    useState<ValueFilter>("all");
  const [rowSearch, setRowSearch] = useState("");
  const [collapsedSections, setCollapsedSections] = useState<
    InsightSectionId[]
  >([]);
  const [selectedInsightId, setSelectedInsightId] = useState<string | null>(
    null,
  );
  const [navigatedInsightId, setNavigatedInsightId] = useState<string | null>(
    null,
  );
  const [isCompactLayout, setIsCompactLayout] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 1024 : false,
  );
  const [selectedDocumentUrl, setSelectedDocumentUrl] = useState<string | null>(
    null,
  );
  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [isUploadingDocuments, setIsUploadingDocuments] = useState(false);
  const [isFetchingExternalDocuments, setIsFetchingExternalDocuments] =
    useState(false);
  const [isImportingExternalDocuments, setIsImportingExternalDocuments] =
    useState(false);
  const [isExternalRecordsModalOpen, setIsExternalRecordsModalOpen] =
    useState(false);
  const [externalRecordOptions, setExternalRecordOptions] = useState<
    ExternalLabRecordOption[]
  >([]);
  const [selectedExternalRecordIds, setSelectedExternalRecordIds] = useState<
    string[]
  >([]);
  const [draftInsightsByDocument, setDraftInsightsByDocument] = useState<
    Record<string, ExtractorFileResultInput>
  >({});
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const findingsSectionRef = useRef<HTMLDivElement | null>(null);
  const insightRowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  const selectedDocumentSectionRef = useRef<HTMLDivElement | null>(null);
  const insightsPanelRef = useRef<HTMLDivElement | null>(null);
  const [shouldScrollToInsights, setShouldScrollToInsights] = useState(false);

  const documents = useMemo<LabDocumentEntry[]>(() => {
    void visitRecordId;
    return labRecords.map((document) => ({
      id: document.fileKey,
      name: document.fileName,
      fileKey: document.fileKey,
      kind: getDocumentKind(document.fileName || document.fileKey),
      status: "UPLOADED",
      annotation: document.annotation,
    }));
  }, [labRecords, visitRecordId]);

  const selectedDocument = useMemo(
    () =>
      documents.find((document) => document.id === selectedDocumentId) || null,
    [documents, selectedDocumentId],
  );
  const selectedDraftInsight = selectedDocument
    ? draftInsightsByDocument[selectedDocument.id] || null
    : null;
  const selectedSavedInsight = useMemo(
    () => getInsightResultForDocument(labReportAiInsights, selectedDocument),
    [labReportAiInsights, selectedDocument],
  );
  const activeInsightResult =
    selectedDraftInsight || selectedSavedInsight || null;
  const hasUnsavedInsightDraft = Boolean(selectedDraftInsight);
  const isCondensedInsightsLayout = viewerMode === "split" || isCompactLayout;

  const canAnnotateWithExcalidraw = selectedDocument?.kind === "image";
  const canAnnotateDocument =
    selectedDocument?.kind === "image" || selectedDocument?.kind === "pdf";
  const canEditAnnotations = Boolean(selectedDocument) && isEditing;
  const hasSavedImageAnnotations =
    Array.isArray(annotationScene?.elements) &&
    annotationScene.elements.length > 0;

  useEffect(() => {
    const handleResize = () => setIsCompactLayout(window.innerWidth < 1024);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (isCompactLayout && viewerMode === "split") {
      setViewerMode("viewer");
    }
  }, [isCompactLayout, viewerMode]);

  useEffect(() => {
    setIsInsightsOpen(Boolean(activeInsightResult));
  }, [activeInsightResult]);

  useEffect(() => {
    if (documents.length === 0) {
      setSelectedDocumentId(null);
      return;
    }

    if (
      selectedDocumentId &&
      !documents.some((document) => document.id === selectedDocumentId)
    ) {
      setSelectedDocumentId(null);
    }
  }, [documents, selectedDocumentId]);

  useEffect(() => {
    if (!selectedDocument) {
      setAnnotationScene(defaultAnnotationScene);
      setImageAnnotationScene(null);
      setInsightRows([]);
      setInsightObservations([]);
      setInsightNotes([]);
      setAnnotationMode(false);
      setSelectedDocumentUrl(null);
      setActiveFilter("all");
      setActiveResultFilter("all");
      setActiveSystemFilter("all");
      setActiveOrganFilter("all");
      setActiveValueFilter("all");
      setRowSearch("");
      setCollapsedSections([]);
      setSelectedInsightId(null);
      setNavigatedInsightId(null);
      return;
    }

    if (selectedDocument.kind !== "image") {
      setAnnotationMode(false);
    }

    const storageKey = getAnnotationStorageKey(selectedDocument.id);
    const backendAnnotation =
      selectedDocument.annotation?.data &&
      typeof selectedDocument.annotation.data !== "string"
        ? JSON.stringify(selectedDocument.annotation.data)
        : selectedDocument.annotation?.data &&
            typeof selectedDocument.annotation.data === "string"
          ? selectedDocument.annotation.data
          : null;
    const storedAnnotation =
      localStorage.getItem(storageKey) || backendAnnotation;
    const rows = (activeInsightResult?.data?.rows || []).map(
      (row: ExtractorRowInput, index: number) =>
        normalizeRow(selectedDocument.id, row, index),
    );
    const observations = (activeInsightResult?.data?.observations || []).map(
      (observation: ExtractorObservationInput, index: number) =>
        normalizeObservation(selectedDocument.id, observation, index),
    );
    const notes = Array.from(
      new Set(
        (activeInsightResult?.data?.notes || [])
          .map((note) => normalizeExtractorNote(note))
          .filter((note): note is string => Boolean(note)),
      ),
    );

    const parsedAnnotation = parseStoredAnnotation(
      storedAnnotation,
      defaultAnnotationScene,
    );
    if (storedAnnotation) {
      localStorage.setItem(storageKey, storedAnnotation);
    }
    setAnnotationScene(parsedAnnotation);
    setImageAnnotationScene(null);
    setInsightRows(rows);
    setInsightObservations(observations);
    setInsightNotes(notes);
    setActiveFilter("all");
    setActiveResultFilter("all");
    setActiveSystemFilter("all");
    setActiveOrganFilter("all");
    setActiveValueFilter("all");
    setRowSearch("");
    setCollapsedSections([]);
    setSelectedInsightId(null);
    setNavigatedInsightId(null);
  }, [activeInsightResult, selectedDocument]);

  useEffect(() => {
    if (!selectedDocument) return;

    const frameId = window.requestAnimationFrame(() => {
      selectedDocumentSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [selectedDocument]);

  useEffect(() => {
    let cancelled = false;

    const loadImageAnnotationScene = async () => {
      if (
        !selectedDocument ||
        selectedDocument.kind !== "image" ||
        !selectedDocumentUrl
      ) {
        setImageAnnotationScene(null);
        setIsImageAnnotationSceneLoading(false);
        return;
      }

      setIsImageAnnotationSceneLoading(true);
      try {
        const scene = await buildImageAnnotationScene({
          documentId: selectedDocument.id,
          imageUrl: selectedDocumentUrl,
          storedScene: annotationScene,
        });

        if (!cancelled) {
          setImageAnnotationScene(scene);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setImageAnnotationScene(null);
          toast.error(t("emr.lab.error"));
        }
      } finally {
        if (!cancelled) {
          setIsImageAnnotationSceneLoading(false);
        }
      }
    };

    void loadImageAnnotationScene();

    return () => {
      cancelled = true;
    };
  }, [annotationScene, selectedDocument, selectedDocumentUrl, t]);

  useEffect(() => {
    let active = true;

    const loadSelectedDocumentUrl = async () => {
      if (!selectedDocument) {
        setSelectedDocumentUrl(null);
        setIsDocumentLoading(false);
        return;
      }

      setSelectedDocumentUrl(null);
      setImageAnnotationScene(null);
      setExcalidrawAPI(null);
      setIsDocumentLoading(true);
      try {
        const signedUrlResponse = await getSignedFileUrl({
          bucket: import.meta.env.VITE_FILE_UPLOAD_BUCKET || "test",
          key: selectedDocument.fileKey,
        });
        const url =
          signedUrlResponse?.data?.url ?? signedUrlResponse?.url ?? null;
        if (active) setSelectedDocumentUrl(url);
      } catch (error) {
        console.error(error);
        if (active) {
          setSelectedDocumentUrl(null);
          toast.error(t("emr.lab.error"));
        }
      } finally {
        if (active) setIsDocumentLoading(false);
      }
    };

    void loadSelectedDocumentUrl();

    return () => {
      active = false;
    };
  }, [selectedDocument, t]);

  const stats = useMemo(() => {
    const abnormal = insightRows.filter(
      (row) => row.status !== "normal" && row.status !== "unknown",
    ).length;
    const diagnostic = insightRows.filter(
      (row) => row.status === "diagnostic",
    ).length;
    return {
      total: insightRows.length,
      abnormal,
      diagnostic,
    };
  }, [insightRows]);

  const clinicalNotes = useMemo(
    () => insightNotes.filter((note) => !isAdministrativeNote(note)),
    [insightNotes],
  );
  const administrativeNotes = useMemo(
    () => insightNotes.filter((note) => isAdministrativeNote(note)),
    [insightNotes],
  );

  const filteredInsightRows = useMemo(() => {
    const searchTerm = rowSearch.trim().toLowerCase();

    return insightRows.filter((row) => {
      if (activeResultFilter === "normal" && row.status !== "normal")
        return false;
      if (activeResultFilter === "diagnostic" && row.status !== "diagnostic")
        return false;
      if (activeResultFilter === "unknown" && row.status !== "unknown")
        return false;
      if (
        activeResultFilter === "abnormal" &&
        (row.status === "normal" ||
          row.status === "unknown" ||
          row.status === "diagnostic")
      ) {
        return false;
      }
      if (activeFilter !== "all" && row.status !== activeFilter) return false;
      if (
        activeSystemFilter !== "all" &&
        !row.systems.includes(activeSystemFilter)
      )
        return false;
      if (
        activeOrganFilter !== "all" &&
        !row.targetOrgans.includes(activeOrganFilter)
      )
        return false;
      if (activeValueFilter === "numeric" && !row.isNumeric) return false;
      if (activeValueFilter === "qualitative" && !row.isQualitative)
        return false;
      if (
        searchTerm &&
        ![
          row.testName,
          row.systems.join(" "),
          row.targetOrgans.join(" "),
          row.clinicalIndication || "",
          row.biomarkerType || "",
          row.referenceRange || "",
          row.rawStatus || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm)
      ) {
        return false;
      }
      return true;
    });
  }, [
    activeFilter,
    activeOrganFilter,
    activeResultFilter,
    activeSystemFilter,
    activeValueFilter,
    insightRows,
    rowSearch,
  ]);

  const sortedFilteredInsightRows = useMemo(() => {
    const severityWeight = {
      critical: 3,
      abnormal: 2,
      normal: 1,
      unavailable: 0,
    } as const;
    const statusWeight = {
      abnormal: 5,
      elevated: 4,
      decreased: 4,
      diagnostic: 3,
      normal: 2,
      unknown: 1,
    } as const;

    return [...filteredInsightRows].sort((leftRow, rightRow) => {
      const leftMetrics = getRangeDeviationMetrics(leftRow);
      const rightMetrics = getRangeDeviationMetrics(rightRow);

      const severityDifference =
        severityWeight[rightMetrics.severity] -
        severityWeight[leftMetrics.severity];
      if (severityDifference !== 0) return severityDifference;

      const deviationDifference =
        (rightMetrics.deviationFromRangeSd ?? -1) -
        (leftMetrics.deviationFromRangeSd ?? -1);
      if (deviationDifference !== 0) return deviationDifference;

      const zScoreDifference =
        Math.abs(rightMetrics.zScore ?? -1) -
        Math.abs(leftMetrics.zScore ?? -1);
      if (zScoreDifference !== 0) return zScoreDifference;

      const statusDifference =
        statusWeight[rightRow.status] - statusWeight[leftRow.status];
      if (statusDifference !== 0) return statusDifference;

      return leftRow.testName.localeCompare(rightRow.testName);
    });
  }, [filteredInsightRows]);

  const selectedInsight = useMemo(
    () =>
      sortedFilteredInsightRows.find((row) => row.id === selectedInsightId) ||
      null,
    [selectedInsightId, sortedFilteredInsightRows],
  );

  const selectedInsightNotes = useMemo(
    () =>
      selectedInsight
        ? getRelatedNotesForRow(selectedInsight, insightObservations)
        : [],
    [insightObservations, selectedInsight],
  );

  const primarySummaryObservation = insightObservations[0] || null;
  const priorityFindings = useMemo(
    () => getPriorityFindings(insightRows).slice(0, 3),
    [insightRows],
  );
  const summaryObservationCards = primarySummaryObservation
    ? insightObservations.slice(1, 4)
    : insightObservations.slice(0, 3);
  const summaryClinicalNotes = clinicalNotes;
  const summaryCardsLayoutClass = isCondensedInsightsLayout
    ? "grid-cols-1"
    : "lg:grid-cols-2";

  const deviationInsightRows = useMemo(() => {
    return insightRows
      .map((row) => ({
        row,
        metrics: getRangeDeviationMetrics(row),
      }))
      .filter(
        (item) =>
          item.metrics.severity === "critical" ||
          item.metrics.severity === "abnormal",
      )
      .sort(
        (left, right) =>
          (right.metrics.deviationFromRangeSd || 0) -
          (left.metrics.deviationFromRangeSd || 0),
      );
  }, [insightRows]);

  const criticalDeviationRows = useMemo(
    () =>
      deviationInsightRows.filter(
        (item) => item.metrics.severity === "critical",
      ),
    [deviationInsightRows],
  );
  const abnormalDeviationRows = useMemo(
    () =>
      deviationInsightRows.filter(
        (item) => item.metrics.severity === "abnormal",
      ),
    [deviationInsightRows],
  );

  const statusBreakdown = useMemo(() => {
    return (
      [
        "elevated",
        "decreased",
        "abnormal",
        "diagnostic",
        "normal",
        "unknown",
      ] as const
    )
      .map((status) => ({
        status,
        label: status,
        count: insightRows.filter((row) => row.status === status).length,
        fill: STATUS_COLORS[status],
      }))
      .filter((item) => item.count > 0);
  }, [insightRows]);

  const systemBreakdown = useMemo(() => {
    const counts = new Map<
      string,
      {
        label: string;
        count: number;
        abnormal: number;
        diagnostic: number;
        normal: number;
      }
    >();

    insightRows.forEach((row) => {
      row.systems.forEach((system) => {
        const current = counts.get(system) || {
          label: system,
          count: 0,
          abnormal: 0,
          diagnostic: 0,
          normal: 0,
        };

        current.count += 1;
        if (row.status === "diagnostic") current.diagnostic += 1;
        if (row.status === "normal") current.normal += 1;
        if (
          row.status !== "normal" &&
          row.status !== "unknown" &&
          row.status !== "diagnostic"
        ) {
          current.abnormal += 1;
        }

        counts.set(system, current);
      });
    });

    return Array.from(counts.entries())
      .map(([, item]) => ({
        ...item,
        shortLabel:
          item.label.length > 18 ? `${item.label.slice(0, 18)}…` : item.label,
        abnormalRate:
          item.count > 0
            ? Number(((item.abnormal / item.count) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [insightRows]);

  const organOptions = useMemo(
    () =>
      Array.from(
        new Set(insightRows.flatMap((row) => row.targetOrgans)),
      ).sort(),
    [insightRows],
  );
  const systemOptions = useMemo(
    () => Array.from(new Set(insightRows.flatMap((row) => row.systems))).sort(),
    [insightRows],
  );

  const activeFilterCount = [
    activeResultFilter !== "all",
    activeFilter !== "all",
    activeSystemFilter !== "all",
    activeOrganFilter !== "all",
    activeValueFilter !== "all",
    Boolean(rowSearch.trim()),
  ].filter(Boolean).length;

  const topSystem = systemBreakdown[0] || null;

  const scrollToFindings = () => {
    findingsSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const clearFindingFilters = () => {
    setActiveResultFilter("all");
    setActiveFilter("all");
    setActiveSystemFilter("all");
    setActiveOrganFilter("all");
    setActiveValueFilter("all");
    setRowSearch("");
  };

  const applyOverviewFilter = (filter: "all" | "abnormal" | "diagnostic") => {
    setActiveResultFilter(filter);
    setActiveFilter("all");
    setSelectedInsightId(null);
    setNavigatedInsightId(null);
    if (isSectionCollapsed("findings")) {
      setCollapsedSections((current) =>
        current.filter((item) => item !== "findings"),
      );
    }
    window.setTimeout(() => scrollToFindings(), 50);
  };

  const navigateToInsightRow = (rowId: string) => {
    clearFindingFilters();
    setSelectedInsightId(null);
    setNavigatedInsightId(rowId);
    if (isSectionCollapsed("findings")) {
      setCollapsedSections((current) =>
        current.filter((item) => item !== "findings"),
      );
    }
  };

  const toggleSectionCollapse = (sectionId: InsightSectionId) => {
    setCollapsedSections((current) =>
      current.includes(sectionId)
        ? current.filter((item) => item !== sectionId)
        : [...current, sectionId],
    );
  };

  const isSectionCollapsed = (sectionId: InsightSectionId) =>
    collapsedSections.includes(sectionId);

  const collapsedSectionCards = [
    {
      id: "summary" as InsightSectionId,
      visible:
        insightObservations.length > 0 ||
        clinicalNotes.length > 0 ||
        administrativeNotes.length > 0 ||
        deviationInsightRows.length > 0 ||
        priorityFindings.length > 0,
      title: t("emr.lab.insights.clinicalSummary"),
      accent: "from-violet-100 via-white to-fuchsia-100",
      summary:
        priorityFindings[0]?.row.testName ||
        insightObservations[0]?.title ||
        clinicalNotes[0] ||
        administrativeNotes[0] ||
        "—",
      detail:
        priorityFindings.length > 0
          ? `${priorityFindings.length} ${t("emr.lab.insights.priorityFindings").toLowerCase()}`
          : insightObservations.length > 0
            ? `${insightObservations.length} observations`
            : `${clinicalNotes.length + administrativeNotes.length} notes`,
      icon: FileText,
    },
    {
      id: "findings" as InsightSectionId,
      visible: filteredInsightRows.length > 0 || insightRows.length > 0,
      title: t("emr.lab.insights.findings"),
      accent: "from-emerald-100 via-white to-cyan-100",
      summary: `${filteredInsightRows.length} visible`,
      detail: `${insightRows.length} total`,
      icon: FlaskConical,
    },
    {
      id: "overview" as InsightSectionId,
      visible: stats.total > 0,
      title: t("emr.lab.insights.overview"),
      accent: "from-violet-100 via-white to-sky-100",
      summary: `${stats.total} ${t("emr.lab.insights.total").toLowerCase()}`,
      detail: `${stats.abnormal} ${t("emr.lab.insights.abnormal").toLowerCase()}`,
      icon: Bot,
    },
    {
      id: "signalMix" as InsightSectionId,
      visible: systemBreakdown.length > 0,
      title: t("emr.lab.insights.signalMix"),
      accent: "from-orange-100 via-rose-50 to-violet-100",
      summary: topSystem ? topSystem.label : "—",
      detail: topSystem ? `${topSystem.count} findings` : "—",
      icon: Activity,
    },
    {
      id: "distribution" as InsightSectionId,
      visible: statusBreakdown.length > 0,
      title: t("emr.lab.insights.distribution"),
      accent: "from-fuchsia-100 via-white to-rose-100",
      summary: statusBreakdown[0]
        ? `${statusBreakdown[0].count} ${statusBreakdown[0].label}`
        : "—",
      detail: `${statusBreakdown.length} statuses`,
      icon: Activity,
    },
    {
      id: "systems" as InsightSectionId,
      visible: systemBreakdown.length > 0,
      title: t("emr.lab.insights.systems"),
      accent: "from-sky-100 via-white to-violet-100",
      summary: topSystem ? topSystem.label : "—",
      detail: topSystem ? `${topSystem.count} findings` : "—",
      icon: Filter,
    },
    {
      id: "filters" as InsightSectionId,
      visible: true,
      title: t("emr.lab.insights.filters"),
      accent: "from-slate-100 via-white to-slate-50",
      summary:
        activeFilterCount > 0
          ? `${activeFilterCount} active`
          : t("emr.lab.insights.allResults"),
      detail: rowSearch.trim()
        ? rowSearch.trim()
        : `${filteredInsightRows.length} visible`,
      icon: Search,
    },
  ].filter((item) => item.visible && isSectionCollapsed(item.id));

  useEffect(() => {
    if (!navigatedInsightId) return;

    const rowNode = insightRowRefs.current[navigatedInsightId];
    if (!rowNode) return;

    rowNode.scrollIntoView({ behavior: "smooth", block: "center" });
    const timeout = window.setTimeout(() => {
      setNavigatedInsightId((current) =>
        current === navigatedInsightId ? null : current,
      );
    }, 2200);

    return () => window.clearTimeout(timeout);
  }, [navigatedInsightId, sortedFilteredInsightRows]);

  const persistInsights = async (nextInsight: ExtractorFileResultInput) => {
    const nextInsights = mergeInsightResult(labReportAiInsights, nextInsight);
    await onPersistLabData({
      labRecords,
      labReportAiInsights: nextInsights,
    });
  };

  const handleUploadDocuments = async (files: FileList | null) => {
    if (!registrationId || !files || files.length === 0) return;

    try {
      setIsUploadingDocuments(true);
      const normalizedFiles = normalizeUploadFiles(
        Array.from(files),
        registrationId,
      );
      const response = await uploadLabRecords({
        registrationId,
        files: normalizedFiles,
      });
      const uploadedRecords = response.data || [];
      if (uploadedRecords.length === 0) {
        throw new Error("No lab records returned from upload");
      }

      const nextRecords = [...labRecords, ...uploadedRecords];
      await onPersistLabData({
        labRecords: nextRecords,
        labReportAiInsights,
      });
      setSelectedDocumentId(uploadedRecords[0].fileKey);
      toast.success(t("emr.lab.messages.uploadSuccess"));
    } catch (error) {
      console.error(error);
      toast.error(t("emr.lab.messages.uploadFailed"));
    } finally {
      setIsUploadingDocuments(false);
    }
  };

  const handleImportPatientAppRecords = async () => {
    const tenantId = user?.selectedTenantId;

    if (!registrationId || !tenantId) {
      toast.error(t("emr.lab.messages.importMissingContext"));
      return;
    }

    try {
      setIsFetchingExternalDocuments(true);
      setIsExternalRecordsModalOpen(true);

      const response = await emrApi.getLabRecords({
        registrationId,
        tenantId: String(tenantId),
      });

      const remoteFiles = (response.data?.records || []).flatMap(
        (record, recordIndex) =>
          (record.labDetails || []).map((file, fileIndex) => ({
            id: `${typeof record._id === "string" ? record._id : record._id?.$oid || `record-${recordIndex}`}-${file.fileKey}-${fileIndex}`,
            fileName: file.fileName,
            fileKey: file.fileKey,
            bucket: file.bucket || import.meta.env.VITE_FILE_UPLOAD_BUCKET || "test",
            date: record.date,
            profileName: record.profileName,
            relationShip: record.relationShip,
            kind: getDocumentKind(file.fileName || file.fileKey),
            alreadyImported: labRecords.some(
              (existingRecord) => existingRecord.sourceFileKey === file.fileKey,
            ),
            signedUrl: file.signedUrl,
          })),
      );

      if (remoteFiles.length === 0) {
        setExternalRecordOptions([]);
        setSelectedExternalRecordIds([]);
        toast.info(t("emr.lab.messages.importEmpty"));
        return;
      }

      const options = await Promise.all(
        remoteFiles.map(async (file) => {
          let previewUrl: string | null = file.signedUrl || null;

          if (!previewUrl) {
            try {
              const signedUrlResponse = await getSignedFileUrl({
                bucket: file.bucket,
                key: file.fileKey,
              });
              previewUrl =
                signedUrlResponse?.data?.url ?? signedUrlResponse?.url ?? null;
            } catch (error) {
              console.error(error);
            }
          }

          return {
            ...file,
            previewUrl,
          };
        }),
      );

      setExternalRecordOptions(options);
      setSelectedExternalRecordIds([]);
    } catch (error) {
      console.error(error);
      setIsExternalRecordsModalOpen(false);
      toast.error(t("emr.lab.messages.importFailed"));
    } finally {
      setIsFetchingExternalDocuments(false);
    }
  };

  const handleToggleExternalRecord = (recordId: string) => {
    setSelectedExternalRecordIds((current) =>
      current.includes(recordId)
        ? current.filter((id) => id !== recordId)
        : [...current, recordId],
    );
  };

  const handleSaveSelectedExternalRecords = async () => {
    if (!registrationId) {
      toast.error(t("emr.lab.messages.importMissingContext"));
      return;
    }

    const selectedRecords = externalRecordOptions.filter(
      (record) =>
        selectedExternalRecordIds.includes(record.id) &&
        record.previewUrl &&
        !record.alreadyImported,
    );

    if (selectedRecords.length === 0) {
      toast.info(t("emr.lab.messages.importSelectionRequired"));
      return;
    }

    try {
      setIsImportingExternalDocuments(true);

      const downloadedFiles = await Promise.all(
        selectedRecords.map(async (file, index) => {
          const remoteResponse = await fetch(file.previewUrl as string);
          if (!remoteResponse.ok) {
            throw new Error(
              `Failed to fetch ${file.fileName || `record-${index + 1}`}`,
            );
          }

          const blob = await remoteResponse.blob();
          return new File([blob], file.fileName || `lab-record-${index + 1}`, {
            type: blob.type || "application/octet-stream",
            lastModified: Date.now(),
          });
        }),
      );

      const normalizedFiles = normalizeUploadFiles(
        downloadedFiles,
        registrationId,
      );
      const uploadResponse = await uploadLabRecords({
        registrationId,
        files: normalizedFiles,
      });
      const uploadedRecords = (uploadResponse.data || []).map((record, index) => ({
        ...record,
        sourceFileKey: selectedRecords[index]?.fileKey,
        sourceBucket: selectedRecords[index]?.bucket,
      }));

      if (uploadedRecords.length === 0) {
        throw new Error("No lab records returned from imported upload");
      }

      const nextRecords = [...labRecords, ...uploadedRecords];
      await onPersistLabData({
        labRecords: nextRecords,
        labReportAiInsights,
      });

      setIsExternalRecordsModalOpen(false);
      setExternalRecordOptions([]);
      setSelectedExternalRecordIds([]);
      setSelectedDocumentId(uploadedRecords[0].fileKey);
      toast.success(
        t("emr.lab.messages.importSuccess", {
          count: uploadedRecords.length,
        }),
      );
    } catch (error) {
      console.error(error);
      toast.error(t("emr.lab.messages.importFailed"));
    } finally {
      setIsImportingExternalDocuments(false);
    }
  };

  const handleExtractInsights = async () => {
    if (!selectedDocument || !selectedDocumentUrl) return;

    try {
      setIsExtracting(true);
      setIsInsightsOpen(true);
      setShouldScrollToInsights(true);
      setViewerMode(
        window.innerWidth >= 1280 || isCompactLayout ? "insights" : "split",
      );

      const response = await fetch(selectedDocumentUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch document: ${response.status}`);
      }

      const blob = await response.blob();
      const file = new File([blob], selectedDocument.name, {
        type: blob.type || "application/octet-stream",
      });
      const formData = new FormData();
      formData.append("files", file);

      const extractionResponse = await fetch(LAB_EXTRACTOR_URL, {
        method: "POST",
        body: formData,
      });

      if (!extractionResponse.ok) {
        throw new Error(
          `Extractor request failed: ${extractionResponse.status}`,
        );
      }

      const extractionData = (await extractionResponse.json()) as
        | ExtractorFileResultInput
        | ExtractorFileResultInput[];
      const fileResult = Array.isArray(extractionData)
        ? extractionData[0]
        : extractionData;
      if (!fileResult?.success || !fileResult.data) {
        throw new Error(
          fileResult?.error || "Extractor returned no usable data",
        );
      }

      const rows = (fileResult.data.rows || []).map(
        (row: ExtractorRowInput, index: number) =>
          normalizeRow(selectedDocument.id, row, index),
      );
      const observations = (fileResult.data.observations || []).map(
        (observation: ExtractorObservationInput, index: number) =>
          normalizeObservation(selectedDocument.id, observation, index),
      );
      const notes = Array.from(
        new Set(
          (fileResult.data.notes || [])
            .map((note) => normalizeExtractorNote(note))
            .filter((note): note is string => Boolean(note)),
        ),
      );

      setInsightRows(rows);
      setInsightObservations(observations);
      setInsightNotes(notes);
      setActiveFilter("all");
      setActiveSystemFilter("all");
      setActiveOrganFilter("all");
      setActiveValueFilter("all");
      setSelectedInsightId(null);
      setDraftInsightsByDocument((current) => ({
        ...current,
        [selectedDocument.id]: {
          ...fileResult,
          filename: selectedDocument.name,
        },
      }));
      toast.success(t("emr.lab.messages.insightsReady"));
    } catch (error) {
      console.error(error);
      toast.error(t("emr.lab.messages.insightsFailed"));
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSaveAnnotation = () => {
    if (!selectedDocument) return;

    const updateDocumentAnnotation = async (
      annotation: NonNullable<LabRecord["annotation"]>,
    ) => {
      const nextRecords = labRecords.map((record) =>
        record.fileKey === selectedDocument.id
          ? {
              ...record,
              annotation,
            }
          : record,
      );

      await onPersistLabData({
        labRecords: nextRecords,
        labReportAiInsights,
      });
    };

    if (selectedDocument.kind === "pdf") {
      const storageKey = getAnnotationStorageKey(selectedDocument.id);
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : { version: 1, pages: {} };
      void updateDocumentAnnotation({
        type: "pdf",
        version: 1,
        data: parsed,
        updatedAt: new Date().toISOString(),
      });
      toast.success(t("emr.lab.messages.pdfAnnotationsAutosaved"));
      return;
    }

    if (!excalidrawAPI || !canAnnotateWithExcalidraw) return;

    const elements = excalidrawAPI.getSceneElements();
    const appState = excalidrawAPI.getAppState();
    const files = excalidrawAPI.getFiles();
    const scene: StoredAnnotationScene = {
      elements,
      appState: {
        viewBackgroundColor: appState.viewBackgroundColor || "transparent",
        currentItemFontFamily: appState.currentItemFontFamily || 1,
      },
      files,
    };

    const persistedScene = stripImageBackgroundFromScene(scene);
    localStorage.setItem(
      getAnnotationStorageKey(selectedDocument.id),
      JSON.stringify(persistedScene),
    );
    setAnnotationScene(persistedScene);
    void updateDocumentAnnotation({
      type: "image",
      version: 1,
      data: persistedScene,
      updatedAt: new Date().toISOString(),
    });
    toast.success(t("emr.lab.messages.annotationSaved"));
  };

  const handleSaveInsights = async () => {
    if (!selectedDocument || insightRows.length === 0 || !selectedDraftInsight)
      return;
    setIsSavingInsights(true);
    try {
      await persistInsights(selectedDraftInsight);
      setDraftInsightsByDocument((current) => {
        const next = { ...current };
        delete next[selectedDocument.id];
        return next;
      });
      toast.success(t("emr.lab.messages.insightsSaved"));
    } catch (error) {
      console.error(error);
      toast.error(t("emr.lab.messages.insightsSaveFailed"));
    } finally {
      setIsSavingInsights(false);
    }
  };

  const showViewerPanel =
    Boolean(selectedDocument) &&
    (isCompactLayout ? viewerMode === "viewer" : viewerMode !== "insights");
  const showInsightsPanel =
    Boolean(selectedDocument) &&
    isInsightsOpen &&
    (isCompactLayout ? viewerMode === "insights" : viewerMode !== "viewer");

  useEffect(() => {
    if (!shouldScrollToInsights || !showInsightsPanel) return;

    const frameId = window.requestAnimationFrame(() => {
      insightsPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      setShouldScrollToInsights(false);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [shouldScrollToInsights, showInsightsPanel]);

  const activeStatusLabel = activeFilter === "all" ? "All" : activeFilter;
  const activeValueLabel =
    activeValueFilter === "all" ? "All" : activeValueFilter;
  const activeSystemLabel =
    activeSystemFilter === "all"
      ? t("emr.lab.insights.allSystems")
      : activeSystemFilter;
  const activeOrganLabel =
    activeOrganFilter === "all"
      ? t("emr.lab.insights.allOrgans")
      : activeOrganFilter;

  return (
    <div className="space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          void handleUploadDocuments(event.target.files);
          event.currentTarget.value = "";
        }}
      />
      <div className="rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/[0.07] via-background to-sky-50/80 p-4 shadow-sm backdrop-blur-sm">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h3 className="text-lg font-semibold">{t("emr.lab.title")}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleImportPatientAppRecords}
              disabled={
                !isEditing ||
                !registrationId ||
                !user?.selectedTenantId ||
                isFetchingExternalDocuments
              }
            >
              {isFetchingExternalDocuments ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {t("emr.lab.actions.importPatientApp")}
            </Button>

            <Button
              size="sm"
              onClick={() => uploadInputRef.current?.click()}
              disabled={!isEditing || !registrationId || isUploadingDocuments}
            >
              {isUploadingDocuments ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              {t("emr.lab.actions.upload")}
            </Button>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-background/70 p-10 text-center">
            <FlaskConical className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {t("emr.lab.empty")}
            </p>
          </div>
        ) : (
          <>
            <DocumentList
              documents={documents}
              draftInsightsByDocument={draftInsightsByDocument}
              labReportAiInsights={labReportAiInsights}
              selectedDocumentId={selectedDocumentId}
              onSelect={setSelectedDocumentId}
            />

            {selectedDocument ? (
              <div ref={selectedDocumentSectionRef} className="space-y-4">
                <SelectedDocumentHeader
                  annotationMode={annotationMode}
                  canAnnotateDocument={canAnnotateDocument}
                  canEditAnnotations={canEditAnnotations}
                  hasUnsavedInsightDraft={hasUnsavedInsightDraft}
                  isExtracting={isExtracting}
                  selectedDocument={selectedDocument}
                  selectedDocumentUrl={selectedDocumentUrl}
                  selectedSavedInsight={selectedSavedInsight}
                  onCloseDocument={() => setSelectedDocumentId(null)}
                  onExtractInsights={handleExtractInsights}
                  onSaveAnnotation={handleSaveAnnotation}
                  onToggleAnnotationMode={() =>
                    setAnnotationMode((prev) => !prev)
                  }
                />

                <div className="flex flex-col gap-4 xl:flex-row">
                  {showViewerPanel && (
                    <motion.div
                      layout
                      animate={{ width: "100%", opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 220,
                        damping: 26,
                      }}
                      className={`min-w-0 ${viewerMode === "split" ? "flex-1" : "w-full"}`}
                    >
                      <Card className="h-[760px] overflow-hidden border-primary/10 bg-gradient-to-br from-white via-background to-sky-50/30 shadow-sm">
                        <CardHeader className="border-b bg-background/70 pb-3 backdrop-blur-sm">
                          <div className="flex items-center justify-between gap-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                              <Maximize2 className="h-4 w-4 text-primary" />
                              {t("emr.lab.viewer.title")}
                            </CardTitle>
                            {isInsightsOpen ? (
                              <div className="flex items-center gap-2">
                                {viewerMode !== "viewer" ? (
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setViewerMode("viewer")}
                                    title={t("emr.lab.layout.viewer")}
                                  >
                                    <Maximize2 className="h-4 w-4" />
                                  </Button>
                                ) : null}
                                {!isCompactLayout && viewerMode !== "split" ? (
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setViewerMode("split")}
                                    title={t("emr.lab.layout.split")}
                                  >
                                    <ChevronLeft className="h-4 w-4" />
                                  </Button>
                                ) : null}
                                {isCompactLayout ? (
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => setViewerMode("insights")}
                                    title={t("emr.lab.layout.insights")}
                                  >
                                    <Bot className="h-4 w-4" />
                                  </Button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </CardHeader>
                        <CardContent className="relative h-[calc(100%-76px)] p-3">
                          <div className="relative h-full overflow-hidden rounded-xl border bg-slate-50">
                            <DocumentPreview
                              key={`${selectedDocument.id}-${selectedDocumentUrl || "loading"}`}
                              annotationMode={annotationMode}
                              canAnnotateWithExcalidraw={Boolean(
                                canAnnotateWithExcalidraw,
                              )}
                              canEditAnnotations={canEditAnnotations}
                              document={selectedDocument}
                              hasSavedImageAnnotations={
                                hasSavedImageAnnotations
                              }
                              imageAnnotationScene={imageAnnotationScene}
                              isDocumentLoading={isDocumentLoading}
                              isImageAnnotationSceneLoading={
                                isImageAnnotationSceneLoading
                              }
                              onApiInit={setExcalidrawAPI}
                              selectedDocumentUrl={selectedDocumentUrl}
                              labels={{
                                annotationLoading: t(
                                  "emr.lab.annotation.loading",
                                ),
                                error: t("emr.lab.error"),
                                loading: t("emr.lab.loading"),
                                unsupported: t("emr.lab.viewer.unsupported"),
                              }}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}

                  {showInsightsPanel && (
                    <motion.div
                      ref={insightsPanelRef}
                      layout
                      animate={{ width: "100%", opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 220,
                        damping: 26,
                      }}
                      className={`${viewerMode === "split" ? "min-w-0 xl:max-w-[42%] xl:flex-[0.82]" : "min-w-0 w-full"}`}
                    >
                      <Card className="h-[760px] min-w-0 overflow-hidden border-fuchsia-200/40 bg-gradient-to-br from-fuchsia-50/80 via-background to-sky-50/80 shadow-sm">
                        <CardHeader className="border-b bg-background/80 pb-3 backdrop-blur-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <CardTitle className="flex items-center gap-2 text-base">
                                <Bot className="h-4 w-4 text-fuchsia-600" />
                                {t("emr.lab.insights.title")}
                              </CardTitle>
                              {hasUnsavedInsightDraft ? (
                                <p className="mt-1 text-xs text-amber-700">
                                  {t("emr.lab.messages.unsavedInsights")}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {viewerMode !== "insights" ? (
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => {
                                    setViewerMode("insights");
                                    setIsInsightsOpen(true);
                                  }}
                                  title={t("emr.lab.layout.insights")}
                                >
                                  <Bot className="h-4 w-4" />
                                </Button>
                              ) : null}
                              {!isCompactLayout && viewerMode !== "split" ? (
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => setViewerMode("split")}
                                  title={t("emr.lab.layout.split")}
                                >
                                  <ChevronRight className="h-4 w-4" />
                                </Button>
                              ) : null}
                              {isCompactLayout ? (
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => setViewerMode("viewer")}
                                  title={t("emr.lab.layout.viewer")}
                                >
                                  <FileText className="h-4 w-4" />
                                </Button>
                              ) : null}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleSaveInsights}
                                disabled={
                                  !isEditing ||
                                  !hasUnsavedInsightDraft ||
                                  insightRows.length === 0 ||
                                  isSavingInsights
                                }
                              >
                                {isSavingInsights ? (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                  <Save className="mr-2 h-4 w-4" />
                                )}
                                {t("emr.lab.actions.saveInsights")}
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="relative h-[calc(100%-88px)] min-w-0 p-0">
                          {isExtracting ? (
                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(192,132,252,0.2),transparent_40%),linear-gradient(135deg,rgba(250,245,255,0.98),rgba(240,249,255,0.96))] p-6 backdrop-blur-sm">
                              <div className="w-full max-w-md rounded-[2rem] border border-fuchsia-200/60 bg-white/85 p-6 shadow-2xl shadow-fuchsia-200/40">
                                <div className="mb-5 flex items-center gap-3">
                                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-violet-500 to-sky-500 text-white shadow-lg shadow-fuchsia-300/40">
                                    <Sparkles className="h-5 w-5 animate-pulse" />
                                  </div>
                                  <div>
                                    <div className="text-base font-semibold text-slate-900">
                                      {t("emr.lab.messages.extractingTitle")}
                                    </div>
                                    <div className="text-sm text-slate-600">
                                      {t(
                                        "emr.lab.messages.extractingDescription",
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                  {[
                                    t("emr.lab.messages.extractingStepOne"),
                                    t("emr.lab.messages.extractingStepTwo"),
                                    t("emr.lab.messages.extractingStepThree"),
                                  ].map((step, index) => (
                                    <div
                                      key={step}
                                      className="rounded-2xl border border-white/70 bg-gradient-to-br from-white to-fuchsia-50/70 p-3 shadow-sm"
                                    >
                                      <div className="mb-2 flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                          0{index + 1}
                                        </span>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin text-fuchsia-500" />
                                      </div>
                                      <p className="text-sm font-medium text-slate-800">
                                        {step}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                                <div className="overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className="h-2 animate-pulse bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-500"
                                    style={{ width: "100%" }}
                                  />
                                </div>
                              </div>
                            </div>
                          ) : null}
                          <ScrollArea className="h-full w-full">
                            <div className="flex flex-col gap-5 p-4">
                              {collapsedSectionCards.length > 0 ? (
                                <div
                                  className={`grid grid-cols-1 gap-3 ${isCondensedInsightsLayout ? "" : "sm:grid-cols-2"}`}
                                >
                                  {collapsedSectionCards.map((section) => {
                                    const Icon = section.icon;
                                    return (
                                      <button
                                        type="button"
                                        key={section.id}
                                        onClick={() =>
                                          toggleSectionCollapse(section.id)
                                        }
                                        className={`group overflow-hidden rounded-2xl border bg-gradient-to-br ${section.accent} p-4 text-left shadow-sm transition-transform hover:-translate-y-0.5`}
                                      >
                                        <div className="mb-3 flex items-start justify-between gap-3">
                                          <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 text-slate-700 shadow-sm">
                                              <Icon className="h-4 w-4" />
                                            </span>
                                            <span>{section.title}</span>
                                          </div>
                                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/80 text-slate-500 transition-colors group-hover:text-slate-900">
                                            <Maximize2 className="h-3.5 w-3.5" />
                                          </span>
                                        </div>
                                        <div className="line-clamp-2 text-sm font-semibold text-slate-900">
                                          {section.summary}
                                        </div>
                                        <div className="mt-2 text-xs text-slate-500">
                                          {section.detail}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : null}

                              {!isSectionCollapsed("overview") ? (
                                <div className="order-4 relative overflow-hidden rounded-2xl border border-violet-200/40 bg-gradient-to-br from-violet-500/[0.12] via-white/70 to-sky-400/[0.12] p-4">
                                  <div className="mb-3 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-sm font-medium">
                                      <Bot className="h-4 w-4 text-fuchsia-600" />
                                      {t("emr.lab.insights.overview")}
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() =>
                                        toggleSectionCollapse("overview")
                                      }
                                      title={t(
                                        "emr.lab.insights.collapseSection",
                                      )}
                                    >
                                      <Minimize2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(168,85,247,0.16),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.18),transparent_30%)]" />
                                  <div
                                    className={`relative grid grid-cols-1 gap-3 ${isCondensedInsightsLayout ? "" : "sm:grid-cols-3"}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => applyOverviewFilter("all")}
                                      className="rounded-xl border border-white/60 bg-white/75 p-3 text-left backdrop-blur-sm transition-colors hover:bg-white"
                                    >
                                      <div className="text-xs text-muted-foreground">
                                        {t("emr.lab.insights.total")}
                                      </div>
                                      <div className="mt-1 text-2xl font-semibold">
                                        {stats.total}
                                      </div>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyOverviewFilter("abnormal")
                                      }
                                      className="rounded-xl border border-amber-200/50 bg-amber-50/70 p-3 text-left backdrop-blur-sm transition-colors hover:bg-amber-50"
                                    >
                                      <div className="text-xs text-muted-foreground">
                                        {t("emr.lab.insights.abnormal")}
                                      </div>
                                      <div className="mt-1 text-2xl font-semibold text-amber-600">
                                        {stats.abnormal}
                                      </div>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyOverviewFilter("diagnostic")
                                      }
                                      className="rounded-xl border border-violet-200/50 bg-violet-50/70 p-3 text-left backdrop-blur-sm transition-colors hover:bg-violet-50"
                                    >
                                      <div className="text-xs text-muted-foreground">
                                        {t("emr.lab.insights.diagnostic")}
                                      </div>
                                      <div className="mt-1 text-2xl font-semibold text-violet-600">
                                        {stats.diagnostic}
                                      </div>
                                    </button>
                                  </div>
                                </div>
                              ) : null}

                              {(insightObservations.length > 0 ||
                                clinicalNotes.length > 0 ||
                                administrativeNotes.length > 0 ||
                                deviationInsightRows.length > 0 ||
                                priorityFindings.length > 0) &&
                              !isSectionCollapsed("summary") ? (
                                <div className="order-1 relative overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-sky-50/80 shadow-sm">
                                  <div className="border-b border-slate-200/70 bg-white/75 px-5 py-4 backdrop-blur-sm">
                                    <div
                                      className={`flex gap-3 ${isCondensedInsightsLayout ? "items-start" : "items-center justify-between"}`}
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 via-slate-800 to-sky-700 text-white shadow-lg shadow-slate-300/40">
                                          <FileText className="h-5 w-5" />
                                        </span>
                                        <div className="min-w-0">
                                          <div className="text-sm font-semibold text-slate-900">
                                            {t(
                                              "emr.lab.insights.clinicalSummary",
                                            )}
                                          </div>
                                          <p className="mt-1 text-xs text-slate-500">
                                            {t(
                                              "emr.lab.insights.summaryHighlights",
                                            )}
                                          </p>
                                        </div>
                                      </div>
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-8 shrink-0 bg-white/85"
                                        onClick={() =>
                                          toggleSectionCollapse("summary")
                                        }
                                        title={t(
                                          "emr.lab.insights.collapseSection",
                                        )}
                                      >
                                        <Minimize2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>

                                  <div className="space-y-4 p-5">
                                    {priorityFindings.length > 0 ? (
                                      <div
                                        className={`grid gap-3 ${isCondensedInsightsLayout ? "grid-cols-1" : "lg:grid-cols-3"}`}
                                      >
                                        {priorityFindings.map(
                                          (finding, index) => (
                                            <button
                                              type="button"
                                              key={finding.row.id}
                                              onClick={() =>
                                                navigateToInsightRow(
                                                  finding.row.id,
                                                )
                                              }
                                              className={`rounded-[1.5rem] border p-4 text-left shadow-sm transition-colors hover:bg-white ${
                                                index === 0
                                                  ? "border-slate-800 bg-gradient-to-br from-slate-950 via-slate-800 to-sky-700 text-white shadow-xl shadow-slate-300/40"
                                                  : finding.tier === "critical"
                                                    ? "border-rose-200 bg-rose-50/80"
                                                    : finding.tier ===
                                                        "abnormal"
                                                      ? "border-amber-200 bg-amber-50/80"
                                                      : "border-slate-200 bg-white/90"
                                              }`}
                                            >
                                              <div className="flex items-start justify-between gap-3">
                                                <div
                                                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] ${
                                                    index === 0
                                                      ? "border border-white/10 bg-white/10 text-sky-100"
                                                      : finding.tier ===
                                                          "critical"
                                                        ? "bg-rose-100 text-rose-700"
                                                        : finding.tier ===
                                                            "abnormal"
                                                          ? "bg-amber-100 text-amber-700"
                                                          : "bg-slate-100 text-slate-700"
                                                  }`}
                                                >
                                                  <Sparkles className="h-3.5 w-3.5" />
                                                  {index === 0
                                                    ? t(
                                                        "emr.lab.insights.priorityFindings",
                                                      )
                                                    : finding.label}
                                                </div>
                                                <Badge
                                                  variant="outline"
                                                  className={
                                                    index === 0
                                                      ? "border-white/20 text-white"
                                                      : finding.tier ===
                                                          "critical"
                                                        ? "border-rose-200 text-rose-700"
                                                        : finding.tier ===
                                                            "abnormal"
                                                          ? "border-amber-200 text-amber-700"
                                                          : "border-slate-200 text-slate-700"
                                                  }
                                                >
                                                  #{index + 1}
                                                </Badge>
                                              </div>
                                              <div
                                                className={`mt-4 text-lg font-semibold leading-snug ${index === 0 ? "text-white" : "text-slate-900"}`}
                                              >
                                                {finding.row.testName}
                                              </div>
                                              <p
                                                className={`mt-2 text-sm leading-6 ${index === 0 ? "text-slate-100/90" : "text-slate-600"}`}
                                              >
                                                {finding.summary}
                                              </p>
                                              <div
                                                className={`mt-3 flex flex-wrap items-center gap-2 text-xs ${index === 0 ? "text-slate-200" : "text-muted-foreground"}`}
                                              >
                                                <span className="font-medium">
                                                  {finding.row.displayValue}
                                                  {finding.row.unit
                                                    ? ` ${finding.row.unit}`
                                                    : ""}
                                                </span>
                                                <span>•</span>
                                                <span className="capitalize">
                                                  {finding.row.rawStatus ||
                                                    finding.row.status}
                                                </span>
                                                <span>•</span>
                                                <span>
                                                  {t(
                                                    "emr.lab.insights.deviation.clickToJump",
                                                  )}
                                                </span>
                                              </div>
                                            </button>
                                          ),
                                        )}
                                      </div>
                                    ) : null}

                                    {deviationInsightRows.length > 0 ? (
                                      <div
                                        className={`grid gap-4 ${summaryCardsLayoutClass}`}
                                      >
                                        {[
                                          {
                                            id: "critical",
                                            items: criticalDeviationRows,
                                            cardClass:
                                              "border-rose-200 bg-rose-50/70",
                                            titleClass: "text-rose-700",
                                            badgeClass:
                                              "border-rose-200 bg-rose-100/80 text-rose-700",
                                            outlineClass:
                                              "border-rose-200/80 text-rose-700",
                                            emptyKey: "noCritical",
                                          },
                                          {
                                            id: "abnormal",
                                            items: abnormalDeviationRows,
                                            cardClass:
                                              "border-amber-200 bg-amber-50/70",
                                            titleClass: "text-amber-700",
                                            badgeClass:
                                              "border-amber-200 bg-amber-100/80 text-amber-700",
                                            outlineClass:
                                              "border-amber-200/80 text-amber-700",
                                            emptyKey: "noAbnormal",
                                          },
                                        ].map((group) => (
                                          <div
                                            key={group.id}
                                            className={`rounded-2xl border p-4 ${group.cardClass}`}
                                          >
                                            <div className="mb-3 flex items-center justify-between gap-3">
                                              <div
                                                className={`text-sm font-semibold ${group.titleClass}`}
                                              >
                                                {t(
                                                  `emr.lab.insights.deviation.${group.id}`,
                                                )}
                                              </div>
                                              <Badge
                                                className={group.badgeClass}
                                              >
                                                {group.items.length}
                                              </Badge>
                                            </div>
                                            {group.items.length === 0 ? (
                                              <p className="text-sm text-muted-foreground">
                                                {t(
                                                  `emr.lab.insights.deviation.${group.emptyKey}`,
                                                )}
                                              </p>
                                            ) : (
                                              <div className="space-y-2">
                                                {group.items
                                                  .slice(0, 6)
                                                  .map(({ row, metrics }) => {
                                                    const directionLabel =
                                                      metrics.direction ===
                                                      "high"
                                                        ? t(
                                                            "emr.lab.insights.deviation.aboveRange",
                                                          )
                                                        : t(
                                                            "emr.lab.insights.deviation.belowRange",
                                                          );

                                                    return (
                                                      <button
                                                        type="button"
                                                        key={row.id}
                                                        onClick={() =>
                                                          navigateToInsightRow(
                                                            row.id,
                                                          )
                                                        }
                                                        className="w-full rounded-xl border border-white/80 bg-white/85 p-3 text-left shadow-sm transition-colors hover:bg-white"
                                                      >
                                                        <div className="flex items-start justify-between gap-3">
                                                          <div className="min-w-0">
                                                            <div className="break-words text-sm font-semibold text-slate-900">
                                                              {row.testName}
                                                            </div>
                                                            <div className="mt-1 break-words text-xs text-muted-foreground">
                                                              {row.referenceRange ||
                                                                t(
                                                                  "emr.lab.insights.noReference",
                                                                )}
                                                            </div>
                                                          </div>
                                                          <Badge
                                                            variant="outline"
                                                            className={
                                                              group.outlineClass
                                                            }
                                                          >
                                                            {t(
                                                              "emr.lab.insights.deviation.sdAway",
                                                              {
                                                                value:
                                                                  metrics.deviationFromRangeSd?.toFixed(
                                                                    1,
                                                                  ) || "0.0",
                                                                direction:
                                                                  directionLabel,
                                                              },
                                                            )}
                                                          </Badge>
                                                        </div>
                                                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                          <span className="font-medium text-slate-700">
                                                            {row.displayValue}
                                                            {row.unit
                                                              ? ` ${row.unit}`
                                                              : ""}
                                                          </span>
                                                          <span>•</span>
                                                          <span className="capitalize">
                                                            {row.rawStatus ||
                                                              row.status}
                                                          </span>
                                                          <span>•</span>
                                                          <span>
                                                            {t(
                                                              "emr.lab.insights.deviation.clickToJump",
                                                            )}
                                                          </span>
                                                        </div>
                                                      </button>
                                                    );
                                                  })}
                                                {group.items.length > 6 ? (
                                                  <div className="text-xs text-muted-foreground">
                                                    +{group.items.length - 6}{" "}
                                                    {t(
                                                      "emr.lab.insights.deviation.more",
                                                    )}
                                                  </div>
                                                ) : null}
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    ) : null}

                                    <div
                                      className={`grid gap-3 ${summaryCardsLayoutClass}`}
                                    >
                                      {summaryObservationCards.length > 0 ? (
                                        <div className="rounded-2xl border border-violet-100 bg-white/90 p-4 shadow-sm">
                                          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <FileText className="h-4 w-4 text-violet-600" />
                                            {t(
                                              "emr.lab.insights.observationsLabel",
                                            )}
                                          </div>
                                          <div className="space-y-3">
                                            {summaryObservationCards.map(
                                              (observation) => (
                                                <div
                                                  key={observation.id}
                                                  className="rounded-xl border border-violet-100/80 bg-violet-50/60 p-3"
                                                >
                                                  <div className="text-sm font-semibold text-slate-900">
                                                    {observation.title}
                                                  </div>
                                                  {observation.note ? (
                                                    <p className="mt-1 text-sm leading-6 text-slate-600">
                                                      {observation.note}
                                                    </p>
                                                  ) : null}
                                                </div>
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      ) : null}

                                      {summaryClinicalNotes.length > 0 ? (
                                        <div className="rounded-2xl border border-sky-100 bg-sky-50/55 p-4 shadow-sm">
                                          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <Activity className="h-4 w-4 text-sky-600" />
                                            {t(
                                              "emr.lab.insights.clinicalNotesLabel",
                                            )}
                                          </div>
                                          <div className="space-y-3">
                                            {summaryClinicalNotes.map(
                                              (note, index) => (
                                                <div
                                                  key={`${index}-${note.slice(0, 12)}`}
                                                  className="rounded-xl border border-sky-100/80 bg-white/80 p-3 text-sm leading-6 text-slate-600"
                                                >
                                                  {note}
                                                </div>
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      ) : null}

                                      {administrativeNotes.length > 0 ? (
                                        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm">
                                          <div className="mb-3 text-sm font-semibold text-slate-900">
                                            {t("emr.lab.insights.reportNotes")}
                                          </div>
                                          <div className="space-y-3">
                                            {administrativeNotes.map(
                                              (note, index) => (
                                                <div
                                                  key={`${index}-${note.slice(0, 12)}`}
                                                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-sm leading-6 text-slate-600"
                                                >
                                                  {note}
                                                </div>
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              ) : null}

                              {systemBreakdown.length > 0 &&
                              !isSectionCollapsed("signalMix") ? (
                                <div className="order-5 rounded-2xl border bg-white/80 p-4 shadow-sm">
                                  <div className="mb-3 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-sm font-medium">
                                      <Activity className="h-4 w-4 text-rose-500" />
                                      {t("emr.lab.insights.signalMix")}
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() =>
                                        toggleSectionCollapse("signalMix")
                                      }
                                      title={t(
                                        "emr.lab.insights.collapseSection",
                                      )}
                                    >
                                      <Minimize2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <div className="h-56 overflow-hidden rounded-2xl border border-rose-100/70 bg-gradient-to-br from-orange-50/80 via-rose-50/60 to-violet-50/70 p-3 sm:h-64">
                                    <ResponsiveContainer
                                      width="100%"
                                      height="100%"
                                    >
                                      <AreaChart
                                        data={systemBreakdown}
                                        margin={{
                                          top: 12,
                                          right: 18,
                                          left: 8,
                                          bottom: 4,
                                        }}
                                      >
                                        <defs>
                                          <linearGradient
                                            id="systemTotalFill"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                          >
                                            <stop
                                              offset="0%"
                                              stopColor="#fb923c"
                                              stopOpacity={0.34}
                                            />
                                            <stop
                                              offset="100%"
                                              stopColor="#fb923c"
                                              stopOpacity={0.05}
                                            />
                                          </linearGradient>
                                          <linearGradient
                                            id="systemAbnormalFill"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                          >
                                            <stop
                                              offset="0%"
                                              stopColor="#f43f5e"
                                              stopOpacity={0.28}
                                            />
                                            <stop
                                              offset="100%"
                                              stopColor="#f43f5e"
                                              stopOpacity={0.04}
                                            />
                                          </linearGradient>
                                          <linearGradient
                                            id="systemDiagnosticFill"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                          >
                                            <stop
                                              offset="0%"
                                              stopColor="#8b5cf6"
                                              stopOpacity={0.22}
                                            />
                                            <stop
                                              offset="100%"
                                              stopColor="#8b5cf6"
                                              stopOpacity={0.03}
                                            />
                                          </linearGradient>
                                          <linearGradient
                                            id="systemNormalFill"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                          >
                                            <stop
                                              offset="0%"
                                              stopColor="#10b981"
                                              stopOpacity={0.22}
                                            />
                                            <stop
                                              offset="100%"
                                              stopColor="#10b981"
                                              stopOpacity={0.03}
                                            />
                                          </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                          vertical={false}
                                          strokeDasharray="3 3"
                                          stroke="rgba(148,163,184,0.18)"
                                        />
                                        <XAxis
                                          dataKey="shortLabel"
                                          tickLine={false}
                                          axisLine={false}
                                          interval={0}
                                          tick={{
                                            fontSize: 11,
                                            fill: "#64748b",
                                          }}
                                        />
                                        <YAxis
                                          yAxisId="left"
                                          allowDecimals={false}
                                          tickLine={false}
                                          axisLine={false}
                                          tick={{
                                            fontSize: 11,
                                            fill: "#64748b",
                                          }}
                                        />
                                        <YAxis
                                          yAxisId="right"
                                          orientation="right"
                                          domain={[0, 100]}
                                          tickFormatter={(value) => `${value}%`}
                                          tickLine={false}
                                          axisLine={false}
                                          tick={{
                                            fontSize: 11,
                                            fill: "#94a3b8",
                                          }}
                                        />
                                        <RechartsTooltip
                                          formatter={(value, name) => {
                                            if (name === "abnormalRate")
                                              return [
                                                `${value}%`,
                                                "Abnormal rate",
                                              ];
                                            if (name === "count")
                                              return [value, "Total findings"];
                                            if (name === "abnormal")
                                              return [
                                                value,
                                                "Abnormal findings",
                                              ];
                                            if (name === "diagnostic")
                                              return [
                                                value,
                                                "Qualitative findings",
                                              ];
                                            if (name === "normal")
                                              return [value, "Normal findings"];
                                            return [value, name];
                                          }}
                                          labelFormatter={(_, payload) =>
                                            payload?.[0]?.payload?.label || ""
                                          }
                                          contentStyle={{
                                            borderRadius: "14px",
                                            borderColor:
                                              "rgba(251, 113, 133, 0.18)",
                                            backgroundColor:
                                              "rgba(255,255,255,0.96)",
                                            boxShadow:
                                              "0 16px 36px rgba(15, 23, 42, 0.08)",
                                          }}
                                        />
                                        <Area
                                          yAxisId="left"
                                          type="monotone"
                                          dataKey="count"
                                          name="count"
                                          stroke="#fb923c"
                                          strokeWidth={2.4}
                                          fill="url(#systemTotalFill)"
                                        />
                                        <Area
                                          yAxisId="left"
                                          type="monotone"
                                          dataKey="abnormal"
                                          name="abnormal"
                                          stroke="#f43f5e"
                                          strokeWidth={2.2}
                                          fill="url(#systemAbnormalFill)"
                                        />
                                        <Area
                                          yAxisId="left"
                                          type="monotone"
                                          dataKey="diagnostic"
                                          name="diagnostic"
                                          stroke="#8b5cf6"
                                          strokeWidth={2}
                                          fill="url(#systemDiagnosticFill)"
                                        />
                                        <Area
                                          yAxisId="left"
                                          type="monotone"
                                          dataKey="normal"
                                          name="normal"
                                          stroke="#10b981"
                                          strokeWidth={2}
                                          fill="url(#systemNormalFill)"
                                        />
                                        <Area
                                          yAxisId="right"
                                          type="monotone"
                                          dataKey="abnormalRate"
                                          name="abnormalRate"
                                          stroke="#0ea5e9"
                                          strokeWidth={2}
                                          strokeDasharray="6 6"
                                          fillOpacity={0}
                                        />
                                      </AreaChart>
                                    </ResponsiveContainer>
                                  </div>
                                </div>
                              ) : null}

                              {statusBreakdown.length > 0 ||
                              systemBreakdown.length > 0 ? (
                                <div
                                  className={`order-6 grid grid-cols-1 gap-4 ${isCondensedInsightsLayout ? "" : "2xl:grid-cols-2"}`}
                                >
                                  {statusBreakdown.length > 0 &&
                                  !isSectionCollapsed("distribution") ? (
                                    <div className="rounded-2xl border bg-white/80 p-4 shadow-sm">
                                      <div className="mb-3 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2 text-sm font-medium">
                                          <Activity className="h-4 w-4 text-fuchsia-600" />
                                          {t("emr.lab.insights.distribution")}
                                        </div>
                                        <Button
                                          variant="outline"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() =>
                                            toggleSectionCollapse(
                                              "distribution",
                                            )
                                          }
                                          title={t(
                                            "emr.lab.insights.collapseSection",
                                          )}
                                        >
                                          <Minimize2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                      <div className="h-44 sm:h-48">
                                        <ResponsiveContainer
                                          width="100%"
                                          height="100%"
                                        >
                                          <PieChart>
                                            <Pie
                                              data={statusBreakdown}
                                              dataKey="count"
                                              nameKey="label"
                                              innerRadius={42}
                                              outerRadius={68}
                                              paddingAngle={2}
                                            >
                                              {statusBreakdown.map((entry) => (
                                                <Cell
                                                  key={entry.status}
                                                  fill={entry.fill}
                                                />
                                              ))}
                                            </Pie>
                                            <RechartsTooltip />
                                          </PieChart>
                                        </ResponsiveContainer>
                                      </div>
                                    </div>
                                  ) : null}

                                  {systemBreakdown.length > 0 &&
                                  !isSectionCollapsed("systems") ? (
                                    <div className="rounded-2xl border bg-white/80 p-4 shadow-sm">
                                      <div className="mb-3 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2 text-sm font-medium">
                                          <Filter className="h-4 w-4 text-sky-600" />
                                          {t("emr.lab.insights.systems")}
                                        </div>
                                        <Button
                                          variant="outline"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() =>
                                            toggleSectionCollapse("systems")
                                          }
                                          title={t(
                                            "emr.lab.insights.collapseSection",
                                          )}
                                        >
                                          <Minimize2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                      <div className="h-44 sm:h-48">
                                        <ResponsiveContainer
                                          width="100%"
                                          height="100%"
                                        >
                                          <BarChart
                                            data={systemBreakdown}
                                            layout="vertical"
                                            margin={{
                                              top: 4,
                                              right: 10,
                                              left: 10,
                                              bottom: 4,
                                            }}
                                          >
                                            <CartesianGrid
                                              strokeDasharray="3 3"
                                              horizontal={false}
                                              stroke="rgba(148,163,184,0.25)"
                                            />
                                            <XAxis type="number" hide />
                                            <YAxis
                                              type="category"
                                              dataKey="label"
                                              width={120}
                                              tickLine={false}
                                              axisLine={false}
                                              tick={{
                                                fontSize: 11,
                                                fill: "#475569",
                                              }}
                                            />
                                            <RechartsTooltip
                                              formatter={(value) => [
                                                value,
                                                "Findings",
                                              ]}
                                              labelFormatter={(_, payload) =>
                                                payload?.[0]?.payload?.label ||
                                                ""
                                              }
                                              contentStyle={{
                                                borderRadius: "14px",
                                                borderColor:
                                                  "rgba(186,230,253,0.9)",
                                                backgroundColor:
                                                  "rgba(255,255,255,0.94)",
                                                boxShadow:
                                                  "0 12px 30px rgba(15, 23, 42, 0.08)",
                                              }}
                                            />
                                            <Bar
                                              dataKey="count"
                                              radius={[12, 12, 12, 12]}
                                            >
                                              {systemBreakdown.map(
                                                (entry, index) => (
                                                  <Cell
                                                    key={entry.label}
                                                    fill={
                                                      index % 2 === 0
                                                        ? "#38bdf8"
                                                        : "#8b5cf6"
                                                    }
                                                  />
                                                ),
                                              )}
                                            </Bar>
                                          </BarChart>
                                        </ResponsiveContainer>
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}

                              {!isSectionCollapsed("findings") ? (
                                <div
                                  ref={findingsSectionRef}
                                  className="order-3 overflow-visible rounded-xl border bg-white/80"
                                >
                                  <div className="flex items-center justify-between border-b bg-slate-50/70 px-4 py-3">
                                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                      <FlaskConical className="h-4 w-4 text-emerald-600" />
                                      {t("emr.lab.insights.findings")}
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() =>
                                        toggleSectionCollapse("findings")
                                      }
                                      title={t(
                                        "emr.lab.insights.collapseSection",
                                      )}
                                    >
                                      <Minimize2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <div className="border-b bg-white px-4 py-3">
                                    <div className="space-y-2">
                                      <div className="relative">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                          type="text"
                                          value={rowSearch}
                                          onChange={(event) =>
                                            setRowSearch(event.target.value)
                                          }
                                          placeholder={t(
                                            "emr.lab.insights.searchPlaceholder",
                                          )}
                                          className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40"
                                        />
                                      </div>
                                      <div className="flex flex-wrap gap-x-3 gap-y-2">
                                        <CompactFilterGroup
                                          label="Result"
                                          summary={activeResultFilter}
                                        >
                                          {(
                                            [
                                              "all",
                                              "normal",
                                              "abnormal",
                                              "diagnostic",
                                              "unknown",
                                            ] as const
                                          ).map((filter) => {
                                            const count =
                                              filter === "all"
                                                ? insightRows.length
                                                : filter === "abnormal"
                                                  ? insightRows.filter(
                                                      (row) =>
                                                        ![
                                                          "normal",
                                                          "unknown",
                                                          "diagnostic",
                                                        ].includes(row.status),
                                                    ).length
                                                  : insightRows.filter(
                                                      (row) =>
                                                        row.status === filter,
                                                    ).length;
                                            return (
                                              <button
                                                type="button"
                                                key={filter}
                                                onClick={() =>
                                                  setActiveResultFilter(filter)
                                                }
                                                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                  activeResultFilter === filter
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                                }`}
                                              >
                                                {filter}
                                                <span className="ml-1 opacity-80">
                                                  ({count})
                                                </span>
                                              </button>
                                            );
                                          })}
                                        </CompactFilterGroup>

                                        <CompactFilterGroup
                                          label="Status"
                                          summary={activeStatusLabel}
                                        >
                                          {(
                                            [
                                              "all",
                                              "elevated",
                                              "decreased",
                                              "abnormal",
                                              "diagnostic",
                                              "normal",
                                              "unknown",
                                            ] as InsightFilter[]
                                          ).map((status) => {
                                            const count =
                                              status === "all"
                                                ? insightRows.length
                                                : insightRows.filter(
                                                    (row) =>
                                                      row.status === status,
                                                  ).length;
                                            return (
                                              <button
                                                type="button"
                                                key={status}
                                                onClick={() =>
                                                  setActiveFilter(status)
                                                }
                                                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                  activeFilter === status
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                                }`}
                                              >
                                                {status}
                                                <span className="ml-1 opacity-80">
                                                  ({count})
                                                </span>
                                              </button>
                                            );
                                          })}
                                        </CompactFilterGroup>

                                        <CompactFilterGroup
                                          label="Value"
                                          summary={activeValueLabel}
                                        >
                                          {(
                                            [
                                              "all",
                                              "numeric",
                                              "qualitative",
                                            ] as ValueFilter[]
                                          ).map((filter) => (
                                            <button
                                              type="button"
                                              key={filter}
                                              onClick={() =>
                                                setActiveValueFilter(filter)
                                              }
                                              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                activeValueFilter === filter
                                                  ? "border-primary bg-primary text-primary-foreground"
                                                  : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                              }`}
                                            >
                                              {filter}
                                            </button>
                                          ))}
                                        </CompactFilterGroup>

                                        <CompactFilterGroup
                                          label="System"
                                          summary={activeSystemLabel}
                                          align={
                                            isCondensedInsightsLayout
                                              ? "end"
                                              : "start"
                                          }
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setActiveSystemFilter("all")
                                            }
                                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                              activeSystemFilter === "all"
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                            }`}
                                          >
                                            {t("emr.lab.insights.allSystems")}
                                          </button>
                                          {systemOptions.map((system) => (
                                            <button
                                              type="button"
                                              key={system}
                                              onClick={() =>
                                                setActiveSystemFilter(system)
                                              }
                                              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                activeSystemFilter === system
                                                  ? "border-primary bg-primary text-primary-foreground"
                                                  : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                              }`}
                                            >
                                              {system}
                                            </button>
                                          ))}
                                        </CompactFilterGroup>

                                        <CompactFilterGroup
                                          label="Organ"
                                          summary={activeOrganLabel}
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setActiveOrganFilter("all")
                                            }
                                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                              activeOrganFilter === "all"
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                            }`}
                                          >
                                            {t("emr.lab.insights.allOrgans")}
                                          </button>
                                          {organOptions.map((organ) => (
                                            <button
                                              type="button"
                                              key={organ}
                                              onClick={() =>
                                                setActiveOrganFilter(organ)
                                              }
                                              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                activeOrganFilter === organ
                                                  ? "border-primary bg-primary text-primary-foreground"
                                                  : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                                              }`}
                                            >
                                              {organ}
                                            </button>
                                          ))}
                                        </CompactFilterGroup>
                                      </div>
                                    </div>
                                  </div>
                                  <div>
                                    {sortedFilteredInsightRows.length === 0 ? (
                                      <div className="p-10 text-center">
                                        <Sparkles className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
                                        <p className="text-sm text-muted-foreground">
                                          {t("emr.lab.insights.empty")}
                                        </p>
                                      </div>
                                    ) : (
                                      <Table className="w-full table-fixed">
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "w-[52%]" : "w-[30%]"}`}
                                            >
                                              {t("emr.lab.insights.table.test")}
                                            </TableHead>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "w-[22%]" : "w-[14%]"}`}
                                            >
                                              {t(
                                                "emr.lab.insights.table.value",
                                              )}
                                            </TableHead>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "hidden" : "w-[15%]"}`}
                                            >
                                              {t(
                                                "emr.lab.insights.table.system",
                                              )}
                                            </TableHead>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "hidden" : "w-[15%]"}`}
                                            >
                                              {t(
                                                "emr.lab.insights.table.organ",
                                              )}
                                            </TableHead>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "hidden" : "w-[14%]"}`}
                                            >
                                              {t(
                                                "emr.lab.insights.table.reference",
                                              )}
                                            </TableHead>
                                            <TableHead
                                              className={`${isCondensedInsightsLayout ? "w-[26%]" : "w-[12%]"}`}
                                            >
                                              {t(
                                                "emr.lab.insights.table.status",
                                              )}
                                            </TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {sortedFilteredInsightRows.map(
                                            (row) => {
                                              const Icon = getBiomarkerIcon(
                                                row.biomarkerType,
                                              );
                                              const isSoftAbnormal = ![
                                                "normal",
                                                "unknown",
                                              ].includes(row.status);
                                              const isNavigatedRow =
                                                navigatedInsightId === row.id;
                                              const rowBackground =
                                                isSoftAbnormal
                                                  ? `${STATUS_COLORS[row.status]}12`
                                                  : undefined;
                                              const rowBorder = isSoftAbnormal
                                                ? `${STATUS_COLORS[row.status]}26`
                                                : undefined;
                                              return (
                                                <TableRow
                                                  key={row.id}
                                                  ref={(node) => {
                                                    insightRowRefs.current[
                                                      row.id
                                                    ] = node;
                                                  }}
                                                  className={`cursor-pointer transition-colors ${
                                                    selectedInsightId ===
                                                      row.id || isNavigatedRow
                                                      ? "bg-primary/5"
                                                      : "hover:bg-muted/40"
                                                  }`}
                                                  style={{
                                                    backgroundColor:
                                                      selectedInsightId ===
                                                        row.id || isNavigatedRow
                                                        ? undefined
                                                        : rowBackground,
                                                    boxShadow: isNavigatedRow
                                                      ? `inset 0 0 0 2px ${STATUS_COLORS[row.status]}55`
                                                      : selectedInsightId ===
                                                          row.id
                                                        ? undefined
                                                        : rowBorder
                                                          ? `inset 0 0 0 1px ${rowBorder}`
                                                          : undefined,
                                                  }}
                                                  onClick={() => {
                                                    setNavigatedInsightId(null);
                                                    setSelectedInsightId(
                                                      row.id,
                                                    );
                                                  }}
                                                >
                                                  <TableCell className="font-medium align-top">
                                                    <div className="flex items-center gap-2">
                                                      <span
                                                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                                                          row.biomarkerType
                                                            ? "bg-sky-50 text-sky-600"
                                                            : "bg-slate-100 text-slate-500"
                                                        }`}
                                                      >
                                                        <Icon className="h-3.5 w-3.5" />
                                                      </span>
                                                      <div className="min-w-0">
                                                        <div className="break-words">
                                                          {row.testName}
                                                        </div>
                                                        <div className="break-words text-xs font-normal text-muted-foreground">
                                                          {row.biomarkerType ||
                                                            "General marker"}
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </TableCell>
                                                  <TableCell className="align-top break-words">
                                                    {row.displayValue}
                                                    {row.unit ? (
                                                      <span className="ml-1 text-muted-foreground">
                                                        {row.unit}
                                                      </span>
                                                    ) : null}
                                                  </TableCell>
                                                  <TableCell
                                                    className={`${isCondensedInsightsLayout ? "hidden" : ""} align-top break-words`}
                                                  >
                                                    {row.systems[0] || "—"}
                                                  </TableCell>
                                                  <TableCell
                                                    className={`${isCondensedInsightsLayout ? "hidden" : ""} align-top break-words`}
                                                  >
                                                    {row.targetOrgans[0] ? (
                                                      <div className="flex items-center gap-2">
                                                        <TargetOrganBadge
                                                          organ={
                                                            row.targetOrgans[0]
                                                          }
                                                        />
                                                      </div>
                                                    ) : (
                                                      "—"
                                                    )}
                                                  </TableCell>
                                                  <TableCell
                                                    className={`${isCondensedInsightsLayout ? "hidden" : ""} align-top break-words`}
                                                  >
                                                    {row.referenceRange || "—"}
                                                  </TableCell>
                                                  <TableCell className="align-top">
                                                    <Badge
                                                      variant="outline"
                                                      className="capitalize"
                                                      style={{
                                                        borderColor: `${STATUS_COLORS[row.status]}40`,
                                                        color:
                                                          STATUS_COLORS[
                                                            row.status
                                                          ],
                                                      }}
                                                    >
                                                      {row.rawStatus ||
                                                        row.status}
                                                    </Badge>
                                                  </TableCell>
                                                </TableRow>
                                              );
                                            },
                                          )}
                                        </TableBody>
                                      </Table>
                                    )}
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed bg-background/60 p-12 text-center">
                <FileText className="mx-auto mb-4 h-10 w-10 text-muted-foreground/40" />
                <div className="text-sm font-medium">
                  {t("emr.lab.viewer.placeholderTitle")}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog
        open={isExternalRecordsModalOpen}
        onOpenChange={(open) => {
          setIsExternalRecordsModalOpen(open);
          if (!open) {
            setSelectedExternalRecordIds([]);
          }
        }}
      >
        <DialogContent className="max-w-5xl rounded-2xl border-primary/10 bg-gradient-to-br from-white via-background to-sky-50/80 p-0">
          <div className="overflow-hidden rounded-2xl">
            <DialogHeader className="border-b bg-background/80 px-6 py-4 backdrop-blur-sm">
              <DialogTitle className="flex items-center gap-2 text-base">
                <Download className="h-4 w-4 text-primary" />
                {t("emr.lab.importModal.title")}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                {t("emr.lab.importModal.description")}
              </p>
            </DialogHeader>

            <div className="flex items-center justify-between gap-3 border-b bg-background/60 px-6 py-3">
              <div className="text-sm text-muted-foreground">
                {t("emr.lab.importModal.selectedCount", {
                  count: selectedExternalRecordIds.length,
                })}
              </div>
              <Button
                size="sm"
                onClick={handleSaveSelectedExternalRecords}
                disabled={
                  !isEditing ||
                  selectedExternalRecordIds.length === 0 ||
                  isImportingExternalDocuments
                }
              >
                {isImportingExternalDocuments ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {t("emr.lab.importModal.importSelected")}
              </Button>
            </div>

            <ScrollArea className="max-h-[70vh]">
              <div className="p-6">
                {isFetchingExternalDocuments ? (
                  <div className="flex min-h-[280px] items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : externalRecordOptions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed bg-background/60 p-12 text-center">
                    <FileText className="mx-auto mb-4 h-10 w-10 text-muted-foreground/40" />
                    <div className="text-sm font-medium">
                      {t("emr.lab.importModal.empty")}
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {externalRecordOptions.map((record) => {
                      const isSelected = selectedExternalRecordIds.includes(
                        record.id,
                      );
                      const formattedDate = record.date
                        ? format(new Date(record.date), "MMM dd, yyyy")
                        : null;
                      const isSelectable =
                        Boolean(record.previewUrl) && !record.alreadyImported;
                      const isImage =
                        record.kind === "image" && Boolean(record.previewUrl);

                      return (
                        <button
                          key={record.id}
                          type="button"
                          onClick={() => {
                            if (!isSelectable) return;
                            handleToggleExternalRecord(record.id);
                          }}
                          disabled={!isSelectable}
                          className={`overflow-hidden rounded-2xl border text-left transition ${
                            isSelected
                              ? "border-primary bg-primary/5 shadow-sm ring-2 ring-primary/20"
                              : "border-primary/10 bg-background hover:border-primary/30"
                          } ${!isSelectable ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                            {isImage ? (
                              <img
                                src={record.previewUrl as string}
                                alt={record.fileName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <FileText className="h-12 w-12 text-slate-400" />
                              </div>
                            )}
                            {isSelected ? (
                              <div className="absolute right-3 top-3 rounded-full bg-primary p-1 text-primary-foreground">
                                <Check className="h-4 w-4" />
                              </div>
                            ) : null}
                          </div>
                          <div className="space-y-2 p-4">
                            <div className="line-clamp-1 text-sm font-semibold">
                              {record.fileName}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <Badge variant="outline">
                                {record.kind.toUpperCase()}
                              </Badge>
                              {record.alreadyImported ? (
                                <Badge variant="secondary">Imported</Badge>
                              ) : null}
                              {formattedDate ? <span>{formattedDate}</span> : null}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {record.profileName || "—"}
                              {record.relationShip
                                ? ` • ${record.relationShip}`
                                : ""}
                            </div>
                            {!record.previewUrl ? (
                              <div className="text-xs text-amber-700">
                                {t("emr.lab.viewer.unsupported")}
                              </div>
                            ) : null}
                            {record.alreadyImported ? (
                              <div className="text-xs text-amber-700">
                                {t("emr.lab.messages.importAlreadyExists")}
                              </div>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedInsight)}
        onOpenChange={(open) => {
          if (!open) setSelectedInsightId(null);
        }}
      >
        <DialogContent className="max-w-2xl rounded-2xl border-fuchsia-200/50 bg-gradient-to-br from-white via-background to-sky-50/80 p-0">
          {selectedInsight ? (
            <div className="overflow-hidden rounded-2xl">
              <DialogHeader className="border-b bg-background/80 px-6 py-4 backdrop-blur-sm">
                <DialogTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-fuchsia-600" />
                  {selectedInsight.testName}
                </DialogTitle>
              </DialogHeader>
              <div className="p-6">
                <InsightRangeCard
                  row={selectedInsight}
                  relatedNotes={selectedInsightNotes}
                />
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
