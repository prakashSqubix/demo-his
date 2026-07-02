/**
 * FHIR R4 Patient Resource
 * http://hl7.org/fhir/R4/patient.html
 */

import type {
  Identifier,
  HumanName,
  ContactPoint,
  Address,
  CodeableConcept,
  Reference,
  Attachment,
  Extension,
  Meta,
  AdministrativeGender,
  Period,
} from './common';

export interface PatientContact {
  relationship?: CodeableConcept[];
  name?: HumanName;
  telecom?: ContactPoint[];
  address?: Address;
  gender?: AdministrativeGender;
  organization?: Reference;
  period?: Period;
}

export interface PatientCommunication {
  language: CodeableConcept;
  preferred?: boolean;
}

export interface PatientLink {
  other: Reference;
  type: 'replaced-by' | 'replaces' | 'refer' | 'seealso';
}

import type { FileAttachment } from '@/types/patientRegistration';

export interface Patient {
  resourceType: 'Patient';
  id?: string;
  meta?: Meta;
  implicitRules?: string;
  language?: string;
  text?: {
    status: 'generated' | 'extensions' | 'additional' | 'empty';
    div: string;
  };
  
  // Extensions for custom fields
  extension?: Extension[];
  
  // Core Patient fields
  identifier?: Identifier[];
  active?: boolean;
  name?: HumanName[];
  telecom?: ContactPoint[];
  gender?: AdministrativeGender;
  birthDate?: string; // date (YYYY-MM-DD)
  deceasedBoolean?: boolean;
  deceasedDateTime?: string;
  address?: Address[];
  maritalStatus?: CodeableConcept;
  multipleBirthBoolean?: boolean;
  multipleBirthInteger?: number;
  photo?: Attachment[];
  contact?: PatientContact[];
  communication?: PatientCommunication[];
  generalPractitioner?: Reference[];
  managingOrganization?: Reference;
  link?: PatientLink[];

  // Custom HMIS fields for file uploads
  profilePic?: string;
  attachments?: FileAttachment[];
  createdAt?: string; // ISO DateTime string
}

/**
 * Common extension URLs for patient registration
 */
export const PATIENT_EXTENSIONS = {
  ETHNICITY: 'http://hl7.org/fhir/StructureDefinition/patient-ethnicity',
  RELIGION: 'http://hl7.org/fhir/StructureDefinition/patient-religion',
  OCCUPATION: 'http://hospital.example/fhir/StructureDefinition/occupation',
  BLOOD_GROUP: 'http://hospital.example/fhir/StructureDefinition/blood-group',
  NATIONALITY: 'http://hl7.org/fhir/StructureDefinition/patient-nationality',
  EMERGENCY_CONTACT: 'http://hospital.example/fhir/StructureDefinition/emergency-contact',
  PREFERRED_CONTACT_TIME: 'http://hospital.example/fhir/StructureDefinition/preferred-contact-time',
  REGISTRATION_SOURCE: 'http://hospital.example/fhir/StructureDefinition/registration-source',
  INSURANCE_DETAILS: 'http://hospital.example/fhir/StructureDefinition/insurance-details',
} as const;

/**
 * Common identifier systems
 */
export const IDENTIFIER_SYSTEMS = {
  MRN: 'http://hospital.example/mrn',
  NATIONAL_ID: 'http://hospital.example/national-id',
  PASSPORT: 'http://hospital.example/passport',
  INSURANCE_ID: 'http://hospital.example/insurance-id',
  DRIVING_LICENSE: 'http://hospital.example/driving-license',
} as const;

/**
 * Helper type for patient search parameters
 */
export interface PatientSearchParams {
  name?: string;
  family?: string;
  given?: string;
  identifier?: string;
  telecom?: string;
  birthdate?: string;
  gender?: AdministrativeGender;
  address?: string;
  'address-city'?: string;
  'address-state'?: string;
  'address-postalcode'?: string;
  active?: boolean;
  _count?: number;
  _offset?: number;
}
