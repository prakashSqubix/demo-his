import {
    useState,
    useRef,
    useCallback,
    useEffect,
    useMemo,
    type CSSProperties,
    type ReactNode,
    type MouseEvent as ReactMouseEvent,
    type ChangeEvent,
  } from "react";
  
  // ── Types ───────────────────────────────────────────────────────────────
  
  interface TextElement {
    id: string;
    type: "text";
    xPct: number;
    y: number;
    wPct: number;
    h: number;
    content: string;
    fontSize: string;
    fontWeight: string;
    color: string;
    textAlign: string;
    bg: string;
  }
  
  interface ImageElement {
    id: string;
    type: "image";
    xPct: number;
    y: number;
    wPct: number;
    h: number;
    src: string;
    objectFit: string;
    isSvg: boolean;
  }
  
  type EditorElement = TextElement | ImageElement;
  
  interface DragState {
    id: string;
    type: "move" | "resize";
    startX: number;
    startY: number;
    origXPct: number;
    origY: number;
    origWPct: number;
    origH: number;
    canvasW: number;
  }
  
  interface ParseResult {
    elements: EditorElement[];
    bgColor: string;
  }
  
  interface DragDropHtmlEditorProps {
    value?: string;
    onChange?: (htmlString: string) => void;
    disabled?: boolean;
    label?: string;
    minHeight?: number;
  }
  
  interface PropertyPanelProps {
    element: EditorElement | undefined;
    onUpdate: (id: string, patch: Partial<TextElement> | Partial<ImageElement>) => void;
    onDelete: (id: string) => void;
    onDuplicate: (id: string) => void;
  }
  
  interface FieldGroupProps {
    label: string;
    children: ReactNode;
  }
  
  interface MiniFieldProps {
    label: string;
    value: number;
    onChange: (v: number) => void;
    step?: number;
  }
  
  // ── Helpers ─────────────────────────────────────────────────────────────
  
  function sanitizeSvg(raw: string): string {
    return raw.replace(/<\?xml[^?]*\?>\s*/gi, "").trim();
  }
  
  // ── Parse existing HTML back into element objects ───────────────────────
  
  function parseWrapperBg(html: string): string {
    if (!html) return "transparent";
    const m = html.match(/<div[^>]*style="[^"]*background(?:-color)?:\s*([^;"]+)/i);
    return m ? m[1].trim() : "transparent";
  }
  
  function parseHtmlToElements(html: string): ParseResult {
    if (!html || !html.trim()) return { elements: [], bgColor: "transparent" };
    try {
      const bgColor = parseWrapperBg(html);
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");
      const wrapper =
        doc.querySelector("div[style*='position:relative']") || doc.body;
      const els: EditorElement[] = [];
  
      Array.from(wrapper.children).forEach((node, i) => {
        const el = node as HTMLElement;
        const style = el.getAttribute("style") || "";
        const leftPct =
          parseFloat((style.match(/left:\s*([\d.]+)%/) || [])[1]) || 0;
        const top =
          parseInt((style.match(/top:\s*(\d+)px/) || [])[1], 10) || 0;
        const widthPct =
          parseFloat((style.match(/width:\s*([\d.]+)%/) || [])[1]) || 30;
        const height =
          parseInt((style.match(/height:\s*(\d+)px/) || [])[1], 10) || 40;
        const fontSize =
          (style.match(/font-size:\s*([^;]+)/) || [])[1] || "14px";
        const fontWeight =
          (style.match(/font-weight:\s*([^;]+)/) || [])[1] || "400";
        const color =
          (style.match(/(?:^|;)\s*color:\s*([^;]+)/) || [])[1] || "#000000";
        const textAlign =
          (style.match(/text-align:\s*([^;]+)/) || [])[1] || "left";
        const bg =
          (style.match(/background(?:-color)?:\s*([^;]+)/) || [])[1] ||
          "transparent";
  
        if (el.tagName === "IMG") {
          els.push({
            id: `el-${Date.now()}-${i}`,
            type: "image",
            xPct: leftPct,
            y: top,
            wPct: widthPct,
            h: height,
            src: el.getAttribute("src") || "",
            objectFit:
              (style.match(/object-fit:\s*([^;]+)/) || [])[1] || "contain",
            isSvg: false,
          });
        } else if (
          el.querySelector("svg") ||
          (el.innerHTML && el.innerHTML.trim().startsWith("<svg"))
        ) {
          els.push({
            id: `el-${Date.now()}-${i}`,
            type: "image",
            xPct: leftPct,
            y: top,
            wPct: widthPct,
            h: height,
            src: el.innerHTML.trim(),
            objectFit: "contain",
            isSvg: true,
          });
        } else {
          els.push({
            id: `el-${Date.now()}-${i}`,
            type: "text",
            xPct: leftPct,
            y: top,
            wPct: widthPct,
            h: height,
            content: el.textContent || "Text",
            fontSize,
            fontWeight,
            color,
            textAlign,
            bg,
          });
        }
      });
      return { elements: els, bgColor };
    } catch {
      return { elements: [], bgColor: "transparent" };
    }
  }
  
  // ── Serialize element objects → HTML string ─────────────────────────────
  
  function elementsToHtml(elements: EditorElement[], bgColor: string): string {
    const hasBg = bgColor && bgColor !== "transparent";
    const inner = elements
      .map((el) => {
        const base = `position:absolute;left:${el.xPct}%;top:${el.y}px;width:${el.wPct}%;height:${el.h}px;`;
        if (el.type === "image") {
          if (el.isSvg && el.src) {
            return `<div style="${base}display:flex;align-items:center;justify-content:center;overflow:hidden;">${sanitizeSvg(el.src)}</div>`;
          }
          return `<img src="${el.src}" style="${base}object-fit:${el.objectFit || "contain"};" />`;
        }
        const textStyles = `font-size:${el.fontSize || "14px"};font-weight:${el.fontWeight || "400"};color:${el.color || "#000"};text-align:${el.textAlign || "left"};background:${el.bg || "transparent"};white-space:pre-wrap;word-wrap:break-word;overflow-wrap:break-word;line-height:1.4;padding:2px 6px;box-sizing:border-box;`;
        const escaped = el.content
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return `<div style="${base}${textStyles}">${escaped}</div>`;
      })
      .join("\n");
  
    let maxBottom = 0;
    elements.forEach((el) => {
      const bottom = el.y + el.h;
      if (bottom > maxBottom) maxBottom = bottom;
    });
    const containerH = Math.max(maxBottom + 10, 60);
  
    const wrapperStyle = `position:relative;width:100%;min-height:${containerH}px;${hasBg ? `background:${bgColor};` : ""}`;
    return `<div style="${wrapperStyle}">\n${inner}\n</div>`;
  }
  
  // ── Snap helpers ────────────────────────────────────────────────────────
  const GRID = 10;
  const snap = (v: number): number => Math.round(v / GRID) * GRID;
  const PCT_GRID = 1;
  const snapPct = (v: number): number => Math.round(v / PCT_GRID) * PCT_GRID;
  
  // ── Sub-components ──────────────────────────────────────────────────────
  
  function FieldGroup({ label, children }: FieldGroupProps) {
    return (
      <div style={panelStyles.fieldGroup}>
        <span style={panelStyles.fieldLabel}>{label}</span>
        {children}
      </div>
    );
  }
  
  function MiniField({ label, value, onChange, step = 1 }: MiniFieldProps) {
    return (
      <label style={panelStyles.miniLabel}>
        {label}
        <input
          type="number"
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onChange(parseFloat(e.target.value) || 0)
          }
          style={panelStyles.miniInput}
          step={step}
        />
      </label>
    );
  }
  
  function PropertyPanel({
    element,
    onUpdate,
    onDelete,
    onDuplicate,
  }: PropertyPanelProps) {
    if (!element) {
      return (
        <div style={panelStyles.empty}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#bbb"
            strokeWidth="1.5"
          >
            <path d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M2 2l2.5 2.5" />
          </svg>
          <span style={{ fontSize: 11, color: "#aaa" }}>Select an element</span>
        </div>
      );
    }
  
    const update = (patch: Partial<TextElement> | Partial<ImageElement>) =>
      onUpdate(element.id, patch);
  
    const typeLabel =
      element.type === "text"
        ? "Text Block"
        : (element as ImageElement).isSvg
          ? "SVG"
          : "Image";
  
    return (
      <div style={panelStyles.content}>
        <div style={panelStyles.header}>
          <span style={panelStyles.title}>{typeLabel}</span>
          <div style={{ display: "flex", gap: 4 }}>
            <button
              onClick={() => onDuplicate(element.id)}
              style={panelStyles.iconBtn}
              title="Duplicate"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
            </button>
            <button
              onClick={() => onDelete(element.id)}
              style={{ ...panelStyles.iconBtn, color: "#e55" }}
              title="Delete"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6" />
                <path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
              </svg>
            </button>
          </div>
        </div>
  
        {/* Position & Size */}
        <FieldGroup label="Position & Size">
          <div style={panelStyles.fieldRow}>
            <MiniField
              label="X %"
              value={element.xPct}
              onChange={(v) => update({ xPct: Math.max(0, Math.min(100, v)) })}
              step={PCT_GRID}
            />
            <MiniField
              label="Y px"
              value={element.y}
              onChange={(v) => update({ y: Math.max(0, v) })}
              step={GRID}
            />
          </div>
          <div style={panelStyles.fieldRow}>
            <MiniField
              label="W %"
              value={element.wPct}
              onChange={(v) => update({ wPct: Math.max(2, Math.min(100, v)) })}
              step={PCT_GRID}
            />
            <MiniField
              label="H px"
              value={element.h}
              onChange={(v) => update({ h: Math.max(20, v) })}
              step={GRID}
            />
          </div>
        </FieldGroup>
  
        {/* Text-specific fields */}
        {element.type === "text" && (
          <>
            <FieldGroup label="Content">
              <textarea
                value={element.content}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  update({ content: e.target.value })
                }
                style={panelStyles.textarea}
                rows={2}
              />
            </FieldGroup>
            <FieldGroup label="Typography">
              <div style={panelStyles.fieldRow}>
                <label style={panelStyles.miniLabel}>
                  Size
                  <select
                    value={element.fontSize || "14px"}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      update({ fontSize: e.target.value })
                    }
                    style={panelStyles.miniInput}
                  >
                    {[
                      "10px",
                      "11px",
                      "12px",
                      "13px",
                      "14px",
                      "16px",
                      "18px",
                      "20px",
                      "24px",
                      "28px",
                      "32px",
                      "40px",
                      "48px",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label style={panelStyles.miniLabel}>
                  Weight
                  <select
                    value={element.fontWeight || "400"}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      update({ fontWeight: e.target.value })
                    }
                    style={panelStyles.miniInput}
                  >
                    {["300", "400", "500", "600", "700", "800"].map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </FieldGroup>
            <FieldGroup label="Appearance">
              <div style={panelStyles.fieldRow}>
                <label style={panelStyles.miniLabel}>
                  Color
                  <input
                    type="color"
                    value={element.color || "#000000"}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      update({ color: e.target.value })
                    }
                    style={{
                      ...panelStyles.miniInput,
                      padding: 1,
                      height: 26,
                      cursor: "pointer",
                    }}
                  />
                </label>
                <label style={panelStyles.miniLabel}>
                  BG
                  <input
                    type="color"
                    value={
                      element.bg && element.bg !== "transparent"
                        ? element.bg
                        : "#ffffff"
                    }
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      update({ bg: e.target.value })
                    }
                    style={{
                      ...panelStyles.miniInput,
                      padding: 1,
                      height: 26,
                      cursor: "pointer",
                    }}
                  />
                </label>
                <label style={panelStyles.miniLabel}>
                  Align
                  <select
                    value={element.textAlign || "left"}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      update({ textAlign: e.target.value })
                    }
                    style={panelStyles.miniInput}
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              </div>
            </FieldGroup>
          </>
        )}
  
        {/* Image / SVG specific fields */}
        {element.type === "image" && (
          <>
            <FieldGroup label={element.isSvg ? "SVG Code" : "Source"}>
              <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
                <button
                  onClick={() => update({ isSvg: false, src: "" })}
                  style={{
                    ...panelStyles.tabBtn,
                    ...(element.isSvg ? {} : panelStyles.tabBtnActive),
                  }}
                >
                  URL
                </button>
                <button
                  onClick={() => update({ isSvg: true, src: "" })}
                  style={{
                    ...panelStyles.tabBtn,
                    ...(element.isSvg ? panelStyles.tabBtnActive : {}),
                  }}
                >
                  SVG Code
                </button>
              </div>
              {element.isSvg ? (
                <textarea
                  value={element.src}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                    update({ src: e.target.value })
                  }
                  placeholder={'<svg viewBox="0 0 100 100">...</svg>'}
                  style={{
                    ...panelStyles.textarea,
                    fontFamily: "'SF Mono', 'Fira Code', monospace",
                    fontSize: 10,
                    minHeight: 80,
                  }}
                  rows={4}
                />
              ) : (
                <input
                  type="text"
                  value={element.src}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    update({ src: e.target.value })
                  }
                  placeholder="https://example.com/logo.png"
                  style={panelStyles.textarea}
                />
              )}
            </FieldGroup>
            {!element.isSvg && (
              <FieldGroup label="Fit">
                <select
                  value={element.objectFit || "contain"}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    update({ objectFit: e.target.value })
                  }
                  style={panelStyles.miniInput}
                >
                  <option value="contain">Contain</option>
                  <option value="cover">Cover</option>
                  <option value="fill">Fill</option>
                </select>
              </FieldGroup>
            )}
          </>
        )}
      </div>
    );
  }
  
  // ── Main Component ──────────────────────────────────────────────────────
  
  export default function DragDropHtmlEditor({
    value = "",
    onChange,
    disabled = false,
    label = "Layout Editor",
    minHeight = 160,
  }: DragDropHtmlEditorProps) {
    const parsed = useMemo(() => parseHtmlToElements(value), []);
    const [elements, setElements] = useState<EditorElement[]>(parsed.elements);
    const [bgColor, setBgColor] = useState<string>(parsed.bgColor);
    const [selected, setSelected] = useState<string | null>(null);
    const [dragState, setDragState] = useState<DragState | null>(null);
    const [showCode, setShowCode] = useState(false);
    const canvasRef = useRef<HTMLDivElement>(null);
    const initialized = useRef(false);
  
    // Compute dynamic canvas height
    const canvasHeight = useMemo(() => {
      let maxBottom = 0;
      elements.forEach((el) => {
        const bottom = el.y + el.h + 20;
        if (bottom > maxBottom) maxBottom = bottom;
      });
      return Math.max(minHeight, maxBottom);
    }, [elements, minHeight]);
  
    // Sync outward
    useEffect(() => {
      if (!initialized.current) {
        initialized.current = true;
        return;
      }
      onChange?.(elementsToHtml(elements, bgColor));
    }, [elements, bgColor]);
  
    // ── Element CRUD ────────────────────────────────────────────────────
  
    const addText = (): void => {
      const el: TextElement = {
        id: `el-${Date.now()}`,
        type: "text",
        xPct: 2,
        y: 20,
        wPct: 30,
        h: 40,
        content: "New Text",
        fontSize: "14px",
        fontWeight: "400",
        color: "#000000",
        textAlign: "left",
        bg: "transparent",
      };
      setElements((prev) => [...prev, el]);
      setSelected(el.id);
    };
  
    const addImage = (): void => {
      const el: ImageElement = {
        id: `el-${Date.now()}`,
        type: "image",
        xPct: 2,
        y: 20,
        wPct: 18,
        h: 80,
        src: "",
        objectFit: "contain",
        isSvg: false,
      };
      setElements((prev) => [...prev, el]);
      setSelected(el.id);
    };
  
    const addSvg = (): void => {
      const el: ImageElement = {
        id: `el-${Date.now()}`,
        type: "image",
        xPct: 2,
        y: 20,
        wPct: 15,
        h: 80,
        src: "",
        objectFit: "contain",
        isSvg: true,
      };
      setElements((prev) => [...prev, el]);
      setSelected(el.id);
    };
  
    const updateElement = useCallback(
      (id: string, patch: Partial<TextElement> | Partial<ImageElement>): void => {
        setElements((prev) =>
          prev.map((e) => (e.id === id ? ({ ...e, ...patch } as EditorElement) : e))
        );
      },
      []
    );
  
    const deleteElement = useCallback((id: string): void => {
      setElements((prev) => prev.filter((e) => e.id !== id));
      setSelected(null);
    }, []);
  
    const duplicateElement = useCallback((id: string): void => {
      setElements((prev) => {
        const src = prev.find((e) => e.id === id);
        if (!src) return prev;
        const clone: EditorElement = {
          ...src,
          id: `el-${Date.now()}`,
          xPct: Math.min(src.xPct + 3, 95),
          y: src.y + 20,
        } as EditorElement;
        return [...prev, clone];
      });
    }, []);
  
    // ── Drag logic (percentage X, pixel Y) ──────────────────────────────
  
    const handleCanvasMouseDown = (e: ReactMouseEvent<HTMLDivElement>): void => {
      if (disabled) return;
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      if (
        target === canvasRef.current ||
        target.dataset?.grid === "true" ||
        tag === "rect" ||
        tag === "circle" ||
        tag === "svg"
      ) {
        setSelected(null);
      }
    };
  
    const handleElementMouseDown = (
      e: ReactMouseEvent<HTMLDivElement>,
      el: EditorElement,
      type: "move" | "resize" = "move"
    ): void => {
      if (disabled || !canvasRef.current) return;
      e.stopPropagation();
      e.preventDefault();
      setSelected(el.id);
      const canvasRect = canvasRef.current.getBoundingClientRect();
      setDragState({
        id: el.id,
        type,
        startX: e.clientX,
        startY: e.clientY,
        origXPct: el.xPct,
        origY: el.y,
        origWPct: el.wPct,
        origH: el.h,
        canvasW: canvasRect.width,
      });
    };
  
    useEffect(() => {
      if (!dragState) return;
      const onMove = (e: globalThis.MouseEvent): void => {
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        const dxPct = (dx / dragState.canvasW) * 100;
  
        if (dragState.type === "move") {
          updateElement(dragState.id, {
            xPct: snapPct(Math.max(0, Math.min(98, dragState.origXPct + dxPct))),
            y: snap(Math.max(0, dragState.origY + dy)),
          });
        } else {
          updateElement(dragState.id, {
            wPct: snapPct(
              Math.max(3, Math.min(100, dragState.origWPct + dxPct))
            ),
            h: snap(Math.max(20, dragState.origH + dy)),
          });
        }
      };
      const onUp = (): void => setDragState(null);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
    }, [dragState, updateElement]);
  
    // ── Keyboard ────────────────────────────────────────────────────────
  
    useEffect(() => {
      const onKey = (e: KeyboardEvent): void => {
        if (!selected) return;
        if (e.key === "Delete" || e.key === "Backspace") {
          const tag = (e.target as HTMLElement).tagName;
          if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
          deleteElement(selected);
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [selected, deleteElement]);
  
    const selectedEl = elements.find((e) => e.id === selected);
    const hasBg = bgColor && bgColor !== "transparent";
    const gridPatternId = `grid-${label.replace(/\s/g, "")}`;
  
    // ── Render ──────────────────────────────────────────────────────────
  
    return (
      <div style={rootStyles.root}>
        {/* ─── Toolbar ─── */}
        <div style={rootStyles.toolbar}>
          <span style={rootStyles.label}>{label}</span>
          <div style={rootStyles.toolbarActions}>
            {/* BG color */}
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <label
                title="Background color"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 500,
                  color: "#555",
                  position: "relative" as const,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: 16,
                    height: 16,
                    borderRadius: 3,
                    border: "1.5px solid #ccc",
                    background: hasBg
                      ? bgColor
                      : "repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 0 0/8px 8px",
                  }}
                />
                BG
                <input
                  type="color"
                  value={hasBg ? bgColor : "#ffffff"}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setBgColor(e.target.value)
                  }
                  disabled={disabled}
                  style={{
                    width: 0,
                    height: 0,
                    opacity: 0,
                    position: "absolute" as const,
                    left: 0,
                    top: 0,
                  }}
                />
              </label>
              {hasBg && (
                <button
                  onClick={() => setBgColor("transparent")}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0 2px",
                    fontSize: 10,
                    color: "#999",
                    lineHeight: 1,
                  }}
                  title="Clear background"
                >
                  ✕
                </button>
              )}
            </div>
  
            <div style={rootStyles.divider} />
  
            <button onClick={addText} disabled={disabled} style={rootStyles.addBtn}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7V4h16v3M9 20h6M12 4v16" />
              </svg>
              Text
            </button>
            <button onClick={addImage} disabled={disabled} style={rootStyles.addBtn}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              Image
            </button>
            <button onClick={addSvg} disabled={disabled} style={rootStyles.addBtn}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              SVG
            </button>
  
            <div style={rootStyles.divider} />
            <button
              onClick={() => setShowCode(!showCode)}
              style={{ ...rootStyles.addBtn, opacity: 0.7 }}
            >
              {showCode ? "Visual" : "</>"}
            </button>
          </div>
        </div>
  
        {/* ─── Code View ─── */}
        {showCode ? (
          <textarea
            value={elementsToHtml(elements, bgColor)}
            readOnly
            style={{ ...rootStyles.codeView, minHeight }}
          />
        ) : (
          <div style={rootStyles.editorRow}>
            {/* ─── Canvas ─── */}
            <div
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              style={{
                ...rootStyles.canvas,
                minHeight: canvasHeight,
                background: hasBg ? bgColor : "var(--c-bg)",
                cursor: disabled ? "default" : "crosshair",
              }}
            >
              <svg style={rootStyles.gridSvg as CSSProperties} width="100%" height="100%">
                <defs>
                  <pattern
                    id={gridPatternId}
                    width={GRID}
                    height={GRID}
                    patternUnits="userSpaceOnUse"
                  >
                    <circle
                      cx="1"
                      cy="1"
                      r="0.5"
                      fill={hasBg ? "rgba(0,0,0,0.08)" : "#d4d4d4"}
                    />
                  </pattern>
                </defs>
                <rect
                  data-grid="true"
                  width="100%"
                  height="100%"
                  fill={`url(#${gridPatternId})`}
                />
              </svg>
  
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 1,
                  background: "rgba(0,0,0,0.06)",
                  zIndex: 0,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 1,
                  background: "rgba(0,0,0,0.06)",
                  zIndex: 0,
                }}
              />
  
              {elements.map((el) => {
                const isSelected = el.id === selected;
                return (
                  <div
                    key={el.id}
                    onMouseDown={(e) => handleElementMouseDown(e, el, "move")}
                    style={{
                      position: "absolute",
                      left: `${el.xPct}%`,
                      top: el.y,
                      width: `${el.wPct}%`,
                      height: el.h,
                      border: isSelected
                        ? "2px solid #4f8ff7"
                        : "1px dashed rgba(0,0,0,0.2)",
                      borderRadius: 3,
                      cursor: disabled ? "default" : "move",
                      background:
                        el.type === "text"
                          ? el.bg && el.bg !== "transparent"
                            ? el.bg
                            : "rgba(255,255,255,0.45)"
                          : "rgba(200,200,200,0.12)",
                      boxShadow: isSelected
                        ? "0 0 0 2px rgba(79,143,247,0.2)"
                        : "none",
                      userSelect: "none" as const,
                      display: "flex",
                      alignItems:
                        el.type === "text" ? "flex-start" : "center",
                      overflow:
                        el.type === "text" ? ("visible" as const) : ("hidden" as const),
                      zIndex: isSelected ? 10 : 1,
                      transition: "border 0.12s, box-shadow 0.12s",
                      boxSizing: "border-box" as const,
                    }}
                  >
                    {el.type === "text" ? (
                      <div
                        style={{
                          width: "100%",
                          padding: "2px 6px",
                          fontSize: el.fontSize,
                          fontWeight: el.fontWeight,
                          color: el.color,
                          textAlign: el.textAlign as CSSProperties["textAlign"],
                          lineHeight: 1.4,
                          pointerEvents: "none" as const,
                          display: "block",
                          wordWrap: "break-word" as const,
                          overflowWrap: "break-word" as const,
                          whiteSpace: "pre-wrap" as const,
                          overflow: "visible" as const,
                          boxSizing: "border-box" as const,
                        }}
                      >
                        {el.content}
                      </div>
                    ) : (el as ImageElement).isSvg &&
                      (el as ImageElement).src ? (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          pointerEvents: "none" as const,
                        }}
                        dangerouslySetInnerHTML={{
                          __html: sanitizeSvg((el as ImageElement).src),
                        }}
                      />
                    ) : !(el as ImageElement).isSvg &&
                      (el as ImageElement).src ? (
                      <img
                        src={(el as ImageElement).src}
                        alt=""
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit:
                            ((el as ImageElement).objectFit as CSSProperties["objectFit"]) ||
                            "contain",
                          pointerEvents: "none" as const,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#aaa",
                          fontSize: 10,
                          gap: 4,
                          pointerEvents: "none" as const,
                        }}
                      >
                        {(el as ImageElement).isSvg ? (
                          <>
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#bbb"
                              strokeWidth="1.5"
                            >
                              <path d="M12 2L2 7l10 5 10-5-10-5z" />
                              <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
                            </svg>
                            <span>Paste SVG</span>
                          </>
                        ) : (
                          <>
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#bbb"
                              strokeWidth="1.5"
                            >
                              <rect x="3" y="3" width="18" height="18" rx="2" />
                              <circle cx="8.5" cy="8.5" r="1.5" />
                              <path d="M21 15l-5-5L5 21" />
                            </svg>
                            <span>Add URL</span>
                          </>
                        )}
                      </div>
                    )}
                    {isSelected && !disabled && (
                      <div
                        onMouseDown={(e) =>
                          handleElementMouseDown(e, el, "resize")
                        }
                        style={rootStyles.resizeHandle}
                      />
                    )}
                  </div>
                );
              })}
  
              {elements.length === 0 && (
                <div style={rootStyles.emptyCanvas}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#bbb"
                    strokeWidth="1.5"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span style={{ color: "#aaa", fontSize: 11, marginTop: 4 }}>
                    Add Text, Image, or SVG to start
                  </span>
                  <span style={{ color: "#ccc", fontSize: 10, marginTop: 2 }}>
                    100% width · auto height
                  </span>
                </div>
              )}
            </div>
  
            {/* ─── Property Panel ─── */}
            <div style={rootStyles.panel}>
              <PropertyPanel
                element={selectedEl}
                onUpdate={updateElement}
                onDelete={deleteElement}
                onDuplicate={duplicateElement}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
  
  // ── Styles ──────────────────────────────────────────────────────────────
  
  const rootStyles: Record<string, CSSProperties> = {
    root: {
      // @ts-expect-error CSS custom properties
      "--c-border": "#e2e2e2",
      "--c-bg": "#fafafa",
      "--c-bg-toolbar": "#f5f5f5",
      "--c-text-muted": "#999",
      borderRadius: 8,
      border: "1px solid var(--c-border)",
      overflow: "hidden",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      fontSize: 13,
    },
    toolbar: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "5px 10px",
      background: "var(--c-bg-toolbar)",
      borderBottom: "1px solid var(--c-border)",
      flexWrap: "wrap",
      gap: 6,
    },
    label: {
      fontWeight: 600,
      fontSize: 11,
      letterSpacing: "0.04em",
      textTransform: "uppercase",
      color: "#555",
    },
    toolbarActions: {
      display: "flex",
      alignItems: "center",
      gap: 5,
      flexWrap: "wrap",
    },
    addBtn: {
      display: "inline-flex",
      alignItems: "center",
      gap: 3,
      padding: "3px 8px",
      fontSize: 11,
      fontWeight: 500,
      border: "1px solid var(--c-border)",
      borderRadius: 5,
      background: "#fff",
      cursor: "pointer",
      color: "#333",
      transition: "background .15s",
      whiteSpace: "nowrap",
    },
    divider: {
      width: 1,
      height: 16,
      background: "var(--c-border)",
      flexShrink: 0,
    },
    editorRow: { display: "flex", flexDirection: "row" },
    canvas: {
      flex: 1,
      position: "relative",
      overflow: "visible",
      minWidth: 0,
      transition: "min-height 0.2s ease",
    },
    gridSvg: {
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 0,
    },
    resizeHandle: {
      position: "absolute",
      right: -4,
      bottom: -4,
      width: 10,
      height: 10,
      background: "#4f8ff7",
      borderRadius: 2,
      cursor: "nwse-resize",
      border: "1.5px solid #fff",
      zIndex: 20,
    },
    emptyCanvas: {
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "none",
    },
    panel: {
      width: 220,
      minWidth: 220,
      borderLeft: "1px solid var(--c-border)",
      background: "#fff",
      overflowY: "auto",
      maxHeight: 500,
    },
    codeView: {
      width: "100%",
      padding: 12,
      fontFamily: "'SF Mono', 'Fira Code', monospace",
      fontSize: 11,
      border: "none",
      borderTop: "1px solid var(--c-border)",
      background: "#f8f8f8",
      resize: "vertical",
      outline: "none",
      boxSizing: "border-box",
    },
  };
  
  const panelStyles: Record<string, CSSProperties> = {
    empty: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      height: "100%",
      minHeight: 140,
      padding: 16,
    },
    content: {
      padding: 10,
      display: "flex",
      flexDirection: "column",
      gap: 10,
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      paddingBottom: 6,
      borderBottom: "1px solid #e8e8e8",
    },
    title: {
      fontWeight: 600,
      fontSize: 11,
      textTransform: "uppercase",
      letterSpacing: "0.04em",
      color: "#444",
    },
    iconBtn: {
      background: "none",
      border: "none",
      cursor: "pointer",
      padding: 3,
      borderRadius: 4,
      display: "flex",
      alignItems: "center",
      color: "#666",
    },
    fieldGroup: { display: "flex", flexDirection: "column", gap: 4 },
    fieldLabel: {
      fontSize: 9,
      fontWeight: 700,
      textTransform: "uppercase",
      letterSpacing: "0.06em",
      color: "#999",
    },
    fieldRow: { display: "flex", gap: 6, flexWrap: "wrap" },
    miniLabel: {
      display: "flex",
      flexDirection: "column",
      gap: 2,
      fontSize: 10,
      color: "#777",
      flex: 1,
      minWidth: 42,
    },
    miniInput: {
      width: "100%",
      padding: "3px 4px",
      fontSize: 11,
      border: "1px solid #e2e2e2",
      borderRadius: 4,
      background: "#fafafa",
      outline: "none",
      boxSizing: "border-box",
    },
    textarea: {
      width: "100%",
      padding: "5px 6px",
      fontSize: 12,
      border: "1px solid #e2e2e2",
      borderRadius: 4,
      background: "#fafafa",
      outline: "none",
      resize: "vertical",
      fontFamily: "inherit",
      boxSizing: "border-box",
    },
    tabBtn: {
      flex: 1,
      padding: "3px 0",
      fontSize: 10,
      fontWeight: 600,
      border: "1px solid #e2e2e2",
      borderRadius: 4,
      background: "#f5f5f5",
      color: "#888",
      cursor: "pointer",
      textAlign: "center",
      transition: "all .15s",
    },
    tabBtnActive: {
      background: "#4f8ff7",
      color: "#fff",
      borderColor: "#4f8ff7",
    },
  };