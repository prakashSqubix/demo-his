export enum RouteType {
  ORAL = 'oral',
  IV = 'iv',
  IM = 'im',
  TOPICAL = 'topical',
  INHALATION = 'inhalation',
  SUBCUTANEOUS = 'subcutaneous',
}

export enum TaxCategory {
  GST_18 = 'gst18',
  GST_12 = 'gst12',
  GST_5 = 'gst5',
  GST_EXEMPT = 'gstExempt',
}

export enum PayerAdmissibilityClass {
  GENERALLY_PAYABLE = 'generallyPayable',
  DEPENDS_ON_POLICY = 'dependsOnPolicy',
}

export enum CareSetting {
  TELEMED = 'telemed',
  DAYCARE = 'dayCare',
  OPD = 'opd',
  HOME_CARE = 'homeCare',
  ER = 'er',
  IPD = 'ipd',
}

export enum ChargeType {
  PER_ITEM = 'perItem',
  PER_SESSION = 'perSession',
  PER_DAY = 'perDay',
  PACKAGE = 'package',
}

export enum Uom {
  EA = 'each',
  SESSION = 'session',
  DAY = 'day',
  PKG = 'pkg',
}

export enum Currency {
  INR = 'inr',
  USD = 'usd',
  EUR = 'eur',
}

export enum CodeSystem {
  NONE = 'none',
  LOCAL = 'local',
  CPT = 'cpt',
  SNOMED_CT = 'snomedCt',
  ICD10_PCS = 'icd10Pcs',
  LOINC = 'loinc',
  HCPCS = 'hcpcs',
}

export enum DoseForm {
  TABLET = 'tablet',
  CAPSULE = 'capsule',
  INHALER = 'inhaler',
  INJECTION = 'injection',
  SOLUTION = 'solution',
}

export enum StrengthUnit {
  MG = 'mg',
  MCG = 'mcg',
  IU_PER_ML = 'iuPerMl',
  G = 'g',
  PERCENT = '%',
}