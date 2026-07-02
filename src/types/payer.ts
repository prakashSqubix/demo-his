/**
 * Payer Domain Types
 */

export enum PayerType {
  SELF_PAY = 'SELF_PAY',
  INSURANCE = 'INSURANCE',
  TPA = 'TPA',
  CORPORATE = 'CORPORATE',
  GOVERNMENT = 'GOVERNMENT',
  NGO = 'NGO',
}

/**
 * Payer Category Enum
 * Subcategory of payer
 */
export enum PayerCategory {
  PRIVATE = 'PRIVATE',
  PUBLIC = 'PUBLIC',
  GOVERNMENT = 'GOVERNMENT',
  INTERNATIONAL = 'INTERNATIONAL',
}

/**
 * Claim Submission Mode Enum
 * How claims are submitted to payer
 */
export enum ClaimSubmissionMode {
  E_CLAIM = 'E-CLAIM',
  MANUAL = 'MANUAL',
  EDI = 'EDI',
  API = 'API',
}

/**
 * Remittance Mode Enum
 * How payer sends payment
 */
export enum RemittanceMode {
  NEFT = 'NEFT',
  RTGS = 'RTGS',
  CHEQUE = 'CHEQUE',
  CASH = 'CASH',
  UPI = 'UPI',
  ONLINE = 'ONLINE',
}

/**
 * Payer Entity
 * Complete payer information from payer-master API
 */
export interface Payer {
  _id: string;
  payerId: string;
  payerCode: string;
  payerName: string;
  payerType: string;
  payerCategory: string;
  isActive: boolean;
  supportsCashless: boolean;
  supportsReimbursement: boolean;
  preauthRequiredDefault: boolean;
  claimSubmissionMode: string;
  ediPayerId?: string | number;
  clearinghouseRequired: boolean;
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string | null;
  contactPerson?: string | null;
  paymentTermsDays: number;
  remittanceMode?: string;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  bankBranch?: string | null;
  notes?: string;
  metadata?: any | null;
  createdAt: string;
  updatedAt: string;
  version: number;
  isDefaultPayer?: boolean;
}

/**
 * API Response for Get All Payers
 */
export interface GetAllPayersResponse {
  message: string;
  statusCode: number;
  data: Payer[];
}
