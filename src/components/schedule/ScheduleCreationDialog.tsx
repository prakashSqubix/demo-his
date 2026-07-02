import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { appointmentsApi } from '@/api/modules';
import type { CreateScheduleRequest, WorkingHours } from '@/api/types';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DepartmentInfo {
  departmentId: string;
  departmentName: string;
}

interface ScheduleCreationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string;
  employeeName: string;
  departments?: DepartmentInfo[];
  onSuccess?: () => void;
}


const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const DEFAULT_WORKING_HOURS: WorkingHours = {
  start: '09:00',
  end: '15:00',
  slotDuration: 15,
  slotsBeforeBreak: 6,
  breakDuration: 10,
  maxAppointments: 23,
  overBooking: 2,
};

const timeToMinutes = (time: string): number => {
  if (!time) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return 0;
  return hours * 60 + minutes;
};

const calculateMaxAppointments = (
  hours: WorkingHours,
  lunchStart: string,
  lunchEnd: string
): number => {
  if (!hours.start || !hours.end || !hours.slotDuration || hours.slotDuration <= 0) {
    return hours.maxAppointments || 0;
  }

  const startM = timeToMinutes(hours.start);
  const endM = timeToMinutes(hours.end);
  const lunchStartM = timeToMinutes(lunchStart);
  const lunchEndM = timeToMinutes(lunchEnd);

  // Calculate total duration in minutes
  const duration = endM - startM;
  if (duration <= 0) return 0;

  // Subtract lunch overlap
  const overlapStart = Math.max(startM, lunchStartM);
  const overlapEnd = Math.min(endM, lunchEndM);
  const lunchOverlap = Math.max(0, overlapEnd - overlapStart);

  const validMinutes = duration - lunchOverlap;
  if (validMinutes <= 0) return 0;

  // Calculate slots based on break configuration
  let totalSlots = 0;
  const slotDur = hours.slotDuration;
  const breakDur = hours.breakDuration || 0;
  const slotsBeforeBreak = hours.slotsBeforeBreak || 0;

  if (slotsBeforeBreak > 0 && breakDur > 0) {
    // Cycle: [Work * slotsBeforeBreak] + [Break]
    const cycleDuration = (slotsBeforeBreak * slotDur) + breakDur;
    const fullCycles = Math.floor(validMinutes / cycleDuration);

    // Slots from full cycles
    totalSlots = fullCycles * slotsBeforeBreak;

    // Remaining time after full cycles
    const remainingTime = validMinutes % cycleDuration;

    // We can fit some slots in the remaining time
    // Note: The remaining time starts with a work period.
    const remainingSlots = Math.floor(remainingTime / slotDur);
    // But we can't exceed slotsBeforeBreak (otherwise we'd trigger another break, 
    // but we know we don't have enough time for a full cycle if we are in the remainder, 
    // actually we might have enough for slotsBeforeBreak but not the following break?
    // cycleDuration > slotsBeforeBreak * slotDur.
    // So distinct possibility: remainingTime >= slotsBeforeBreak * slotDur.
    // Example: Cycle = 6*15+10 = 100. Remainder = 95. 
    // slots = floor(95/15) = 6. 
    // So yes, max is slotsBeforeBreak.
    totalSlots += Math.min(slotsBeforeBreak, remainingSlots);
  } else {
    // No breaks configured
    totalSlots = Math.floor(validMinutes / slotDur);
  }

  // Apply overbooking multiplier
  // If overBooking is 2, user says "max 3 patients", so multiplier is 1 + 2 = 3.
  const overBooking = hours.overBooking ?? 0;
  const multiplier = 1 + overBooking;

  return Math.max(0, totalSlots * multiplier);
};

export function ScheduleCreationDialog({
  open,
  onOpenChange,
  employeeId,
  employeeName,
  departments,
  onSuccess,
}: ScheduleCreationDialogProps) {
  const safeDepartments = departments || [];
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday']);
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>([
    { ...DEFAULT_WORKING_HOURS },
  ]);
  const [lunchStart, setLunchStart] = useState('13:00');
  const [lunchEnd, setLunchEnd] = useState('14:00');
  const [expandedSlots, setExpandedSlots] = useState<number[]>([0]);

  const handleDayToggle = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addWorkingHours = () => {
    setWorkingHours([...workingHours, { ...DEFAULT_WORKING_HOURS }]);
    setExpandedSlots([...expandedSlots, workingHours.length]);
  };

  const removeWorkingHours = (index: number) => {
    setWorkingHours(workingHours.filter((_, i) => i !== index));
    setExpandedSlots(expandedSlots.filter((i) => i !== index).map((i) => i > index ? i - 1 : i));
  };

  const updateWorkingHours = <K extends keyof WorkingHours>(
    index: number,
    field: K,
    value: WorkingHours[K]
  ) => {
    const updated = [...workingHours];
    updated[index][field] = value;

    // Auto-calculate maxAppointments if relevant fields change
    if (
      field === 'start' ||
      field === 'end' ||
      field === 'slotDuration' ||
      field === 'slotsBeforeBreak' ||
      field === 'breakDuration' ||
      field === 'overBooking'
    ) {
      updated[index].maxAppointments = calculateMaxAppointments(
        updated[index],
        lunchStart,
        lunchEnd
      );
    }

    setWorkingHours(updated);
  };

  // Update working hours when lunch time changes
  useEffect(() => {
    setWorkingHours((currentHours) =>
      currentHours.map((hours) => ({
        ...hours,
        maxAppointments: calculateMaxAppointments(hours, lunchStart, lunchEnd),
      }))
    );
  }, [lunchStart, lunchEnd]);

  const toggleSlotExpansion = (index: number) => {
    setExpandedSlots((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedDepartment) {
      toast.error('Please select a department for this schedule');
      return;
    }

    if (selectedDays.length === 0) {
      toast.error('Please select at least one day of the week');
      return;
    }

    if (workingHours.length === 0) {
      toast.error('Please add at least one working hours slot');
      return;
    }

    // Validate working hours
    for (const hours of workingHours) {
      if (!hours.start || !hours.end) {
        toast.error('Please fill in all working hours');
        return;
      }
      if (hours.start >= hours.end) {
        toast.error('End time must be after start time');
        return;
      }
      if (hours.slotDuration <= 0) {
        toast.error('Slot duration must be greater than 0');
        return;
      }
    }

    // Validate lunch hours
    if (lunchStart >= lunchEnd) {
      toast.error('Lunch end time must be after lunch start time');
      return;
    }

    try {
      setIsSubmitting(true);

      // Get tenantId directly from user (it's a string)
      const tenantId = user?.selectedTenantId;

      // Get facility from user.facilities array using selectedFacilityId
      const facility = user?.facilities?.find(f => f.facilityId === user?.selectedFacilityId) || user?.facilities?.[0];

      // Validate required data
      if (!tenantId || !facility) {
        console.error('Missing tenant or facility info:', {
          tenantId,
          facility,
          selectedTenantId: user?.selectedTenantId,
          selectedFacilityId: user?.selectedFacilityId,
          userFacilities: user?.facilities
        });
        toast.error('Missing tenant or facility information. Please ensure you have selected a tenant and facility.');
        return;
      }

      // Find the selected department info
      const department = safeDepartments.find(d => d.departmentId === selectedDepartment);
      if (!department) {
        toast.error('Selected department not found');
        return;
      }

      const scheduleData: CreateScheduleRequest = {
        tenantDetails: {
          tenantId: tenantId.toString(),
          tenantName: 'Tenant', // Tenant name not available in user object
        },
        facilityDetails: {
          facilityId: facility.facilityId.toString(),
          facilityName: facility.name,
        },
        employeeDetails: {
          employeeName: employeeName,
          employeeId: employeeId,
        },
        departmentDetails: {
          departmentId: department.departmentId,
          departmentName: department.departmentName,
        },
        daysOfWeek: selectedDays,
        workingHours,
        lunchStart,
        lunchEnd,
      };

      await appointmentsApi.createSchedule(scheduleData);
      toast.success('Schedule created successfully');
      onOpenChange(false);
      onSuccess?.();

      // Reset form
      setSelectedDepartment('');
      setSelectedDays(['Monday']);
      setWorkingHours([{ ...DEFAULT_WORKING_HOURS }]);
      setLunchStart('13:00');
      setLunchEnd('14:00');
      setExpandedSlots([0]);
    } catch (error: any) {
      console.error('Failed to create schedule:', error);
      toast.error(error?.response?.data?.message || 'Failed to create schedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Doctor Schedule</DialogTitle>
          <DialogDescription>
            Set up the working schedule for this doctor. Define working hours, breaks, and
            appointment slot configurations.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Department Selection */}
          <div className="space-y-3">
            <Label htmlFor="department">Department <span className="text-destructive">*</span></Label>
            {safeDepartments.length > 0 ? (
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger id="department">
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                  {safeDepartments.map((dept) => (
                    <SelectItem key={dept.departmentId} value={dept.departmentId}>
                      {dept.departmentName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">
                No departments assigned to this doctor. Please assign departments first.
              </p>
            )}
          </div>

          {/* Days of Week */}
          <div className="space-y-3">
            <Label>Days of Week</Label>
            <div className="grid grid-cols-2 gap-3">
              {DAYS_OF_WEEK.map((day) => (
                <div key={day} className="flex items-center space-x-2">
                  <Checkbox
                    id={day}
                    checked={selectedDays.includes(day)}
                    onCheckedChange={() => handleDayToggle(day)}
                  />
                  <label
                    htmlFor={day}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {day}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Working Hours */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Working Hours</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addWorkingHours}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Slot
              </Button>
            </div>
            <div className="space-y-3">
              {workingHours.map((hours, index) => (
                <Collapsible
                  key={index}
                  open={expandedSlots.includes(index)}
                  onOpenChange={() => toggleSlotExpansion(index)}
                >
                  <div className="border rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <Input
                          type="time"
                          value={hours.start}
                          onChange={(e) => updateWorkingHours(index, 'start', e.target.value)}
                          className="w-32"
                        />
                        <span className="text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={hours.end}
                          onChange={(e) => updateWorkingHours(index, 'end', e.target.value)}
                          className="w-32"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <CollapsibleTrigger asChild>
                          <Button type="button" variant="ghost" size="sm">
                            {expandedSlots.includes(index) ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                            <span className="ml-1 text-xs">Configuration</span>
                          </Button>
                        </CollapsibleTrigger>
                        {workingHours.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeWorkingHours(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <CollapsibleContent>
                      <div className="pt-3 border-t space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor={`slotDuration-${index}`}>Slot Duration (min)</Label>
                            <Input
                              id={`slotDuration-${index}`}
                              type="number"
                              min="0"
                              max="120"
                              value={hours.slotDuration}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                updateWorkingHours(index, 'slotDuration', isNaN(val) ? 0 : val);
                              }}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`slotsBeforeBreak-${index}`}>Slots Before Break</Label>
                            <Input
                              id={`slotsBeforeBreak-${index}`}
                              type="number"
                              min="0"
                              max="20"
                              value={hours.slotsBeforeBreak}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                updateWorkingHours(index, 'slotsBeforeBreak', isNaN(val) ? 0 : val);
                              }}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor={`breakDuration-${index}`}>Break (min)</Label>
                            <Input
                              id={`breakDuration-${index}`}
                              type="number"
                              min="0"
                              max="60"
                              value={hours.breakDuration}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                updateWorkingHours(index, 'breakDuration', isNaN(val) ? 0 : val);
                              }}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`maxAppointments-${index}`}>Max Appointments</Label>
                            <Input
                              id={`maxAppointments-${index}`}
                              type="number"
                              min="0"
                              max="100"
                              value={hours.maxAppointments}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                updateWorkingHours(index, 'maxAppointments', isNaN(val) ? 0 : val);
                              }}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`overBooking-${index}`}>Over Booking</Label>
                            <Input
                              id={`overBooking-${index}`}
                              type="number"
                              min="0"
                              max="10"
                              value={hours.overBooking}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                updateWorkingHours(index, 'overBooking', isNaN(val) ? 0 : val);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ))}
            </div>
          </div>

          {/* Lunch Break */}
          <div className="space-y-3">
            <Label>Lunch Break</Label>
            <div className="flex items-center gap-2">
              <Input
                type="time"
                value={lunchStart}
                onChange={(e) => setLunchStart(e.target.value)}
                className="flex-1"
              />
              <span className="text-muted-foreground">to</span>
              <Input
                type="time"
                value={lunchEnd}
                onChange={(e) => setLunchEnd(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
