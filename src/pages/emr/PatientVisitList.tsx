import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout/AppLayout";
import { Loader2, Calendar, Users, Clock, Activity, Stethoscope, Search, RefreshCw, MoreHorizontal, ReceiptIndianRupee } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { patientApi } from "@/api/modules/patient";
import type { Patient } from "@/types/fhir/patient";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/usePermissions";
import { PageHeader } from "@/components/layout/PageHeader";

// Helper functions for FHIR Patient resource
const getPatientId = (patient: Patient) => {
  return patient.id || patient.identifier?.find(id => id.system?.includes('uhid'))?.value || 'N/A';
};

const getPatientName = (patient: Patient) => {
  if (!patient.name || patient.name.length === 0) return "Unknown";
  const name = patient.name[0];
  const given = name.given ? name.given.join(" ") : "";
  const family = name.family || "";
  return `${given} ${family}`.trim();
};

const getPatientPhone = (patient: Patient) => {
  return patient.telecom?.find(t => t.system === 'phone')?.value || "N/A";
};

const getPatientAge = (birthDate?: string | Date) => {
  if (!birthDate) return "N/A";
  const dob = new Date(birthDate);
  const diff = Date.now() - dob.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
};

// Global cache for visits to persist across navigation
const visitsCache: Record<string, { visits: any[], stats: any, timestamp: number }> = {};
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const PatientVisitList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canReadSubModule } = usePermissions();

  useEffect(() => {
    if (!canReadSubModule('EMR', 'VISIT_LIST')) {
      navigate('/');
      toast({
        title: t('emr.messages.accessDenied'),
        description: t('emr.messages.noPermission'),
        variant: "destructive",
      });
    }
  }, [canReadSubModule, navigate]);
  const [isSearching, setIsSearching] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Search filters
  const [searchTerm, setSearchTerm] = useState("");
  const [visitFilter, setVisitFilter] = useState("");
  const [resultsPerPage] = useState(10);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Date selection state
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(),
    to: new Date(),
  });

  const [visits, setVisits] = useState<any[]>([]);
  const [visitStats, setVisitStats] = useState({ total: 0, waiting: 0, inProgress: 0, completed: 0 });
  const [isVisitsLoading, setIsVisitsLoading] = useState(false);

  const fetchVisits = useCallback(async (forceRefresh = false) => {
    if (searchTerm.trim()) return; // Don't fetch if searching
    if (!dateRange?.from) return; // Don't fetch if no date selected

    const fromDate = format(dateRange.from, 'yyyy-MM-dd');
    const toDate = dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : fromDate;
    const cacheKey = `${fromDate}_${toDate}`;

    // Check cache first
    if (!forceRefresh && visitsCache[cacheKey]) {
      const cached = visitsCache[cacheKey];
      // If cache is fresh enough (e.g. < 5 mins), just use it and maybe background refresh?
      // User asked for "cache that data and show the list while loading the latest data in background"
      setVisits(cached.visits);
      setVisitStats(cached.stats);

      // We still want to fetch fresh data, so we don't return here unless we want strictly cache
    }

    setIsVisitsLoading(true);
    try {
      const response = await patientApi.getVisitList({
        from: fromDate,
        to: toDate,
        page: 1,
        limit: 100 // Fetch reasonable number
      });

      if (response && response.data && Array.isArray(response.data.data)) {
        // Filter to only include visits that have a visitId (required for EMR)
        const fetchedVisits = response.data.data.filter((v: any) => v.visitId);

        const newStats = {
          total: fetchedVisits.length,
          waiting: fetchedVisits.filter((v: any) => v.visitStatus !== 'SIGNED' && v.visitStatus !== 'DRAFT').length,
          inProgress: fetchedVisits.filter((v: any) => v.visitStatus === 'DRAFT').length,
          completed: fetchedVisits.filter((v: any) => v.visitStatus === 'SIGNED').length
        };

        setVisits(fetchedVisits);
        setVisitStats(newStats);

        // Update Cache
        visitsCache[cacheKey] = {
          visits: fetchedVisits,
          stats: newStats,
          timestamp: Date.now()
        };

      } else {
        setVisits([]);
        setVisitStats({ total: 0, waiting: 0, inProgress: 0, completed: 0 });
      }
    } catch (error) {
      console.error("Failed to fetch visits", error);
      toast({
        title: "Error",
        description: "Failed to reload visits",
        variant: "destructive",
      });
    } finally {
      setIsVisitsLoading(false);
    }
  }, [searchTerm, dateRange]);

  // Track previous facility ID to detect changes
  const prevFacilityIdRef = useRef(user?.selectedFacilityId);

  // Unified effect for fetching visits
  useEffect(() => {
    const currentFacilityId = user?.selectedFacilityId;
    const facilityChanged = currentFacilityId !== prevFacilityIdRef.current;

    // Update ref
    prevFacilityIdRef.current = currentFacilityId;

    // If facility changed, we MUST force refresh to bypass cache (which may store data from other facility)
    // Otherwise, use default behavior (checks cache)
    fetchVisits(facilityChanged);

  }, [fetchVisits, user?.selectedFacilityId]);

  const mapResponseToPatient = (data: any): Patient => {
    // User requested to use registrationId instead of _id
    const patientId = data.registrationId ? data.registrationId.toString() : (data.id || data._id);
    return {
      resourceType: "Patient",
      id: patientId,
      identifier: [{ value: data.mrn || data.registrationId?.toString(), system: "http://hospital.example/uhid" }],
      name: [{ given: [data.firstName, data.middleName].filter(Boolean), family: data.lastName }],
      gender: data.gender ? data.gender.toLowerCase() : undefined,
      birthDate: data.dob,
      telecom: [{ system: 'phone', value: data.phone }],
      address: [{ line: [data.addressLine], city: data.city, state: data.state, postalCode: data.postalCode, country: data.country }],
      active: true, // Assuming active if returned
      extension: [
        { url: 'blood-group', valueString: data.bloodGroup },
        { url: 'registration-id', valueString: data.registrationId?.toString() }
      ]
    } as Patient;
  };

  const handleSearch = async (page = 1) => {
    setIsSearching(true);
    try {
      // Use getAllPatients with prefix matching PatientRegistration
      // Note: getAllPatients might not support all the filters (gender, etc) natively like searchPatients did
      // We prioritize the string search 'prefix' as requested.
      const response = await patientApi.getAllPatients({
        prefix: searchTerm.trim(),
        page,
        limit: resultsPerPage,
      });

      // Check response structure based on PatientRegistration usage
      // response = { statusCode: 200, data: [...] }
      if (response && (response.statusCode === 200 || Array.isArray(response.data))) {
        const rawPatients = response.data || [];
        const mappedPatients = rawPatients.map(mapResponseToPatient);

        setPatients(mappedPatients);
        // If the API returns total count, use it. Otherwise, if we got full page, assume more pages?
        // getAllPatients response metadata is uncertain from snippets. 
        // We'll set totalResults to length for now or check if response has 'total'
        setTotalResults(response.total || response.totalCount || rawPatients.length);
        setTotalPages(response.totalPages || (rawPatients.length < resultsPerPage ? page : page + 1));
        setCurrentPage(page);

        if (mappedPatients.length === 0 && page === 1 && searchTerm.trim()) {
          // optional toast
        }
      } else {
        setPatients([]);
        setTotalResults(0);
      }
    } catch (error: any) {
      toast({
        title: "Search Failed",
        description: error?.message || "Failed to search patients",
        variant: "destructive",
      });
      setPatients([]);
      setTotalResults(0);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1) { // Removed strict totalPages check if totalPages is unreliable
      handleSearch(newPage);
    }
  };

  const handleViewPatient = (patientId: string, visitData?: any) => {
    // Navigate to patient medical record details with visit data in state
    navigate(`/emr/${patientId}`, {
      state: visitData ? { visit: visitData } : undefined
    });
  };

  const handleEditPatient = (patientId: string) => {
    // Navigate to patient registration page in edit mode
    navigate(`/patient-registration?edit=${patientId}`);
  };

  const handleCreateBill = (visit: any) => {
    navigate(`/billing/patient/${visit.registrationId}`, {
      state: {
        visitId: visit.visitId,
        visitData: visit
      }
    });
  };

  const getPatientName = (patient: Patient) => {
    const name = patient.name?.[0];
    if (!name) return "N/A";
    const given = name.given?.join(" ") || "";
    const family = name.family || "";
    return `${given} ${family}`.trim() || "N/A";
  };

  const getPatientPhone = (patient: Patient) => {
    const phone = patient.telecom?.find(t => t.system === "phone");
    return phone?.value || "N/A";
  };

  const getPatientId = (patient: Patient) => {
    return patient.identifier?.[0]?.value || patient.id || "N/A";
  };

  const getPatientAge = (birthDate?: string) => {
    if (!birthDate) return "N/A";
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString();
  };

  const handleSearchInput = (value: string) => {
    setSearchTerm(value);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!value.trim()) {
      setPatients([]); // Clear search results to show visits
      return;
    }

    // Debounce search
    searchTimeoutRef.current = setTimeout(() => {
      handleSearch(1);
    }, 500);
  };

  const isShowingVisits = !searchTerm.trim();

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'DRAFT': return t('visits.status.inProgress');
      case 'SIGNED': return t('visits.status.completed');
      case 'CHECKED_IN': return t('visits.status.checkedIn');
      case 'IN_PROGRESS': return t('visits.status.inProgress');
      case 'COMPLETED': return t('visits.status.completed');
      case 'BOOKED': return t('visits.status.booked');
      case 'CANCELLED': return t('visits.status.cancelled');
      default: return status;
    }
  };

  const filteredVisits = visits.filter(visit => {
    if (!visitFilter.trim()) return true;
    const searchLower = visitFilter.toLowerCase();
    return (
      visit.patientName?.toLowerCase().includes(searchLower) ||
      visit.registrationId?.toString().toLowerCase().includes(searchLower) ||
      visit.doctorName?.toLowerCase().includes(searchLower) ||
      visit.tokenNumber?.toLowerCase().includes(searchLower) ||
      visit.encounterId?.toLowerCase().includes(searchLower)
    );
  });

  return (
    <AppLayout>
      <div className="container mx-auto py-6 space-y-6">
        <PageHeader 
          title={t('visits.title')} 
          description={t('visits.subtitle')}
        />
        {isShowingVisits && (
          <>
            {/* Stats Cards */}

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{t('visits.stats.total')}</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{visitStats.total}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{t('visits.stats.waiting')}</CardTitle>
                  <Clock className="h-4 w-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-amber-600">{visitStats.waiting}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{t('visits.stats.inProgress')}</CardTitle>
                  <Activity className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{visitStats.inProgress}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{t('visits.stats.completed')}</CardTitle>
                  <Stethoscope className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{visitStats.completed}</div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Results */}
        <Card>
          <CardHeader>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div>
                <CardTitle>{isShowingVisits ? t('visits.search.visitsTitle') : t('visits.search.searchResults')}</CardTitle>
                {isShowingVisits ? (
                  <CardDescription>
                    {t('visits.search.visitsFound', { count: filteredVisits.length })}
                  </CardDescription>
                ) : (
                  <CardDescription>
                    {totalResults > 0
                      ? t('visits.search.patientsFound', { count: totalResults })
                      : t('visits.search.noSearch')}
                  </CardDescription>
                )}
              </div>

              {isShowingVisits && (
                <div className="flex flex-col sm:flex-row gap-2 items-end flex-wrap">
                  <div className="flex flex-col gap-1.5 w-full sm:w-64">
                    <span className="text-xs font-medium text-transparent ml-1">Search</span>
                    <div className="relative w-full">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder={t('visits.search.placeholder')}
                        value={visitFilter}
                        onChange={(e) => setVisitFilter(e.target.value)}
                        className="pl-8"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 w-full sm:w-auto">
                    <span className="text-xs font-medium text-muted-foreground ml-1">{t('visits.search.from')}</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "flex-1 sm:w-[140px] justify-start text-left font-normal h-10",
                            !dateRange?.from && "text-muted-foreground"
                          )}
                        >
                          <Calendar className="mr-2 h-4 w-4" />
                          {dateRange?.from ? (
                            format(dateRange.from, "LLL dd, y")
                          ) : (
                            <span>{t('visits.search.pickDate')}</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="end">
                        <CalendarComponent
                          mode="single"
                          defaultMonth={dateRange?.from}
                          selected={dateRange?.from}
                          onSelect={(date) => setDateRange(prev => ({ ...prev, from: date }))}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="flex flex-col gap-1.5 w-full sm:w-auto">
                    <span className="text-xs font-medium text-muted-foreground ml-1">{t('visits.search.to')}</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "flex-1 sm:w-[140px] justify-start text-left font-normal h-10",
                            !dateRange?.to && "text-muted-foreground"
                          )}
                        >
                          <Calendar className="mr-2 h-4 w-4" />
                          {dateRange?.to ? (
                            format(dateRange.to, "LLL dd, y")
                          ) : (
                            <span>{t('visits.search.pickDate')}</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="end">
                        <CalendarComponent
                          mode="single"
                          defaultMonth={dateRange?.to}
                          selected={dateRange?.to}
                          onSelect={(date) => setDateRange(prev => ({ ...prev, to: date }))}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-transparent">R</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => fetchVisits(true)}
                      disabled={isVisitsLoading}
                      className="h-10 w-10 hover:bg-muted shrink-0"
                      title={t('visits.search.refresh')}
                    >
                      <RefreshCw className={cn("h-4 w-4", isVisitsLoading && "animate-spin")} />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-hidden relative">
            {isVisitsLoading && visits.length > 0 && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-primary/20 overflow-hidden z-20">
                <div className="h-full bg-primary animate-progress origin-left"></div>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('visits.table.patientName')}</TableHead>
                  <TableHead>{isShowingVisits ? t('visits.table.tokenEncounter') : t('visits.table.gender')}</TableHead>
                  <TableHead>{isShowingVisits ? t('visits.table.status') : t('visits.table.phone')}</TableHead>
                  <TableHead className="text-right">{isShowingVisits ? t('visits.table.dateTime') : t('visits.table.dob')}</TableHead>
                  <TableHead className="text-right">{t('visits.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isShowingVisits ? (
                  isVisitsLoading && visits.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span>{t('visits.table.loading')}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredVisits.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        {visitFilter ? t('visits.table.noVisitsMatch') : t('visits.table.noVisitsDate')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredVisits.map((visit) => (
                      <TableRow
                        key={visit._id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleViewPatient(visit.registrationId, visit)}
                      >
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{visit.patientName}</span>
                            <span className="text-xs text-muted-foreground">{visit.registrationId}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-mono text-xs">{visit.tokenNumber}</span>
                            <span className="text-xs text-muted-foreground">{visit.encounterId}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={visit.visitStatus === 'DRAFT' ? 'default' : visit.visitStatus === 'SIGNED' ? 'secondary' : 'outline'}>
                            {getStatusLabel(visit.visitStatus || visit.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {visit.scheduledTime || format(new Date(visit.checkInTime || visit.visitDate), 'hh:mm a')}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {visit.visitDate ? format(new Date(visit.visitDate), 'MMM dd, yyyy') : 'N/A'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                handleCreateBill(visit);
                              }}>
                                <ReceiptIndianRupee className="mr-2 h-4 w-4" />
                                {t('appointmentList.createBill')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )
                ) : (
                  patients.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        {isSearching ? (
                          <div className="flex justify-center">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </div>
                        ) : (
                          t('visits.table.noPatientsMatch')
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    patients.map((patient) => {
                      return (
                        <TableRow
                          key={patient.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => handleViewPatient(patient.id!)}
                        >
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{getPatientName(patient)}</span>
                              <span className="text-xs text-muted-foreground">{getPatientId(patient)}</span>
                              <span className="text-xs text-muted-foreground block md:hidden">{getPatientPhone(patient)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="capitalize">{patient.gender || "Unknown"}</TableCell>
                          <TableCell>{getPatientPhone(patient)}</TableCell>
                          <TableCell className="text-right">{patient.birthDate ? format(new Date(patient.birthDate), "MMM d, yyyy") : "N/A"}</TableCell>
                          <TableCell className="text-right">
                            {/* Actions for patient search view if needed, or empty */}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pagination only for Search */}
        {!isShowingVisits && totalResults > 0 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              {t('visits.pagination.showing', { start: ((currentPage - 1) * resultsPerPage) + 1, end: Math.min(currentPage * resultsPerPage, totalResults), total: totalResults })}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1 || isSearching}
              >
                {t('visits.pagination.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isSearching}
              >
                {t('visits.pagination.next')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout >
  );
};

export default PatientVisitList;
