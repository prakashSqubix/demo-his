import * as React from "react"
import { format, setMonth, setYear, getYear, getMonth } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"

interface SmartDatePickerProps {
    date?: Date
    onSelect: (date: Date | undefined) => void
    disabled?: boolean
    label?: string
    fromYear?: number
    toYear?: number
    disabledDays?: any // Using any to match react-day-picker Matcher type which might be complex to import
    className?: string
}

export function SmartDatePicker({
    date,
    onSelect,
    disabled = false,
    label = "Pick a date",
    fromYear = 1900,
    toYear = new Date().getFullYear(),
    disabledDays,
    className
}: SmartDatePickerProps) {
    const [open, setOpen] = React.useState(false)
    const [view, setView] = React.useState<"year" | "month" | "day">("year")
    const [focusedDate, setFocusedDate] = React.useState<Date>(date || new Date())

    // Reset view to 'year' when popover opens
    React.useEffect(() => {
        if (open) {
            setView("year")
            setFocusedDate(date || new Date())
        }
    }, [open, date])

    const years = React.useMemo(() => {
        const y = []
        for (let i = fromYear; i <= toYear; i++) {
            y.push(i)
        }
        // Reverse to show latest years first (better for DOB usually? or logic depends on user preference, but scroll to helpful)
        return y.reverse()
    }, [fromYear, toYear])

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]

    const handleYearSelect = (year: number) => {
        const newDate = setYear(focusedDate, year)
        setFocusedDate(newDate)
        setView("month")
    }

    const handleMonthSelect = (monthIndex: number) => {
        const newDate = setMonth(focusedDate, monthIndex)
        setFocusedDate(newDate)
        setView("day")
    }

    const handleDaySelect = (selectedDate: Date | undefined) => {
        if (selectedDate) {
            onSelect(selectedDate)
            setOpen(false)
        }
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    className={cn(
                        "w-full justify-start text-left font-normal",
                        !date && "text-muted-foreground",
                        className
                    )}
                    disabled={disabled}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>{label}</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between">
                    {view === "day" && (
                        <Button variant="ghost" size="sm" onClick={() => setView("month")}>
                            {format(focusedDate, "MMMM yyyy")}
                        </Button>
                    )}
                    {view === "month" && (
                        <Button variant="ghost" size="sm" onClick={() => setView("year")}>
                            {format(focusedDate, "yyyy")}
                        </Button>
                    )}
                    {view === "year" && (
                        <span className="text-sm font-medium px-2">Select Year</span>
                    )}
                </div>

                {view === "year" && (
                    <ScrollArea className="h-80 w-[280px]">
                        <div className="grid grid-cols-4 gap-2 p-3">
                            {years.map((year) => (
                                <Button
                                    key={year}
                                    variant={getYear(focusedDate) === year ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => handleYearSelect(year)}
                                    className="text-xs"
                                >
                                    {year}
                                </Button>
                            ))}
                        </div>
                    </ScrollArea>
                )}

                {view === "month" && (
                    <div className="grid grid-cols-3 gap-2 p-3 w-[280px]">
                        {months.map((month, index) => (
                            <Button
                                key={month}
                                variant={getMonth(focusedDate) === index ? "default" : "outline"}
                                size="sm"
                                onClick={() => handleMonthSelect(index)}
                                className="text-xs"
                            >
                                {month}
                            </Button>
                        ))}
                    </div>
                )}

                {view === "day" && (
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={handleDaySelect}
                        month={focusedDate}
                        onMonthChange={setFocusedDate}
                        disabled={disabledDays}
                    />
                )}
            </PopoverContent>
        </Popover>
    )
}
