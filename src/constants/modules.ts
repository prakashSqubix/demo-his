/**
 * Application Modules
 * 
 * Central definition of all modules in the system.
 * This should be kept in sync with the backend AppModules enum.
 */

export interface Module {
  id: string;
  name: string;
  description?: string;
}

export const MODULES: Module[] = [
  { id: "USERS", name: "Users", description: "User management and administration" },
  { id: "TENANCY", name: "Tenancy", description: "Multi-facility organization management" },
  { id: "PATIENTS", name: "Patients", description: "Patient registration and records" },
  { id: "EMPLOYEES", name: "Employees", description: "Employee management" },
  { id: "APPOINTMENT", name: "Appointments", description: "Appointment scheduling" },
  { id: "EMR", name: "EMR", description: "Electronic Medical Records" },
  { id: "IMS", name: "IMS", description: "Inventory Management System" },
  { id: "BILLING", name: "Billing", description: "Billing and invoicing" },
  { id: "DASHBOARD", name: "Dashboard", description: "Dashboard and analytics" },
  { id: "FACILITIES", name: "Facilities", description: "Facility management" },
  { id: "RBAC", name: "Roles & Permissions", description: "Role based access control" },
  { id: "LMS", name: "Lab Management", description: "Lab orders and processing" },
  { id: "ALL", name: "All Modules", description: "Fuconll system access" },
];

/**
 * Get module name by ID
 */
export const getModuleName = (moduleId: string): string => {
  return MODULES.find(m => m.id === moduleId)?.name || moduleId;
};

/**
 * Get module by ID
 */
export const getModule = (moduleId: string): Module | undefined => {
  return MODULES.find(m => m.id === moduleId);
};

/**
 * Check if a module ID is valid
 */
export const isValidModule = (moduleId: string): boolean => {
  return MODULES.some(m => m.id === moduleId);
};

/**
 * Module Mapping for Sequence Configuration
 * Maps module identifiers to their backend sequence configuration keys
 */
export const MODULE_MAPPING = {
  DASHBOARD: 'dashboard',
  PATIENTS: 'patient_registration',
  APPOINTMENTS: 'appointments',
  BILLING: 'bill',
  MEDICAL_RECORDS: 'medical_records',
  EMPLOYEES: 'employees',
  DEPARTMENTS: 'departments',
  FACILITIES: 'facilities',
  SERVICES: 'services',
  AUDIT: 'audit',
  SETTINGS: 'settings',
  RBAC: 'rbac',
  USERS: 'users',
  LMS: 'lms',
} as const;
