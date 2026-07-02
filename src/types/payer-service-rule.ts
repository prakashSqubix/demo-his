
import { AdmissibilityStatus } from '@/types/billing-enums';

export interface PayerServiceRule {
  facilityId: number;
  tariffPlanId: string;
  payerId: string;
  serviceCode: string;
  admissible: AdmissibilityStatus;
  percentPayable: number;
  maxAmount: number;
  requiresPreauth: boolean;
  effectiveFrom: string;
  isActive: boolean;
  notes: string;
}

export type CreatePayerServiceRuleRequest = PayerServiceRule;

export interface TariffPlan {
  _id: string;
  tariffPlanId: string;
  facilityId: number;
  payerId: string;
  planName: string;
  planType: string;
  priority: number;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo?: string;
  roundingRule: string;
  taxInclusive: boolean;
  notes?: string;
}
