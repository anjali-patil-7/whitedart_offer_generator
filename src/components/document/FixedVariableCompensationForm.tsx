import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { CurrencyCode, IncentivePolicy, SalaryBreakdown, SalaryConfig } from '@/src/types';
import {
  APPROVED_TARGET_EARNING_PRESETS,
  DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY,
  DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS,
} from '@/src/services/salary.service';
import { formatCurrency, numberToCurrencyWords } from '@/src/utils/formatters';
import { Input, Label, Select } from '@/src/components/ui/FormControls';

interface FixedVariableCompensationFormProps {
  config: SalaryConfig;
  breakdown: SalaryBreakdown;
  currency: CurrencyCode;
  incentivePolicies?: IncentivePolicy[];
  selectedPolicyId?: string;
  onSelectPolicy?: (policyId: string) => void;
  onOpenPolicies?: () => void;
  onChange: (next: SalaryConfig) => void;
  disabled?: boolean;
}

type TargetOptionKey = 'fixed_only' | '300000' | '400000' | '500000' | 'custom';

export function FixedVariableCompensationForm({
  config,
  breakdown,
  currency,
  incentivePolicies = [],
  selectedPolicyId = '',
  onSelectPolicy,
  onOpenPolicies,
  onChange,
  disabled = false,
}: FixedVariableCompensationFormProps) {
  const fixedMonthly =
    typeof config.fixedMonthlySalary === 'number'
      ? config.fixedMonthlySalary
      : DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY;
  const fixedAnnual = breakdown.fixedAnnualSalary ?? fixedMonthly * 12;
  const fixedConfirmed = Boolean(config.fixedSalaryConfirmed);

  const selectedPolicy = incentivePolicies.find((p) => p.id === selectedPolicyId);
  const approvedPolicies = incentivePolicies.filter(
    (p) => p.status === 'Approved' && p.targetEarningsAchievableConfirmed,
  );
  const hasApprovedPolicy = Boolean(
    selectedPolicy
      ? selectedPolicy.status === 'Approved' && selectedPolicy.targetEarningsAchievableConfirmed
      : approvedPolicies.length > 0,
  );

  const incentiveApproved = Boolean(config.incentiveSchemeApproved) && hasApprovedPolicy;
  const requestedShowTarget = Boolean(config.showTargetEarnings);
  const targetAnnual =
    typeof config.targetAnnualEarnings === 'number'
      ? config.targetAnnualEarnings
      : DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS;

  const targetAnnualIncentive = breakdown.targetAnnualIncentive ?? 0;
  const averageMonthlyTargetIncentive = breakdown.averageMonthlyTargetIncentive ?? 0;

  const [customMode, setCustomMode] = useState(false);

  const activeOption: TargetOptionKey = !requestedShowTarget
    ? 'fixed_only'
    : customMode
      ? 'custom'
      : targetAnnual === 300000
        ? '300000'
        : targetAnnual === 400000
          ? '400000'
          : targetAnnual === 500000
            ? '500000'
            : 'custom';

  const handleSelectTargetOption = (option: TargetOptionKey) => {
    if (disabled) return;
    if (option === 'fixed_only') {
      setCustomMode(false);
      onChange({
        ...config,
        compensationModel: 'fixed_plus_variable',
        showTargetEarnings: false,
      });
      return;
    }

    if (!hasApprovedPolicy) return;

    if (option === 'custom') {
      setCustomMode(true);
      onChange({
        ...config,
        compensationModel: 'fixed_plus_variable',
        incentiveSchemeApproved: true,
        showTargetEarnings: true,
        targetAnnualEarnings:
          targetAnnual > fixedAnnual ? targetAnnual : DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS,
      });
      return;
    }

    setCustomMode(false);
    const presetAmount = Number(option);
    onChange({
      ...config,
      compensationModel: 'fixed_plus_variable',
      incentiveSchemeApproved: true,
      showTargetEarnings: true,
      targetAnnualEarnings: presetAmount,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. Fixed Gross Salary */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Fixed Salary (Guaranteed Compensation)
            </div>
            <p className="text-[11px] text-slate-500">
              Default Telecaller gross monthly salary: ₹15,000/month (₹1,80,000/year).
            </p>
          </div>
          {fixedMonthly !== DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY && !disabled && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  compensationModel: 'fixed_plus_variable',
                  fixedMonthlySalary: DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY,
                  annualCTC: DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY * 12,
                })
              }
              className="text-[11px] font-medium text-indigo-700 hover:text-indigo-800 underline cursor-pointer whitespace-nowrap"
            >
              Reset to ₹15,000
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label required>Fixed Monthly Gross Salary ({currency})</Label>
            <Input
              type="number"
              min={0}
              step={500}
              disabled={disabled}
              className="font-mono-tabular"
              value={fixedMonthly}
              onChange={(e) => {
                const raw = e.target.value;
                const val = raw === '' ? 0 : Math.max(0, Number(raw));
                onChange({
                  ...config,
                  compensationModel: 'fixed_plus_variable',
                  fixedMonthlySalary: Number.isFinite(val) ? val : 0,
                  annualCTC: Math.round((Number.isFinite(val) ? val : 0) * 12),
                });
              }}
            />
          </div>

          <div>
            <Label>Fixed Annual Salary (Monthly × 12)</Label>
            <div className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-mono-tabular font-semibold text-slate-900">
              <span>{formatCurrency(fixedAnnual, currency)}</span>
              <span className="text-[11px] font-sans font-normal text-slate-500">/ annum</span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-600">
          <strong>Fixed Annual in Words:</strong> {numberToCurrencyWords(fixedAnnual, currency)}
        </div>

        <label
          className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
            fixedConfirmed
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
              : 'border-amber-200 bg-amber-50/80 text-amber-950'
          } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <input
            type="checkbox"
            disabled={disabled}
            checked={fixedConfirmed}
            onChange={(e) =>
              onChange({
                ...config,
                compensationModel: 'fixed_plus_variable',
                fixedSalaryConfirmed: e.target.checked,
              })
            }
            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div>
            <div className="font-semibold flex items-center gap-1.5">
              {fixedConfirmed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-700 shrink-0" />
              )}
              <span>Authorized Confirmation Required</span>
            </div>
            <p className="text-[11px] mt-0.5 leading-snug">
              Confirm authorized management approval for{' '}
              <strong>{formatCurrency(fixedMonthly, currency)}</strong> gross monthly salary (
              {formatCurrency(fixedAnnual, currency)}/year) and Karnataka minimum wage compliance.
            </p>
          </div>
        </label>
      </div>

      {/* 2. Target Annual Earnings & Incentive Policy */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Performance-Linked Incentive &amp; Target Annual Earnings
            </div>
            <p className="text-[11px] text-slate-500">
              Target earning disclosure is permitted only when an approved incentive policy exists.
            </p>
          </div>
          {onOpenPolicies && (
            <button
              type="button"
              onClick={onOpenPolicies}
              className="text-[11px] font-medium text-indigo-700 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Manage Policies</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>

        {incentivePolicies.length > 0 && onSelectPolicy && (
          <div>
            <Label htmlFor="incentive-policy-select">Applicable Incentive Policy</Label>
            <Select
              id="incentive-policy-select"
              disabled={disabled}
              value={selectedPolicyId}
              onChange={(e) => {
                const nextId = e.target.value;
                onSelectPolicy(nextId);
                const nextPol = incentivePolicies.find((p) => p.id === nextId);
                const nextPolApproved = Boolean(
                  nextPol &&
                    nextPol.status === 'Approved' &&
                    nextPol.targetEarningsAchievableConfirmed,
                );
                onChange({
                  ...config,
                  compensationModel: 'fixed_plus_variable',
                  incentiveSchemeApproved: nextPolApproved,
                  showTargetEarnings: nextPolApproved ? config.showTargetEarnings : false,
                });
              }}
            >
              <option value="">-- Select incentive policy --</option>
              {incentivePolicies.map((pol) => (
                <option key={pol.id} value={pol.id}>
                  {pol.name} (v{pol.version} · {pol.status})
                </option>
              ))}
            </Select>
          </div>
        )}

        {!hasApprovedPolicy && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-950">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span>
              No approved incentive policy is active. Unconfirmed policies stay in{' '}
              <strong>Draft</strong> status, so target annual earnings options are disabled (only{' '}
              <strong>Fixed salary only</strong> can be issued).
            </span>
          </div>
        )}

        <div>
          <Label>Target Annual Earnings Option</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleSelectTargetOption('fixed_only')}
              className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${
                activeOption === 'fixed_only'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div>Fixed salary only</div>
              <div className="text-[11px] font-normal text-slate-500">
                No target annual earning figure
              </div>
            </button>

            {APPROVED_TARGET_EARNING_PRESETS.map((preset) => {
              const key = String(preset) as TargetOptionKey;
              const lpa = (preset / 100000).toFixed(0);
              const isSelected = activeOption === key;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={disabled || !hasApprovedPolicy}
                  onClick={() => handleSelectTargetOption(key)}
                  className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                    !hasApprovedPolicy ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>₹{lpa} LPA target earnings</div>
                  <div className="text-[11px] font-normal text-slate-500 font-mono-tabular">
                    {formatCurrency(preset, currency)} / yr opportunity
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              disabled={disabled || !hasApprovedPolicy}
              onClick={() => handleSelectTargetOption('custom')}
              className={`sm:col-span-2 px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                !hasApprovedPolicy ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                activeOption === 'custom'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div>Custom approved target earnings</div>
              <div className="text-[11px] font-normal text-slate-500">
                Specify another approved target annual earning opportunity
              </div>
            </button>
          </div>
        </div>

        {requestedShowTarget && incentiveApproved && activeOption === 'custom' && (
          <div>
            <Label required>Custom Target Annual Earning Opportunity ({currency})</Label>
            <Input
              type="number"
              min={0}
              step={10000}
              disabled={disabled}
              className="font-mono-tabular"
              value={targetAnnual}
              onChange={(e) => {
                const raw = e.target.value;
                const val = raw === '' ? 0 : Math.max(0, Number(raw));
                onChange({
                  ...config,
                  compensationModel: 'fixed_plus_variable',
                  incentiveSchemeApproved: true,
                  showTargetEarnings: true,
                  targetAnnualEarnings: Number.isFinite(val) ? val : 0,
                });
              }}
            />
          </div>
        )}

        {/* Separated Fixed vs Potential Variable Summary */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Guaranteed Fixed Annual Salary</span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {formatCurrency(fixedAnnual, currency)}
            </span>
          </div>
          {requestedShowTarget && incentiveApproved ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Potential Variable Compensation (Annual)</span>
                <span className="font-mono-tabular font-semibold text-indigo-700">
                  {formatCurrency(targetAnnualIncentive, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Average Monthly Target Incentive (÷ 12)</span>
                <span className="font-mono-tabular font-medium text-slate-800">
                  {formatCurrency(averageMonthlyTargetIncentive, currency)} / mo
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                <span className="font-semibold text-slate-900">
                  Target Annual Earning Opportunity (Non-Guaranteed)
                </span>
                <span className="font-mono-tabular font-bold text-slate-900">
                  {formatCurrency(targetAnnual, currency)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200">
              <span>Variable Incentive Disclosure</span>
              <span>Fixed salary only (performance incentives per approved policy)</span>
            </div>
          )}
        </div>
      </div>

      {!breakdown.isValid && breakdown.validationError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{breakdown.validationError}</span>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        <Info className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
        <span>
          Excludes Basic/HRA/allowance breakdowns, salary annexures, single CTC labels, and
          candidate acceptance declarations.
        </span>
      </div>
    </div>
  );
}
