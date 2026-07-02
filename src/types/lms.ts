export type LabOrderStatus = 
  | 'ORDERED' 
  | 'SAMPLE_COLLECTED' 
  | 'IN_ANALYSIS' 
  | 'RESULT_ENTERED' 
  | 'VERIFIED' 
  | 'REPORTED';

export type ResultType = 'NUMERIC' | 'TEXT' | 'FILE';

export interface Sample {
  _id: string;
  labOrderId: string;
  sampleId: string;
  barcode: string;
  collectedBy: string;
  collectedAt: string; // ISO Date
  notes?: string;
}

export interface LabResult {
  _id: string;
  labOrderId: string;
  serviceCode: string; // To link to specific test
  resultType: ResultType;
  resultValue: string; // Value or File URL
  unit?: string;
  referenceRange?: string;
  remarks?: string;
  enteredBy: string;
  enteredAt: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface LabReport {
  _id: string;
  labOrderId: string;
  reportUrl: string; // File Upload URL
  generatedBy: string; // System or User
  generatedAt: string; // ISO Date
  isFinal: boolean;
}

export interface LabOrderService {
  testOrServiceName: string;
  dateAndTime: string;
  instructions: string;
  serviceCode: string;
  serviceType: string;
  requiresSpecimen?: boolean;
}

export interface LabOrderListItem {
  _id: string;
  labOrderId: string;
  patientName: string;
  registrationId: string;
  encounterId: string;
  facilityId: string;
  status: LabOrderStatus;
  requiresSpecimen: boolean;
}

export interface LabOrderListResponse {
  message: string;
  statusCode: number;
  data: {
    total: number;
    totalPages: number;
    page: number;
    limit: number;
    data: LabOrderListItem[];
  };
}

export interface LabOrderDetails {
  _id: string;
  labOrderId: string;
  patientName: string;
  registrationId: string;
  visitId: string;
  encounterId: string;
  service: LabOrderService;
  facilityId: string;
  status: LabOrderStatus;
  sample?: Sample;
  result?: LabResult; // Populated if result entered
  report?: LabReport; // Populated if report generated
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LabOrderDetailsResponse {
  message: string;
  statusCode: number;
  data: LabOrderDetails;
}

export interface CollectSampleRequest {
  labOrderId: string;
  barcode: string;
  collectedAt: string;
  notes?: string;
}

export interface CollectSampleResponse {
  message: string;
  statusCode: number;
  data: {
    sample: Sample;
    orderStatus: LabOrderStatus;
  };
}

export interface EnterResultRequest {
  labOrderId: string;
  serviceCode: string;
  resultType: ResultType;
  resultValue: string;
  unit?: string;
  referenceRange?: string;
  remarks?: string;
}

export interface UpdateResultRequest {
  resultId: string;
  resultValue: string;
  unit?: string;
  referenceRange?: string;
  remarks?: string;
}

export interface VerifyResultRequest {
  resultId: string;
  notes?: string;
}

export interface ResultResponse {
  message: string;
  statusCode: number;
  data: {
    result: LabResult;
    orderStatus: LabOrderStatus;
  };
}

export interface GenerateReportRequest {
  labOrderId: string;
}

export interface GenerateReportResponse {
  message: string;
  statusCode: number;
  data: {
    report: LabReport;
    orderStatus: LabOrderStatus;
  };
}

export interface LabResultsByVisitResponse {
  message: string;
  statusCode: number;
  data: LabOrderDetails[];
}
