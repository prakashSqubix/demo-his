import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Plus, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { appointmentsApi } from '@/api/modules';
import type { Schedule } from '@/api/types';

interface SchedulesListProps {
  employeeId: string;
  onCreateSchedule: () => void;
  refreshKey?: number;
}

export function SchedulesList({ employeeId, onCreateSchedule, refreshKey }: SchedulesListProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    page: 1,
    limit: 10,
  });

  const refreshKeyRef = useRef<number | undefined>();

  useEffect(() => {
    loadSchedules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, pagination.page, refreshKey]);

  useEffect(() => {
    if (refreshKey === undefined) return;
    if (refreshKeyRef.current === refreshKey) return;
    refreshKeyRef.current = refreshKey;
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [refreshKey]);

  const loadSchedules = async () => {
    try {
      setIsLoading(true);

      // Get tenantId directly from user (it's a string)
      const tenantId = user?.selectedTenantId;

      // Get facility from user.facilities array using selectedFacilityId
      const facility = user?.facilities?.find(f => f.facilityId === user?.selectedFacilityId) || user?.facilities?.[0];

      if (!tenantId || !facility) {
        console.error('Missing tenant or facility info:', {
          tenantId,
          facility,
          selectedTenantId: user?.selectedTenantId,
          selectedFacilityId: user?.selectedFacilityId,
          userFacilities: user?.facilities
        });
        toast.error('Missing tenant or facility information');
        return;
      }

      const response = await appointmentsApi.getAllSchedules({
        tenantId: tenantId.toString(),
        facilityId: facility.facilityId.toString(),
        employeeId: employeeId,
        page: pagination.page,
        limit: pagination.limit,
      });

      setSchedules(response.data.data);
      setPagination({
        total: response.data.total,
        totalPages: response.data.totalPages,
        page: response.data.page,
        limit: response.data.limit,
      });
    } catch (error: any) {
      console.error('Failed to load schedules:', error);
      toast.error(error?.response?.data?.message || 'Failed to load schedules');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewSchedule = (scheduleId: string) => {
    navigate(`/schedules/${scheduleId}`);
  };

  const formatWorkingHours = (hours: { start: string; end: string }[]) => {
    return hours.map((h) => `${h.start} - ${h.end}`).join(', ');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Schedules</CardTitle>
          <Button onClick={onCreateSchedule}>
            <Plus className="mr-2 h-4 w-4" />
            Create Schedule
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {schedules.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">No schedules found</p>
            <Button onClick={onCreateSchedule} variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Create First Schedule
            </Button>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Days of Week</TableHead>
                  <TableHead>Working Hours</TableHead>
                  <TableHead>Slot Info</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((schedule) => (
                  <TableRow
                    key={schedule._id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleViewSchedule(schedule._id)}
                  >
                    <TableCell>
                      {schedule.departmentDetails?.departmentName ? (
                        <Badge variant="secondary">{schedule.departmentDetails.departmentName}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {schedule.daysOfWeek.map((day) => (
                          <Badge key={day} variant="outline" className="text-xs">
                            {day.substring(0, 3)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatWorkingHours(schedule.workingHours)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {schedule.workingHours.length > 0 && (
                          <span className="text-muted-foreground">
                            {schedule.workingHours[0].slotDuration} min slots
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-muted-foreground">
              Showing {schedules.length} of {pagination.total} schedules
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                disabled={pagination.page === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                disabled={pagination.page === pagination.totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
