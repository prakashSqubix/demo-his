import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

interface SlotDetails {
    startTime: string;
    endTime: string;
    count: number;
    capacity: number;
    status: string;
    departmentDetails?: {
        departmentId: string;
        departmentName: string;
    };
}

interface SlotSelectionProps {
    availableSlots: SlotDetails[];
    selectedSlot: SlotDetails | null;
    onSelectSlot: (slot: SlotDetails) => void;
    isLoading?: boolean;
    selectedDate: Date | string | null;
    doctorDepartments?: { departmentId: string; departmentName: string }[];
    selectedDepartment?: string;
}

export const SlotSelection = ({
    availableSlots,
    selectedSlot,
    onSelectSlot,
    isLoading = false,
    selectedDate,
    doctorDepartments = [],
    selectedDepartment,
}: SlotSelectionProps) => {
    const { t } = useTranslation();
    const [slotFilter, setSlotFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');

    // Logic to determine if a filter should be hidden
    const hasMorning = availableSlots.some(s => { const h = parseInt(s.startTime.split(':')[0]); return h < 12; });
    const hasAfternoon = availableSlots.some(s => { const h = parseInt(s.startTime.split(':')[0]); return h >= 12 && h < 17; });
    const hasEvening = availableSlots.some(s => { const h = parseInt(s.startTime.split(':')[0]); return h >= 17; });

    // Auto-switch filter if current is empty
    useEffect(() => {
        if (slotFilter === 'morning' && !hasMorning) setSlotFilter('all');
        if (slotFilter === 'afternoon' && !hasAfternoon) setSlotFilter('all');
        if (slotFilter === 'evening' && !hasEvening) setSlotFilter('all');
    }, [availableSlots, hasMorning, hasAfternoon, hasEvening, slotFilter]);

    const getSlotState = (slot: SlotDetails) => {
        if (!selectedDate) return { isExpired: false, isBooked: false, isBlocked: false };

        const dateObj = typeof selectedDate === 'string' ? new Date(selectedDate) : selectedDate;
        const today = new Date();
        const isToday = dateObj.toDateString() === today.toDateString();

        let isExpired = false;
        if (isToday) {
            const currentHours = today.getHours();
            const currentMinutes = today.getMinutes();
            const [slotHours, slotMinutes] = slot.startTime.split(':').map(Number);

            if (slotHours < currentHours) isExpired = true;
            else if (slotHours === currentHours && slotMinutes < currentMinutes) isExpired = true;
        } else if (dateObj < new Date(today.setHours(0, 0, 0, 0))) {
            isExpired = true;
        }

        const isBlocked = slot.status === 'blocked';
        const isBooked = (slot.status && slot.status !== 'available' && slot.status !== 'blocked')
            || slot.status === 'booked'
            || (typeof slot.count === 'number' && typeof slot.capacity === 'number' && slot.count >= slot.capacity);

        return { isExpired, isBooked, isBlocked };
    };

    const timeFilteredSlots = availableSlots.filter(slot => {
        const hour = parseInt(slot.startTime.split(':')[0]);
        if (slotFilter === 'morning') return hour < 12;
        if (slotFilter === 'afternoon') return hour >= 12 && hour < 17;
        if (slotFilter === 'evening') return hour >= 17;
        return true;
    });

    const renderSlotButton = (slot: any, key: string) => {
        const { isExpired, isBooked, isBlocked } = getSlotState(slot);

        const count = slot.count || 0;
        const capacity = slot.capacity || 1;
        const isFullyBooked = count >= capacity;
        const isPartiallyBooked = count > 0 && count < capacity;

        const isSelected = selectedSlot === slot;
        const isDisabled = isExpired || isBlocked;

        let buttonClass = "h-14 text-xs font-medium transition-all duration-200 relative ";
        let variant: "default" | "outline" | "secondary" | "destructive" | "ghost" | "link" | null | undefined = "outline";

        if (isSelected) {
            variant = "default";
            buttonClass += "ring-2 ring-primary ring-offset-1 ";
        } else if (isFullyBooked) {
            buttonClass += "bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 ";
        } else if (isPartiallyBooked) {
            buttonClass += "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 hover:text-yellow-800 ";
        } else if (isDisabled) {
            buttonClass += "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed hover:bg-gray-100 ";
        }

        return (
            <Button
                key={key}
                type="button"
                variant={variant}
                className={cn(buttonClass, "flex flex-col h-14 gap-0.5")}
                onClick={() => !isDisabled && onSelectSlot(slot)}
                disabled={isDisabled}
            >
                <span>{slot.startTime}</span>
                <span className="text-[10px] opacity-80 font-normal">
                    {count} / {capacity}
                </span>
                {isBooked && !isDisabled && !isSelected && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />}
            </Button>
        );
    };

    return (
        <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <Label className="text-base">{t('appointment.selectTimeSlot')}</Label>
                <div className="flex flex-wrap gap-4 text-xs">
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full border border-primary/20 bg-background"></div> <span>{t('appointment.available')}</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-yellow-100 border border-yellow-200"></div> <span>{t('appointment.partiallyBooked')}</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-100 border border-red-200"></div> <span>{t('appointment.booked')}</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-gray-100 border border-gray-200"></div> <span>{t('appointment.expiredBlocked')}</span></div>
                </div>
            </div>

            {isLoading ? (
                <div className="h-24 flex items-center justify-center border rounded-lg bg-muted/10">
                    <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t('appointment.loadingSlots')}</div>
                </div>
            ) : availableSlots.length === 0 ? (
                <div className="h-24 flex items-center justify-center border rounded-lg bg-muted/10 text-muted-foreground">
                    {t('appointment.noSlotsDate')}
                </div>
            ) : (
                <>
                    <div className="flex gap-2 pb-2 overflow-x-auto">
                        <Badge
                            variant={slotFilter === 'all' ? 'default' : 'outline'}
                            className="cursor-pointer hover:bg-secondary/80"
                            onClick={() => setSlotFilter('all')}
                        >
                            {t('appointment.all')}
                        </Badge>
                        {hasMorning && (
                            <Badge
                                variant={slotFilter === 'morning' ? 'default' : 'outline'}
                                className="cursor-pointer hover:bg-secondary/80"
                                onClick={() => setSlotFilter('morning')}
                            >
                                {t('appointment.morning')}
                            </Badge>
                        )}
                        {hasAfternoon && (
                            <Badge
                                variant={slotFilter === 'afternoon' ? 'default' : 'outline'}
                                className="cursor-pointer hover:bg-secondary/80"
                                onClick={() => setSlotFilter('afternoon')}
                            >
                                {t('appointment.afternoon')}
                            </Badge>
                        )}
                        {hasEvening && (
                            <Badge
                                variant={slotFilter === 'evening' ? 'default' : 'outline'}
                                className="cursor-pointer hover:bg-secondary/80"
                                onClick={() => setSlotFilter('evening')}
                            >
                                {t('appointment.evening')}
                            </Badge>
                        )}
                    </div>

                    <div className="space-y-4">
                        {/* Grouping logic */}
                        {(() => {
                            const shouldGroupByDepartment = doctorDepartments.length > 1 && !selectedDepartment;

                            if (shouldGroupByDepartment && timeFilteredSlots.length > 0) {
                                const slotsByDepartment: { [key: string]: { departmentName: string; slots: any[] } } = {};

                                timeFilteredSlots.forEach(slot => {
                                    const deptId = slot.departmentDetails?.departmentId || 'unknown';
                                    const deptName = slot.departmentDetails?.departmentName || 'General';

                                    if (!slotsByDepartment[deptId]) {
                                        slotsByDepartment[deptId] = { departmentName: deptName, slots: [] };
                                    }
                                    slotsByDepartment[deptId].slots.push(slot);
                                });

                                return Object.entries(slotsByDepartment).map(([deptId, { departmentName, slots: deptSlots }]) => (
                                    <div key={deptId} className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <div className="h-px flex-1 bg-border" />
                                            <span className="text-sm font-medium text-muted-foreground px-2 py-1 bg-muted rounded-md shrink-0">
                                                {departmentName}
                                            </span>
                                            <div className="h-px flex-1 bg-border" />
                                        </div>
                                        <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                                            {deptSlots.map((slot, index) => renderSlotButton(slot, `${deptId}-${slot.startTime}-${index}`))}
                                        </div>
                                    </div>
                                ));
                            } else {
                                return (
                                    <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                                        {timeFilteredSlots.length > 0 ? (
                                            timeFilteredSlots.map((slot, index) => renderSlotButton(slot, `slot-${index}`))
                                        ) : (
                                            <div className="col-span-full py-8 text-center text-muted-foreground text-sm">
                                                {t('appointment.noSlotsFilter', { filter: slotFilter })}
                                            </div>
                                        )}
                                    </div>
                                );
                            }
                        })()}
                    </div>
                </>
            )}
        </div>
    );
};
