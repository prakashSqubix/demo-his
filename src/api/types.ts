/**
 * Common API Types
 * 
 * Shared type definitions used across API modules
 */

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T = any> {
  message: string;
  statusCode: number;
  data: T;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Authentication Types
 */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  // Add any other fields if needed, usually just a message
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface BillingConfig {
  tariffEnabled: boolean;
  manualPricingAllowed: boolean;
  supportedVisitTypes: string[];
  allowVisitConversion: boolean;
  billingCurrency: string;
  autoGenerateBill: boolean;
  requireBillApproval: boolean;
  defaultGSTPercentage: number;
  billNumberPrefix: string;
  allowDiscount: boolean;
  maxDiscountPercentage: number;
  allowTaxItemBilling: boolean;
  defaultGSTBilling: boolean;
}

export interface AppointmentConfig {
  maxFollowUpDays?: number;
  maxFollowupAllowed?: number;
  followUpEnabled?: boolean;
}

export interface Facility {
  facilityId: number;
  name: string;
  facilityImage?: string | null;
  email?: string;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pinCode?: string | null;
  billingConfig?: BillingConfig;
  appointmentConfig?: AppointmentConfig;
}

export interface UserRole {
  id: string;
  roleName: string;
  roleId?: string;
  roleType?: RoleType;
}

export interface Tenant {
  tenantId: number;
  name: string;
  employeeId: string;
  roles: UserRole[];
  facilities: Facility[];
  tenantImage?: string;
}

export interface LoginResponse {
  userId: string;
  fullName: string;
  accessToken?: string;
  refreshToken?: string;
  tenantSelectionToken?: string;
  facilitySelectionToken?: string;
  tenants?: Tenant[];
  facilities?: Facility[];
  tenantId?: number;
  tenantName?: string;
  tenantImage?: string;
  facilityId?: number;
  roleSelectionToken?: string;
  roles?: UserRole[];
}

export interface SelectTenantRequest {
  userId: string;
  tenantId: number;
}

export interface SelectTenantResponse {
  userId: string;
  tenantId: number;
  tenant?: Tenant;
  facility?: Facility;
  facilities?: Facility[];
  roles?: UserRole[];
  accessToken?: string;
  refreshToken?: string;
  facilitySelectionToken?: string;
}

export interface SelectFacilityRequest {
  userId: string;
  tenantId: number;
  facilityId: number;
}

export interface SelectFacilityResponse {
  userId: string;
  tenantId: number;
  facilityId: number;
  fullName?: string;
  roleSelectionToken?: string;
  tenant?: Tenant;
  facility?: Facility;
  roles?: UserRole[];
  accessToken?: string;
  refreshToken?: string;
}

export interface SelectRoleRequest {
  userId: string;
  tenantId: number;
  facilityId: number;
  roleName: string;
}

export interface SelectRoleResponse {
  userId: string;
  fullName: string;
  accessToken: string;
  refreshToken?: string;
  tenant: SwitchFacilityTenant;
  facility: Facility;
  role: {
    id: string;
    roleName: string;
  };
}

export interface SwitchFacilityRequest {
  facilityId: number;
}

export interface SwitchFacilityTenant {
  name: string;
  tenantId: string;
  employeeId: string;
}

export interface SwitchFacilityResponse {
  userId: string;
  accessToken: string;
  refreshToken?: string;
  tenant: SwitchFacilityTenant;
  facility: Facility;
  roles: UserRole[];
}

export interface SwitchRoleRequest {
  roleName: string;
}

export interface SwitchRoleResponse {
  userId: string;
  fullName?: string;
  accessToken: string;
  tenant: SwitchFacilityTenant;
  facility: Facility;
  role: {
    id: string;
    roleName: string;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

/**
 * RBAC Types
 */
export enum RoleType {
  ROOT_USER = 'ROOT USER',
  ADMIN = 'ADMIN',
  FRONT_DESK = 'FRONT DESK',
  BILLING_ADMIN = 'BILLING ADMIN',
  NURSE = 'NURSE',
  DOCTOR = 'DOCTOR',
  IT_SUPPORT = 'IT SUPPORT',
  IT_ADMIN = 'IT ADMIN',
  MANAGER = 'MANAGER',
  LAB_TECHNICIAN = 'LAB TECHNICIAN',
  STAFF = 'STAFF',
  PHARMACIST = 'PHARMACIST',
  RADIOLOGIST = 'RADIOLOGIST',
}

export type AccessType = 'READ' | 'WRITE' | 'DELETE' | 'UPDATE';

export interface DataScope {
  type: string;
  description?: string;
  filterBy?: string;
  facilityRestricted?: boolean;
}

export interface SectionPermission {
  sectionName: string;
  access: AccessType[];
}

export interface SubModulePermission {
  subModuleName: string;
  access: AccessType[];
  dataScope?: DataScope;
  sectionPermissions?: SectionPermission[];
}

export interface Permission {
  module: string;
  access: AccessType[]; // Changed from 'actions' to 'access' to match API
  maskingDataVisibility?: boolean;
  dataScope?: DataScope;
  subModules?: SubModulePermission[];
}

export interface Restriction {
  module: string;
  subModule?: string;
  restrictedAccess: AccessType[];
  reason?: string;
  appliesTo?: string;
}

export interface RoleDetails {
  _id: string;
  roleName: string; // Changed from 'name' to 'roleName' to match API
  permissions: Permission[];
  restrictions?: Restriction[];
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetRoleResponse {
  _id: string;
  roleName: string;
  permissions: Permission[];
  restrictions?: Restriction[];
  isDeleted?: boolean;
}

export interface GetOwnRoleResponse {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  data: Role[];
}

export interface CreateRoleRequest {
  roleName: string;
  roleType?: RoleType;
  permissions: Permission[];
}

export interface CreateRoleResponse {
  _id: string;
  roleName: string;
  permissions: Permission[];
}

export interface Role {
  id?: string; // Optional for compatibility
  _id: string;
  roleName: string;
  roleType?: RoleType;
  permissions: Permission[];
  restrictions?: Restriction[];
  createdAt?: string;
  updatedAt?: string;
  isDeleted?: boolean;
}

/**
 * Facility Types
 */
export interface FacilityProperties {
  bedCount?: number;
  emergencyAvailable?: boolean;
  [key: string]: any; // Allow additional properties
}

export interface Address {
  addressLine: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
}

export interface CreateFacilityRequest {
  name: string;
  email: string;
  phone?: string;
  address?: Address;
  properties?: FacilityProperties;
  billingConfig?: BillingConfig;
  appointmentConfig?: AppointmentConfig;
  isActive?: boolean;
  isDeleted?: boolean;
  facilityImage?: string;
}

export interface FacilityData {
  facilityId: number;
  name: string;
  address?: Address | null;
  phone?: string;
  email: string;
  properties?: FacilityProperties | null;
  billingConfig?: BillingConfig;
  appointmentConfig?: AppointmentConfig;
  isActive: boolean;
  isDeleted?: boolean | null;
  createdAt: string;
  contactNumber?: string;
  _id: string;
  facilityImage?: string;
}

export interface CreateFacilityResponse {
  message: string;
  statusCode: number;
  data: FacilityData;
}

export interface UpdateFacilityRequest {
  name?: string;
  email?: string;
  phone?: string;
  address?: Address | null;
  properties?: FacilityProperties | null;
  billingConfig?: BillingConfig;
  appointmentConfig?: AppointmentConfig;
  isActive?: boolean | null;
  isDeleted?: boolean | null;
  contactNumber?: string;
  facilityImage?: string;
}

export interface UpdateFacilityResponse {
  message: string;
  statusCode: number;
  data: FacilityData;
}

export interface UpdateFacilityStatusRequest {
  isActive: boolean;
}

export interface UpdateFacilityStatusResponse {
  message: string;
  statusCode: number;
  data: FacilityData;
}

export interface DeleteFacilityResponse {
  message: string;
  statusCode: number;
  data: FacilityData;
}

/**
 * User Management Types
 */
export interface UserData {
  _id: string;
  employeeId?: string;
  email: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  phone?: string;
  mobile?: string;
  roles: UserRole[];
  isActive: boolean;
  isAdmin: boolean;
  isExternalUser?: boolean;
  facilities: Facility[];
  tenants?: Tenant[];
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRequest {
  employeeId?: string;
  email: string;
  password: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  mobile?: string;
  phone?: string;
  roles?: UserRole[];
  isActive?: boolean;
  isAdmin?: boolean;
  facilities?: Facility[];
  isExternalUser?: boolean;
  tenants?: Tenant[];
}

export interface CreateUserResponse {
  data: {
    acknowledged: boolean;
    insertedId: string;
  };
}

export interface GetAllUsersParams extends PaginationParams {
  search?: string;
  isActive?: boolean;
  facilityId?: number;
}

export interface GetAllUsersResponse {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  data: UserData[];
}

export interface GetUserByIdResponse {
  data: UserData;
}

export interface UpdateUserRequest {
  employeeId?: string;
  email?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  phone?: string;
  mobile?: string;
  roles?: UserRole[];
  isActive?: boolean;
  isAdmin?: boolean;
  facilities?: Facility[];
  isExternalUser?: boolean;
  tenants?: Tenant[];
}

export interface UpdateUserResponse {
  success: boolean;
  message: string;
  data: UserData;
}

export interface DeleteUserResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    deleted: boolean;
    deletedAt: string;
  };
}

/**
 * Patient Search Types
 */
export interface PatientSearchRequest {
  query?: string;
  name?: string;
  phone?: string;
  id?: string;
  page?: number;
  limit?: number;
}

export interface PatientSearchResponse {
  patients: any[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Appointment Types
 */
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';

export interface Doctor {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  doctorId: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  facilityId: number;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentRequest {
  patientId: string;
  doctorId: string;
  facilityId: number;
  date: string;
  startTime: string;
  endTime: string;
  reason?: string;
  notes?: string;
}

export interface UpdateAppointmentRequest {
  date?: string;
  startTime?: string;
  endTime?: string;
  status?: AppointmentStatus;
  reason?: string;
  notes?: string;
}

export interface GetAppointmentsParams {
  date?: string;
  doctorId?: string;
  patientId?: string;
  status?: AppointmentStatus;
  facilityId?: number;
  page?: number;
  limit?: number;
}

export interface GetSlotsParams {
  doctorId: string;
  date: string;
  facilityId: number;
}

/**
 * Schedule Types
 */
export interface WorkingHours {
  start: string;
  end: string;
  slotDuration: number;
  slotsBeforeBreak: number;
  breakDuration: number;
  maxAppointments: number;
  overBooking: number;
}

export interface FacilityDetailsForSchedule {
  facilityId: string;
  facilityName: string;
}

export interface EmployeeDetailsForSchedule {
  employeeName: string;
  employeeId: string;
}

export interface TenantDetailsForSchedule {
  tenantId: string;
  tenantName: string;
}

export interface DepartmentDetailsForSchedule {
  departmentId: string;
  departmentName: string;
}

export interface CreateScheduleRequest {
  tenantDetails: TenantDetailsForSchedule;
  facilityDetails: FacilityDetailsForSchedule;
  employeeDetails: EmployeeDetailsForSchedule;
  departmentDetails: DepartmentDetailsForSchedule;
  daysOfWeek: string[];
  workingHours: WorkingHours[];
  lunchStart: string;
  lunchEnd: string;
}

export interface CreateScheduleResponse {
  message: string;
  statusCode: number;
  data: any;
}

export interface Schedule {
  _id: string;
  tenantDetails: TenantDetailsForSchedule;
  facilityDetails: FacilityDetailsForSchedule;
  employeeDetails: EmployeeDetailsForSchedule;
  departmentDetails?: DepartmentDetailsForSchedule;
  daysOfWeek: string[];
  workingHours: WorkingHours[];
  lunchStart: string;
  lunchEnd: string;
  scheduleId?: string;
}

export interface GetAllSchedulesParams {
  tenantId?: string;
  facilityId?: string;
  employeeId?: string;
  page?: number;
  limit?: number;
}

export interface GetAllSchedulesResponse {
  message: string;
  statusCode: number;
  data: {
    total: number;
    totalPages: number;
    page: number;
    limit: number;
    data: Schedule[];
  };
}

export interface GetScheduleByIdResponse {
  message: string;
  statusCode: number;
  data: Schedule;
}

export interface UpdateScheduleRequest {
  daysOfWeek: string[];
  workingHours: WorkingHours[];
  lunchStart: string;
  lunchEnd: string;
}

export interface UpdateScheduleResponse {
  message: string;
  statusCode: number;
  data: Schedule;
}

export interface GenerateSlotsRequest {
  tenantId: string;
  facilityId: string;
  employeeId: string;
  appointmentDate: string; // DD-MM-YYYY
  departmentId?: string; // Optional filter by department
}

export interface GeneratedSlot {
  tenantDetails: TenantDetailsForSchedule;
  employeeDetails: EmployeeDetailsForSchedule;
  facilityDetails: FacilityDetailsForSchedule;
  departmentDetails?: DepartmentDetailsForSchedule;
  date: string;
  startTime: string;
  endTime: string;
  status: 'available' | 'booked' | 'blocked';
  capacity?: number;
  appointmentId: string | null;
  bookedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateSlotsResponse {
  message: string;
  statusCode: number;
  data: {
    schedule: Schedule;
    generated: {
      allSlots: GeneratedSlot[];
    };
  };
}

export interface CreateAppointmentPayload {
  tenantDetails: { tenantId: string; tenantName: string };
  facilityDetails: { facilityId: string; facilityName: string };
  employeeDetails: { employeeId: string; employeeName: string };
  departmentDetails?: { departmentId: string; departmentName: string };
  date: string;
  startTime: string;
  endTime: string;
  patientRegistrationId?: string;
  prefix: string;
  isExistingPatient: boolean;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  phone: string;
  appointmentMode: 'APPOINTMENT' | 'WALK_IN';
  encounterType: string;
}

/**
 * Tenant Configuration Types
 */
export interface TenantProperties {
  bedCount?: number;
  emergencyAvailable?: boolean;
  noOfFacility?: number;
  [key: string]: any;
}

export interface TenantAddress {
  addressLine: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
}

export interface TenantData {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: TenantAddress;
  properties: TenantProperties;
  tenantImage?: string;
  isMultiFacility: boolean;
  isActive: boolean;
  createdAt: string;
  tenantSchema: string;
  tenantBucket: string;
  isDeleted: boolean;
}

export interface GetTenantResponse {
  message: string;
  statusCode: number;
  data: TenantData;
}

export interface UpdateTenantRequest {
  name?: string;
  email?: string;
  tenantImage?: string;
  phone?: string;
  address?: TenantAddress;
  properties?: TenantProperties;
  tenantSchema?: string;
  tenantBucket?: string;
  isMultiFacility?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface UpdateTenantResponse {
  message: string;
  statusCode: number;
  data: TenantData;
}

export interface Sequence {
  _id: string;
  prefix?: string;
  suffix?: string;
  padding?: number;
  resetType?: string;
  createdAt: string;
}

export interface GetSequencesResponse {
  message: string;
  statusCode: number;
  data: {
    total: number;
    totalPages: number;
    page: number;
    limit: number;
    data: Sequence[];
  };
}

export interface UpdateSequenceRequest {
  resetType?: string;
  padding?: number;
  prefix?: string;
  suffix?: string;
}

export interface UpdateSequenceQueryParams {
  module: string;
  sectionWide: string;
  facilityId?: string;
}

export interface CreateSequenceRequest {
  resetType?: string;
  padding?: number;
  prefix?: string;
  suffix?: string;
}

export interface CreateSequenceQueryParams {
  module: string;
  sectionWide: string;
  facilityId?: string;
}

/**
 * Visit History Types
 */
export interface VisitHistoryEntry {
  _id: string;
  facilityDetails?: {
    facilityId: string;
    facilityName: string;
  };
  employeeDetails?: {
    employeeId: string;
    employeeName: string;
  };
  visitDate: string;
  checkInTime: string;
  visitStatus?: 'DRAFT' | 'SIGNED';
}

export interface LatestVisitHistoryResponse {
  message: string;
  statusCode: number;
  data: {
    latestVisit: string;
    history: VisitHistoryEntry[];
  };
}
