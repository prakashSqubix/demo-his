/**
 * API Modules Index
 * 
 * Centralized export point for all API modules.
 * Import API functions from here to maintain clean imports throughout the application.
 * 
 * Usage:
 * import { rbacApi } from '@/api/modules';
 * 
 * const roles = await rbacApi.getRoles();
 */

export { authApi } from './auth';
export { rbacApi } from './rbac';
export { patientApi } from './patient';
export { facilityApi } from './facility';
export { usersApi } from './users';
export { appointmentsApi } from './appointments';
export { employeeApi } from './employee';
export { tenantApi } from './tenant';
export { departmentApi } from './department';
export { dashboardApi } from './dashboard';
export { squmedAIApi } from './squmedAI';
export { audioService } from './audioService';
export { auditApi } from './audit';

// Future module exports will go here:
export { billingApi } from './billing';
export { emrApi } from './emr';
export { servicesApi } from './services';
export { payerApi } from './payer';
export { pharmacyApi } from './pharmacy';
export { lmsApi } from './lms';
export { diagnosisApi } from './diagnosis';
export { reportBuilderApi } from './reportBuilder';
