/**
 * Tenant and Facility data models for multitenancy
 */

export interface Tenant {
  id: string;
  name: string;
  code: string; // unique tenant code
  status: 'active' | 'inactive' | 'suspended';
  plan: 'free' | 'basic' | 'professional' | 'enterprise';
  
  // Contact information
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  
  // Billing
  billingAddress?: {
    line: string[];
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  
  // Settings
  settings: TenantSettings;
  
  // Features enabled for this tenant
  enabledFeatures: string[];
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  
  // Compliance
  dataRegion?: 'IN' | 'US' | 'EU' | 'AU';
  retentionPolicyYears?: number;
}

export interface TenantSettings {
  defaultLocale: string;
  defaultTimezone: string;
  dateFormat: string;
  timeFormat: string;
  
  // Patient registration defaults
  patientIdPrefix?: string;
  autoGeneratePatientId: boolean;
  requiredPatientFields: string[];
  
  // Security
  passwordPolicy?: {
    minLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumbers: boolean;
    requireSpecialChars: boolean;
    expiryDays?: number;
  };
  
  sessionTimeoutMinutes: number;
  mfaRequired: boolean;
  
  // Branding
  logo?: string;
  primaryColor?: string;
  secondaryColor?: string;
}

export interface Facility {
  id: string;
  tenantId: string;
  
  // Basic information
  name: string;
  code: string; // unique within tenant
  type: 'hospital' | 'clinic' | 'diagnostic-center' | 'pharmacy' | 'other';
  status: 'active' | 'inactive' | 'under-maintenance';
  
  // Contact & location
  address: {
    line: string[];
    city: string;
    state: string;
    postalCode: string;
    country: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };

  addressLine?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  
  phone: string;
  email: string;
  website?: string;
  
  // Operating details
  operatingHours?: {
    dayOfWeek: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
    openTime: string; // HH:mm
    closeTime: string; // HH:mm
  }[];
  
  emergencyContact?: string;
  
  // Settings (can override tenant defaults)
  settings?: Partial<TenantSettings>;
  
  // Facility-specific configuration
  departments?: string[];
  specializations?: string[];
  bedCapacity?: number;
  
  // Registration
  registrationConfig?: {
    enabledIdentifierTypes: string[];
    requiredFields: string[];
    customFields?: string[];
  };
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface TenantContext {
  tenant: Tenant;
  facility?: Facility;
  user?: {
    id: string;
    name: string;
    roles: string[];
  };
}
