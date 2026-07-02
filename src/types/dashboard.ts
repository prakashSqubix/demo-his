/**
 * Dashboard Module Types
 * 
 * Type definitions for dashboard configuration, cards, and API contracts
 */

export type DashboardLevel = 'user' | 'facility' | 'tenant';

export type CardType = 
  | 'metric' 
  | 'chart' 
  | 'table' 
  | 'list' 
  | 'custom'
  | 'count'
  | 'today-count'
  | 'this-week-count'
  | 'this-month-count'
  | 'appointment-total-count'
  | 'tenant-total-patient-count'
  | 'gender-tenant-count'
  | 'this-month-vs-last-month'
  | 'this-week-vs-last-week'
  | 'today-vs-yesterday'
  | 'recent-patients';

/**
 * Recent patient data item
 */
export interface RecentPatientData {
  registrationId: string;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  gender: string | null;
  age: number | null;
}

/**
 * Simple count data item (may include facilityId)
 */
export interface SimpleCountData {
  count: number;
  facilityId?: number | string;
}
export interface InputSchemaField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'select' | 'multiselect';
  label: string;
  required?: boolean;
  default?: any;
  options?: Array<{ label: string; value: string | number }>;
  placeholder?: string;
  description?: string;
  min?: number;
  max?: number;
}

/**
 * Input schema for card configuration
 */
export interface InputSchema {
  fields: InputSchemaField[];
}

/**
 * Card catalog item from GET /dashboard/all-card-data
 */
export interface CardCatalogItem {
  _id: string;
  name: string;
  type: CardType;
  description?: string;
  inputSchema?: InputSchema;
  category?: string;
  icon?: string;
}

/**
 * Configured card input for POST/PATCH requests
 */
export interface ConfiguredCardInput {
  cardId: string;
  inputValue: Record<string, any>;
}

/**
 * Dashboard configuration request body
 */
export interface DashboardConfigRequest {
  cards: ConfiguredCardInput[];
  level: DashboardLevel;
}

/**
 * Dashboard configuration response
 */
export interface DashboardConfigResponse {
  dashboardId: string;
  level: DashboardLevel;
  totalCards: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Gender count data item
 */
export interface GenderCountData {
  count: number;
  gender: 'Male' | 'Female' | string;
}

/**
 * Facility count data item
 */
export interface FacilityCountData {
  count: number;
  facilityId: number | string;
}

/**
 * Simple count data item (may include facilityId)
 */
export interface SimpleCountData {
  count: number;
  facilityId?: number | string;
}

/**
 * Comparison data item (month vs month, week vs week, day vs day)
 * Note: API sometimes returns 'lebel' instead of 'label' (typo)
 */
export interface ComparisonData {
  label?: string;
  lebel?: string; // API typo
  current: number;
  previous: number;
  percentage: number;
}

/**
 * Input used parameters
 */
export interface CardInputUsed {
  facilityId?: number | string;
  todayStart?: string;
  todayEnd?: string;
  yesterdayStart?: string;
  yesterdayEnd?: string;
  thisMonthStart?: string;
  thisMonthEnd?: string;
  lastMonthStart?: string;
  lastMonthEnd?: string;
  [key: string]: any;
}

/**
 * Resolved card data from GET /dashboard/get-dashboard
 */
export interface ResolvedCard {
  cardId: string;
  name: string;
  type: CardType;
  data: GenderCountData[] | FacilityCountData[] | SimpleCountData[] | ComparisonData[] | any[];
  inputUsed: CardInputUsed;
  order?: number;
}

/**
 * Dashboard card configuration (for all-dashboards response)
 */
export interface DashboardCardConfig {
  cardId: string;
  cardName: string;
  type: CardType;
}

/**
 * Dashboard response
 */
export interface Dashboard {
  dashboardId: string;
  level: DashboardLevel;
  cards: ResolvedCard[];
  updatedAt?: string;
  tagId?: string;
  facilityId?: string;
  tenantId?: string;
}

/**
 * Configured dashboard (from all-dashboards)
 */
export interface ConfiguredDashboard {
  _id: string;
  cards: DashboardCardConfig[];
  level: DashboardLevel;
  tagId?: string;
  updatedAt?: string;
}

/**
 * All dashboards response (admin only)
 */
export interface AllDashboardsResponse {
  userDashboard: ConfiguredDashboard | null;
  facilityDashboard: ConfiguredDashboard | null;
  tenantDashboard: ConfiguredDashboard | null;
}

/**
 * Preview request body
 */
export interface PreviewRequest {
  cardId: string;
  inputValue: Record<string, any>;
  level: DashboardLevel;
}

/**
 * Preview response
 */
export interface PreviewResponse {
  inputUsed: Record<string, any>;
  data: any;
  timezone?: string;
}

/**
 * Local configured card state (before save)
 */
export interface LocalConfiguredCard {
  id: string; // Local temporary ID
  cardId: string;
  name: string;
  type: CardType;
  description?: string;
  inputValue: Record<string, any>;
  inputSchema?: InputSchema;
  order: number;
}
