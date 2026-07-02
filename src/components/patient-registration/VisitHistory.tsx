import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar, Clock, User, Building2, Loader2 } from 'lucide-react';
import { patientApi } from '@/api/modules/patient';
import type { VisitHistoryEntry } from '@/api/types';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface VisitHistoryProps {
  registrationId: string;
  currentVisitId?: string; // Optional: to exclude current visit from history
}

export function VisitHistory({ registrationId, currentVisitId }: VisitHistoryProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Use TanStack Query for caching with 30 minutes stale time
  const { data: visitHistory = [], isLoading, isError } = useQuery<VisitHistoryEntry[]>({
    queryKey: ['visitHistory', registrationId, currentVisitId],
    queryFn: async () => {
      try {
        const response = await patientApi.getVisitHistory({
          registrationId,
          page: 1,
          limit: 50,
          ...(currentVisitId && { visitId: currentVisitId })
        });

        // Handle different response structures
        if (response?.data?.data && Array.isArray(response.data.data)) {
          return response.data.data as VisitHistoryEntry[];
        } else if (response?.data?.visits) {
          return response.data.visits as VisitHistoryEntry[];
        } else if (Array.isArray(response?.data)) {
          return response.data as VisitHistoryEntry[];
        } else if (Array.isArray(response)) {
          return response as VisitHistoryEntry[];
        }
        return [];
      } catch (error: any) {
        // Only show error toast if it's not a 403 (permission) error
        if (error?.response?.status !== 403) {
          toast({
            title: "Error",
            description: "Failed to load visit history",
            variant: "destructive",
          });
        }
        throw error;
      }
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
    retry: 1,
    enabled: !!registrationId,
  });

  const formatDateTime = (dateStr: string, timeStr: string) => {
    try {
      const date = new Date(dateStr);
      const time = new Date(timeStr);

      return {
        date: format(date, 'MMM dd, yyyy'),
        time: format(time, 'hh:mm a'),
        combined: `${format(date, 'MMM dd, yyyy')} at ${format(time, 'hh:mm a')}`
      };
    } catch (error) {
      return {
        date: dateStr,
        time: timeStr,
        combined: `${dateStr} at ${timeStr}`
      };
    }
  };

  if (isLoading) {
    return (
      <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" disabled>
        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
        Fetching visits...
      </Button>
    );
  }

  if (isError) {
    return (
      <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" disabled>
        Unable to load visits
      </Button>
    );
  }

  if (!visitHistory || visitHistory.length === 0) {
    return (
      <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" disabled>
        First Visit
      </Button>
    );
  }

  const latestVisit = visitHistory[0];
  const { combined: latestDateTime } = formatDateTime(latestVisit.visitDate, latestVisit.checkInTime);

  return (
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground">
          Last visit: {latestDateTime}
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Visit History
          </DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[60vh] space-y-3 pr-2">
          {visitHistory.map((visit) => {
            const { date, time } = formatDateTime(visit.visitDate, visit.checkInTime);

            return (
              <div
                key={visit._id}
                className="p-4 border rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1 font-medium">
                        <Calendar className="h-3 w-3" />
                        {date}
                      </span>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {time}
                      </span>
                    </div>

                    {visit.employeeDetails && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>{visit.employeeDetails.employeeName}</span>
                        {visit.employeeDetails.employeeId && (
                          <span>({visit.employeeDetails.employeeId})</span>
                        )}
                      </div>
                    )}

                    {visit.facilityDetails && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Building2 className="h-3 w-3" />
                        <span>{visit.facilityDetails.facilityName}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {visit.visitStatus && (
                      <Badge
                        variant={visit.visitStatus === 'SIGNED' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {visit.visitStatus}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      ID: {visit._id.slice(-6)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}