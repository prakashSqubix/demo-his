/**
 * Patient Registration Types
 * Types for the patient registration API
 */

export interface FileAttachment {
  filename: string;
  url: string;
  thumbnailUrl?: string;
  size: number;
  mimeType: string;
}

export interface IdentityItem {
  proofType: string;
  idDocument: string;
  idNumber: string;
  attachment?: FileAttachment | string;
  isVerified?: boolean;
}

import { PayerType } from './payer';

export interface PatientRegistrationRequest {
  firstName: string;
  middleName?: string;
  lastName: string;
  dob: string;
  gender: string;
  phone: string;
  email?: string;
  facilityId: number;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  payerName?: string;
  payerId?: string;
  payerType?: PayerType;
  primaryDoctor?: string;
  referringDoctor?: string;
  policyNumber?: string;
  groupNumber?: string;
  insuranceExpiry?: string;
  maritalStatus?: string;
  bloodGroup?: string;
  age: number;
  profilePic?: string;
  attachments?: FileAttachment[];
  identityProofs?: IdentityItem[];
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  parentName?: string;
  spouseName?: string;
}

export interface PatientRegistrationResponse {
  message: string;
  statusCode: number;
  data: {
    registrationId: string;
    firstName: string;
    lastName: string;
    [key: string]: any;
  };
}
