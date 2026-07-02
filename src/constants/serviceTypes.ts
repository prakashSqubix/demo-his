/**
 * Service Type and Service Sub Type Constants
 * Used instead of API calls to service/distinct endpoint
 */

export enum ServiceType {
  PHARMACY = 'Pharmacy',
  LABORATORY = 'Laboratory',
  RADIOLOGY = 'Radiology',
  CONSULTATION = 'Consultation',
  PROCEDURE = 'Procedure',
  SURGERY = 'Surgery',
  INPATIENT_SERVICES = 'Inpatient Services',
  NURSING_SERVICES = 'Nursing Services',
  OPERATION_THEATRE = 'Operation Theatre',
  ICU_SERVICES = 'ICU Services',
  EMERGENCY = 'Emergency',
  AMBULANCE = 'Ambulance',
  PHYSIOTHERAPY = 'Physiotherapy',
  DIALYSIS = 'Dialysis',
  IMMUNIZATION = 'Immunization',
  PACKAGES = 'Packages',
  TELEMEDICINE = 'Telemedicine',
  DENTAL = 'Dental',
  OPHTHALMOLOGY = 'Ophthalmology',
  MEDICAL_DEVICES = 'Medical Devices',
  CONSUMABLES = 'Consumables',
}

export enum ServiceSubType {
  // Pharmacy / Consumables
  DRUG = 'Drug',
  INJECTION = 'Injection',
  DRESSING = 'Dressing',
  CATHETERIZATION = 'Catheterization',
  IV_LINE = 'IV Line',
  CONSUMABLE = 'Consumable',

  // Laboratory
  BIOCHEMISTRY = 'Biochemistry',
  HEMATOLOGY = 'Hematology',
  MICROBIOLOGY = 'Microbiology',
  SEROLOGY = 'Serology',
  HISTOPATHOLOGY = 'Histopathology',
  CLINICAL_PATHOLOGY = 'Clinical Pathology',

  // Radiology
  X_RAY = 'X-Ray',
  CT_SCAN = 'CT Scan',
  MRI = 'MRI',
  ULTRASOUND = 'Ultrasound',
  MAMMOGRAPHY = 'Mammography',
  DOPPLER = 'Doppler',

  // Consultation
  NEW_CONSULTATION = 'New Consultation',
  FOLLOW_UP_CONSULTATION = 'Follow-up Consultation',
  TELECONSULTATION = 'Teleconsultation',
  SPECIALIST_CONSULTATION = 'Specialist Consultation',
  EMERGENCY_CONSULTATION = 'Emergency Consultation',
  VIDEO_CONSULTATION = 'Video Consultation',
  SECOND_OPINION = 'Second Opinion',
  EYE_CONSULTATION = 'Eye Consultation',

  // Procedures
  MINOR_PROCEDURE = 'Minor Procedure',
  MAJOR_PROCEDURE = 'Major Procedure',
  DAY_CARE_PROCEDURE = 'Day Care Procedure',
  ENDOSCOPY = 'Endoscopy',
  EMERGENCY_PROCEDURE = 'Emergency Procedure',
  CRITICAL_CARE_PROCEDURES = 'Critical Care Procedures',

  // Surgery
  GENERAL_SURGERY = 'General Surgery',
  ORTHOPEDIC_SURGERY = 'Orthopedic Surgery',
  CARDIAC_SURGERY = 'Cardiac Surgery',
  NEURO_SURGERY = 'Neuro Surgery',
  ENT_SURGERY = 'ENT Surgery',

  // Inpatient / Beds
  GENERAL_WARD = 'General Ward',
  SEMI_PRIVATE_ROOM = 'Semi Private Room',
  PRIVATE_ROOM = 'Private Room',
  ICU_BED = 'ICU Bed',
  NICU_PICU_BED = 'NICU/PICU Bed',

  // Operation Theatre
  OT_CHARGES = 'OT Charges',
  ANESTHESIA_CHARGES = 'Anesthesia Charges',
  EQUIPMENT_CHARGES = 'Equipment Charges',

  // ICU / Emergency
  VENTILATOR_CHARGES = 'Ventilator Charges',
  MONITOR_CHARGES = 'Monitor Charges',
  OBSERVATION_CHARGES = 'Observation Charges',
  BASIC_LIFE_SUPPORT = 'Basic Life Support',
  ADVANCED_LIFE_SUPPORT = 'Advanced Life Support',
  PATIENT_TRANSFER = 'Patient Transfer',

  // Physiotherapy & Rehab
  PHYSIOTHERAPY_SESSION = 'Physiotherapy Session',
  REHABILITATION_PROGRAM = 'Rehabilitation Program',

  // Dialysis
  HEMODIALYSIS = 'Hemodialysis',
  PERITONEAL_DIALYSIS = 'Peritoneal Dialysis',

  // Immunization
  CHILD_VACCINATION = 'Child Vaccination',
  ADULT_VACCINATION = 'Adult Vaccination',

  // Packages
  HEALTH_CHECK_PACKAGE = 'Health Check Package',
  SURGICAL_PACKAGE = 'Surgical Package',

  // Dental
  CLEANING_AND_SCALING = 'Cleaning & Scaling',
  ROOT_CANAL = 'Root Canal',
  EXTRACTION = 'Extraction',

  // Ophthalmology
  IMPLANT = 'Implant',
}

/**
 * Mapping of service types to their corresponding sub-types
 */
export const SERVICE_TYPE_SUBTYPES: Record<ServiceType, ServiceSubType[]> = {
  [ServiceType.PHARMACY]: [
    ServiceSubType.DRUG,
    ServiceSubType.INJECTION,
  ],
  [ServiceType.CONSUMABLES]: [
    ServiceSubType.DRESSING,
    ServiceSubType.CATHETERIZATION,
    ServiceSubType.IV_LINE,
    ServiceSubType.CONSUMABLE,
  ],
  [ServiceType.LABORATORY]: [
    ServiceSubType.BIOCHEMISTRY,
    ServiceSubType.HEMATOLOGY,
    ServiceSubType.MICROBIOLOGY,
    ServiceSubType.SEROLOGY,
    ServiceSubType.HISTOPATHOLOGY,
    ServiceSubType.CLINICAL_PATHOLOGY,
  ],
  [ServiceType.RADIOLOGY]: [
    ServiceSubType.X_RAY,
    ServiceSubType.CT_SCAN,
    ServiceSubType.MRI,
    ServiceSubType.ULTRASOUND,
    ServiceSubType.MAMMOGRAPHY,
    ServiceSubType.DOPPLER,
  ],
  [ServiceType.CONSULTATION]: [
    ServiceSubType.NEW_CONSULTATION,
    ServiceSubType.FOLLOW_UP_CONSULTATION,
    ServiceSubType.TELECONSULTATION,
    ServiceSubType.SPECIALIST_CONSULTATION,
    ServiceSubType.EMERGENCY_CONSULTATION,
    ServiceSubType.VIDEO_CONSULTATION,
    ServiceSubType.SECOND_OPINION,
    ServiceSubType.EYE_CONSULTATION,
  ],
  [ServiceType.PROCEDURE]: [
    ServiceSubType.MINOR_PROCEDURE,
    ServiceSubType.MAJOR_PROCEDURE,
    ServiceSubType.DAY_CARE_PROCEDURE,
    ServiceSubType.ENDOSCOPY,
    ServiceSubType.EMERGENCY_PROCEDURE,
    ServiceSubType.CRITICAL_CARE_PROCEDURES,
  ],
  [ServiceType.SURGERY]: [
    ServiceSubType.GENERAL_SURGERY,
    ServiceSubType.ORTHOPEDIC_SURGERY,
    ServiceSubType.CARDIAC_SURGERY,
    ServiceSubType.NEURO_SURGERY,
    ServiceSubType.ENT_SURGERY,
  ],
  [ServiceType.INPATIENT_SERVICES]: [
    ServiceSubType.GENERAL_WARD,
    ServiceSubType.SEMI_PRIVATE_ROOM,
    ServiceSubType.PRIVATE_ROOM,
    ServiceSubType.ICU_BED,
    ServiceSubType.NICU_PICU_BED,
  ],
  [ServiceType.NURSING_SERVICES]: [],
  [ServiceType.OPERATION_THEATRE]: [
    ServiceSubType.OT_CHARGES,
    ServiceSubType.ANESTHESIA_CHARGES,
    ServiceSubType.EQUIPMENT_CHARGES,
  ],
  [ServiceType.ICU_SERVICES]: [
    ServiceSubType.VENTILATOR_CHARGES,
    ServiceSubType.MONITOR_CHARGES,
    ServiceSubType.OBSERVATION_CHARGES,
  ],
  [ServiceType.EMERGENCY]: [
    ServiceSubType.BASIC_LIFE_SUPPORT,
    ServiceSubType.ADVANCED_LIFE_SUPPORT,
    ServiceSubType.PATIENT_TRANSFER,
  ],
  [ServiceType.AMBULANCE]: [
    ServiceSubType.PATIENT_TRANSFER,
  ],
  [ServiceType.PHYSIOTHERAPY]: [
    ServiceSubType.PHYSIOTHERAPY_SESSION,
    ServiceSubType.REHABILITATION_PROGRAM,
  ],
  [ServiceType.DIALYSIS]: [
    ServiceSubType.HEMODIALYSIS,
    ServiceSubType.PERITONEAL_DIALYSIS,
  ],
  [ServiceType.IMMUNIZATION]: [
    ServiceSubType.CHILD_VACCINATION,
    ServiceSubType.ADULT_VACCINATION,
  ],
  [ServiceType.PACKAGES]: [
    ServiceSubType.HEALTH_CHECK_PACKAGE,
    ServiceSubType.SURGICAL_PACKAGE,
  ],
  [ServiceType.TELEMEDICINE]: [
    ServiceSubType.TELECONSULTATION,
    ServiceSubType.VIDEO_CONSULTATION,
  ],
  [ServiceType.DENTAL]: [
    ServiceSubType.CLEANING_AND_SCALING,
    ServiceSubType.ROOT_CANAL,
    ServiceSubType.EXTRACTION,
  ],
  [ServiceType.OPHTHALMOLOGY]: [
    ServiceSubType.IMPLANT,
  ],
  [ServiceType.MEDICAL_DEVICES]: [],
};

/**
 * Get all service types as array of strings
 */
export const getServiceTypes = (): string[] => {
  return Object.values(ServiceType);
};

/**
 * Get service sub-types for a given service type
 */
export const getServiceSubTypes = (serviceType: string): string[] => {
  return SERVICE_TYPE_SUBTYPES[serviceType as ServiceType] || [];
};

/**
 * Map readable service type to backend item type enum
 */
export const mapServiceTypeToBackendItemType = (serviceType: string): string => {
  const typeMap: Record<string, string> = {
    [ServiceType.PHARMACY]: 'Pharmacy',
    'Drug': 'Pharmacy', // Handle sub-types if passed occasionally
    
    [ServiceType.LABORATORY]: 'Diagnostics',
    [ServiceType.RADIOLOGY]: 'Diagnostics',
    
    [ServiceType.CONSULTATION]: 'Consultation',
    [ServiceType.TELEMEDICINE]: 'Consultation',
    
    [ServiceType.PROCEDURE]: 'Procedure',
    [ServiceType.SURGERY]: 'Procedure',
    [ServiceType.DENTAL]: 'Procedure',
    [ServiceType.OPHTHALMOLOGY]: 'Procedure',
    [ServiceType.DIALYSIS]: 'Procedure',
    
    [ServiceType.NURSING_SERVICES]: 'Nursing',
    [ServiceType.PHYSIOTHERAPY]: 'Nursing', // Often grouped or separate/OTHER
    
    [ServiceType.INPATIENT_SERVICES]: 'Bed Charges', // Or ADMISSION depending on implementation
    [ServiceType.ICU_SERVICES]: 'Bed Charges',
    
    [ServiceType.CONSUMABLES]: 'Consumables',
    [ServiceType.MEDICAL_DEVICES]: 'Consumables',
    
    // Add explicitly known backend enums as keys to support pass-through
    'PHARMACY': 'Pharmacy',
    'DIAGNOSTICS': 'Diagnostics',
    'CONSULTATION': 'Consultation',
    'PROCEDURE': 'Procedure',
    'NURSING': 'Nursing',
    'BED_CHARGES': 'Bed Charges',
    'CONSUMABLES': 'Consumables',
    'ADMISSION': 'Admission',
    'OTHER': 'Other',
    
    // Additional pass-throughs not covered by Enums directly or different casing
    'Diagnostics': 'Diagnostics',
    'Nursing': 'Nursing',
    'Bed Charges': 'Bed Charges',
    'Admission': 'Admission',
    'Other': 'Other',
    'Misc': 'Misc'
  };

  return typeMap[serviceType] || 'Other';
};