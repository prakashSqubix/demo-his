import * as React from "react"
import { Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { emrApi, ServiceItem } from "@/api/modules/emr"

interface ServiceSearchProps {
    value?: string
    onSelect: (item: ServiceItem) => void
    disabled?: boolean
    className?: string
    isPharmacy?: boolean
}

export function ServiceSearch({ value, onSelect, disabled, className, isPharmacy = false }: ServiceSearchProps) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState("")
    const [results, setResults] = React.useState<ServiceItem[]>([])
    const [loading, setLoading] = React.useState(false)

    // Debounce logic
    React.useEffect(() => {
        const timer = setTimeout(() => {
            if (query.length >= 2) {
                setLoading(true)
                // param isPharmacy determines service type
                emrApi.searchServices(query, isPharmacy)
                    .then(res => {
                        if (res.data?.data?.data) {
                            setResults(res.data.data.data)
                        } else {
                            setResults([])
                        }
                    })
                    .catch(err => {
                        console.error(err)
                        setResults([])
                    })
                    .finally(() => setLoading(false))
            } else {
                setResults([])
            }
        }, 500)

        return () => clearTimeout(timer)
    }, [query])

    // Reset query when closed
    React.useEffect(() => {
        if (!open) {
            setQuery("")
        }
    }, [open])

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn("justify-between w-full font-normal px-2 h-8 border-0 shadow-none focus-visible:ring-1 bg-transparent text-left", className)}
                    disabled={disabled}
                >
                    <span className="truncate">
                        {value || <span className="text-muted-foreground/50">Search service...</span>}
                    </span>
                    {loading ? <Loader2 className="ml-2 h-3 w-3 animate-spin opacity-50 flex-shrink-0" /> : null}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder="Search service..."
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList>
                        {loading && <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>}
                        {!loading && results.length === 0 && query.length >= 2 && (
                            <CommandEmpty>No services found.</CommandEmpty>
                        )}
                        {!loading && results.length === 0 && query.length < 2 && (
                            <div className="p-4 text-center text-sm text-muted-foreground">Type at least 2 characters to search</div>
                        )}
                        <CommandGroup>
                            {results.map((item) => (
                                <CommandItem
                                    key={item.serviceCode}
                                    value={item.serviceName}
                                    onSelect={() => {
                                        onSelect(item)
                                        setOpen(false)
                                    }}
                                >
                                    <div className="flex flex-col w-full">
                                        <span className="font-medium">{item.serviceName}</span>
                                        <div className="flex gap-2 text-xs text-muted-foreground">
                                            <span>{item.serviceType}</span>
                                            <span>•</span>
                                            <span>{item.serviceSubType}</span>
                                            <span>•</span>
                                            <span>{item.departmentName}</span>
                                        </div>
                                    </div>
                                    {value === item.serviceName && (
                                        <Check className="ml-auto h-4 w-4 opacity-100" />
                                    )}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
