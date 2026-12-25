export type EmploymentType = 'Full-Time' | 'Internship' | 'Contract';

export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type OfferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Finalized'
  | 'Accepted'
  | 'Declined';

export type TemplateStatus = 'Draft' | 'Approved' | 'Archived';

export type WorkspaceUserRole = 'Admin' | 'HR' | 'Viewer';

export type CompensationModel = 'fixed_plus_variable' | 'ctc_breakdown' | 'simple_ctc';

export const INCENTIVE_PERFORMANCE_METRICS = [
  'Outbound calls',
  'Connected calls',
  'Qualified leads',
  'Customer follow-ups',
  'Successful conversions',
  'Revenue contribution',
  'Call quality',
  'CRM record accuracy',
  'Customer service quality',
  'Regulatory compliance',
] as const;

export const INCENTIVE_CALCULATION_METHOD_LABELS: Record<IncentiveCalculationMethod, string> = {
  per_verified_conversion: 'Incentive per verified conversion',
  percentage_of_revenue: 'Percentage of eligible revenue',
  target_achievement_slabs: 'Target achievement slabs',
  combined_metrics: 'Approved combinations of performance metrics',
};

export type IncentiveCalculationMethod =
  | 'per_verified_conversion'
  | 'percentage_of_revenue'
  | 'target_achievement_slabs'
  | 'combined_metrics';

export interface IncentivePolicy {
  id: string;
  name: string;
  version: string;
  effectiveDate: string;
  measurementPeriod: 'Monthly' | 'Quarterly' | 'Annual';
  targetMetrics: string[];
  primaryTargetMetric: string;
  targetValue: string;
  minimumEligibilityCriteria: string;
  calculationMethod: IncentiveCalculationMethod;
  incentiveRateOrAmount: string;
  conversionVerificationRequirements: string;
  cancelledTransactionTreatment: string;
  paymentSchedule: string;
  maximumIncentiveLimit: string;
  status: TemplateStatus;
  targetEarningsAchievableConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanySettings {
  organizationId?: string;
  legalName: string;
  displayName: string;
  entityType: string;
  registrationStatusNote: string;
  tagline: string;
  logoDataUrl: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  cin: string;
  gstin: string;
  signatoryName: string;
  signatoryDesignation: string;
  signatureDataUrl: string;
  hrEmail: string;
  hrPhone: string;
  defaultCurrency: CurrencyCode;
  defaultWorkLocation: string;
  defaultWorkMode: WorkMode;
  defaultWorkingDays: string;
  defaultWorkingHours: string;
  defaultProbationPeriod: string;
  defaultNoticePeriod: string;
  defaultNoticePeriodDays: number;
  defaultOfferValidityDays: number;
  backgroundVerificationRequired: boolean;
  defaultBrandColor: string;
  defaultSecondaryColor: string;
  defaultAccentColor: string;
  defaultFooter: string;
  updatedAt: string;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  designation: string;
  department: string;
  employmentType: EmploymentType;
  joiningDate: string;
  annualCTC: number;
  fixedMonthlySalary?: number;
  targetAnnualEarnings?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SalaryAllowance {
  id: string;
  name: string;
  annualAmount: number;
}

export interface SalaryConfig {
  compensationModel?: CompensationModel;
  annualCTC: number;
  basicPercent: number;
  hraPercentOfBasic: number;
  additionalAllowances: SalaryAllowance[];
  fixedMonthlySalary?: number;
  fixedSalaryConfirmed?: boolean;
  showTargetEarnings?: boolean;
  incentiveSchemeApproved?: boolean;
  targetAnnualEarnings?: number;
}

export interface ComputedAllowance extends SalaryAllowance {
  monthlyAmount: number;
}

export interface SalaryBreakdown {
  compensationModel?: CompensationModel;
  annualCTC: number;
  monthlyCTC: number;
  annualBasic: number;
  monthlyBasic: number;
  annualHRA: number;
  monthlyHRA: number;
  annualSpecialAllowance: number;
  monthlySpecialAllowance: number;
  additionalAllowances: ComputedAllowance[];
  totalAnnual: number;
  totalMonthly: number;
  fixedMonthlySalary?: number;
  fixedAnnualSalary?: number;
  fixedSalaryConfirmed?: boolean;
  showTargetEarnings?: boolean;
  incentiveSchemeApproved?: boolean;
  targetAnnualEarnings?: number;
  targetAnnualIncentive?: number;
  averageMonthlyTargetIncentive?: number;
  isValid: boolean;
  validationError?: string;
}

export interface LetterTemplateVersion {
  version: string;
  contentHtml: string;
  savedAt: string;
  note?: string;
}

export interface LetterTemplate {
  id: string;
  code: string;
  version: string;
  status: TemplateStatus;
  name: string;
  description: string;
  employmentType: EmploymentType;
  contentHtml: string;
  compensationModel?: CompensationModel;
  disableSalaryBreakdown?: boolean;
  includesInlineSignatoryAndAcceptance?: boolean;
  versionHistory?: LetterTemplateVersion[];
  isDefault: boolean;
  isStarter: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  description: string;
  employmentType: EmploymentType;
  subject: string;
  bodyHtml: string;
  isDefault: boolean;
  isStarter: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OfferEmploymentDetails {
  designation: string;
  department: string;
  employmentType: EmploymentType;
  joiningDate: string;
  workLocation: string;
  workMode: WorkMode;
  reportingManager: string;
  probationPeriod: string;
  noticePeriod: string;
  workingDays: string;
  workingHours: string;
  roleResponsibilities?: string;
  contractEndDate: string;
}

export interface OfferDocumentSettings {
  templateId: string;
  templateVersion?: string;
  incentivePolicyId?: string;
  referenceNumber: string;
  issueDate: string;
  expiryDate: string;
  showMonthlyCTC: boolean;
  includeSalaryAnnexure: boolean;
  includeLogo: boolean;
  includeSignature: boolean;
  includeAcceptanceSection: boolean;
}

export interface OfferCandidateSnapshot {
  id?: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OfferLetter {
  id: string;
  organizationId?: string;
  referenceNumber: string;
  status: OfferStatus;
  candidateId?: string;
  candidate: OfferCandidateSnapshot;
  employment: OfferEmploymentDetails;
  salaryConfig: SalaryConfig;
  salaryBreakdown: SalaryBreakdown;
  documentSettings: OfferDocumentSettings;
  companySnapshot: CompanySettings;
  incentivePolicySnapshot?: IncentivePolicy;
  customBodyHtml: string;
  hasCustomEdits: boolean;
  renderedHtml: string;
  acceptanceStatus?: 'Pending' | 'Accepted' | 'Declined';
  acceptedAt?: string;
  finalizedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateVariableItem {
  key: string;
  token: string;
  label: string;
  category:
    | 'Company'
    | 'Candidate'
    | 'Employment'
    | 'Compensation'
    | 'Policies'
    | 'Document'
    | 'Signatory'
    | 'Acceptance';
  sampleValue: string;
}

export interface OfferDeskBackup {
  version: number;
  exportedAt: string;
  companySettings: CompanySettings;
  candidates: Candidate[];
  letterTemplates: LetterTemplate[];
  emailTemplates: EmailTemplate[];
  incentivePolicies?: IncentivePolicy[];
  offers: OfferLetter[];
  documentCounter: number;
}

export interface OfferTemplateContext {
  company: {
    name: string;
    legalName: string;
    registrationNumber: string;
    cin: string;
    address: string;
    email: string;
    phone: string;
    website: string;
    tagline: string;
    logo: string;
    logoUrl: string;
  };
  candidate: {
    id: string;
    fullName: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
  };
  employment: {
    designation: string;
    department: string;
    type: string;
    joiningDate: string;
    workLocation: string;
    workMode: string;
    reportingManager: string;
    probationPeriod: string;
    noticePeriod: string;
    workingDays: string;
    workingHours: string;
    roleResponsibilities: string;
    contractEndDate: string;
  };
  policy: {
    noticePeriodDays: number;
    offerValidityDays: number;
    backgroundVerificationRequired: boolean;
    backgroundVerificationLabel: string;
    probationEnabled: boolean;
  };
  compensation: {
    annualCTC: string;
    annualCTCInWords: string;
    monthlyCTC: string;
    showMonthlyCTC: boolean;
    fixedMonthlySalary: string;
    fixedAnnualSalary: string;
    fixedAnnualSalaryInWords: string;
    targetAnnualEarnings: string;
    targetAnnualEarningsInWords: string;
    targetAnnualIncentive: string;
    averageMonthlyTargetIncentive: string;
    showTargetEarnings: boolean;
    incentiveSchemeApproved: boolean;
    currency: CurrencyCode;
  };
  incentivePolicy: {
    name: string;
    version: string;
    effectiveDate: string;
    measurementPeriod: string;
    primaryTargetMetric: string;
    calculationMethod: string;
    paymentSchedule: string;
    status: string;
  };
  salary: {
    annualCTC: string;
    monthlyCTC: string;
    basicSalary: string;
    hra: string;
    specialAllowance: string;
    annualCTCInWords: string;
  };
  document: {
    referenceNumber: string;
    number: string;
    issueDate: string;
    expiryDate: string;
    templateVersion: string;
  };
  signatory: {
    fullName: string;
    name: string;
    designation: string;
    signature: string;
    signatureUrl: string;
  };
  acceptance: {
    acceptedAt: string;
    signature: string;
    status: string;
  };
}

export type ValidationCategory =
  | 'authorization'
  | 'candidate'
  | 'company'
  | 'employment'
  | 'compensation'
  | 'document'
  | 'template'
  | 'signatory'
  | 'render';

export interface ValidationIssue {
  category: ValidationCategory;
  field?: string;
  message: string;
  actionPath?: string;
  actionLabel?: string;
}

export interface TemplateValidationResult {
  valid: boolean;
  normalizedSource: string;
  syntaxError?: string;
  unsupportedVariables: string[];
  referencedVariables: string[];
  issues: ValidationIssue[];
}

export interface RenderOfferPipelineResult {
  ok: boolean;
  canFinalize: boolean;
  renderedHtml: string;
  context: OfferTemplateContext;
  templateValidation: TemplateValidationResult;
  sourceIssues: ValidationIssue[];
  renderIssues: ValidationIssue[];
  allIssues: ValidationIssue[];
  unresolvedPlaceholders: string[];
}
