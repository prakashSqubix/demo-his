import type { InsightStatus, StoredAnnotationScene } from "./types";

export const LAB_EXTRACTOR_URL = `${import.meta.env.VITE_SQUMED_AI_URL}extract_LabReport`;

export const STATUS_COLORS: Record<InsightStatus, string> = {
  normal: "#22c55e",
  elevated: "#f97316",
  decreased: "#eab308",
  diagnostic: "#8b5cf6",
  abnormal: "#ef4444",
  unknown: "#94a3b8",
};

export const defaultAnnotationScene: StoredAnnotationScene = {
  elements: [],
  appState: { viewBackgroundColor: "transparent", currentItemFontFamily: 1 },
  files: {},
};
