import * as React from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

interface DurationUnit {
    value: string
    label: string
}

const DURATION_UNITS: DurationUnit[] = [
    { value: "days",   label: "days"   },
    { value: "weeks",  label: "weeks"  },
    { value: "months", label: "months" },
    { value: "years",  label: "years"  },
]

interface DurationInputProps {
    /** Numeric part, stored as a string (e.g. "5") */
    duration: string
    /** Unit part (e.g. "days") */
    durationType: string
    onChangeDuration: (value: string) => void
    onChangeDurationType: (value: string) => void
    className?: string
    autoFocus?: boolean
    onAutoFocusDone?: () => void
}

export function DurationInput({
    duration,
    durationType,
    onChangeDuration,
    onChangeDurationType,
    className,
    autoFocus,
    onAutoFocusDone,
}: DurationInputProps) {
    const [focused, setFocused] = React.useState(false)
    const [pillStyle, setPillStyle] = React.useState<React.CSSProperties>({})
    const inputRef = React.useRef<HTMLInputElement>(null)
    const shouldSelectOnMouseUpRef = React.useRef(false)

    const selectAllDuration = React.useCallback(() => {
        inputRef.current?.select()
    }, [])

    React.useEffect(() => {
        if (autoFocus && inputRef.current) {
            inputRef.current.focus()
            selectAllDuration()
            onAutoFocusDone?.()
        }
    }, [autoFocus, onAutoFocusDone, selectAllDuration])

    // Show suggestions whenever the input is focused and has a numeric value
    const showSuggestions = focused && duration.trim() !== "" && !isNaN(Number(duration))

    // Recalculate portal position when suggestions become visible or window scrolls/resizes
    React.useEffect(() => {
        if (!showSuggestions || !inputRef.current) return

        const reposition = () => {
            const rect = inputRef.current!.getBoundingClientRect()
            setPillStyle({
                position: "fixed",
                top: rect.bottom + 4,
                left: rect.left,
                zIndex: 9999,
            })
        }

        reposition()
        window.addEventListener("scroll", reposition, true)
        window.addEventListener("resize", reposition)
        return () => {
            window.removeEventListener("scroll", reposition, true)
            window.removeEventListener("resize", reposition)
        }
    }, [showSuggestions])

    const handleUnitClick = (unit: DurationUnit) => {
        onChangeDurationType(unit.value)
        setFocused(false)
    }

    const pillPanel = showSuggestions
        ? createPortal(
              <div
                  style={pillStyle}
                  className="flex gap-1 flex-wrap"
                  // Prevent the div itself from stealing blur
                  onMouseDown={(e) => e.preventDefault()}
              >
                  {DURATION_UNITS.map((unit) => {
                      const isSelected = durationType === unit.value
                      return (
                          <button
                              key={unit.value}
                              type="button"
                              onClick={() => handleUnitClick(unit)}
                              className={cn(
                                  "px-2 py-0.5 rounded-full text-xs font-medium border transition-all",
                                  "whitespace-nowrap cursor-pointer shadow-md",
                                  isSelected
                                      ? "bg-primary text-primary-foreground border-primary"
                                      : "bg-background text-foreground border-border hover:bg-muted hover:border-primary/40"
                              )}
                          >
                              {duration} {unit.label}
                          </button>
                      )
                  })}
              </div>,
              document.body
          )
        : null

    return (
        <div className={cn("flex items-center gap-1", className)}>
            <input
                ref={inputRef}
                type="number"
                value={duration}
                onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes('-') || Number(val) < 0) return;
                    onChangeDuration(val);
                }}
                onKeyDown={(e) => {
                    if (e.key === '-' || e.key === 'e') {
                        e.preventDefault();
                    }
                }}
                onFocus={() => {
                    setFocused(true)
                    selectAllDuration()
                }}
                onMouseDown={() => {
                    shouldSelectOnMouseUpRef.current = document.activeElement !== inputRef.current
                }}
                onMouseUp={() => {
                    if (shouldSelectOnMouseUpRef.current) {
                        shouldSelectOnMouseUpRef.current = false
                        selectAllDuration()
                    }
                }}
                onBlur={() => {
                    shouldSelectOnMouseUpRef.current = false
                    // Delay so a pill click fires before blur collapses suggestions
                    setTimeout(() => setFocused(false), 150)
                }}
                placeholder="—"
                min={1}
                className={cn(
                    "w-14 h-8 text-sm bg-transparent border-0 rounded-md px-2",
                    "focus:outline-none focus:ring-1 focus:ring-ring",
                    "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                )}
            />
            {/* Show selected unit as a small label when suggestions are hidden */}
            {durationType && !showSuggestions && (
                <span className="text-xs font-medium text-muted-foreground px-1">
                    {DURATION_UNITS.find(u => u.value === durationType)?.label ?? durationType}
                </span>
            )}

            {/* Portal-rendered pills — escapes any overflow:hidden ancestor */}
            {pillPanel}
        </div>
    )
}
