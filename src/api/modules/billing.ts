
import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

export interface BillingItem {
    itemName: string;
    itemCode: string;
    itemType: string;
    quantity: number;
    unitPrice?: number;
    gstPercentage?: number;
    pricingSource?: string;
    pricingMode?: 'TARIFF' | 'MANUAL';
    missingFields?: string[];
    reason?: string;
    manualPricingReason?: string;
    discountAmount?: number;
    discountPercentage?: number;
    gstAmount?: number;
    totalAmount?: number;
    status?: string;
    confirmedAt?: string;
    metadata?: any;
}

export interface PreviewItemsRequest {
    items: Array<{
        itemName: string;
        itemCode: string;
        itemType: string;
        quantity: number;
    }>;
}

export interface PreviewItemsResponse {
    success: boolean;
    message?: string;
    data: {
        totalItems?: number;
        resolvedCount?: number;
        unresolvedCount?: number;
        resolvedItems: BillingItem[];
        unresolvedItems: BillingItem[];
        subtotal?: number;
        totalGst?: number;
        grandTotal?: number;
        warnings?: string[];
        requiresManualReview?: boolean;
    };
}

export interface CreateBillRequest {
    visitId?: string;
    registrationId: string;
    generatedBy: string;
    items: BillingItem[];
}

export interface CreateBillResponse {
    success: boolean;
    message: string;
    data: {
        billNumber: string;
        facilityId: number;
        registrationId: string;
        visitId: string;
        encounterId: string;
        visitType: string;
        billDate: string;
        status: string;
        doctorId: string;
        doctorName: string;
        items: BillingItem[];
        subtotal: number;
        totalDiscount: number;
        totalGST: number;
        totalAmount: number;
        paidAmount: number;
        balanceAmount: number;
        paymentStatus: string;
        generatedBy: string;
        createdAt: string;
        updatedAt: string;
        _id: string;
    };
}


export interface BilledItem {
    itemCode: string;
    itemName: string;
    billId: string;
    billNumber: string;
    billedAt: string;
    paymentStatus: string;
    totalAmount?: number; // kept for compatibility
    itemTotal: number; // matched with API
    paidAmount?: number;
    balanceAmount?: number;
}

export interface BillingSummaryResponse {
    success: boolean;
    data: {
        visitId: string;
        totalAmount: number;
        paidAmount: number;
        balanceAmount: number;
        alreadyBilledItems: BilledItem[];
    };
}

export interface PatientBill {
    _id: string;
    billNumber: string;
    visitId: string;
    billDate: string;
    status: string;
    doctorName: string;
    items: BillingItem[];
    subtotal: number;
    totalGST: number;
    totalAmount: number;
    paidAmount: number;
    balanceAmount: number;
    paymentStatus: string;
    createdAt: string;
    generatedBy?: {
        _id: string;
        name: string;
    } | string;
}

export interface PatientBillsResponse {
    success: boolean;
    data: PatientBill[];
    count: number;
}

export interface ServiceItem {
    _id: string;
    serviceType: string;
    serviceName: string;
    isDeleted: boolean;
    serviceCode: string;
    serviceSubType?: string;
    dose?: number;
    route?: string[];
    unit?: string;
    frequency?: string;
    genericId?: string;
    genericName?: string;
    basePrice?: number; // Updated from price
    price?: number; // Keeping for backward compat if needed
    description?: string;
    departmentName?: string;
    careSetting?: string;
    chargeType?: string;
    uom?: string;
    currency?: string;
    taxCategory?: string;
    gstPercentage?:number;
    codeSystem?: string;
    requiredAppointment?: boolean;
    payerAdmissibilityClass?: string;
    isActive?: boolean;
}

export interface ServiceSearchResponse {
    message: string;
    statusCode: number;
    data: {
        total: number;
        totalPages: number;
        page: number;
        limit: number;
        data: ServiceItem[];
    };
}

export interface ServiceSearchParams {
    serviceType?: string;
    serviceSubType?: string;
    pageDisplay?: string; // Search query for service name
    limit?: number;
    page?: number;
    search?: string; // Generic search term commonly used
}

export interface BillQueryParams {
    facilityId?: string | number;
    billNumber?: string;
    registrationId?: string;
    visitId?: string;
    doctorId?: string;
    status?: string;
    paymentStatus?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
}

export enum PaymentMode {
    CASH = 'CASH',
    CARD = 'CARD',
    UPI = 'UPI',
    NET_BANKING = 'NET_BANKING',
    WALLET = 'WALLET'
}

export interface PaymentRequest {
    billId: string;           // Bill Number
    amount: number;           // Amount being paid
    paymentMode: PaymentMode; // Payment mode
    transactionId?: string;   // Optional: Bank/Gateway transaction ID
    referenceNumber?: string; // Optional: Any other reference
    paymentDate?: string;     // Optional: Date string (ISO 8601)
    notes?: string;          // Optional: Comments
}

export interface PaymentRecord {
    amount: number;
    paymentMode: string;
    transactionId?: string;
    referenceNumber?: string;
    paymentDate: string;
    collectedBy: string;
    notes?: string;
    createdAt: string;
}

export interface PaymentResponse {
    success: boolean;
    message: string;
    data: Bill & {
        payments: PaymentRecord[];
    };
}

export interface UpdateBillRequest {
    visitId: string;
    registrationId: string;
    generatedBy: string;
    items: BillingItem[];
}

export interface LabOrderService {
    testOrServiceName: string;
    dateAndTime: string;
    instructions: string;
    serviceCode: string;
    serviceType: string;
}

export interface LabOrder {
    _id: string;
    labOrderId: string;
    patientName: string;
    registrationId: string;
    visitId: string;
    encounterId: string;
    service: LabOrderService;
    facilityId: string;
    status: string;
    createdAt: string;
    updatedAt: string;
}

export interface LabOrdersResponse {
    success: boolean;
    message: string;
    data: LabOrder[];
}

export const billingApi = {
    previewItems: async (data: PreviewItemsRequest) => {
        return apiClient.post<PreviewItemsResponse>(API_ENDPOINTS.BILLING.PREVIEW_ITEMS, data);
    },

    createBill: async (data: CreateBillRequest) => {
        return apiClient.post<CreateBillResponse>(API_ENDPOINTS.BILLING.CREATE_BILL, data);
    },

    getBillingSummary: async (data: { visitId: string }) => {
        return apiClient.post<BillingSummaryResponse>(API_ENDPOINTS.BILLING.GET_SUMMARY, data);
    },

    getPatientBills: async (registrationId: string, visitId?: string) => {
        return apiClient.get<PatientBillsResponse>(API_ENDPOINTS.BILLING.GET_PATIENT_BILLS + `/${registrationId}`, {
            data: visitId ? { visitId } : undefined
        });
    },

    searchServices: async (params: ServiceSearchParams) => {
        return apiClient.get<ServiceSearchResponse>(API_ENDPOINTS.BILLING.SEARCH_SERVICES, { params });
    },

    getSignedVisits: async (params: { page: number; limit: number; search?: string }) => {
        return apiClient.get(API_ENDPOINTS.BILLING.SIGNED_VISITS, { params });
    },

    queryBills: async (params: BillQueryParams) => {
        return apiClient.get<BillQueryResponse>(API_ENDPOINTS.BILLING.QUERY_BILLS, { params });
    },

    getPatientById: async (id: string) => {
        return apiClient.get<{success: boolean; data: BillingPatientProfile}>(API_ENDPOINTS.BILLING.GET_PATIENT_BY_ID + `/${id}`);
    },

    getBillDetails: async (billNumber: string) => {
        return apiClient.get<{success: boolean; data: Bill}>(API_ENDPOINTS.BILLING.GET_BILL_DETAILS + `/${billNumber}`);
    },

    recordPayment: async (data: PaymentRequest) => {
        return apiClient.post<PaymentResponse>(API_ENDPOINTS.BILLING.RECORD_PAYMENT, data);
    },

    getAllPatients: async (params: { prefix: string; page: number; limit: number }) => {
        return apiClient.get(API_ENDPOINTS.BILLING.GET_ALL_PATIENTS, { params });
    },

    addItemsToBill: async (billId: string, data: { items: BillingItem[]; userId: string }) => {
        return apiClient.put<{ success: boolean; message: string; data: Bill }>(
            `${API_ENDPOINTS.BILLING.ADD_ITEMS}/${billId}/items`,
            data
        );
    },

    updateBill: async (billId: string, data: UpdateBillRequest) => {
        return apiClient.put<{ success: boolean; message: string; data: Bill }>(
            `${API_ENDPOINTS.BILLING.UPDATE_BILL}/${billId}`,
            data
        );
    }
    ,
    getLabOrders: async (params: { encounterId?: string; visitId?: string | null; registrationId?: string }) => {
        return apiClient.get<LabOrdersResponse>(API_ENDPOINTS.BILLING.GET_LAB_ORDERS, { params });
    },
    cancelBill: async (billNumber: string, reason: string = 'Cancellation requested') => {
        return apiClient.put<{ success: boolean; message: string; data: any }>(
            API_ENDPOINTS.BILLING.CANCEL_BILL(billNumber),
            { reason }
        );
    }
};

export interface BillingPatientProfile {
    _id: string;
    registrationId: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    dob: string;
    gender: string;
    phone: string;
    email?: string;
    facilityId: number;
    profilePic?: string;
    addressLine?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    payerName?: string;
    payerType?: string;
    insuranceProvider?: string;
    policyNumber?: string;
    age?: number;
    isDeleted?: boolean;
    createdAt?: string;
    updatedAt?: string;
    salutation?: string;
    fullName?: string;
}

export interface BillItem {
    itemName: string;
    itemCode: string;
    itemType: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    discountPercentage: number;
    gstAmount: number;
    gstPercentage: number;
    totalAmount: number;
    pricingMode: string;
    tariffId: string | null;
    manualPricingReason: string | null;
    sourceReferenceId: string | null;
    status: string;
    confirmedAt: string;
    metadata: any;
}

export interface Bill {
    _id: string;
    billNumber: string;
    facilityId?: number; // Optional in summary list
    facilityName?: string | null;
    registrationId?: string; // Mapped from regId or existing
    regId?: string; // New field from API
    visitId: string | null;
    appointmentId: string | null;
    encounterId?: string;
    visitType?: string;
    billDate?: string;
    date?: string; // New field from API
    status: string;
    doctorId?: string;
    doctorName?: string;
    patientName?: string; // New field
    departmentId?: string;
    departmentName?: string;
    items?: BillItem[]; // Optional in summary list
    subtotal?: number;
    totalDiscount?: number;
    totalGST?: number;
    totalAmount?: number;
    amount?: number; // New field from API
    paidAmount?: number;
    balanceAmount?: number;
    paymentStatus: string;
    generatedBy?: string;
    generatedByName?: string | null;
    notes?: string | null;
    createdAt?: string;
    updatedAt?: string;
    cancellationReason?: string;
    payments?: PaymentRecord[];
    // Patient details snapshots sometimes included in bill
    patientPhone?: string;
    patientGender?: string;
}

export interface BillQueryPagination {
    total: number;
    page: number;
    limit: number;
    pages: number;
}

export interface BillQueryResponse {
    success: boolean;
    data: Bill[];
    pagination: BillQueryPagination;
}
