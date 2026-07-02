import * as React from "react"
import { Check, Clock, Loader2, Plus, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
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
import { emrApi, ServiceItem } from "@/api/modules/emr"
import {
    getGenerallyRecommendedMeds,
    RecommendedMedication,
} from "@/lib/db"

interface MedicineSearchProps {
    value?: string
    onSelect: (item: ServiceItem) => void
    disabled?: boolean
    className?: string
    /** When true the popover will open automatically and focus the search input */
    autoFocus?: boolean
}

export function MedicineSearch({
    value,
    onSelect,
    disabled,
    className,
    autoFocus = false,
}: MedicineSearchProps) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState("")
    const [results, setResults] = React.useState<ServiceItem[]>([])
    const [loading, setLoading] = React.useState(false)
    const [allRecommended, setAllRecommended] = React.useState<RecommendedMedication[]>([])
    const inputRef = React.useRef<HTMLInputElement>(null)

    // Auto-open when this row is freshly added
    React.useEffect(() => {
        if (autoFocus && !disabled) {
            setOpen(true)
        }
    }, [autoFocus, disabled])

    // Focus the command input whenever the popover opens
    React.useEffect(() => {
        if (open) {
            const t = setTimeout(() => inputRef.current?.focus(), 50)
            return () => clearTimeout(t)
        }
    }, [open])

    // Load previously prescribed meds from IndexedDB on open
    React.useEffect(() => {
        if (open) {
            getGenerallyRecommendedMeds()
                .then(setAllRecommended)
                .catch(() => setAllRecommended([]))
        }
    }, [open])

    // Debounced API search — fires at >= 2 chars
    React.useEffect(() => {
        const timer = setTimeout(() => {
            if (query.length >= 2) {
                setLoading(true)
                emrApi.searchServices(query)
                    .then(res => {
                        setResults(res.data?.data?.data ?? [])
                    })
                    .catch(() => setResults([]))
                    .finally(() => setLoading(false))
            } else {
                setResults([])
                setLoading(false)
            }
        }, 500)
        return () => clearTimeout(timer)
    }, [query])

    // Reset when closed
    React.useEffect(() => {
        if (!open) setQuery("")
    }, [open])

    // ── Derived data ──────────────────────────────────────────────────────────

    const q = query.toLowerCase().trim()

    /**
     * "Previously Prescribed" — always derived from IndexedDB.
     * Filters by query so it acts as an instant placeholder before the API responds.
     */
    const filteredRecommended = q
        ? allRecommended.filter(m => m.name.toLowerCase().includes(q))
        : allRecommended

    /**
     * "Other Medications" — API results, excluding any name already shown
     * in the Previously Prescribed section so there's no duplication.
     */
    const recommendedNames = new Set(filteredRecommended.map(m => m.name.toLowerCase()))
    const otherResults = results.filter(r => !recommendedNames.has(r.serviceName.toLowerCase()))

    // Show "create custom" only when API returned nothing AND query >= 2
    const showCreate = !loading && query.length >= 2 && otherResults.length === 0 && filteredRecommended.length === 0

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleSelectRecommended = (med: RecommendedMedication) => {
        // Restore the full ServiceItem saved at prescription time
        if (med.serviceItem) {
            onSelect(med.serviceItem)
        } else {
            // Fallback for older records that didn't store serviceItem
            onSelect(buildFallbackItem(med.name))
        }
        setOpen(false)
    }

    const handleSelectApiResult = (item: ServiceItem) => {
        onSelect(item)
        setOpen(false)
    }

    const handleCreateCustom = () => {
        onSelect(buildFallbackItem(query))
        setOpen(false)
    }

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
                    <span className="truncate">
                        {value || <span className="text-muted-foreground/50">Search medicine...</span>}
                    </span>
                    {loading
                        ? <Loader2 className="ml-2 h-3 w-3 animate-spin opacity-50 flex-shrink-0" />
                        : null
                    }
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[420px] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandInput
                        ref={inputRef}
                        placeholder="Search medicine..."
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList className="max-h-[320px]">

                        {/* ── Previously Prescribed ── always shown, filters while typing */}
                        {filteredRecommended.length > 0 && (
                            <>
                                <CommandGroup
                                    heading={
                                        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                                            <Clock className="h-3 w-3" />
                                            Previously Prescribed
                                        </span>
                                    }
                                >
                                    {filteredRecommended.slice(0, 8).map((med) => {
                                        const si = med.serviceItem
                                        const doseLabel = si && si.strengthValue > 0
                                            ? `${si.strengthValue} ${si.strengthUnit}${si.doseForm ? ` · ${si.doseForm}` : ''}`
                                            : null
                                        return (
                                            <CommandItem
                                                key={med.name}
                                                value={med.name}
                                                onSelect={() => handleSelectRecommended(med)}
                                            >
                                                <div className="flex flex-col w-full min-w-0">
                                                    <span className="font-medium truncate">{med.name}</span>
                                                    {doseLabel && (
                                                        <span className="text-xs text-muted-foreground">{doseLabel}</span>
                                                    )}
                                                </div>
                                                <span className="ml-2 text-xs text-muted-foreground flex-shrink-0">{med.count}×</span>
                                                {value === med.name && (
                                                    <Check className="ml-1 h-3.5 w-3.5 flex-shrink-0 text-primary" />
                                                )}
                                            </CommandItem>
                                        )
                                    })}
                                </CommandGroup>

                                {/* Only show separator when API results will follow */}
                                {(loading || otherResults.length > 0) && <CommandSeparator />}
                            </>
                        )}

                        {/* ── Loading spinner while API is in-flight ── */}
                        {loading && (
                            <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Searching medications…
                            </div>
                        )}

                        {/* ── Other Medications (API results) ── */}
                        {!loading && otherResults.length > 0 && (
                            <CommandGroup
                                heading={
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                                        <Search className="h-3 w-3" />
                                        Other Medications
                                    </span>
                                }
                            >
                                {otherResults.map((item) => (
                                    <CommandItem
                                        key={item.serviceCode}
                                        value={item.serviceName}
                                        onSelect={() => handleSelectApiResult(item)}
                                    >
                                        <div className="flex flex-col w-full min-w-0">
                                            <span className="font-medium truncate">{item.serviceName}</span>
                                            <div className="flex gap-2 text-xs text-muted-foreground">
                                                {item.strengthValue > 0 && (
                                                    <span>{item.strengthValue} {item.strengthUnit}</span>
                                                )}
                                                {item.doseForm && <><span>·</span><span>{item.doseForm}</span></>}
                                                {item.route?.[0] && <><span>·</span><span>{item.route[0]}</span></>}
                                            </div>
                                        </div>
                                        {value === item.serviceName && (
                                            <Check className="ml-auto h-4 w-4 opacity-100 flex-shrink-0" />
                                        )}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        )}

                        {/* ── Empty state: no query, no recommended ── */}
                        {!q && allRecommended.length === 0 && (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                                Type at least 2 characters to search
                            </div>
                        )}

                        {/* ── "Create custom" when nothing matches and query is long enough ── */}
                        {showCreate && (
                            <CommandGroup>
                                <CommandItem value={`__create__${query}`} onSelect={handleCreateCustom}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add "{query}" as custom medicine
                                </CommandItem>
                            </CommandGroup>
                        )}

                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildFallbackItem(name: string): ServiceItem {
    return {
        serviceCode: `custom-${Date.now()}`,
        serviceName: name,
        serviceType: "Pharmacy",
        serviceSubType: "Custom",
        description: "",
        departmentName: "Pharmacy",
        careSetting: "Outpatient",
        chargeType: "Self-Pay",
        uom: "Unit",
        basePrice: 0,
        currency: "INR",
        taxCategory: "Standard",
        codeSystem: "Local",
        requiredAppointment: false,
        doseForm: "Tablet",
        strengthValue: 0,
        strengthUnit: "mg",
        packSize: 1,
        route: ["Oral"],
        payerAdmissibilityClass: "Admissible",
    }
}
