
export interface TariffPlan {
  _id: string;
  tariffPlanId: string;
  facilityId: number;
  payerId: string;
  planName: string;
  planCode?: string;
  planType: 'INSURANCE' | 'SELF_PAY' | 'CORPORATE' | 'TPA' | 'GOVERNMENT' | string;
  priority: number;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo?: string;
  notes?: string;
  // Legacy fields still required by backend for creating a plan
  roundingRule: 'NEAREST_1' | 'NEAREST_5' | 'NEAREST_10' | 'CEIL' | 'FLOOR' | 'NONE' | string;
  taxInclusive: boolean;
  createAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface CreateTariffPlanPayload {
  facilityId: number;
  payerId: string;
  planName: string;
  planCode?: string;
  planType: string;
  priority: number;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo?: string;
  notes?: string;
  // Included to pass backend validation
  roundingRule: string;
  taxInclusive: boolean;
}

export interface UpdateTariffPlanPayload extends Partial<CreateTariffPlanPayload> {}

export interface TariffPlanListResponse {
  message: string;
  statusCode: number;
  data: TariffPlan[];
}

export interface TariffPlanResponse {
  message: string;
  statusCode: number;
  data: TariffPlan;
}


// --- TARIFF RATE (Prices per Service) ---
export interface TariffRate {
  _id: string;
  tariffRateId?: string; // or _id
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  serviceCodes: string[];
  visitType: string; // OPD, IPD, ALL
  rateType: string; // PER_PROCEDURE, etc.
  basePrice: number;
  gstPercentage: number;
  effectiveFrom: string;
  effectiveTo?: string;
  minQty: number;
  maxQty: number;
  packageGroupId?: string | null;
  isBundled: boolean;
  doctorId?: string | null;
  departmentId?: string | null;
  wardClass?: string | null;
  isActive: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface CreateTariffRatePayload {
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  serviceCodes: string[];
  visitType: string;
  rateType: string;
  basePrice: number;
  gstPercentage: number;
  effectiveFrom: string;
  effectiveTo?: string;
  minQty: number;
  maxQty: number;
  packageGroupId?: string | null;
  isBundled: boolean;
  doctorId?: string | null;
  departmentId?: string | null;
  wardClass?: string | null;
  isActive: boolean;
  notes?: string;
}

export interface UpdateTariffRatePayload extends Partial<CreateTariffRatePayload> {}

export interface TariffRateListResponse {
    message: string;
    statusCode: number;
    data: TariffRate[];
}

export interface TariffRateResponse {
    message: string;
    statusCode: number;
    data: TariffRate | TariffRate[]; // In case create returns array
}


// --- TARIFF RULE (Policy / Limits / Rounding) ---
export interface TariffRule {
  _id: string;
  tariffRuleId?: string;
  facilityId: number;
  tariffPlanId: string;
  payerId: string;

  // New Rule Engine Fields
  ruleName: string;
  ruleType: 'VISIT_TYPE_SURCHARGE' | 'WARD_CLASS_MULTIPLIER' | 'TIME_BASED_SURCHARGE' | 'QUANTITY_DISCOUNT' | 'SEASONAL_DISCOUNT' | 'EMERGENCY_SURCHARGE' | 'DOCTOR_SPECIFIC' | 'DEPARTMENT_SPECIFIC' | 'GLOBAL_DISCOUNT' | string;
  modifierType: 'PERCENT' | 'FIXED_AMOUNT' | 'MULTIPLIER' | string;
  modifierValue: number;
  priority: number;
  isCumulative: boolean;

  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  notes?: string;
  version?: number;
}

export interface CreateTariffRulePayload {
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  
  ruleName: string;
  ruleType: string;
  modifierType: string;
  modifierValue: number;
  priority: number;
  isCumulative: boolean;

  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  notes?: string;
}

export interface UpdateTariffRulePayload extends Partial<CreateTariffRulePayload> {}

export interface TariffRuleListResponse {
    message: string;
    statusCode: number;
    data: TariffRule[]; 
}

export interface TariffRuleResponse {
    message: string;
    statusCode: number;
    data: TariffRule | TariffRule[];
}
