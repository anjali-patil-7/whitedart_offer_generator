import { CompensationModel, SalaryBreakdown, SalaryConfig } from '@/src/types';

export const DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY = 15000;
export const DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS = 500000;
export const APPROVED_TARGET_EARNING_PRESETS = [300000, 400000, 500000] as const;

export function resolveCompensationModel(
  config: Pick<SalaryConfig, 'compensationModel'>,
  fallbackModel: CompensationModel = 'ctc_breakdown',
): CompensationModel {
  return config.compensationModel || fallbackModel;
}

export function calculateSalaryBreakdown(config: SalaryConfig): SalaryBreakdown {
  const model = config.compensationModel || 'ctc_breakdown';

  if (model === 'fixed_plus_variable') {
    const rawMonthly = Number(config.fixedMonthlySalary);
    const safeMonthly = Number.isFinite(rawMonthly) ? Math.max(0, rawMonthly) : 0;
    const fixedMonthlyPaise = Math.round(safeMonthly * 100);
    const fixedAnnualPaise = fixedMonthlyPaise * 12;

    const fixedMonthlySalary = fixedMonthlyPaise / 100;
    const fixedAnnualSalary = fixedAnnualPaise / 100;

    const fixedSalaryConfirmed = Boolean(config.fixedSalaryConfirmed);
    const incentiveSchemeApproved = Boolean(config.incentiveSchemeApproved);
    const requestedShowTarget = Boolean(config.showTargetEarnings);
    const showTargetEarnings = requestedShowTarget && incentiveSchemeApproved;

    const rawTarget = Number(config.targetAnnualEarnings);
    const safeTarget = Number.isFinite(rawTarget) ? Math.max(0, rawTarget) : 0;
    const targetAnnualPaise = Math.round(safeTarget * 100);
    const targetAnnualEarnings = targetAnnualPaise / 100;

    const targetAnnualIncentivePaise =
      targetAnnualPaise > fixedAnnualPaise ? targetAnnualPaise - fixedAnnualPaise : 0;
    const targetAnnualIncentive = targetAnnualIncentivePaise / 100;
    const averageMonthlyTargetIncentive = Math.round(targetAnnualIncentivePaise / 12) / 100;

    let validationError: string | undefined;
    if (!Number.isFinite(rawMonthly) || fixedMonthlyPaise <= 0) {
      validationError = 'Fixed monthly gross salary must be greater than zero.';
    } else if (requestedShowTarget && !incentiveSchemeApproved) {
      validationError =
        'An approved incentive scheme is required before displaying target annual earnings.';
    } else if (requestedShowTarget && (!Number.isFinite(rawTarget) || targetAnnualPaise <= 0)) {
      validationError = 'Target annual earning opportunity must be greater than zero.';
    } else if (requestedShowTarget && targetAnnualPaise < fixedAnnualPaise) {
      validationError =
        'Target annual earning opportunity cannot be less than fixed annual salary.';
    } else if (requestedShowTarget && targetAnnualPaise === fixedAnnualPaise) {
      validationError =
        'Target annual earning opportunity must exceed fixed annual salary when target earnings disclosure is enabled.';
    }

    return {
      compensationModel: 'fixed_plus_variable',
      // Store fixed salary in annualCTC/monthlyCTC for legacy consumers so ₹5 LPA is NEVER stored as guaranteed CTC
      annualCTC: Math.round(fixedAnnualSalary),
      monthlyCTC: Math.round(fixedMonthlySalary),
      annualBasic: 0,
      monthlyBasic: 0,
      annualHRA: 0,
      monthlyHRA: 0,
      annualSpecialAllowance: 0,
      monthlySpecialAllowance: 0,
      additionalAllowances: [],
      totalAnnual: Math.round(fixedAnnualSalary),
      totalMonthly: Math.round(fixedMonthlySalary),
      fixedMonthlySalary,
      fixedAnnualSalary,
      fixedSalaryConfirmed,
      showTargetEarnings,
      incentiveSchemeApproved,
      targetAnnualEarnings,
      targetAnnualIncentive,
      averageMonthlyTargetIncentive,
      isValid: !validationError,
      validationError,
    };
  }

  const annualCTC = Math.max(0, Math.round(Number(config.annualCTC) || 0));
  const basicPercent = Math.max(0, Math.min(100, Number(config.basicPercent) || 0));
  const hraPercentOfBasic = Math.max(0, Math.min(100, Number(config.hraPercentOfBasic) || 0));

  const annualBasic = Math.round((annualCTC * basicPercent) / 100);
  const annualHRA = Math.round((annualBasic * hraPercentOfBasic) / 100);

  const additionalAllowances = (config.additionalAllowances || []).map((item) => {
    const annualAmount = Math.round(Number(item.annualAmount) || 0);
    return {
      id: item.id,
      name: item.name.trim() || 'Fixed Allowance',
      annualAmount,
      monthlyAmount: Math.round(annualAmount / 12),
    };
  });

  const additionalTotalAnnual = additionalAllowances.reduce(
    (sum, item) => sum + item.annualAmount,
    0,
  );

  const annualSpecialAllowance = annualCTC - annualBasic - annualHRA - additionalTotalAnnual;

  const hasNegativeAllowance = additionalAllowances.some((a) => a.annualAmount < 0);
  const totalAllocated =
    annualBasic + annualHRA + additionalTotalAnnual + Math.max(0, annualSpecialAllowance);

  let validationError: string | undefined;
  if (annualCTC <= 0) {
    validationError = 'Annual CTC must be greater than zero.';
  } else if (hasNegativeAllowance) {
    validationError = 'Allowance amounts cannot be negative.';
  } else if (annualSpecialAllowance < 0) {
    validationError = `Allocated components exceed Annual CTC by ${Math.abs(
      annualSpecialAllowance,
    ).toLocaleString('en-IN')}. Reduce Basic %, HRA %, or fixed allowances.`;
  } else if (totalAllocated !== annualCTC) {
    validationError = 'Salary component totals do not match Annual CTC.';
  }

  const monthlyCTC = Math.round(annualCTC / 12);
  const monthlyBasic = Math.round(annualBasic / 12);
  const monthlyHRA = Math.round(annualHRA / 12);
  const monthlySpecialAllowance = Math.round(annualSpecialAllowance / 12);

  return {
    compensationModel: model,
    annualCTC,
    monthlyCTC,
    annualBasic,
    monthlyBasic,
    annualHRA,
    monthlyHRA,
    annualSpecialAllowance,
    monthlySpecialAllowance,
    additionalAllowances,
    totalAnnual: annualBasic + annualHRA + additionalTotalAnnual + annualSpecialAllowance,
    totalMonthly: Math.round(
      (annualBasic + annualHRA + additionalTotalAnnual + annualSpecialAllowance) / 12,
    ),
    isValid: !validationError,
    validationError,
  };
}

