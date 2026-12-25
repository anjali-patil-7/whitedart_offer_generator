import Handlebars from 'handlebars';
import {
  CompanySettings,
  CompensationModel,
  INCENTIVE_CALCULATION_METHOD_LABELS,
  IncentivePolicy,
  OfferCandidateSnapshot,
  OfferDocumentSettings,
  OfferEmploymentDetails,
  OfferTemplateContext,
  RenderOfferPipelineResult,
  SalaryBreakdown,
  TemplateValidationResult,
  TemplateVariableItem,
  ValidationIssue,
  WorkspaceUserRole,
} from '@/src/types';
import {
  formatCurrency,
  formatDisplayDate,
  formatFullAddress,
  formatNumberLocale,
  numberToCurrencyWords,
} from '@/src/utils/formatters';

export const TEMPLATE_VARIABLES: TemplateVariableItem[] = [
  // Company
  { key: 'company.name', token: '{{company.name}}', label: 'Company Display Name', category: 'Company', sampleValue: 'White Dart Solutions' },
  { key: 'company.legalName', token: '{{company.legalName}}', label: 'Registered Legal Name', category: 'Company', sampleValue: 'White Dart Solutions' },
  { key: 'company.registrationNumber', token: '{{company.registrationNumber}}', label: 'LLPIN / Registration No.', category: 'Company', sampleValue: 'Pending Verification' },
  { key: 'company.address', token: '{{company.address}}', label: 'Registered Office Address', category: 'Company', sampleValue: '1319, Marenahalli Road, Metro Pillar No. 66, Near Hotel Pai Comforts, Marenahalli, Bengaluru, Karnataka – 560041, India' },
  { key: 'company.email', token: '{{company.email}}', label: 'HR / Company Email', category: 'Company', sampleValue: 'hr@whitedart.online' },
  { key: 'company.phone', token: '{{company.phone}}', label: 'Company Phone', category: 'Company', sampleValue: '+91 8892330514' },
  { key: 'company.website', token: '{{company.website}}', label: 'Company Website', category: 'Company', sampleValue: 'https://whitedart.in/' },
  { key: 'company.tagline', token: '{{company.tagline}}', label: 'Company Tagline', category: 'Company', sampleValue: 'Your Trust, Our Responsibility' },
  { key: 'company.logo', token: '{{{company.logo}}}', label: 'Company Logo Image', category: 'Company', sampleValue: '[White Dart Solutions Logo]' },

  // Candidate
  { key: 'candidate.fullName', token: '{{candidate.fullName}}', label: 'Candidate Full Name', category: 'Candidate', sampleValue: 'Aarav Kulkarni' },
  { key: 'candidate.firstName', token: '{{candidate.firstName}}', label: 'Candidate First Name', category: 'Candidate', sampleValue: 'Aarav' },
  { key: 'candidate.lastName', token: '{{candidate.lastName}}', label: 'Candidate Last Name', category: 'Candidate', sampleValue: 'Kulkarni' },
  { key: 'candidate.email', token: '{{candidate.email}}', label: 'Candidate Email', category: 'Candidate', sampleValue: 'aarav.kulkarni@example.com' },
  { key: 'candidate.phone', token: '{{candidate.phone}}', label: 'Candidate Phone', category: 'Candidate', sampleValue: '+91 98450 11223' },
  { key: 'candidate.address', token: '{{candidate.address}}', label: 'Candidate Address', category: 'Candidate', sampleValue: '24 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038, India' },
  { key: 'candidate.id', token: '{{candidate.id}}', label: 'Candidate ID', category: 'Candidate', sampleValue: 'CAND-0001' },

  // Employment
  { key: 'employment.designation', token: '{{employment.designation}}', label: 'Designation / Role', category: 'Employment', sampleValue: 'Telecalling Executive' },
  { key: 'employment.department', token: '{{employment.department}}', label: 'Department', category: 'Employment', sampleValue: 'Telecalling Services' },
  { key: 'employment.type', token: '{{employment.type}}', label: 'Employment Type', category: 'Employment', sampleValue: 'Full-Time' },
  { key: 'employment.joiningDate', token: '{{employment.joiningDate}}', label: 'Date of Joining', category: 'Employment', sampleValue: '04 January 2027' },
  { key: 'employment.workMode', token: '{{employment.workMode}}', label: 'Work Arrangement', category: 'Employment', sampleValue: 'On-site' },
  { key: 'employment.workLocation', token: '{{employment.workLocation}}', label: 'Work Location', category: 'Employment', sampleValue: 'Bengaluru, Karnataka' },
  { key: 'employment.reportingManager', token: '{{employment.reportingManager}}', label: 'Reporting Manager', category: 'Employment', sampleValue: 'Reporting Manager' },
  { key: 'employment.workingDays', token: '{{employment.workingDays}}', label: 'Working Days', category: 'Employment', sampleValue: 'Monday to Saturday' },
  { key: 'employment.workingHours', token: '{{employment.workingHours}}', label: 'Working Hours', category: 'Employment', sampleValue: '9:30 AM – 6:30 PM IST' },
  { key: 'employment.probationPeriod', token: '{{employment.probationPeriod}}', label: 'Probation Period', category: 'Employment', sampleValue: 'Not Applicable' },
  { key: 'employment.noticePeriod', token: '{{employment.noticePeriod}}', label: 'Notice Period', category: 'Employment', sampleValue: '30 Days' },
  { key: 'employment.roleResponsibilities', token: '{{employment.roleResponsibilities}}', label: 'Role-Specific Responsibilities', category: 'Employment', sampleValue: 'Handle inbound product inquiries and schedule qualified customer appointments' },
  { key: 'employment.contractEndDate', token: '{{employment.contractEndDate}}', label: 'Contract / Internship End Date', category: 'Employment', sampleValue: '30 June 2027' },

  // Compensation
  { key: 'compensation.fixedMonthlySalary', token: '{{compensation.fixedMonthlySalary}}', label: 'Fixed Monthly Gross Salary', category: 'Compensation', sampleValue: '15,000' },
  { key: 'compensation.fixedAnnualSalary', token: '{{compensation.fixedAnnualSalary}}', label: 'Fixed Annual Salary', category: 'Compensation', sampleValue: '1,80,000' },
  { key: 'compensation.fixedAnnualSalaryInWords', token: '{{compensation.fixedAnnualSalaryInWords}}', label: 'Fixed Annual Salary in Words', category: 'Compensation', sampleValue: 'Rupees One Lakh Eighty Thousand Only' },
  { key: 'compensation.targetAnnualEarnings', token: '{{compensation.targetAnnualEarnings}}', label: 'Target Annual Earning Opportunity', category: 'Compensation', sampleValue: '5,00,000' },
  { key: 'compensation.targetAnnualEarningsInWords', token: '{{compensation.targetAnnualEarningsInWords}}', label: 'Target Annual Earnings in Words', category: 'Compensation', sampleValue: 'Rupees Five Lakh Only' },
  { key: 'compensation.targetAnnualIncentive', token: '{{compensation.targetAnnualIncentive}}', label: 'Potential Annual Performance Incentive', category: 'Compensation', sampleValue: '3,20,000' },
  { key: 'compensation.averageMonthlyTargetIncentive', token: '{{compensation.averageMonthlyTargetIncentive}}', label: 'Average Monthly Target Incentive', category: 'Compensation', sampleValue: '26,667' },
  { key: 'compensation.annualCTC', token: '{{compensation.annualCTC}}', label: 'Annual CTC (Standard CTC Templates)', category: 'Compensation', sampleValue: '4,80,000' },
  { key: 'compensation.annualCTCInWords', token: '{{compensation.annualCTCInWords}}', label: 'Annual CTC in Words', category: 'Compensation', sampleValue: 'Rupees Four Lakh Eighty Thousand Only' },
  { key: 'compensation.monthlyCTC', token: '{{compensation.monthlyCTC}}', label: 'Monthly CTC Equivalent', category: 'Compensation', sampleValue: '40,000' },

  // Policies
  { key: 'policy.noticePeriodDays', token: '{{policy.noticePeriodDays}}', label: 'Notice Period (Days)', category: 'Policies', sampleValue: '30' },
  { key: 'policy.backgroundVerificationLabel', token: '{{policy.backgroundVerificationLabel}}', label: 'Background Verification Label', category: 'Policies', sampleValue: 'Required' },
  { key: 'policy.offerValidityDays', token: '{{policy.offerValidityDays}}', label: 'Offer Validity (Days)', category: 'Policies', sampleValue: '5' },
  { key: 'incentivePolicy.name', token: '{{incentivePolicy.name}}', label: 'Incentive Policy Name', category: 'Policies', sampleValue: 'Telecalling Executive Performance Incentive Policy' },
  { key: 'incentivePolicy.version', token: '{{incentivePolicy.version}}', label: 'Incentive Policy Version', category: 'Policies', sampleValue: '1.0.0' },
  { key: 'incentivePolicy.measurementPeriod', token: '{{incentivePolicy.measurementPeriod}}', label: 'Incentive Measurement Period', category: 'Policies', sampleValue: 'Monthly' },
  { key: 'incentivePolicy.primaryTargetMetric', token: '{{incentivePolicy.primaryTargetMetric}}', label: 'Primary Target Metric', category: 'Policies', sampleValue: 'Successful conversions' },
  { key: 'incentivePolicy.calculationMethod', token: '{{incentivePolicy.calculationMethod}}', label: 'Incentive Calculation Method', category: 'Policies', sampleValue: 'Incentive per verified conversion' },
  { key: 'incentivePolicy.paymentSchedule', token: '{{incentivePolicy.paymentSchedule}}', label: 'Incentive Payment Schedule', category: 'Policies', sampleValue: 'Monthly with payroll cycle' },

  // Document
  { key: 'document.referenceNumber', token: '{{document.referenceNumber}}', label: 'Reference Number', category: 'Document', sampleValue: 'WDS/OFL/2026/000001' },
  { key: 'document.issueDate', token: '{{document.issueDate}}', label: 'Date of Issue', category: 'Document', sampleValue: '16 December 2026' },
  { key: 'document.expiryDate', token: '{{document.expiryDate}}', label: 'Offer Expiry Date', category: 'Document', sampleValue: '21 December 2026' },
  { key: 'document.templateVersion', token: '{{document.templateVersion}}', label: 'Template Version', category: 'Document', sampleValue: '1.0.0' },

  // Signatory
  { key: 'signatory.fullName', token: '{{signatory.fullName}}', label: 'Signatory Full Name', category: 'Signatory', sampleValue: 'Anjali A' },
  { key: 'signatory.designation', token: '{{signatory.designation}}', label: 'Signatory Designation', category: 'Signatory', sampleValue: 'HR' },
  { key: 'signatory.signature', token: '{{{signatory.signature}}}', label: 'Authorized Signature Block', category: 'Signatory', sampleValue: '[Authorized Signature]' },

  // Acceptance
  { key: 'acceptance.status', token: '{{acceptance.status}}', label: 'Acceptance Status', category: 'Acceptance', sampleValue: 'Pending' },
  { key: 'acceptance.acceptedAt', token: '{{acceptance.acceptedAt}}', label: 'Accepted Timestamp', category: 'Acceptance', sampleValue: 'Pending' },
];

export const APPROVED_HELPERS = new Set([
  'if',
  'unless',
  'each',
  'with',
  'eq',
  'not',
  'or',
  'and',
]);

export const SUPPORTED_VARIABLE_PATHS = new Set<string>([
  // Company
  'company.name',
  'company.legalName',
  'company.registrationNumber',
  'company.cin',
  'company.address',
  'company.email',
  'company.phone',
  'company.website',
  'company.tagline',
  'company.logo',
  'company.logoUrl',
  // Candidate
  'candidate.id',
  'candidate.fullName',
  'candidate.firstName',
  'candidate.lastName',
  'candidate.email',
  'candidate.phone',
  'candidate.address',
  // Employment
  'employment.designation',
  'employment.department',
  'employment.type',
  'employment.joiningDate',
  'employment.workLocation',
  'employment.workMode',
  'employment.reportingManager',
  'employment.probationPeriod',
  'employment.noticePeriod',
  'employment.workingDays',
  'employment.workingHours',
  'employment.roleResponsibilities',
  'employment.contractEndDate',
  // Compensation & legacy salary paths
  'compensation.fixedMonthlySalary',
  'compensation.fixedAnnualSalary',
  'compensation.fixedAnnualSalaryInWords',
  'compensation.targetAnnualEarnings',
  'compensation.targetAnnualEarningsInWords',
  'compensation.targetAnnualIncentive',
  'compensation.averageMonthlyTargetIncentive',
  'compensation.showTargetEarnings',
  'compensation.incentiveSchemeApproved',
  'compensation.annualCTC',
  'compensation.annualCTCInWords',
  'compensation.monthlyCTC',
  'compensation.showMonthlyCTC',
  'compensation.currency',
  'salary.annualCTC',
  'salary.monthlyCTC',
  'salary.basicSalary',
  'salary.hra',
  'salary.specialAllowance',
  'salary.annualCTCInWords',
  // Policy
  'policy.noticePeriodDays',
  'policy.offerValidityDays',
  'policy.backgroundVerificationRequired',
  'policy.backgroundVerificationLabel',
  'policy.probationEnabled',
  'incentivePolicy.name',
  'incentivePolicy.version',
  'incentivePolicy.effectiveDate',
  'incentivePolicy.measurementPeriod',
  'incentivePolicy.primaryTargetMetric',
  'incentivePolicy.calculationMethod',
  'incentivePolicy.paymentSchedule',
  'incentivePolicy.status',
  // Document
  'document.referenceNumber',
  'document.number',
  'document.issueDate',
  'document.expiryDate',
  'document.templateVersion',
  // Signatory
  'signatory.fullName',
  'signatory.name',
  'signatory.designation',
  'signatory.signature',
  'signatory.signatureUrl',
  // Acceptance
  'acceptance.acceptedAt',
  'acceptance.signature',
  'acceptance.status',
]);

// Alias kept for existing callers
export type TemplateContextData = OfferTemplateContext;

export function isValidImageAssetSrc(src: string | undefined | null): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();

  // Only allow safe local app assets or validated image data URIs (prevent SSRF & XSS)
  if (lower.startsWith('/assets/')) {
    return !lower.includes('..') && /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(lower);
  }
  if (lower.startsWith('data:image/')) {
    if (lower.includes('<script') || lower.includes('javascript:')) {
      return false;
    }
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);(base64|utf8|charset=utf-8),/i.test(trimmed);
  }
  if (lower.startsWith('blob:')) {
    return true;
  }
  return false;
}

function buildControlledImageHtml(
  src: string | undefined,
  alt: string,
  maxHeightPx: number,
  className = '',
): string {
  if (!isValidImageAssetSrc(src)) {
    return `<div class="authorized-signature-line" style="height: 44px; display: flex; align-items: flex-end; font-size: 11px; color: #64748b;">______________________________</div>`;
  }
  const escapedAlt = alt.replace(/"/g, '&quot;');
  const classAttr = className ? ` class="${className}"` : '';
  return `<img src="${src}" alt="${escapedAlt}"${classAttr} style="max-height: ${maxHeightPx}px; max-width: 190px; width: auto; height: auto; object-fit: contain; display: block; margin: 4px 0;" />`;
}

// Isolated Handlebars engine with approved helper allowlist only
const safeHbs = Handlebars.create();
safeHbs.registerHelper('eq', (a: unknown, b: unknown) => a === b);
safeHbs.registerHelper('not', (a: unknown) => !a);
safeHbs.registerHelper('or', (...args: unknown[]) => args.slice(0, -1).some(Boolean));
safeHbs.registerHelper('and', (...args: unknown[]) => args.slice(0, -1).every(Boolean));

function parseNoticeDays(noticePeriodDays: number | undefined, noticePeriodText: string | undefined): number {
  if (typeof noticePeriodDays === 'number' && Number.isFinite(noticePeriodDays) && noticePeriodDays >= 0) {
    return noticePeriodDays;
  }
  if (noticePeriodText) {
    const match = noticePeriodText.match(/\d+/);
    if (match) return parseInt(match[0], 10);
  }
  return 30;
}

function cleanText(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (!str || /^(undefined|null|nan)$/i.test(str)) return '';
  return str;
}

function isValidCalendarDate(dateStr: string | undefined | null): boolean {
  const clean = cleanText(dateStr);
  if (!clean) return false;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    return (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    );
  }
  const parsed = Date.parse(clean);
  return !Number.isNaN(parsed);
}

export function buildOfferTemplateContext(params: {
  company: CompanySettings;
  candidate: OfferCandidateSnapshot;
  employment: OfferEmploymentDetails;
  salaryBreakdown: SalaryBreakdown;
  documentSettings: OfferDocumentSettings;
  incentivePolicy?: IncentivePolicy;
  templateVersion?: string;
  acceptanceStatus?: string;
  acceptedAt?: string;
}): OfferTemplateContext {
  const {
    company,
    candidate,
    employment,
    salaryBreakdown,
    documentSettings,
    incentivePolicy,
    templateVersion = '1.0.0',
    acceptanceStatus = 'Pending',
    acceptedAt = '',
  } = params;

  const currency = company.defaultCurrency || 'INR';

  const cleanFirst = cleanText(candidate.firstName);
  const cleanLast = cleanText(candidate.lastName);
  const cleanFull = cleanText(candidate.fullName);
  const fullName = cleanFull || [cleanFirst, cleanLast].filter(Boolean).join(' ').trim();
  const firstName = cleanFirst || (fullName ? fullName.split(/\s+/)[0] : '');
  const lastName = cleanLast || (fullName ? fullName.split(/\s+/).slice(1).join(' ') : '');

  const validLogoSrc =
    documentSettings.includeLogo && isValidImageAssetSrc(company.logoDataUrl)
      ? company.logoDataUrl.trim()
      : '';
  const validSignatureSrc =
    documentSettings.includeSignature && isValidImageAssetSrc(company.signatureDataUrl)
      ? company.signatureDataUrl.trim()
      : '';

  const noticeDays = parseNoticeDays(company.defaultNoticePeriodDays, employment.noticePeriod);
  const probationValue =
    employment.probationPeriod || company.defaultProbationPeriod || 'Not Applicable';
  const probationEnabled =
    !/^(not applicable|none|n\/a|na|0)$/i.test(probationValue.trim());

  const safeAnnualCTC =
    typeof salaryBreakdown.annualCTC === 'number' && Number.isFinite(salaryBreakdown.annualCTC)
      ? Math.max(0, salaryBreakdown.annualCTC)
      : 0;
  const safeMonthlyCTC =
    typeof salaryBreakdown.monthlyCTC === 'number' && Number.isFinite(salaryBreakdown.monthlyCTC)
      ? Math.max(0, salaryBreakdown.monthlyCTC)
      : Math.round(safeAnnualCTC / 12);

  const safeFixedMonthly =
    typeof salaryBreakdown.fixedMonthlySalary === 'number' &&
    Number.isFinite(salaryBreakdown.fixedMonthlySalary)
      ? Math.max(0, salaryBreakdown.fixedMonthlySalary)
      : safeMonthlyCTC;
  const safeFixedAnnual =
    typeof salaryBreakdown.fixedAnnualSalary === 'number' &&
    Number.isFinite(salaryBreakdown.fixedAnnualSalary)
      ? Math.max(0, salaryBreakdown.fixedAnnualSalary)
      : Math.round(safeFixedMonthly * 12);
  const safeTargetAnnual =
    typeof salaryBreakdown.targetAnnualEarnings === 'number' &&
    Number.isFinite(salaryBreakdown.targetAnnualEarnings)
      ? Math.max(0, salaryBreakdown.targetAnnualEarnings)
      : safeFixedAnnual;
  const safeTargetIncentive =
    typeof salaryBreakdown.targetAnnualIncentive === 'number' &&
    Number.isFinite(salaryBreakdown.targetAnnualIncentive)
      ? Math.max(0, salaryBreakdown.targetAnnualIncentive)
      : Math.max(0, safeTargetAnnual - safeFixedAnnual);
  const safeAvgMonthlyIncentive =
    typeof salaryBreakdown.averageMonthlyTargetIncentive === 'number' &&
    Number.isFinite(salaryBreakdown.averageMonthlyTargetIncentive)
      ? Math.max(0, salaryBreakdown.averageMonthlyTargetIncentive)
      : Math.round(safeTargetIncentive / 12);
  const effectiveShowTargetEarnings = Boolean(
    salaryBreakdown.showTargetEarnings &&
      salaryBreakdown.incentiveSchemeApproved &&
      (!incentivePolicy || incentivePolicy.status === 'Approved'),
  );

  const bgvRequired = Boolean(company.backgroundVerificationRequired);

  return {
    company: {
      name: (company.displayName || company.legalName || '').trim(),
      legalName: (company.legalName || company.displayName || '').trim(),
      registrationNumber: (company.cin || 'Pending Verification').trim(),
      cin: (company.cin || 'Pending Verification').trim(),
      address: formatFullAddress([
        company.address,
        company.city,
        company.state,
        company.postalCode,
        company.country,
      ]),
      email: (company.hrEmail || company.email || '').trim(),
      phone: (company.hrPhone || company.phone || '').trim(),
      website: (company.website || '').trim(),
      tagline: (company.tagline || 'Your Trust, Our Responsibility').trim(),
      logoUrl: validLogoSrc,
      logo: validLogoSrc
        ? buildControlledImageHtml(validLogoSrc, `${company.displayName} logo`, 48)
        : '',
    },
    candidate: {
      id: cleanText(candidate.id) || 'N/A',
      fullName,
      firstName,
      lastName,
      email: cleanText(candidate.email),
      phone: cleanText(candidate.phone),
      address: formatFullAddress([
        cleanText(candidate.address),
        cleanText(candidate.city),
        cleanText(candidate.state),
        cleanText(candidate.postalCode),
        cleanText(candidate.country),
      ]),
    },
    employment: {
      designation: cleanText(employment.designation),
      department: cleanText(employment.department),
      type: employment.employmentType,
      joiningDate: isValidCalendarDate(employment.joiningDate)
        ? formatDisplayDate(employment.joiningDate)
        : '',
      workLocation: cleanText(employment.workLocation) || cleanText(company.defaultWorkLocation),
      workMode: employment.workMode || company.defaultWorkMode || 'On-site',
      reportingManager: cleanText(employment.reportingManager),
      probationPeriod: probationValue,
      noticePeriod: cleanText(employment.noticePeriod) || `${noticeDays} Days`,
      workingDays: cleanText(employment.workingDays) || cleanText(company.defaultWorkingDays) || 'Monday to Saturday',
      workingHours: cleanText(employment.workingHours) || cleanText(company.defaultWorkingHours) || '9:30 AM – 6:30 PM IST',
      roleResponsibilities: cleanText(employment.roleResponsibilities),
      contractEndDate: isValidCalendarDate(employment.contractEndDate)
        ? formatDisplayDate(employment.contractEndDate)
        : '',
    },
    policy: {
      noticePeriodDays: noticeDays,
      offerValidityDays:
        typeof company.defaultOfferValidityDays === 'number' &&
        Number.isFinite(company.defaultOfferValidityDays)
          ? company.defaultOfferValidityDays
          : 5,
      backgroundVerificationRequired: bgvRequired,
      backgroundVerificationLabel: bgvRequired ? 'Required' : 'Not Required',
      probationEnabled,
    },
    compensation: {
      annualCTC: formatNumberLocale(safeAnnualCTC, currency),
      monthlyCTC: formatNumberLocale(safeMonthlyCTC, currency),
      annualCTCInWords: numberToCurrencyWords(safeAnnualCTC, currency),
      showMonthlyCTC: documentSettings.showMonthlyCTC !== false,
      fixedMonthlySalary: formatNumberLocale(safeFixedMonthly, currency),
      fixedAnnualSalary: formatNumberLocale(safeFixedAnnual, currency),
      fixedAnnualSalaryInWords: numberToCurrencyWords(safeFixedAnnual, currency),
      targetAnnualEarnings: formatNumberLocale(safeTargetAnnual, currency),
      targetAnnualEarningsInWords: numberToCurrencyWords(safeTargetAnnual, currency),
      targetAnnualIncentive: formatNumberLocale(safeTargetIncentive, currency),
      averageMonthlyTargetIncentive: formatNumberLocale(safeAvgMonthlyIncentive, currency),
      showTargetEarnings: effectiveShowTargetEarnings,
      incentiveSchemeApproved: Boolean(
        salaryBreakdown.incentiveSchemeApproved &&
          (!incentivePolicy || incentivePolicy.status === 'Approved'),
      ),
      currency,
    },
    incentivePolicy: {
      name: incentivePolicy?.name || 'Applicable Company Incentive Policy',
      version: incentivePolicy?.version || '1.0.0',
      effectiveDate: incentivePolicy?.effectiveDate
        ? formatDisplayDate(incentivePolicy.effectiveDate)
        : '',
      measurementPeriod: incentivePolicy?.measurementPeriod || 'Monthly',
      primaryTargetMetric: incentivePolicy?.primaryTargetMetric || 'Successful conversions',
      calculationMethod: incentivePolicy?.calculationMethod
        ? INCENTIVE_CALCULATION_METHOD_LABELS[incentivePolicy.calculationMethod]
        : INCENTIVE_CALCULATION_METHOD_LABELS.per_verified_conversion,
      paymentSchedule: incentivePolicy?.paymentSchedule || 'As per approved policy schedule',
      status: incentivePolicy?.status || 'Draft',
    },
    salary: {
      annualCTC: formatCurrency(safeAnnualCTC, currency),
      monthlyCTC: formatCurrency(safeMonthlyCTC, currency),
      basicSalary: formatCurrency(salaryBreakdown.annualBasic || 0, currency),
      hra: formatCurrency(salaryBreakdown.annualHRA || 0, currency),
      specialAllowance: formatCurrency(salaryBreakdown.annualSpecialAllowance || 0, currency),
      annualCTCInWords: numberToCurrencyWords(safeAnnualCTC, currency),
    },
    document: {
      referenceNumber: documentSettings.referenceNumber.trim(),
      number: documentSettings.referenceNumber.trim(),
      issueDate: documentSettings.issueDate ? formatDisplayDate(documentSettings.issueDate) : '',
      expiryDate: documentSettings.expiryDate ? formatDisplayDate(documentSettings.expiryDate) : '',
      templateVersion,
    },
    signatory: {
      fullName: (company.signatoryName || '').trim(),
      name: (company.signatoryName || '').trim(),
      designation: (company.signatoryDesignation || '').trim(),
      signatureUrl: validSignatureSrc,
      signature: validSignatureSrc
        ? buildControlledImageHtml(
            validSignatureSrc,
            `Signature of ${company.signatoryName || 'Authorized Signatory'}`,
            52,
            'authorized-signature',
          )
        : `<div class="authorized-signature-line" style="height: 44px; display: flex; align-items: flex-end; font-size: 11px; color: #64748b;">______________________________</div>`,
    },
    acceptance: {
      acceptedAt: acceptedAt ? formatDisplayDate(acceptedAt) : 'Pending',
      signature: '______________________',
      status: acceptanceStatus,
    },
  };
}

export const buildTemplateContext = buildOfferTemplateContext;

export function buildSampleTemplateContext(company: CompanySettings): OfferTemplateContext {
  return buildOfferTemplateContext({
    company,
    candidate: {
      id: 'CAND-2026-001',
      firstName: 'Aarav',
      lastName: 'Kulkarni',
      fullName: 'Aarav Kulkarni',
      email: 'aarav.kulkarni@example.com',
      phone: '+91 98450 11223',
      address: '24 Indiranagar 100 Feet Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    },
    employment: {
      designation: 'Telecalling Executive',
      department: 'Telecalling Services',
      employmentType: 'Full-Time',
      joiningDate: '2027-01-04',
      workLocation: company.defaultWorkLocation || 'Bengaluru, Karnataka',
      workMode: company.defaultWorkMode || 'On-site',
      reportingManager: '',
      probationPeriod: company.defaultProbationPeriod || 'Not Applicable',
      noticePeriod: company.defaultNoticePeriod || '30 Days',
      workingDays: company.defaultWorkingDays || 'Monday to Saturday',
      workingHours: company.defaultWorkingHours || '9:30 AM – 6:30 PM IST',
      roleResponsibilities: '',
      contractEndDate: '',
    },
    salaryBreakdown: {
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      monthlyCTC: 15000,
      annualBasic: 0,
      monthlyBasic: 0,
      annualHRA: 0,
      monthlyHRA: 0,
      annualSpecialAllowance: 0,
      monthlySpecialAllowance: 0,
      additionalAllowances: [],
      totalAnnual: 180000,
      totalMonthly: 15000,
      fixedMonthlySalary: 15000,
      fixedAnnualSalary: 180000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: true,
      incentiveSchemeApproved: true,
      targetAnnualEarnings: 500000,
      targetAnnualIncentive: 320000,
      averageMonthlyTargetIncentive: 26667,
      isValid: true,
    },
    documentSettings: {
      templateId: 'wds-oft-tc-001',
      templateVersion: '1.0.0',
      incentivePolicyId: 'wds-inc-tc-001',
      referenceNumber: 'WDS/OFL/2026/000001',
      issueDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + (company.defaultOfferValidityDays || 5) * 86400000)
        .toISOString()
        .slice(0, 10),
      showMonthlyCTC: true,
      includeSalaryAnnexure: false,
      includeLogo: true,
      includeSignature: true,
      includeAcceptanceSection: false,
    },
    incentivePolicy: {
      id: 'wds-inc-tc-001',
      name: 'Telecalling Executive Performance Incentive Policy',
      version: '1.0.0',
      effectiveDate: '2026-12-16',
      measurementPeriod: 'Monthly',
      targetMetrics: ['Outbound calls', 'Connected calls', 'Qualified leads', 'Successful conversions'],
      primaryTargetMetric: 'Successful conversions',
      targetValue: 'As communicated in writing',
      minimumEligibilityCriteria: 'Active employment during assessment period',
      calculationMethod: 'per_verified_conversion',
      incentiveRateOrAmount: 'As per approved schedule',
      conversionVerificationRequirements: 'CRM and billing verification',
      cancelledTransactionTreatment: 'Excluded from incentive credit',
      paymentSchedule: 'Monthly payroll cycle',
      maximumIncentiveLimit: '',
      status: 'Approved',
      targetEarningsAchievableConfirmed: true,
      createdAt: '2026-12-16T09:00:00.000Z',
      updatedAt: '2026-12-16T09:00:00.000Z',
    },
  });
}

/**
 * Encodes {{#if expr}}<tr>...</tr>{{/if}} as <tr data-hbs-if="expr">...</tr>
 * so ProseMirror/Tiptap's strict table schema preserves conditional rows cleanly
 * instead of foster-parenting {{#if}} outside <table>.
 */
export function prepareTemplateHtmlForEditor(html: string): string {
  if (!html) return '';
  return html.replace(
    /\{\{#if\s+([a-zA-Z0-9_.]+)\s*\}\}\s*<tr([^>]*)>([\s\S]*?)<\/tr>\s*\{\{\/if\}\}/g,
    (_full, expr: string, attrs: string, inner: string) => {
      if (/\bdata-hbs-if\s*=/.test(attrs)) {
        return `<tr${attrs}>${inner}</tr>`;
      }
      return `<tr${attrs} data-hbs-if="${expr}">${inner}</tr>`;
    },
  );
}

/**
 * Restores <tr data-hbs-if="expr">...</tr> back into {{#if expr}}<tr>...</tr>{{/if}}
 * and cleans up rich-text inline formatting tags or &nbsp; inserted inside {{...}} delimiters.
 */
export function restoreTemplateHtmlFromEditor(html: string): string {
  if (!html) return '';

  // 1. Restore conditional table rows stored in data-hbs-if attributes
  let restored = html.replace(
    /<tr([^>]*?)\s+data-hbs-if="([a-zA-Z0-9_.]+)"([^>]*)>([\s\S]*?)<\/tr>/g,
    (_full, beforeAttrs: string, expr: string, afterAttrs: string, inner: string) =>
      `{{#if ${expr}}}<tr${beforeAttrs}${afterAttrs}>${inner}</tr>{{/if}}`,
  );

  // 2. Repair Handlebars expressions split by inline Tiptap tags or non-breaking spaces
  restored = restored.replace(/\{\{\{?[\s\S]*?\}\}\}?/g, (expr) => {
    const cleaned = expr
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/[\u00a0\u200b\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/([a-zA-Z0-9_])\s*\.\s*([a-zA-Z0-9_])/g, '$1.$2')
      .replace(/\{\{\s+/g, '{{')
      .replace(/\s+\}\}/g, '}}');
    return cleaned;
  });

  return restored;
}

/**
 * Normalizes template HTML before Handlebars AST parsing & compilation:
 * - Restores editor table conditionals & split inline tokens
 * - Promotes double-brace HTML image tokens {{signatory.signature}} / {{company.logo}}
 *   ONLY when not already triple-braced (prevents {{{{...}}}} parse corruption!)
 */
export function normalizeTemplateHtmlForCompile(html: string): string {
  if (!html) return '';
  const restored = restoreTemplateHtmlFromEditor(html);
  return restored
    .replace(/(?<!\{)\{\{signatory\.signature\}\}(?!\})/g, '{{{signatory.signature}}}')
    .replace(/(?<!\{)\{\{company\.logo\}\}(?!\})/g, '{{{company.logo}}}');
}

interface HbsAstNode {
  type: string;
  path?: HbsAstNode;
  params?: HbsAstNode[];
  hash?: { pairs?: Array<{ value: HbsAstNode }> };
  program?: { body?: HbsAstNode[] };
  inverse?: { body?: HbsAstNode[] };
  original?: string;
  parts?: string[];
  data?: boolean;
  name?: HbsAstNode;
}

function collectAstReferences(
  statements: HbsAstNode[] | undefined,
  referencedVariables: Set<string>,
  unsupportedVariables: Set<string>,
  issues: ValidationIssue[],
  scopedDepth: number,
) {
  if (!statements) return;

  const inspectExpr = (node: HbsAstNode | undefined) => {
    if (!node) return;
    if (node.type === 'PathExpression') {
      const pathStr = node.original || (node.parts ? node.parts.join('.') : '');
      if (!pathStr || pathStr === 'this' || node.data) return;
      if (scopedDepth > 0 && !pathStr.includes('.')) return;

      referencedVariables.add(pathStr);
      if (!SUPPORTED_VARIABLE_PATHS.has(pathStr)) {
        unsupportedVariables.add(pathStr);
      }
    } else if (node.type === 'SubExpression') {
      const helperName = node.path?.original || '';
      if (helperName && !APPROVED_HELPERS.has(helperName)) {
        issues.push({
          category: 'template',
          message: `The offer template uses an unapproved helper "${helperName}".`,
          actionPath: '/letter-templates',
          actionLabel: 'Review Template',
        });
      }
      node.params?.forEach(inspectExpr);
      node.hash?.pairs?.forEach((p) => inspectExpr(p.value));
    }
  };

  for (const stmt of statements) {
    if (stmt.type === 'MustacheStatement') {
      const isHelperCall =
        (stmt.params && stmt.params.length > 0) ||
        Boolean(stmt.hash?.pairs?.length);
      if (isHelperCall) {
        const helperName = stmt.path?.original || '';
        if (helperName && !APPROVED_HELPERS.has(helperName)) {
          issues.push({
            category: 'template',
            message: `The offer template uses an unapproved helper "${helperName}".`,
            actionPath: '/letter-templates',
            actionLabel: 'Review Template',
          });
        }
        stmt.params?.forEach(inspectExpr);
        stmt.hash?.pairs?.forEach((p) => inspectExpr(p.value));
      } else {
        inspectExpr(stmt.path);
      }
    } else if (stmt.type === 'BlockStatement') {
      const helperName = stmt.path?.original || '';
      if (!APPROVED_HELPERS.has(helperName)) {
        issues.push({
          category: 'template',
          message: `The offer template uses an unapproved block helper "#${helperName}".`,
          actionPath: '/letter-templates',
          actionLabel: 'Review Template',
        });
      }
      stmt.params?.forEach(inspectExpr);
      stmt.hash?.pairs?.forEach((p) => inspectExpr(p.value));
      const nextDepth =
        helperName === 'each' || helperName === 'with' ? scopedDepth + 1 : scopedDepth;
      collectAstReferences(
        stmt.program?.body,
        referencedVariables,
        unsupportedVariables,
        issues,
        nextDepth,
      );
      collectAstReferences(
        stmt.inverse?.body,
        referencedVariables,
        unsupportedVariables,
        issues,
        scopedDepth,
      );
    } else if (stmt.type === 'PartialStatement' || stmt.type === 'PartialBlockStatement') {
      issues.push({
        category: 'template',
        message: 'Template partials are not permitted for security reasons.',
        actionPath: '/letter-templates',
        actionLabel: 'Edit Template',
      });
    }
  }
}

export function validateTemplateSource(templateHtml: string): TemplateValidationResult {
  const normalizedSource = normalizeTemplateHtmlForCompile(templateHtml);
  const referencedVariables = new Set<string>();
  const unsupportedVariables = new Set<string>();
  const issues: ValidationIssue[] = [];

  if (!normalizedSource.trim()) {
    issues.push({
      category: 'template',
      message: 'The offer template content is empty.',
      actionPath: '/letter-templates',
      actionLabel: 'Edit Template',
    });
    return {
      valid: false,
      normalizedSource,
      syntaxError: 'Template body is empty.',
      unsupportedVariables: [],
      referencedVariables: [],
      issues,
    };
  }

  // Detect obvious quadruple braces before or during parse
  if (/\{\{\{\{/.test(normalizedSource)) {
    const msg = 'Invalid Handlebars syntax: quadruple braces ({{{{) are not allowed.';
    issues.push({
      category: 'template',
      message: msg,
      actionPath: '/letter-templates',
      actionLabel: 'Fix Template Syntax',
    });
    return {
      valid: false,
      normalizedSource,
      syntaxError: msg,
      unsupportedVariables: [],
      referencedVariables: [],
      issues,
    };
  }

  let ast: { body?: HbsAstNode[] };
  try {
    ast = Handlebars.parse(normalizedSource) as unknown as { body?: HbsAstNode[] };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Syntax error in template';
    const isUnclosedBlock = /Expecting.*CLOSE_RAW_BLOCK|doesn't match|OPEN_BLOCK|EOF/i.test(rawMsg);
    const friendlyMessage = isUnclosedBlock
      ? `The offer template contains an unclosed or mismatched conditional block (${rawMsg.split('\n')[0]}).`
      : `Invalid Handlebars syntax in template: ${rawMsg.split('\n')[0]}.`;

    issues.push({
      category: 'template',
      message: friendlyMessage,
      actionPath: '/letter-templates',
      actionLabel: 'Fix Template Syntax',
    });
    return {
      valid: false,
      normalizedSource,
      syntaxError: friendlyMessage,
      unsupportedVariables: [],
      referencedVariables: [],
      issues,
    };
  }

  collectAstReferences(ast.body, referencedVariables, unsupportedVariables, issues, 0);

  if (unsupportedVariables.size > 0) {
    for (const varName of unsupportedVariables) {
      issues.push({
        category: 'template',
        field: varName,
        message: `The offer template contains an unsupported variable: {{${varName}}}.`,
        actionPath: '/letter-templates',
        actionLabel: 'Fix Variable',
      });
    }
  }

  return {
    valid: issues.length === 0,
    normalizedSource,
    unsupportedVariables: Array.from(unsupportedVariables),
    referencedVariables: Array.from(referencedVariables),
    issues,
  };
}

export function sanitizeHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const forbiddenTags = ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'style'];
  for (const tag of forbiddenTags) {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  }

  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      }
      if ((name === 'href' || name === 'src') && value.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
      if (name === 'src' && !isValidImageAssetSrc(attr.value)) {
        // Prevent SSRF or broken external image URLs inside rendered offers
        el.removeAttribute(attr.name);
      }
    }
  });

  return doc.body.innerHTML;
}

export function findUnresolvedPlaceholders(renderedHtml: string): string[] {
  if (!renderedHtml) return [];
  const matches = renderedHtml.match(/\{\{[^}]+\}\}/g) || [];
  return Array.from(new Set(matches));
}

export function validateOfferSourceData(params: {
  company: CompanySettings;
  candidate: OfferCandidateSnapshot;
  employment: OfferEmploymentDetails;
  salaryBreakdown: SalaryBreakdown;
  documentSettings: OfferDocumentSettings;
  incentivePolicy?: IncentivePolicy;
  compensationModel?: CompensationModel;
  disableSalaryBreakdown?: boolean;
  existingOffers?: Array<{ id: string; referenceNumber: string }>;
  currentOfferId?: string;
  requireSignatureAsset?: boolean;
  actorRole?: WorkspaceUserRole;
  offerOrganizationId?: string;
}): ValidationIssue[] {
  const {
    company,
    candidate,
    employment,
    salaryBreakdown,
    documentSettings,
    incentivePolicy,
    compensationModel,
    disableSalaryBreakdown = true,
    existingOffers = [],
    currentOfferId,
    requireSignatureAsset = false,
    actorRole = 'Admin',
    offerOrganizationId,
  } = params;

  const effectiveCompensationModel: CompensationModel =
    compensationModel ||
    salaryBreakdown.compensationModel ||
    (disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');

  const issues: ValidationIssue[] = [];

  // Organization-level authorization & data isolation
  if (actorRole !== 'Admin' && actorRole !== 'HR') {
    issues.push({
      category: 'authorization',
      field: 'authorization.role',
      message: 'Unauthorized finalization attempt: only authorized HR or Admin personnel can approve and issue offer letters.',
    });
  }
  const companyOrgId = (company.organizationId || 'wds-org-001').trim();
  if (offerOrganizationId && offerOrganizationId.trim() !== companyOrgId) {
    issues.push({
      category: 'authorization',
      field: 'authorization.organizationId',
      message: 'Organization isolation check failed: offer does not belong to the active organization workspace.',
    });
  }

  // Candidate required fields
  const cleanCandidateName = cleanText(candidate.fullName);
  const cleanCandidateEmail = cleanText(candidate.email);
  if (!cleanCandidateName) {
    issues.push({
      category: 'candidate',
      field: 'candidate.fullName',
      message: 'Candidate full name is required.',
    });
  }
  if (!cleanCandidateEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCandidateEmail)) {
    issues.push({
      category: 'candidate',
      field: 'candidate.email',
      message: 'Candidate email address is missing or invalid.',
    });
  }

  // Employment required fields
  if (!cleanText(employment.designation)) {
    issues.push({
      category: 'employment',
      field: 'employment.designation',
      message: 'Job designation is required.',
    });
  }
  if (!employment.employmentType) {
    issues.push({
      category: 'employment',
      field: 'employment.employmentType',
      message: 'Employment type is required.',
    });
  }
  if (!isValidCalendarDate(employment.joiningDate)) {
    issues.push({
      category: 'employment',
      field: 'employment.joiningDate',
      message: 'A valid date of joining is required.',
    });
  }
  if (!cleanText(employment.workLocation)) {
    issues.push({
      category: 'employment',
      field: 'employment.workLocation',
      message: 'Work location is required.',
    });
  }
  if (!employment.workMode) {
    issues.push({
      category: 'employment',
      field: 'employment.workMode',
      message: 'Work arrangement is required.',
    });
  }
  if (!cleanText(employment.workingDays) || !cleanText(employment.workingHours)) {
    issues.push({
      category: 'employment',
      field: 'employment.workingDays',
      message: 'Working days and office hours schedule are required.',
    });
  }
  if (!cleanText(employment.probationPeriod) || !cleanText(employment.noticePeriod)) {
    issues.push({
      category: 'employment',
      field: 'employment.probationPeriod',
      message: 'Probation period and notice period particulars are required.',
    });
  }
  if (
    (employment.employmentType === 'Contract' ||
      employment.employmentType === 'Internship') &&
    !isValidCalendarDate(employment.contractEndDate)
  ) {
    issues.push({
      category: 'employment',
      field: 'employment.contractEndDate',
      message: `End date is required for ${employment.employmentType} offers.`,
    });
  }

  // Compensation required fields
  if (effectiveCompensationModel === 'fixed_plus_variable') {
    const fixedMonthly = salaryBreakdown.fixedMonthlySalary ?? 0;
    const fixedAnnual = salaryBreakdown.fixedAnnualSalary ?? 0;
    const targetAnnual = salaryBreakdown.targetAnnualEarnings ?? 0;

    if (!Number.isFinite(fixedMonthly) || fixedMonthly <= 0) {
      issues.push({
        category: 'compensation',
        field: 'compensation.fixedMonthlySalary',
        message: 'Fixed monthly gross salary must be greater than zero.',
      });
    } else if (!salaryBreakdown.fixedSalaryConfirmed) {
      issues.push({
        category: 'compensation',
        field: 'compensation.fixedSalaryConfirmed',
        message:
          'Authorized confirmation is required before treating fixed monthly salary as approved gross monthly salary.',
      });
    }

    if (salaryBreakdown.showTargetEarnings) {
      const policyApproved = Boolean(
        incentivePolicy &&
          incentivePolicy.status === 'Approved' &&
          incentivePolicy.targetEarningsAchievableConfirmed,
      );
      if (!salaryBreakdown.incentiveSchemeApproved || !policyApproved) {
        issues.push({
          category: 'compensation',
          field: 'compensation.incentiveSchemeApproved',
          message:
            'An approved and verified incentive policy is required before displaying target annual earnings.',
          actionPath: '/incentive-policies',
          actionLabel: 'Review Incentive Policy',
        });
      }
      if (!Number.isFinite(targetAnnual) || targetAnnual <= 0) {
        issues.push({
          category: 'compensation',
          field: 'compensation.targetAnnualEarnings',
          message: 'Target annual earning opportunity must be greater than zero.',
        });
      } else if (targetAnnual < fixedAnnual) {
        issues.push({
          category: 'compensation',
          field: 'compensation.targetAnnualEarnings',
          message: 'Target annual earning opportunity cannot be less than fixed annual salary.',
        });
      } else if (targetAnnual === fixedAnnual) {
        issues.push({
          category: 'compensation',
          field: 'compensation.targetAnnualEarnings',
          message:
            'Target annual earning opportunity must exceed fixed annual salary when target earnings disclosure is enabled.',
        });
      }
    } else if (!salaryBreakdown.isValid && salaryBreakdown.validationError) {
      issues.push({
        category: 'compensation',
        field: 'compensation.targetAnnualEarnings',
        message: salaryBreakdown.validationError,
      });
    }

    if (documentSettings.includeSalaryAnnexure) {
      issues.push({
        category: 'compensation',
        field: 'document.includeSalaryAnnexure',
        message:
          'Salary Annexure is not permitted for fixed-plus-variable Telecaller offers.',
      });
    }
  } else {
    if (
      typeof salaryBreakdown.annualCTC !== 'number' ||
      !Number.isFinite(salaryBreakdown.annualCTC) ||
      salaryBreakdown.annualCTC <= 0
    ) {
      issues.push({
        category: 'compensation',
        field: 'compensation.annualCTC',
        message: 'Annual CTC must be greater than zero.',
      });
    }
    if (!disableSalaryBreakdown && !salaryBreakdown.isValid) {
      issues.push({
        category: 'compensation',
        field: 'salaryBreakdown',
        message: salaryBreakdown.validationError || 'Salary breakdown is invalid.',
      });
    }
  }

  // Company & Policy required configuration
  if (!(company.displayName || company.legalName || '').trim()) {
    issues.push({
      category: 'company',
      field: 'company.name',
      message: 'Company name is missing from organization settings.',
      actionPath: '/settings',
      actionLabel: 'Open Company Settings',
    });
  }
  if (!(company.hrEmail || company.email || '').trim()) {
    issues.push({
      category: 'company',
      field: 'company.email',
      message: 'Company HR email is missing from organization settings.',
      actionPath: '/settings',
      actionLabel: 'Open Company Settings',
    });
  }
  if (!(company.hrPhone || company.phone || '').trim()) {
    issues.push({
      category: 'company',
      field: 'company.phone',
      message: 'Company contact phone is missing from organization settings.',
      actionPath: '/settings',
      actionLabel: 'Open Company Settings',
    });
  }
  if (
    typeof company.defaultNoticePeriodDays !== 'number' ||
    !Number.isFinite(company.defaultNoticePeriodDays) ||
    company.defaultNoticePeriodDays < 0
  ) {
    issues.push({
      category: 'company',
      field: 'policy.noticePeriodDays',
      message: 'Applicable notice period policy is missing or invalid in Company Settings.',
      actionPath: '/settings',
      actionLabel: 'Open Company Settings',
    });
  }

  // Document metadata
  if (!documentSettings.referenceNumber.trim()) {
    issues.push({
      category: 'document',
      field: 'document.referenceNumber',
      message: 'Offer reference number is required.',
    });
  } else if (existingOffers.length > 0) {
    const duplicate = existingOffers.some(
      (o) =>
        o.id !== currentOfferId &&
        o.referenceNumber.trim().toLowerCase() ===
          documentSettings.referenceNumber.trim().toLowerCase(),
    );
    if (duplicate) {
      issues.push({
        category: 'document',
        field: 'document.referenceNumber',
        message: `Reference number ${documentSettings.referenceNumber} is already used by another offer.`,
      });
    }
  }
  if (!documentSettings.issueDate) {
    issues.push({
      category: 'document',
      field: 'document.issueDate',
      message: 'Offer issue date is required.',
    });
  }
  if (!documentSettings.expiryDate) {
    issues.push({
      category: 'document',
      field: 'document.expiryDate',
      message: 'Offer expiry date must be confirmed before issuance.',
    });
  } else if (
    documentSettings.issueDate &&
    documentSettings.expiryDate < documentSettings.issueDate
  ) {
    issues.push({
      category: 'document',
      field: 'document.expiryDate',
      message: 'Offer expiry date cannot be earlier than the issue date.',
    });
  }

  // Signatory configuration
  if (!company.signatoryName.trim() || !company.signatoryDesignation.trim()) {
    issues.push({
      category: 'signatory',
      field: 'signatory.fullName',
      message: 'Authorized signatory name and designation are incomplete in Company Settings.',
      actionPath: '/settings',
      actionLabel: 'Open Company Settings',
    });
  }
  if (
    requireSignatureAsset &&
    documentSettings.includeSignature &&
    !isValidImageAssetSrc(company.signatureDataUrl)
  ) {
    issues.push({
      category: 'signatory',
      field: 'signatory.signature',
      message:
        'Authorized signature asset is not uploaded in Company Settings. Upload it in Settings or disable "Include Authorized Signature" to issue unsigned.',
      actionPath: '/settings',
      actionLabel: 'Upload Signature in Settings',
    });
  }

  return issues;
}

export function validateRenderedOutput(
  renderedHtml: string,
  options?: {
    disableSalaryBreakdown?: boolean;
    compensationModel?: CompensationModel;
  },
): { issues: ValidationIssue[]; unresolvedPlaceholders: string[] } {
  const issues: ValidationIssue[] = [];
  const unresolvedPlaceholders = findUnresolvedPlaceholders(renderedHtml);

  if (unresolvedPlaceholders.length > 0) {
    issues.push({
      category: 'render',
      message: `Rendered document still contains unresolved expressions: ${unresolvedPlaceholders.join(', ')}.`,
      actionPath: '/letter-templates',
      actionLabel: 'Inspect Template',
    });
  }

  const plain = htmlToPlainText(renderedHtml);
  if (/\bNaN\b|\bundefined\b|\[object Object\]|\bnull\b/i.test(plain)) {
    issues.push({
      category: 'render',
      message: 'Rendered document contains invalid or unmapped values (NaN, undefined, or null).',
    });
  }
  if (/\bDear\s*,/i.test(plain)) {
    issues.push({
      category: 'render',
      message: 'Candidate greeting is incomplete because candidate name is missing.',
    });
  }

  if (options?.disableSalaryBreakdown && /annexure\s*a/i.test(plain)) {
    issues.push({
      category: 'render',
      message: 'Salary Annexure references are not permitted in the White Dart Solutions offer template.',
    });
  }

  if (options?.compensationModel === 'fixed_plus_variable') {
    if (
      /\b(basic\s+salary|house\s+rent\s+allowance|special\s+allowance|estimated\s+take[-\s]?home|net\s+take[-\s]?home)\b/i.test(
        plain,
      )
    ) {
      issues.push({
        category: 'render',
        message:
          'Basic Salary, HRA, allowance breakdowns, and take-home salary estimates are not permitted in the Telecaller fixed-plus-variable offer template.',
      });
    }
    if (/\bcost\s+to\s+company\b|\bannual\s+CTC\b|\bmonthly\s+CTC\b/i.test(plain)) {
      issues.push({
        category: 'render',
        message:
          'Single annual CTC terminology is not permitted in the Telecaller fixed-plus-variable offer template.',
      });
    }
    if (/candidate\s+acceptance\s+declaration|employee\s+acknowledgment|candidate\s+signature/i.test(plain)) {
      issues.push({
        category: 'render',
        message:
          'Candidate acceptance declaration or signature blocks are not permitted in the Telecaller offer template.',
      });
    }
    if (/accenlearn/i.test(plain)) {
      issues.push({
        category: 'render',
        message: 'Unexpected legacy branding detected in rendered document.',
      });
    }
  }

  return { issues, unresolvedPlaceholders };
}

export function renderHandlebarsTemplate(
  templateContent: string,
  context: OfferTemplateContext,
  options?: { isPlainText?: boolean },
): string {
  if (!templateContent) return '';
  const normalized = normalizeTemplateHtmlForCompile(templateContent);

  const compiled = safeHbs.compile(normalized, {
    noEscape: Boolean(options?.isPlainText),
    strict: false,
  });

  const rendered = compiled(context, {
    allowProtoPropertiesByDefault: false,
    allowProtoMethodsByDefault: false,
  });

  return options?.isPlainText ? rendered : sanitizeHtml(rendered);
}

/**
 * Centralized offer rendering & validation pipeline used identically for:
 * - Template sample preview
 * - Live offer preview
 * - Offer finalization
 * - Offer revision
 * - PDF export & document download
 */
export function renderOfferLetterPipeline(params: {
  templateHtml: string;
  company: CompanySettings;
  candidate: OfferCandidateSnapshot;
  employment: OfferEmploymentDetails;
  salaryBreakdown: SalaryBreakdown;
  documentSettings: OfferDocumentSettings;
  incentivePolicy?: IncentivePolicy;
  templateVersion?: string;
  acceptanceStatus?: string;
  acceptedAt?: string;
  compensationModel?: CompensationModel;
  disableSalaryBreakdown?: boolean;
  existingOffers?: Array<{ id: string; referenceNumber: string }>;
  currentOfferId?: string;
  requireSignatureAsset?: boolean;
  actorRole?: WorkspaceUserRole;
  offerOrganizationId?: string;
}): RenderOfferPipelineResult {
  const effectiveCompensationModel: CompensationModel =
    params.compensationModel ||
    params.salaryBreakdown.compensationModel ||
    (params.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');

  // 1-7. Normalize all source records into the strongly typed OfferTemplateContext
  const context = buildOfferTemplateContext({
    company: params.company,
    candidate: params.candidate,
    employment: params.employment,
    salaryBreakdown: params.salaryBreakdown,
    documentSettings: params.documentSettings,
    incentivePolicy: params.incentivePolicy,
    templateVersion: params.templateVersion,
    acceptanceStatus: params.acceptanceStatus,
    acceptedAt: params.acceptedAt,
  });

  // 8. Validate required source data
  const sourceIssues = validateOfferSourceData({
    company: params.company,
    candidate: params.candidate,
    employment: params.employment,
    salaryBreakdown: params.salaryBreakdown,
    documentSettings: params.documentSettings,
    incentivePolicy: params.incentivePolicy,
    compensationModel: effectiveCompensationModel,
    disableSalaryBreakdown: params.disableSalaryBreakdown,
    existingOffers: params.existingOffers,
    currentOfferId: params.currentOfferId,
    requireSignatureAsset: params.requireSignatureAsset,
    actorRole: params.actorRole,
    offerOrganizationId: params.offerOrganizationId,
  });

  // 9. Parse & validate template source AST (never treating raw expressions as unresolved errors)
  const templateValidation = validateTemplateSource(params.templateHtml);
  if (!templateValidation.valid && templateValidation.syntaxError) {
    const allIssues = [...templateValidation.issues, ...sourceIssues];
    return {
      ok: false,
      canFinalize: false,
      renderedHtml: '',
      context,
      templateValidation,
      sourceIssues,
      renderIssues: [],
      allIssues,
      unresolvedPlaceholders: [],
    };
  }

  // 10-11. Compile & execute Handlebars template and sanitize output HTML
  let renderedHtml = '';
  const compileRenderIssues: ValidationIssue[] = [];
  try {
    const compiled = safeHbs.compile(templateValidation.normalizedSource, {
      strict: false,
    });
    const rawRendered = compiled(context, {
      allowProtoPropertiesByDefault: false,
      allowProtoMethodsByDefault: false,
    });
    renderedHtml = sanitizeHtml(rawRendered);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Template execution error';
    compileRenderIssues.push({
      category: 'template',
      message: `Unable to render offer template: ${msg.split('\n')[0]}.`,
      actionPath: '/letter-templates',
      actionLabel: 'Open Letter Templates',
    });
  }

  // 12. Validate the rendered output only
  const { issues: outputIssues, unresolvedPlaceholders } = renderedHtml
    ? validateRenderedOutput(renderedHtml, {
        disableSalaryBreakdown: params.disableSalaryBreakdown,
        compensationModel: effectiveCompensationModel,
      })
    : { issues: [], unresolvedPlaceholders: [] };

  const renderIssues = [...compileRenderIssues, ...outputIssues];
  const allIssues = [
    ...templateValidation.issues,
    ...sourceIssues,
    ...renderIssues,
  ];

  // 13. Return rendered HTML & full structured diagnostics
  return {
    ok: templateValidation.valid && renderIssues.length === 0,
    canFinalize: allIssues.length === 0,
    renderedHtml,
    context,
    templateValidation,
    sourceIssues,
    renderIssues,
    allIssues,
    unresolvedPlaceholders,
  };
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, '');
  }
  const parser = new DOMParser();
  const withBreaks = html
    .replace(/<\/p>/gi, '</p>\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/li>/gi, '</li>\n')
    .replace(/<\/h[1-6]>/gi, '\n\n');
  const doc = parser.parseFromString(withBreaks, 'text/html');
  return (doc.body.textContent || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
