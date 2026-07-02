/**
 * Form Configuration Engine types
 * Allows dynamic form building with FHIR mapping
 */

export type FieldType = 
  | 'text'
  | 'number'
  | 'email'
  | 'phone'
  | 'date'
  | 'datetime'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'textarea'
  | 'address'
  | 'identifier'
  | 'file'
  | 'section-header';

export interface ValidationRule {
  type: 'required' | 'pattern' | 'min' | 'max' | 'minLength' | 'maxLength' | 'custom';
  value?: string | number;
  message: string;
  customValidator?: string; // function name for custom validation
}

export interface ConditionalVisibility {
  dependsOn: string; // field name
  operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'isEmpty' | 'isNotEmpty';
  value?: any;
}

export interface SelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
  group?: string;
}

export interface FHIRMapping {
  path: string; // e.g., "Patient.name[0].family" or "Patient.identifier[0].value"
  extensionUrl?: string; // if this maps to a FHIR extension
  transform?: 'uppercase' | 'lowercase' | 'trim' | 'date-format' | 'custom';
  transformFunction?: string; // custom transform function name
  arrayIndex?: number | 'append'; // for array fields
  conditionalMapping?: {
    condition: string; // field name to check
    mappings: Record<string, string>; // condition value -> FHIR path
  };
}

export interface FormField {
  id: string;
  name: string; // field name for form state
  label: string;
  type: FieldType;
  placeholder?: string;
  helpText?: string;
  defaultValue?: any;
  
  // Layout
  gridColumn?: number; // 1-12 for grid layout
  gridRow?: number;
  className?: string;
  
  // Validation
  validations?: ValidationRule[];
  
  // Conditional visibility
  conditionalVisibility?: ConditionalVisibility[];
  
  // Field-specific options
  options?: SelectOption[]; // for select, radio, multiselect
  multiple?: boolean; // for select
  rows?: number; // for textarea
  accept?: string; // for file input
  min?: number | string;
  max?: number | string;
  step?: number;
  
  // FHIR mapping
  fhirMapping?: FHIRMapping;
  
  // Address field specific (if type === 'address')
  addressFields?: {
    line: boolean;
    city: boolean;
    state: boolean;
    postalCode: boolean;
    country: boolean;
  };
  
  // Identifier field specific (if type === 'identifier')
  identifierConfig?: {
    systemField?: string; // which field determines the identifier system
    typeField?: string;
    autoGenerate?: boolean;
  };
  
  disabled?: boolean;
  readonly?: boolean;
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  fields: FormField[];
  conditionalVisibility?: ConditionalVisibility[];
  gridColumns?: number; // number of columns in this section (default 12)
}

export interface FormConfig {
  id: string;
  tenantId: string;
  facilityId?: string;
  
  formType: 'patient-registration' | 'appointment' | 'clinical-note' | 'custom';
  name: string;
  version: string;
  description?: string;
  
  // Form structure
  sections: FormSection[];
  
  // Global settings
  settings: {
    showProgressBar?: boolean;
    allowSaveAsDraft?: boolean;
    requireAllSections?: boolean;
    submitButtonText?: string;
    cancelButtonText?: string;
    enableAutoSave?: boolean;
    autoSaveIntervalSeconds?: number;
  };
  
  // FHIR resource this form creates/updates
  targetResource?: 'Patient' | 'Encounter' | 'Observation' | 'Condition' | 'Procedure';
  
  // Metadata
  status: 'draft' | 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  publishedAt?: string;
}

export interface FormSubmission {
  id: string;
  formConfigId: string;
  tenantId: string;
  facilityId?: string;
  
  // Form data (raw key-value pairs)
  data: Record<string, any>;
  
  // Generated FHIR resource
  fhirResource?: any; // Patient or other resource type
  
  // Submission metadata
  submittedBy: string;
  submittedAt: string;
  status: 'draft' | 'submitted' | 'validated' | 'error';
  validationErrors?: {
    field: string;
    message: string;
  }[];
  
  // Audit
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Runtime form state type
 */
export interface FormState {
  values: Record<string, any>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  isDirty: boolean;
  isValid: boolean;
  isSubmitting: boolean;
}
