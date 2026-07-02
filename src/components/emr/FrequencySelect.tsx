import * as React from "react"
import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

// ─── Frequency Options ──────────────────────────────────────────────────────
//
// Convention used in this codebase: Morning-Afternoon-Night (M-A-N)
// e.g. 1-1-1 = once each M / A / N
//
// References:
//  • Standard medical abbreviations: OD, BD/BID, TDS/TID, QID, QHS, HS, etc.
//  • Indian pharmacy notation: 1-0-1, 1-1-1, SOS, etc.
//  • International: PRN, STAT, AC, PC, QxH patterns

export interface FrequencyOption {
    value: string      // stored value
    label: string      // short display label (shown in trigger)
    description: string // helper text shown in dropdown
}

export const FREQUENCY_OPTIONS: { group: string; options: FrequencyOption[] }[] = [
    {
        group: "Common (M-A-N notation)",
        options: [
            { value: "1-1-1",   label: "1-1-1",   description: "Thrice daily — Morning, Afternoon & Night" },
            { value: "1-0-1",   label: "1-0-1",   description: "Twice daily — Morning & Night" },
            { value: "1-0-0",   label: "1-0-0",   description: "Once daily — Morning only" },
            { value: "0-1-0",   label: "0-1-0",   description: "Once daily — Afternoon only" },
            { value: "0-0-1",   label: "0-0-1",   description: "Once daily — Night only" },
            { value: "0-1-1",   label: "0-1-1",   description: "Twice daily — Afternoon & Night" },
            { value: "1-1-0",   label: "1-1-0",   description: "Twice daily — Morning & Afternoon" },
            { value: "1-1-1-1", label: "1-1-1-1", description: "Four times daily — every 6 hours" },
        ],
    },
    {
        group: "Standard Abbreviations",
        options: [
            { value: "OD",           label: "OD",           description: "Once daily (Omni Die)" },
            { value: "BD",           label: "BD",           description: "Twice daily (Bis Die)" },
            { value: "TDS",          label: "TDS",          description: "Three times daily (Ter Die Sumendus)" },
            { value: "QID",          label: "QID",          description: "Four times daily (Quater In Die)" },
            { value: "QHS",          label: "QHS",          description: "Every night at bedtime" },
            { value: "HS",           label: "HS",           description: "At bedtime (Hora Somni)" },
            { value: "SOS",          label: "SOS",          description: "If needed / Emergency use (Si Opus Sit)" },
            { value: "PRN",          label: "PRN",          description: "As required (Pro Re Nata)" },
            { value: "STAT",         label: "STAT",         description: "Immediately — single urgent dose" },
            { value: "Single dose",  label: "Single dose",  description: "One-time dose — planned (vaccines, injections)" },
            { value: "Once",         label: "Once",         description: "One time only — can be taken at any time" },
            { value: "AC",           label: "AC",           description: "Before meals (Ante Cibum)" },
            { value: "PC",           label: "PC",           description: "After meals (Post Cibum)" },
        ],
    },
    {
        group: "Every-N-Hours",
        options: [
            { value: "Q4H",  label: "Q4H",  description: "Every 4 hours" },
            { value: "Q6H",  label: "Q6H",  description: "Every 6 hours" },
            { value: "Q8H",  label: "Q8H",  description: "Every 8 hours" },
            { value: "Q12H", label: "Q12H", description: "Every 12 hours" },
        ],
    },
    {
        group: "Less Frequent",
        options: [
            { value: "Alternate days", label: "Alt. days", description: "Every other day" },
            { value: "Weekly",         label: "Weekly",    description: "Once a week" },
            { value: "Fortnightly",    label: "Fortnightly", description: "Once every two weeks" },
            { value: "Monthly",        label: "Monthly",   description: "Once a month" },
        ],
    },
]

// Flat list used for filtering
const ALL_OPTIONS: FrequencyOption[] = FREQUENCY_OPTIONS.flatMap(g => g.options)

// ─── Component ──────────────────────────────────────────────────────────────

interface FrequencySelectProps {
    value?: string
    onChange: (value: string) => void
    disabled?: boolean
    className?: string
    /** When true the popover will open automatically and focus the search input */
    autoFocus?: boolean
    onAutoFocusDone?: () => void
    placeholder?: string
}

export function FrequencySelect({
    value,
    onChange,
    disabled,
    className,
    autoFocus = false,
    onAutoFocusDone,
    placeholder = "Frequency...",
}: FrequencySelectProps) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState("")
    const inputRef = React.useRef<HTMLInputElement>(null)

    // Auto-open when autoFocus prop changes to true
    React.useEffect(() => {
        if (autoFocus && !disabled) {
            setOpen(true)
            onAutoFocusDone?.()
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoFocus, disabled])

    // Focus the command input when the popover opens
    React.useEffect(() => {
        if (open) {
            const t = setTimeout(() => inputRef.current?.focus(), 50)
            return () => clearTimeout(t)
        }
    }, [open])

    // Reset search when closed
    React.useEffect(() => {
        if (!open) setQuery("")
    }, [open])

    // Filter options by query
    const q = query.toLowerCase().trim()
    const filtered = q
        ? ALL_OPTIONS.filter(
              o =>
                  o.value.toLowerCase().includes(q) ||
                  o.label.toLowerCase().includes(q) ||
                  o.description.toLowerCase().includes(q)
          )
        : ALL_OPTIONS

    const isCustom = query && !ALL_OPTIONS.find(o => o.value.toLowerCase() === query.toLowerCase())

    const handleSelect = (freq: string) => {
        onChange(freq)
        setOpen(false)
    }

    // Displayed label in the trigger button
    const displayLabel = value
        ? ALL_OPTIONS.find(o => o.value === value)?.label ?? value
        : null

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "justify-between w-full font-normal px-2 h-8 border-0 shadow-none focus-visible:ring-1 bg-transparent text-left",
                        className
                    )}
                    disabled={disabled}
                >
                    <span className={cn("truncate", !displayLabel && "text-muted-foreground/50")}>
                        {displayLabel ?? placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 h-3 w-3 opacity-40 flex-shrink-0" />
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[340px] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandInput
                        ref={inputRef}
                        placeholder="Search or type frequency..."
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList className="max-h-[300px]">
                        {/* Filtered flat list when searching */}
                        {q ? (
                            <>
                                {filtered.length === 0 && !isCustom && (
                                    <CommandEmpty>No match found.</CommandEmpty>
                                )}
                                {filtered.length > 0 && (
                                    <CommandGroup>
                                        {filtered.map(opt => (
                                            <FrequencyItem
                                                key={opt.value}
                                                option={opt}
                                                selected={value === opt.value}
                                                onSelect={handleSelect}
                                            />
                                        ))}
                                    </CommandGroup>
                                )}
                                {isCustom && (
                                    <>
                                        {filtered.length > 0 && <CommandSeparator />}
                                        <CommandGroup>
                                            <CommandItem
                                                value={`__custom__${query}`}
                                                onSelect={() => handleSelect(query)}
                                            >
                                                <Plus className="mr-2 h-4 w-4 text-muted-foreground" />
                                                Use "{query}"
                                            </CommandItem>
                                        </CommandGroup>
                                    </>
                                )}
                            </>
                        ) : (
                            /* Grouped list when not searching */
                            FREQUENCY_OPTIONS.map((group, gi) => (
                                <React.Fragment key={group.group}>
                                    {gi > 0 && <CommandSeparator />}
                                    <CommandGroup heading={group.group}>
                                        {group.options.map(opt => (
                                            <FrequencyItem
                                                key={opt.value}
                                                option={opt}
                                                selected={value === opt.value}
                                                onSelect={handleSelect}
                                            />
                                        ))}
                                    </CommandGroup>
                                </React.Fragment>
                            ))
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

// ─── Sub-component ──────────────────────────────────────────────────────────

function FrequencyItem({
    option,
    selected,
    onSelect,
}: {
    option: FrequencyOption
    selected: boolean
    onSelect: (v: string) => void
}) {
    return (
        <CommandItem
            value={option.value}
            onSelect={() => onSelect(option.value)}
            className="gap-2"
        >
            <span className="font-mono font-semibold text-xs w-16 flex-shrink-0">{option.label}</span>
            <span className="text-xs text-muted-foreground flex-1 truncate">{option.description}</span>
            {selected && <Check className="h-3.5 w-3.5 flex-shrink-0 text-primary" />}
        </CommandItem>
    )
}
