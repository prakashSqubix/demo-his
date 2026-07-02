import React, { useMemo, useRef, useCallback } from "react";
import * as Dialog from "@radix-ui/react-dialog";

// ─── Types ──────────────────────────────────────────────────────────────────

export type ReportSectionKey =
  | "vitals"
  | "investigation"
  | "advice"
  | "patient_demographic"
  | "chief_complaints"
  | "on_examination"
  | "diagnosis"
  | "rx_medication"
  | "doctor_signature"
  | "allergies"
  | "patient_history"
  | "family_history"
  | "surgical_history"
  | "patient_condition"
  | "druvi_status";

interface LayoutConfig {
  pageSize: string;
  fontSize: number;
  columnGapMm: number;
  contentPaddingMm: number;
  sectionPaddingPx: number;
  marginsMm: { top: number; right: number; bottom: number; left: number };
  headerHeightMm: number;
  footerHeightMm: number;
  watermarkText: string;
  watermarkImage: string;
  watermarkOpacity: number;
  columns: { left: string[]; right: string[] };
  headerHtml: string;
  footerHtml: string;
  watermarkHtml?: string;
}

interface EmployeeDetails {
  employeeId: string;
  employeeName: string;
  qualification?: string;
  designation?: string;
  department?: string;
}

interface FacilityDetails {
  facilityId: string;
  facilityName: string;
  phone?: string;
}

interface TenantDetails {
  tenantId: string;
  tenantName: string;
}

interface PatientDemographic {
  _id: string;
  encounterId: string;
  registrationId: string;
  patientName: string;
  age: string;
  gender: string;
  visitDate: string;
  scheduledTime: string;
  checkInTime: string;
  status: string;
  notes: string;
  visitStatus: string;
}

interface PrescriptionPreviewProps {
  emrData: Record<string, any>;
  layout: LayoutConfig;
  patientDemographic: PatientDemographic;
  employeeDetails: EmployeeDetails;
  facilityDetails: FacilityDetails;
  tenantDetails: TenantDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// ─── Section → EMR Path Mapping ─────────────────────────────────────────────

const REPORT_SECTION_TO_EMR_MAP: Record<ReportSectionKey, string> = {
  vitals: "emrData.vitals",
  investigation: "emrData.service",
  advice: "emrData.instructions",
  patient_demographic: "patientDemographic",
  chief_complaints: "emrData.chiefComplaint",
  on_examination: "emrData.summary",
  diagnosis: "emrData.diagnosis",
  rx_medication: "emrData.pharmacy",
  doctor_signature: "employeeDetails",
  allergies: "emrData.allergies",
  patient_history: "emrData.patientHistory",
  family_history: "emrData.familyHistory",
  surgical_history: "emrData.surgicalHistory",
  patient_condition: "emrData.patientCondition",
  druvi_status: "emrData.druviStatus",
};

const SECTION_LABELS: Record<ReportSectionKey, string> = {
  vitals: "Vitals",
  investigation: "Investigation / Services",
  advice: "Advice / Instructions",
  patient_demographic: "Patient Information",
  chief_complaints: "Chief Complaints",
  on_examination: "On Examination",
  diagnosis: "Diagnosis",
  rx_medication: "Rx Medication",
  doctor_signature: "Doctor",
  allergies: "Allergies",
  patient_history: "Patient History",
  family_history: "Family History",
  surgical_history: "Surgical History",
  patient_condition: "Patient Condition",
  druvi_status: "Drug Interaction Status",
};

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Resolve a dot-path like "emrData.vitals" against a flat data bag */
function resolveDataPath(
  dataBag: Record<string, any>,
  dotPath: string
): any {
  return dotPath.split(".").reduce((acc, key) => acc?.[key], dataBag);
}

/** ISO 8601 date-time pattern: 2026-03-19T07:35:31.619Z */
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
/** ISO date-only pattern: 2026-03-19 */
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Interpolate {{mustache}} tokens inside HTML strings, auto-formatting dates */
function interpolateHtml(
  html: string,
  dataBag: Record<string, any>
): string {
  return html.replace(/\{\{([^}]+)\}\}/g, (_, path: string) => {
    const val = resolveDataPath(dataBag, path.trim());
    if (val == null) return "";
    const str = String(val);
    if (ISO_DATETIME_RE.test(str)) return formatDateTime(str);
    if (ISO_DATE_RE.test(str)) return formatDate(str);
    return str;
  });
}

function formatDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

function formatDateTime(d: string) {
  try {
    return new Date(d).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d;
  }
}

// ─── Section Renderers ──────────────────────────────────────────────────────

function SectionVitals({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <div className="rx-section-vitals" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 12px" }}>
      {data.map((v, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", padding: "2px 0", borderBottom: "1px dotted #e2e8f0" }}>
          <span style={{ color: "#475569", fontWeight: 500 }}>{v.name}</span>
          <span style={{ fontWeight: 600 }}>
            {v.value} <span style={{ color: "#94a3b8", fontWeight: 400 }}>{v.unit}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function SectionInvestigation({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <table style={{ width: "100%", fontSize: "9px", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
          <th style={{ textAlign: "left", padding: "2px 4px", color: "#475569", fontWeight: 600 }}>Test / Service</th>
          <th style={{ textAlign: "left", padding: "2px 4px", color: "#475569", fontWeight: 600 }}>Instructions</th>
        </tr>
      </thead>
      <tbody>
        {data.map((s, i) => (
          <tr key={i} style={{ borderBottom: "1px dotted #f1f5f9" }}>
            <td style={{ padding: "2px 4px" }}>{s.testOrServiceName}</td>
            <td style={{ padding: "2px 4px", color: "#64748b" }}>{s.instructions || "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SectionAdvice({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "9px", color: "#334155" }}>
      {data.map((item, i) => (
        <li key={i} style={{ marginBottom: "2px" }}>{item.generalInstructions}</li>
      ))}
    </ul>
  );
}

function SectionPatientDemographic({ data }: { data: PatientDemographic }) {
  if (!data) return null;
  return (
    <div style={{ fontSize: "9px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 12px" }}>
      {[
        ["Patient Name", data.patientName],
        ["Age / Gender", data.age + " / " + data.gender],
        ["Encounter ID", data.encounterId],
        ["Registration ID", data.registrationId],
        ["Visit Date", formatDate(data.visitDate)],
        ["Scheduled", data.scheduledTime],
        ["Status", data.status],
        ["Visit Status", data.visitStatus],
      ].map(([label, val], i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", borderBottom: "1px dotted #e2e8f0" }}>
          <span style={{ color: "#475569" }}>{label}</span>
          <span style={{ fontWeight: 600 }}>{val}</span>
        </div>
      ))}
      {data.notes && (
        <div style={{ gridColumn: "1 / -1", color: "#64748b", fontStyle: "italic", marginTop: "2px" }}>
          {data.notes}
        </div>
      )}
    </div>
  );
}

function SectionChiefComplaints({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "9px" }}>
      {data.map((c, i) => (
        <li key={i} style={{ marginBottom: "2px" }}>
          <strong>{c.complaintName}</strong> — {c.duration} {c.durationType}
        </li>
      ))}
    </ul>
  );
}

function SectionOnExamination({ data }: { data: string }) {
  if (!data) return null;
  return <p style={{ margin: 0, fontSize: "9px", color: "#334155", lineHeight: 1.5 }}>{data}</p>;
}

function SectionDiagnosis({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <table style={{ width: "100%", fontSize: "9px", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
          <th style={{ textAlign: "left", padding: "2px 4px", color: "#475569", fontWeight: 600 }}>Diagnosis</th>
          <th style={{ textAlign: "left", padding: "2px 4px", color: "#475569", fontWeight: 600 }}>ICD Code</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d, i) => (
          <tr key={i} style={{ borderBottom: "1px dotted #f1f5f9" }}>
            <td style={{ padding: "2px 4px" }}>{d.diagnosisName}</td>
            <td style={{ padding: "2px 4px", fontFamily: "monospace" }}>{d.icdCode}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SectionRxMedication({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <div>
      <div className="rx-title" style={{ fontSize: "24px", fontWeight: 700, fontStyle: "italic", marginBottom: "6px", color: "#1e40af" }}>
        ℞
      </div>
      <table style={{ width: "100%", fontSize: "9px", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #cbd5e1" }}>
            <th style={{ textAlign: "left", padding: "3px 4px", fontWeight: 600, color: "#475569" }}>#</th>
            <th style={{ textAlign: "left", padding: "3px 4px", fontWeight: 600, color: "#475569" }}>Medicine</th>
            <th style={{ textAlign: "left", padding: "3px 4px", fontWeight: 600, color: "#475569" }}>Dose</th>
            <th style={{ textAlign: "left", padding: "3px 4px", fontWeight: 600, color: "#475569" }}>Freq</th>
            <th style={{ textAlign: "left", padding: "3px 4px", fontWeight: 600, color: "#475569" }}>Duration</th>
          </tr>
        </thead>
        <tbody>
          {data.map((m, i) => (
            <tr key={i} style={{ borderBottom: "1px dotted #e2e8f0" }}>
              <td style={{ padding: "3px 4px", color: "#94a3b8" }}>{i + 1}</td>
              <td style={{ padding: "3px 4px", fontWeight: 500 }}>{m.medicineName}</td>
              <td style={{ padding: "3px 4px" }}>
                {m.dosageAmount} {m.dosageUnit}
              </td>
              <td style={{ padding: "3px 4px" }}>{m.frequency}</td>
              <td style={{ padding: "3px 4px" }}>
                {m.duration > 0 ? `${m.duration} ${m.durationType}` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SectionDoctorSignature({ data }: { data: EmployeeDetails }) {
  if (!data) return null;
  return (
    <div style={{ fontSize: "9px", textAlign: "right", paddingTop: "20px" }}>
      <div style={{ borderTop: "1px solid #1e40af", display: "inline-block", paddingTop: "4px", minWidth: "160px" }}>
        <div style={{ fontWeight: 700, fontSize: "11px" }}>Dr. {data.employeeName}</div>
        {data.qualification && <div style={{ color: "#64748b" }}>{data.qualification}</div>}
        {data.designation && <div style={{ color: "#64748b" }}>{data.designation}</div>}
        <div style={{ color: "#94a3b8" }}>ID: {data.employeeId}</div>
      </div>
    </div>
  );
}

function SectionAllergies({ data }: { data: any[] }) {
  if (!data?.length) return null;
  return (
    <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "9px" }}>
      {data.map((a, i) => (
        <li key={i} style={{ marginBottom: "2px" }}>
          <strong>{a.allergenName}</strong>{" "}
          <span style={{
            fontSize: "8px",
            padding: "1px 4px",
            borderRadius: "3px",
            background: a.severity === "severe" ? "#fef2f2" : a.severity === "moderate" ? "#fffbeb" : "#f0fdf4",
            color: a.severity === "severe" ? "#dc2626" : a.severity === "moderate" ? "#d97706" : "#16a34a",
            fontWeight: 600,
          }}>
            {a.severity}
          </span>
          {a.reaction && <span style={{ color: "#64748b" }}> — {a.reaction}</span>}
        </li>
      ))}
    </ul>
  );
}

function SectionPatientHistory({ data }: { data: string }) {
  if (!data) return null;
  return <p style={{ margin: 0, fontSize: "9px", color: "#334155", lineHeight: 1.5 }}>{data}</p>;
}

function SectionFamilyHistory({ data }: { data: string }) {
  if (!data) return null;
  return <p style={{ margin: 0, fontSize: "9px", color: "#334155", lineHeight: 1.5 }}>{data}</p>;
}

function SectionSurgicalHistory({ data }: { data: string }) {
  if (!data) return null;
  return <p style={{ margin: 0, fontSize: "9px", color: "#334155", lineHeight: 1.5 }}>{data}</p>;
}

function SectionPatientCondition({ data }: { data: any[] }) {
  if (!data?.length) return null;
  const latest = data[data.length - 1];
  const colorMap: Record<string, string> = { Stable: "#16a34a", Critical: "#dc2626", Serious: "#d97706" };
  return (
    <div style={{ fontSize: "9px" }}>
      <span
        style={{
          padding: "2px 8px",
          borderRadius: "4px",
          fontWeight: 600,
          background: latest.condition === "Stable" ? "#f0fdf4" : latest.condition === "Critical" ? "#fef2f2" : "#fffbeb",
          color: colorMap[latest.condition] || "#334155",
        }}
      >
        {latest.condition}
      </span>
      <span style={{ color: "#94a3b8", marginLeft: "6px", fontSize: "8px" }}>
        Updated {formatDateTime(latest.updatedAt)}
      </span>
    </div>
  );
}

function SectionDruviStatus({ data }: { data: any }) {
  if (!data) return null;
  const severityColor: Record<string, string> = { low: "#16a34a", moderate: "#d97706", high: "#dc2626" };
  return (
    <div style={{ fontSize: "9px", padding: "4px 6px", background: "#f8fafc", borderRadius: "4px", border: "1px solid #e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
        <span>Status</span>
        <span style={{ fontWeight: 600 }}>
          {data.isChecked ? "✓ Checked" : "Not Checked"}
          {data.isCertified ? " · Certified" : ""}
        </span>
      </div>
      {data.interactionCount > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Drug Interactions</span>
          <span style={{ fontWeight: 600, color: severityColor[data.highestSeverity] || "#334155" }}>
            {data.interactionCount} ({data.highestSeverity})
          </span>
        </div>
      )}
      {data.summary && <div style={{ color: "#64748b", marginTop: "2px" }}>{data.summary}</div>}
    </div>
  );
}

// ─── Section Dispatcher ─────────────────────────────────────────────────────

const SECTION_RENDERERS: Record<ReportSectionKey, React.FC<{ data: any }>> = {
  vitals: SectionVitals,
  investigation: SectionInvestigation,
  advice: SectionAdvice,
  patient_demographic: SectionPatientDemographic,
  chief_complaints: SectionChiefComplaints,
  on_examination: SectionOnExamination,
  diagnosis: SectionDiagnosis,
  rx_medication: SectionRxMedication,
  doctor_signature: SectionDoctorSignature,
  allergies: SectionAllergies,
  patient_history: SectionPatientHistory,
  family_history: SectionFamilyHistory,
  surgical_history: SectionSurgicalHistory,
  patient_condition: SectionPatientCondition,
  druvi_status: SectionDruviStatus,
};

function SectionBlock({ sectionKey, data, sectionPadding }: { sectionKey: ReportSectionKey; data: any; sectionPadding: number }) {
  const Renderer = SECTION_RENDERERS[sectionKey];
  if (!Renderer || data == null || (Array.isArray(data) && data.length === 0)) return null;
  return (
    <div className="section" style={{ marginBottom: `${sectionPadding}px` }}>
      {sectionKey !== "doctor_signature" && (
        <div
          className="section-title"
          style={{
            fontWeight: 700,
            fontSize: "11px",
            borderBottom: "1px dashed #cbd5e1",
            marginBottom: "4px",
            textTransform: "uppercase",
            color: "#1e40af",
            letterSpacing: "0.03em",
          }}
        >
          {SECTION_LABELS[sectionKey]}
        </div>
      )}
      <Renderer data={data} />
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

const PAGE_SIZES: Record<string, { widthMm: number; heightMm: number }> = {
  A4: { widthMm: 210, heightMm: 297 },
  Letter: { widthMm: 215.9, heightMm: 279.4 },
  A5: { widthMm: 148, heightMm: 210 },
};

export default function PrescriptionPreview({
  emrData,
  layout,
  patientDemographic,
  employeeDetails,
  facilityDetails,
  tenantDetails,
  open,
  onOpenChange,
}: PrescriptionPreviewProps) {
  const printRef = useRef<HTMLDivElement>(null);

  // Build the full data bag for resolving paths + interpolation
  const dataBag = useMemo(
    () => ({
      emrData,
      patientDemographic,
      employeeDetails,
      facilityDetails,
      tenantDetails,
      generatedAt: formatDateTime(new Date().toISOString()),
    }),
    [emrData, patientDemographic, employeeDetails, facilityDetails, tenantDetails]
  );

  const pageSize = PAGE_SIZES[layout.pageSize] || PAGE_SIZES.A4;
  const {
    marginsMm,
    headerHeightMm = 35,
    footerHeightMm = 12,
    columnGapMm = 8,
    sectionPaddingPx = 6,
    fontSize = 10,
  } = layout;

  const headerHtml = useMemo(() => interpolateHtml(layout.headerHtml || "", dataBag), [layout.headerHtml, dataBag]);
  const footerHtml = useMemo(() => interpolateHtml(layout.footerHtml || "", dataBag), [layout.footerHtml, dataBag]);
  const watermarkHtml = useMemo(() => interpolateHtml(layout.watermarkHtml || "", dataBag), [layout.watermarkHtml, dataBag]);

  // Resolve section data
  const resolveSectionData = useCallback(
    (sectionKey: string) => {
      const emrPath = REPORT_SECTION_TO_EMR_MAP[sectionKey as ReportSectionKey];
      if (!emrPath) return null;
      return resolveDataPath(dataBag, emrPath);
    },
    [dataBag]
  );

  const leftSections = layout.columns.left;
  const rightSections = layout.columns.right;

  const handlePrint = useCallback(() => {
    if (!printRef.current) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const contentHtml = printRef.current.outerHTML;

    printWindow.document.write(`<!DOCTYPE html>
<html><head>
<meta charset="utf-8" />
<title>Prescription – ${patientDemographic?.patientName || "Patient"}</title>
<style>
  @page {
    size: ${layout.pageSize};
    margin: 0;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${pageSize.widthMm}mm;
    min-height: ${pageSize.heightMm}mm;
    font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
    font-size: ${fontSize}px;
    color: #1e293b;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>${contentHtml}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 250);
  }, [layout, patientDemographic, pageSize, fontSize]);

  const prescriptionPage = (
    <div
      ref={printRef}
      style={{
        width: `${pageSize.widthMm}mm`,
        minHeight: `${pageSize.heightMm}mm`,
        background: "#fff",
        position: "relative",
        fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
        fontSize: `${fontSize}px`,
        color: "#1e293b",
        overflow: "hidden",
        boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
      }}
    >
      {/* Watermark */}
      {watermarkHtml && (
        <div dangerouslySetInnerHTML={{ __html: watermarkHtml }} />
      )}

      {/* Page content wrapper inside margins */}
      <div
        style={{
          marginLeft: `${marginsMm.left}mm`,
          marginRight: `${marginsMm.right}mm`,
          marginTop: `${marginsMm.top}mm`,
          marginBottom: `${marginsMm.bottom}mm`,
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: `calc(${pageSize.heightMm}mm - ${marginsMm.top}mm - ${marginsMm.bottom}mm)`,
        }}
      >
        {/* Header */}
        <div
          style={{
            minHeight: `${headerHeightMm}mm`,
            flexShrink: 0,
          }}
          dangerouslySetInnerHTML={{ __html: headerHtml }}
        />

        {/* Content: two-column layout */}
        <div
          style={{
            flex: 1,
            display: "flex",
            gap: `${columnGapMm}mm`,
            paddingTop: `${layout.contentPaddingMm || 0}mm`,
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* Left Column */}
          <div style={{ flex: 1 }}>
            {leftSections.map((key) => {
              const data = resolveSectionData(key);
              return (
                <SectionBlock
                  key={key}
                  sectionKey={key as ReportSectionKey}
                  data={data}
                  sectionPadding={sectionPaddingPx}
                />
              );
            })}
          </div>

          {/* Column Divider */}
          <div style={{ width: "1px", background: "#e2e8f0", flexShrink: 0 }} />

          {/* Right Column */}
          <div style={{ flex: 1 }}>
            {rightSections.map((key) => {
              const data = resolveSectionData(key);
              return (
                <SectionBlock
                  key={key}
                  sectionKey={key as ReportSectionKey}
                  data={data}
                  sectionPadding={sectionPaddingPx}
                />
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            minHeight: `${footerHeightMm}mm`,
            flexShrink: 0,
            marginTop: "auto",
          }}
          dangerouslySetInnerHTML={{ __html: footerHtml }}
        />
      </div>

    </div>
  );

  // ─── Modal Wrapper ──────────────────────────────────────────────────────

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9998,
            animation: "fadeIn 150ms ease",
          }}
        />
        <Dialog.Content
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            outline: "none",
          }}
        >
          {/* Toolbar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 20px",
              background: "#1e293b",
              color: "#fff",
              flexShrink: 0,
            }}
          >
            <Dialog.Title style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>
              Prescription Preview
              {patientDemographic?.patientName && (
                <span style={{ color: "#94a3b8", fontWeight: 400, marginLeft: "8px" }}>
                  — {patientDemographic.patientName}
                </span>
              )}
            </Dialog.Title>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={handlePrint}
                style={{
                  padding: "6px 14px",
                  background: "#3b82f6",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                🖨 Print
              </button>
              <Dialog.Close asChild>
                <button
                  style={{
                    padding: "6px 10px",
                    background: "transparent",
                    color: "#94a3b8",
                    border: "1px solid #475569",
                    borderRadius: "6px",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  ✕ Close
                </button>
              </Dialog.Close>
            </div>
          </div>

          {/* Scrollable preview area */}
          <div
            style={{
              flex: 1,
              overflow: "auto",
              display: "flex",
              justifyContent: "center",
              padding: "24px",
              background: "#f1f5f9",
            }}
          >
            <div style={{ transform: "scale(0.85)", transformOrigin: "top center" }}>
              {prescriptionPage}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>

      {/* Keyframe for overlay */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </Dialog.Root>
  );
}