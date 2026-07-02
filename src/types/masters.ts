/**
 * Master data models for HMIS
 */

// Base master entity
export interface BaseMaster {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  description?: string;
  active: boolean;
  displayOrder?: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

// Identifier Type Master
export interface IdentifierTypeMaster extends BaseMaster {
  system: string; // FHIR system URL
  format?: string; // regex pattern for validation
  autoGenerate?: boolean;
  prefix?: string;
  exampleValue?: string;
}

// Department Master
export interface DepartmentMaster extends BaseMaster {
  facilityId?: string;
  departmentType: 'clinical' | 'administrative' | 'support';
  headOfDepartment?: string;
  location?: string;
  extension?: string;
  email?: string;
}

// Specialization Master
export interface SpecializationMaster extends BaseMaster {
  category: 'medical' | 'surgical' | 'diagnostic' | 'allied';
  parentSpecializationId?: string;
}

// Doctor Master
export interface DoctorMaster {
  id: string;
  tenantId: string;
  facilityIds: string[];
  
  // Personal details
  employeeId?: string;
  title: 'Dr' | 'Prof' | 'Mr' | 'Ms';
  firstName: string;
  lastName: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  
  // Contact
  phone: string;
  email: string;
  address?: string;
  
  // Professional details
  qualification: string[];
  licenseNumber: string;
  licenseIssuingAuthority?: string;
  licenseExpiryDate?: string;
  
  departmentId?: string;
  designation?: string;
  experience?: number; // years
  
  // Availability
  consultationFee?: number;
  status: 'active' | 'on-leave' | 'inactive';
  availableSlots?: {
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }[];
  
  // Timestamps
  joiningDate?: string;
  createdAt: string;
  updatedAt: string;
}

// Nurse Master
export interface NurseMaster {
  id: string;
  tenantId: string;
  facilityIds: string[];
  
  employeeId?: string;
  firstName: string;
  lastName: string;
  gender: 'male' | 'female' | 'other';
  
  phone: string;
  email: string;
  
  qualification: string[];
  licenseNumber: string;
  departmentId?: string;
  shift?: 'morning' | 'evening' | 'night' | 'rotating';
  status: 'active' | 'on-leave' | 'inactive';
  
  createdAt: string;
  updatedAt: string;
}

import { PayerType } from './payer';

// Payer/Insurance Master
export interface PayerMaster extends BaseMaster {
  payerType: PayerType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  
  // Contract details
  contractStartDate?: string;
  contractEndDate?: string;
  
  // Payment terms
  claimSubmissionUrl?: string;
  claimFormat?: 'EDI' | 'FHIR' | 'PDF';
  paymentTermsDays?: number;
}

// Insurance Plan Master
export interface InsurancePlanMaster {
  id: string;
  tenantId: string;
  payerId: string;
  
  planName: string;
  planCode: string;
  planType: 'individual' | 'family' | 'corporate';
  
  coverageAmount?: number;
  deductible?: number;
  copayPercentage?: number;
  
  coveredServices?: string[];
  exclusions?: string[];
  
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

// Service Master (OP/IP services)
export interface ServiceMaster extends BaseMaster {
  serviceCategory: 'consultation' | 'diagnostic' | 'procedure' | 'therapy' | 'other';
  departmentId?: string;
  
  // Pricing
  defaultPrice?: number;
  currency?: string;
  
  // Coding
  cptCode?: string;
  icdCode?: string;
  snomedCode?: string;
  
  // Duration
  defaultDurationMinutes?: number;
  
  // Availability
  availableForOP?: boolean;
  availableForIP?: boolean;
  requiresApproval?: boolean;
}

// Room/Ward Master
export interface RoomMaster {
  id: string;
  tenantId: string;
  facilityId: string;
  
  roomNumber: string;
  roomType: 'ward' | 'semi-private' | 'private' | 'icu' | 'emergency' | 'operation-theater';
  departmentId?: string;
  floor?: string;
  building?: string;
  
  bedCapacity: number;
  currentOccupancy: number;
  
  // Pricing
  dailyRate?: number;
  
  // Amenities
  amenities?: string[];
  
  status: 'available' | 'occupied' | 'maintenance' | 'reserved';
  createdAt: string;
  updatedAt: string;
}

// User/Employee Master
export interface UserMaster {
  id: string;
  tenantId: string;
  facilityIds: string[];
  
  username: string;
  email: string;
  phone: string;
  
  firstName: string;
  lastName: string;
  displayName?: string;
  
  roles: string[];
  permissions?: string[];
  
  employeeId?: string;
  department?: string;
  designation?: string;
  
  status: 'active' | 'inactive' | 'locked';
  
  // Security
  mfaEnabled: boolean;
  lastLogin?: string;
  passwordLastChanged?: string;
  
  createdAt: string;
  updatedAt: string;
}

// Generic master data list type
export type MasterDataType = 
  | 'identifier-type'
  | 'department'
  | 'specialization'
  | 'doctor'
  | 'nurse'
  | 'payer'
  | 'insurance-plan'
  | 'service'
  | 'room'
  | 'user'
  | 'diagnosis';

// Diagnosis Master
export interface DiagnosisMaster {
  id?: string;
  _id: string; // Backend ID
  icdCode: string;
  diagnosisName: string;
}
