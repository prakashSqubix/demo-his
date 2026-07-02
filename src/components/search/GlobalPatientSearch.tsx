import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Search,
    Loader2,
    Calendar,
    ReceiptIndianRupee,
    UserPlus
} from 'lucide-react';
import { patientApi } from '@/api/modules/patient';
import { useTenantContext } from '@/contexts/TenantContext';

interface SearchResultPatient {
    _id?: string;
    registrationId?: string | number;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
    dob?: string;
    primaryDoctor?: string;
}

interface PatientSearchPaginationInfo {
    totalPages: number;
    totalResults: number;
}

interface PatientSearchEnvelope {
    data?: unknown;
    rows?: unknown;
    total?: unknown;
    totalCount?: unknown;
    totalPages?: unknown;
    pages?: unknown;
    pagination?: {
        total?: unknown;
        totalCount?: unknown;
        totalPages?: unknown;
        pages?: unknown;
    };
}

const getPatientRows = (response: PatientSearchEnvelope): SearchResultPatient[] => {
    if (Array.isArray(response?.data)) return response.data as SearchResultPatient[];

    const nestedData = response?.data as PatientSearchEnvelope | undefined;
    if (Array.isArray(nestedData?.data)) return nestedData.data as SearchResultPatient[];
    if (Array.isArray(nestedData?.rows)) return nestedData.rows as SearchResultPatient[];

    if (Array.isArray(response?.rows)) return response.rows as SearchResultPatient[];
    return [];
};

const getPatientPagination = (response: PatientSearchEnvelope, fallbackCount: number): PatientSearchPaginationInfo => {
    const nestedData = response?.data as PatientSearchEnvelope | undefined;
    const sources = [
        response,
        nestedData,
        nestedData?.pagination,
        response?.pagination,
    ];

    const totalPages =
        (sources.find((src) => typeof src?.totalPages === 'number')?.totalPages as number) ||
        (sources.find((src) => typeof src?.pages === 'number')?.pages as number) ||
        1;

    const totalResults =
        (sources.find((src) => typeof src?.total === 'number')?.total as number) ||
        (sources.find((src) => typeof src?.totalCount === 'number')?.totalCount as number) ||
        fallbackCount;

    return {
        totalPages: Math.max(1, totalPages),
        totalResults: Math.max(fallbackCount, totalResults),
    };
};

export function GlobalPatientSearch() {
    const { t } = useTranslation();
    const { context } = useTenantContext();
    const navigate = useNavigate();

    // Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResultPatient[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [searchPage, setSearchPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const [hoveredPatient, setHoveredPatient] = useState<SearchResultPatient | null>(null);
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const resultsScrollRef = useRef<HTMLDivElement>(null);

    const calculateAge = (dobString?: string) => {
        if (!dobString) return '';

        if (dobString.includes('*') || dobString.includes('X') || dobString.toLowerCase().includes('x')) return '';

        const dob = new Date(dobString);
        if (isNaN(dob.getTime())) return '';

        const today = new Date();
        let years = today.getFullYear() - dob.getFullYear();
        let months = today.getMonth() - dob.getMonth();
        let days = today.getDate() - dob.getDate();

        if (days < 0) {
            months--;
            const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
            days += prevMonth.getDate();
        }

        if (months < 0) {
            years--;
            months += 12;
        }

        if (years > 0) return `${years}y`;
        if (months > 0) return `${months}m`;
        return `${Math.max(0, days)}d`;
    };

    const getInitials = (firstName?: string, lastName?: string) => {
        return `${(firstName || '').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase() || 'P';
    };

    const handleAddNewPatient = () => {
        navigate('/patient-registration', { state: { prefill: { name: searchQuery } } });
        setShowSearchResults(false);
        setSearchQuery("");
    };

    // Close search results when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowSearchResults(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Search Logic
    const performSearch = useCallback(async (query: string) => {
        if (!query.trim()) {
            setSearchResults([]);
            setShowSearchResults(false);
            return;
        }

        try {
            setIsSearching(true);
            setSearchPage(1); // Reset page to 1 for new search
            const response = await patientApi.getAllPatients({
                prefix: query,
                page: 1,
                limit: 5,
            });

            if (response.statusCode === 200 && response.data) {
                const results = getPatientRows(response);
                const pagination = getPatientPagination(response, results.length);
                setSearchResults(results);
                if (results.length > 0) setHoveredPatient(results[0]);
                setTotalPages(pagination.totalPages);
                setTotalResults(pagination.totalResults);
            } else {
                setSearchResults([]);
                setHoveredPatient(null);
                setTotalPages(1);
                setTotalResults(0);
            }
            setShowSearchResults(true);
        } catch (error) {
            console.error(error);
            setSearchResults([]);
            setHoveredPatient(null);
            setShowSearchResults(true);
        } finally {
            setIsSearching(false);
        }
    }, []);

    const loadMoreResults = useCallback(async () => {
        if (isLoadingMore || searchPage >= totalPages) return;

        try {
            setIsLoadingMore(true);
            const nextPage = searchPage + 1;
            const response = await patientApi.getAllPatients({
                prefix: searchQuery,
                page: nextPage,
                limit: 5,
            });

            if (response.statusCode === 200 && response.data) {
                const newResults = getPatientRows(response);
                const pagination = getPatientPagination(response, newResults.length);
                setSearchResults((prev) => [...prev, ...newResults]);
                setSearchPage(nextPage);
                setTotalResults((prev) => Math.max(prev + newResults.length, pagination.totalResults));
                setTotalPages(pagination.totalPages);
            }
        } catch (error) {
            console.error("Failed to load more results", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [isLoadingMore, searchPage, totalPages, searchQuery]);

    const handleSearchScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        // Load more when scrolled to bottom (with buffer), or if we haven't loaded all results yet
        if ((scrollHeight - scrollTop <= clientHeight + 50) && searchPage < totalPages && !isLoadingMore) {
            loadMoreResults();
        }
    };

    useEffect(() => {
        if (!showSearchResults || isSearching || isLoadingMore || searchPage >= totalPages) return;

        const container = resultsScrollRef.current;
        if (!container) return;

        // If current page doesn't create overflow, keep loading until it does (or until pages end).
        if (container.scrollHeight <= container.clientHeight + 8) {
            void loadMoreResults();
        }
    }, [showSearchResults, isSearching, isLoadingMore, searchPage, totalPages, searchResults.length, loadMoreResults]);

    const handleSearchInput = (value: string) => {
        setSearchQuery(value);
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

        // Show dropdown if previously had results or just typed
        if (value.trim()) {
            searchTimeoutRef.current = setTimeout(() => performSearch(value), 500);
        } else {
            setShowSearchResults(false);
        }
    };

    const handlePatientSelect = (p: SearchResultPatient) => {
        navigate(`/patient-registration/${p.registrationId}`);
        setShowSearchResults(false);
        setSearchQuery("");
    };

    const handleBookAppointment = (e: React.MouseEvent, p: SearchResultPatient) => {
        e.stopPropagation();
        let formattedDob = p.dob;
        if (formattedDob && formattedDob.includes('T')) {
            formattedDob = formattedDob.split('T')[0];
        }

        const genderMap: Record<string, string> = {
            'Male': 'Male',
            'Female': 'Female',
            'Other': 'Other',
            'Unknown': 'unknown'
        };
        const formattedGender = genderMap[p.gender] || p.gender || 'unknown';

        const stateData = {
            isExistingPatient: true,
            patientRegistrationId: p.registrationId?.toString(),
            firstName: p.firstName,
            lastName: p.lastName,
            dob: formattedDob,
            gender: formattedGender,
            phone: p.phone,
            doctorName: p.primaryDoctor
        };

        navigate('/appointments/create', { state: stateData });
        setShowSearchResults(false);
        setSearchQuery("");
    };

    const handleBilling = (e: React.MouseEvent, p: SearchResultPatient) => {
        e.stopPropagation();
        const targetId = p.registrationId?.toString();
        if (targetId) {
            navigate(`/billing/patient/${targetId}`, {
                state: { preloadedPatient: p }
            });
        } else {
            navigate('/billing');
        }
        setShowSearchResults(false);
        setSearchQuery("");
    };

    return (
        <div className="flex-1 relative w-full lg:max-w-xl" ref={searchContainerRef}>
            <div className="relative">
                <Input
                    placeholder={t('patientRegistration.search.placeholder') || "Search Patients..."}
                    className="pl-10 pr-4 h-10 w-full bg-muted/50 focus-visible:bg-background transition-colors"
                    value={searchQuery}
                    onChange={(e) => handleSearchInput(e.target.value)}
                />
                {isSearching ? (
                    <Loader2 className="absolute left-3 top-2.5 h-5 w-5 animate-spin text-muted-foreground" />
                ) : (
                    <Search className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                )}
            </div>

            {showSearchResults && (
                <div
                    className="absolute top-12 left-1/2 -translate-x-1/2 w-[80vw] max-w-[800px] bg-card border rounded-lg shadow-xl z-50 flex flex-row overflow-hidden"
                    style={{ height: '500px' }}
                >
                    {(() => {
                        const queryLower = searchQuery.toLowerCase();
                        const filteredResults = searchResults.filter(p => {
                            if (!queryLower) return true;
                            const fullName = [p.firstName, p.middleName, p.lastName]
                                .filter(Boolean)
                                .join(' ')
                                .toLowerCase();

                            const phone = p.phone || '';
                            const id = p.registrationId?.toString() || '';
                            const idLower = id.toLowerCase();

                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const prefix = ((context?.facility as any)?.properties?.patientIdPrefix ||
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                (context?.tenant as any)?.properties?.patientIdPrefix ||
                                '').toLowerCase();

                            const matchesId = idLower.includes(queryLower) ||
                                (prefix && queryLower.startsWith(prefix) && idLower.includes(queryLower.replace(prefix, '').trim()));

                            return fullName.includes(queryLower) || phone.includes(queryLower) || matchesId;
                        });

                        const activePatientToDisplay = hoveredPatient || (filteredResults.length > 0 ? filteredResults[0] : null);

                        return (
                            <>
                                {/* Left Pane - Results List */}
                                <div className="w-[45%] flex flex-col border-r bg-muted/10 h-full">
                                    <div className="px-4 py-3 border-b text-xs font-semibold text-muted-foreground bg-muted/30 flex-shrink-0">
                                        {filteredResults.length}{totalResults > 0 && filteredResults.length !== totalResults ? ` of ${totalResults}` : ''} {t('patientRegistration.search.resultsFound', 'Results Found')}
                                    </div>

                                    <div
                                        ref={resultsScrollRef}
                                        className="flex-1 overflow-y-auto px-2 py-2 space-y-1 custom-scrollbar"
                                        onScroll={handleSearchScroll}
                                    >
                                        {filteredResults.map((p) => {
                                            const isActive = activePatientToDisplay?.registrationId === p.registrationId;

                                            return (
                                                <div
                                                    key={p._id || p.registrationId}
                                                    onMouseEnter={() => setHoveredPatient(p)}
                                                    onClick={() => handlePatientSelect(p)}
                                                    className={`flex gap-3 p-3 rounded-md cursor-pointer transition-colors ${isActive ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted border border-transparent'}`}
                                                >
                                                    {/* Initials Avatar */}
                                                    <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm ring-1 ring-primary/20">
                                                        {getInitials(p.firstName, p.lastName)}
                                                    </div>

                                                    {/* Content */}
                                                    <div className="flex flex-col min-w-0 flex-1">
                                                        <div className="flex items-center gap-1.5 text-sm">
                                                            <span className="font-semibold truncate text-foreground">{p.firstName} {p.middleName} {p.lastName}</span>
                                                            {p.gender && <><span className="text-muted-foreground text-xs">|</span><span className="text-xs uppercase font-medium">{p.gender.charAt(0)}</span></>}
                                                            {p.dob && <><span className="text-muted-foreground text-xs">|</span><span className="text-xs font-medium">{calculateAge(p.dob)}</span></>}
                                                        </div>
                                                        <div className="flex gap-2 text-xs text-muted-foreground mt-1">
                                                            <span className="font-mono bg-background px-1.5 py-0.5 rounded border leading-none">{p.registrationId}</span>
                                                            {p.phone && <span className="leading-none flex items-center">{p.phone}</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {(isLoadingMore || isSearching) && (
                                            <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center">
                                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                                {isLoadingMore ? "Loading more..." : "Searching..."}
                                            </div>
                                        )}

                                        {!isSearching && filteredResults.length === 0 && (
                                            <div className="p-6 text-center text-muted-foreground text-sm flex flex-col items-center">
                                                <Search className="h-8 w-8 mb-2 opacity-20" />
                                                No patients found matching "{searchQuery}"
                                            </div>
                                        )}
                                    </div>

                                    {/* Add New Patient Button area */}
                                    <div className="border-t p-3 bg-card mt-auto shrink-0">
                                        <div
                                            className="flex items-center gap-3 p-3 rounded-lg cursor-pointer bg-primary/5 hover:bg-primary/10 text-primary transition-colors border border-primary/10 hover:border-primary/20"
                                            onClick={handleAddNewPatient}
                                        >
                                            <div className="bg-primary/10 p-1.5 rounded-md">
                                                <UserPlus className="h-4 w-4" />
                                            </div>
                                            <span className="font-semibold text-sm">Add New Patient {searchQuery ? `"${searchQuery}"` : ''}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Pane - Patient Details & Actions */}
                                <div className="w-[55%] flex flex-col h-full bg-card overflow-hidden">
                                    {activePatientToDisplay ? (
                                        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
                                            {/* Header Profile Info block */}
                                            <div
                                                className="p-6 border-b flex items-start gap-4 hover:bg-muted/30 cursor-pointer transition-colors"
                                                onClick={() => handlePatientSelect(activePatientToDisplay)}
                                            >
                                                <div className="h-16 w-16 shrink-0 rounded-full bg-muted text-primary flex items-center justify-center font-bold text-xl ring-4 ring-background shadow-sm border">
                                                    {getInitials(activePatientToDisplay.firstName, activePatientToDisplay.lastName)}
                                                </div>

                                                <div className="flex flex-col flex-1 pt-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h3 className="text-xl font-bold text-foreground tracking-tight">
                                                            {activePatientToDisplay.firstName} {activePatientToDisplay.middleName} {activePatientToDisplay.lastName}
                                                        </h3>
                                                        {activePatientToDisplay.gender && <><span className="text-muted-foreground">|</span><span className="uppercase font-medium text-foreground">{activePatientToDisplay.gender.charAt(0)}</span></>}
                                                        {activePatientToDisplay.dob && <><span className="text-muted-foreground">|</span><span className="font-medium text-foreground">{calculateAge(activePatientToDisplay.dob)}</span></>}
                                                    </div>

                                                    <div className="flex gap-3 text-sm text-muted-foreground items-center">
                                                        <span className="font-mono bg-muted/50 px-2 py-0.5 rounded-md text-foreground border border-transparent shadow-sm">{activePatientToDisplay.registrationId}</span>
                                                        <span className="flex items-center gap-1">
                                                            {activePatientToDisplay.phone}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Quick Actions List */}
                                            <div className="p-6">
                                                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 px-1">Quick Actions</h4>
                                                <div className="grid grid-cols gap-3">
                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 px-4 flex items-center justify-start gap-3 hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all rounded-xl border-dashed"
                                                        onClick={(e) => handleBookAppointment(e, activePatientToDisplay)}
                                                    >
                                                        <div className="bg-muted p-2 rounded-md group-hover:bg-primary/10">
                                                            <Calendar className="h-4 w-4" />
                                                        </div>
                                                        <div className="text-left">
                                                            <span className="block text-sm font-semibold">Book Appointment</span>
                                                            <span className="block text-xs text-muted-foreground font-normal">Schedule visit</span>
                                                        </div>
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 px-4 flex items-center justify-start gap-3 hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all rounded-xl border-dashed"
                                                        onClick={(e) => handleBilling(e, activePatientToDisplay)}
                                                    >
                                                        <div className="bg-muted p-2 rounded-md group-hover:bg-primary/10">
                                                            <ReceiptIndianRupee className="h-4 w-4" />
                                                        </div>
                                                        <div className="text-left">
                                                            <span className="block text-sm font-semibold">Billing</span>
                                                            <span className="block text-xs text-muted-foreground font-normal">Manage invoices</span>
                                                        </div>
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        className="h-auto py-4 px-4 flex items-center justify-start gap-3 hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all rounded-xl border-dashed col-span-2"
                                                        onClick={() => handlePatientSelect(activePatientToDisplay)}
                                                    >
                                                        <div className="bg-muted p-2 rounded-md group-hover:bg-primary/10">
                                                            <UserPlus className="h-4 w-4" />
                                                        </div>
                                                        <div className="text-left">
                                                            <span className="block text-sm font-semibold">View / Edit Profile</span>
                                                            <span className="block text-xs text-muted-foreground font-normal">Full registration details</span>
                                                        </div>
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center bg-muted/5">
                                            <Search className="h-12 w-12 mb-4 text-muted-foreground/30" />
                                            <p className="font-medium text-foreground">No patient selected</p>
                                            <p className="text-sm">Hover or select a patient to view details</p>
                                        </div>
                                    )}
                                </div>
                            </>
                        );
                    })()}
                </div>
            )}
        </div>
    );
}
