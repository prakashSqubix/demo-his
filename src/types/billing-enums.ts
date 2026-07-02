/**
 * Tariff Plan Type Enum
 * Type of tariff plan
 */
export enum TariffPlanType {
  SELF_PAY = 'SELF_PAY',
  INSURANCE = 'INSURANCE',
  TPA = 'TPA',
  CORPORATE = 'CORPORATE',
  GOVERNMENT = 'GOVERNMENT',
  PACKAGE = 'PACKAGE',
  SPECIAL = 'SPECIAL',
}

/**
 * Rounding Rule Enum
 * How to round final bill amounts
 */
export enum RoundingRule {
  NEAREST_1 = 'NEAREST_1',
  NEAREST_5 = 'NEAREST_5',
  NEAREST_10 = 'NEAREST_10',
  CEIL = 'CEIL',
  FLOOR = 'FLOOR',
  NONE = 'NONE',
}

/**
 * Admissibility Status Enum
 * Whether a service is payable by payer
 */
export enum AdmissibilityStatus {
  PAYABLE = 'PAYABLE',
  NON_PAYABLE = 'NON_PAYABLE',
  PAYABLE_WITH_LIMIT = 'PAYABLE_WITH_LIMIT',
  REQUIRES_PREAUTH = 'REQUIRES_PREAUTH',
}
