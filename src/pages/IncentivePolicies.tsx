import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Award,
  CheckCircle2,
  Copy,
  FilePlus,
  Lock,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import {
  INCENTIVE_CALCULATION_METHOD_LABELS,
  INCENTIVE_PERFORMANCE_METRICS,
  IncentiveCalculationMethod,
  IncentivePolicy,
  TemplateStatus,
} from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/src/components/ui/FormControls';
import { ConfirmDialog } from '@/src/components/ui/Dialog';

const STATUS_BADGE: Record<TemplateStatus, string> = {
  Draft: 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

function getMissingApprovalFields(policy: {
  name: string;
  version: string;
  effectiveDate: string;
  primaryTargetMetric: string;
  targetValue: string;
  minimumEligibilityCriteria: string;
  incentiveRateOrAmount: string;
  conversionVerificationRequirements: string;
  cancelledTransactionTreatment: string;
  paymentSchedule: string;
  targetEarningsAchievableConfirmed: boolean;
}): string[] {
  const missing: string[] = [];
  if (!policy.name.trim()) missing.push('Incentive policy name');
  if (!policy.version.trim()) missing.push('Policy version');
  if (!policy.effectiveDate.trim()) missing.push('Effective date');
  if (!policy.primaryTargetMetric.trim()) missing.push('Primary target metric');
  if (!policy.targetValue.trim()) missing.push('Target value');
  if (!policy.minimumEligibilityCriteria.trim()) missing.push('Minimum eligibility criteria');
  if (!policy.incentiveRateOrAmount.trim()) missing.push('Incentive amount or percentage');
  if (!policy.conversionVerificationRequirements.trim()) {
    missing.push('Conversion verification requirements');
  }
  if (!policy.cancelledTransactionTreatment.trim()) {
    missing.push('Treatment of cancelled transactions');
  }
  if (!policy.paymentSchedule.trim()) missing.push('Incentive payment schedule');
  if (!policy.targetEarningsAchievableConfirmed) {
    missing.push('Confirmation that disclosed target earnings are achievable under this policy');
  }
  return missing;
}

export default function IncentivePolicies() {
  const {
    incentivePolicies,
    offers,
    currentUserRole,
    upsertIncentivePolicy,
    setIncentivePolicyStatus,
    duplicateIncentivePolicy,
    deleteIncentivePolicy,
  } = useWorkspace();

  const isAuthorizedAdmin = currentUserRole === 'Admin' || currentUserRole === 'HR';

  const [selectedId, setSelectedId] = useState<string>(incentivePolicies[0]?.id || '');
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [measurementPeriod, setMeasurementPeriod] = useState<'Monthly' | 'Quarterly' | 'Annual'>(
    'Monthly',
  );
  const [targetMetrics, setTargetMetrics] = useState<string[]>([]);
  const [primaryTargetMetric, setPrimaryTargetMetric] = useState('Successful conversions');
  const [targetValue, setTargetValue] = useState('');
  const [minimumEligibilityCriteria, setMinimumEligibilityCriteria] = useState('');
  const [calculationMethod, setCalculationMethod] = useState<IncentiveCalculationMethod>(
    'per_verified_conversion',
  );
  const [incentiveRateOrAmount, setIncentiveRateOrAmount] = useState('');
  const [conversionVerificationRequirements, setConversionVerificationRequirements] = useState('');
  const [cancelledTransactionTreatment, setCancelledTransactionTreatment] = useState('');
  const [paymentSchedule, setPaymentSchedule] = useState('');
  const [maximumIncentiveLimit, setMaximumIncentiveLimit] = useState('');
  const [status, setStatus] = useState<TemplateStatus>('Draft');
  const [achievableConfirmed, setAchievableConfirmed] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [deletingPolicy, setDeletingPolicy] = useState<IncentivePolicy | null>(null);

  const selectedPolicy = useMemo(
    () => incentivePolicies.find((p) => p.id === selectedId) || incentivePolicies[0],
    [incentivePolicies, selectedId],
  );

  const lockedByIssuedOffers = useMemo(() => {
    if (!selectedPolicy || selectedPolicy.status !== 'Approved') return false;
    return offers.some(
      (o) =>
        o.documentSettings?.incentivePolicyId === selectedPolicy.id &&
        o.status !== 'Draft' &&
        o.status !== 'Pending Approval',
    );
  }, [offers, selectedPolicy]);

  useEffect(() => {
    if (!selectedPolicy) return;
    setSelectedId(selectedPolicy.id);
    setName(selectedPolicy.name);
    setVersion(selectedPolicy.version);
    setEffectiveDate(selectedPolicy.effectiveDate);
    setMeasurementPeriod(selectedPolicy.measurementPeriod);
    setTargetMetrics(selectedPolicy.targetMetrics || []);
    setPrimaryTargetMetric(selectedPolicy.primaryTargetMetric || 'Successful conversions');
    setTargetValue(selectedPolicy.targetValue);
    setMinimumEligibilityCriteria(selectedPolicy.minimumEligibilityCriteria);
    setCalculationMethod(selectedPolicy.calculationMethod);
    setIncentiveRateOrAmount(selectedPolicy.incentiveRateOrAmount);
    setConversionVerificationRequirements(selectedPolicy.conversionVerificationRequirements);
    setCancelledTransactionTreatment(selectedPolicy.cancelledTransactionTreatment);
    setPaymentSchedule(selectedPolicy.paymentSchedule);
    setMaximumIncentiveLimit(selectedPolicy.maximumIncentiveLimit);
    setStatus(selectedPolicy.status);
    setAchievableConfirmed(Boolean(selectedPolicy.targetEarningsAchievableConfirmed));
    setIsDirty(false);
  }, [selectedPolicy]);

  const missingForApproval = useMemo(
    () =>
      getMissingApprovalFields({
        name,
        version,
        effectiveDate,
        primaryTargetMetric,
        targetValue,
        minimumEligibilityCriteria,
        incentiveRateOrAmount,
        conversionVerificationRequirements,
        cancelledTransactionTreatment,
        paymentSchedule,
        targetEarningsAchievableConfirmed: achievableConfirmed,
      }),
    [
      name,
      version,
      effectiveDate,
      primaryTargetMetric,
      targetValue,
      minimumEligibilityCriteria,
      incentiveRateOrAmount,
      conversionVerificationRequirements,
      cancelledTransactionTreatment,
      paymentSchedule,
      achievableConfirmed,
    ],
  );

  const handleToggleMetric = (metric: string) => {
    if (lockedByIssuedOffers || !isAuthorizedAdmin) return;
    setTargetMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric],
    );
    setIsDirty(true);
  };

  const handleCreateNew = () => {
    if (!isAuthorizedAdmin) return;
    const created = upsertIncentivePolicy({
      name: 'New Performance Incentive Policy (Draft)',
      version: '1.0.0',
      effectiveDate: '',
      measurementPeriod: 'Monthly',
      targetMetrics: ['Outbound calls', 'Connected calls', 'Qualified leads', 'Successful conversions'],
      primaryTargetMetric: 'Successful conversions',
      targetValue: '',
      minimumEligibilityCriteria: '',
      calculationMethod: 'per_verified_conversion',
      incentiveRateOrAmount: '',
      conversionVerificationRequirements: '',
      cancelledTransactionTreatment: '',
      paymentSchedule: '',
      maximumIncentiveLimit: '',
      status: 'Draft',
      targetEarningsAchievableConfirmed: false,
    });
    setSelectedId(created.id);
    toast.success('Created new draft incentive policy.');
  };

  const handleSave = (targetStatus?: TemplateStatus) => {
    if (!isAuthorizedAdmin) {
      toast.error('Only authorized administrators can configure incentive policies.');
      return;
    }
    if (lockedByIssuedOffers) {
      toast.error(
        'This approved policy is referenced by issued offers and cannot be modified retrospectively. Create a new version instead.',
      );
      return;
    }
    if (!name.trim()) {
      toast.error('Incentive policy name is required.');
      return;
    }

    const nextStatus = targetStatus ?? status;
    if (nextStatus === 'Approved' && missingForApproval.length > 0) {
      toast.error(
        `Cannot approve policy while unconfirmed fields remain: ${missingForApproval.slice(0, 3).join(', ')}. Keeping in Draft status.`,
      );
      return;
    }

    const saved = upsertIncentivePolicy({
      id: selectedPolicy?.id,
      name: name.trim(),
      version: version.trim() || '1.0.0',
      effectiveDate,
      measurementPeriod,
      targetMetrics: targetMetrics.length > 0 ? targetMetrics : [primaryTargetMetric],
      primaryTargetMetric,
      targetValue: targetValue.trim(),
      minimumEligibilityCriteria: minimumEligibilityCriteria.trim(),
      calculationMethod,
      incentiveRateOrAmount: incentiveRateOrAmount.trim(),
      conversionVerificationRequirements: conversionVerificationRequirements.trim(),
      cancelledTransactionTreatment: cancelledTransactionTreatment.trim(),
      paymentSchedule: paymentSchedule.trim(),
      maximumIncentiveLimit: maximumIncentiveLimit.trim(),
      status: nextStatus,
      targetEarningsAchievableConfirmed: achievableConfirmed,
    });
    setStatus(saved.status);
    setIsDirty(false);
    toast.success(
      saved.status === 'Approved'
        ? `Incentive policy "${saved.name}" (v${saved.version}) saved and approved.`
        : `Incentive policy "${saved.name}" saved as ${saved.status}.`,
    );
  };

  const handleDuplicate = (policy: IncentivePolicy) => {
    const copy = duplicateIncentivePolicy(policy.id);
    if (copy) {
      setSelectedId(copy.id);
      toast.success(`Created new draft version "${copy.name}" (v${copy.version}).`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Policy Registry */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Incentive Policies</h2>
                <p className="text-xs text-slate-500">
                  Drafts remain unconfirmed until approved
                </p>
              </div>
              <Button size="sm" onClick={handleCreateNew} disabled={!isAuthorizedAdmin}>
                <FilePlus className="h-3.5 w-3.5" />
                New
              </Button>
            </div>

            <div className="space-y-2">
              {incentivePolicies.map((pol) => {
                const active = pol.id === selectedPolicy?.id;
                return (
                  <div
                    key={pol.id}
                    onClick={() => setSelectedId(pol.id)}
                    className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {pol.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          v{pol.version} · {pol.measurementPeriod}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                          STATUS_BADGE[pol.status]
                        }`}
                      >
                        {pol.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicate(pol);
                        }}
                        className="text-[11px] text-slate-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        New Version
                      </button>
                      {incentivePolicies.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingPolicy(pol);
                          }}
                          className="text-[11px] text-red-600 hover:text-red-700 inline-flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Important Governance Controls */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2 text-xs text-indigo-950">
            <div className="flex items-center gap-2 font-semibold text-indigo-900">
              <Award className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>Incentive Governance Controls</span>
            </div>
            <ul className="space-y-1.5 text-[11px] leading-relaxed list-disc pl-4 text-indigo-900">
              <li>Never invent unconfirmed business targets, commission rates, or percentages.</li>
              <li>Do not retrospectively change targets for completed assessment periods.</li>
              <li>Do not arbitrarily withhold earned incentives or impose unauthorized penalties.</li>
              <li>Variable compensation is never guaranteed salary.</li>
              <li>Employees must be able to understand and verify incentive calculations.</li>
            </ul>
          </div>
        </div>

        {/* Right Editor */}
        <div className="lg:col-span-8 space-y-4">
          {lockedByIssuedOffers && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Assessment Period Protection:</strong> This approved policy is linked to
                  issued offers and cannot be altered retrospectively. Create a new draft version to
                  publish updated terms.
                </span>
              </div>
              {selectedPolicy && (
                <Button size="sm" variant="outline" onClick={() => handleDuplicate(selectedPolicy)}>
                  <Copy className="h-3.5 w-3.5" />
                  Create New Version
                </Button>
              )}
            </div>
          )}

          {status === 'Draft' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Draft Policy (Unconfirmed):</strong> Unconfirmed incentive policies stay in
                Draft status and cannot be used to disclose target annual earning opportunities in
                offer letters until all terms are configured and approved.
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Performance Targets &amp; Incentive Policy Configuration
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure authorized White Dart Solutions telecalling incentive parameters.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {status !== 'Archived' && selectedPolicy && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setIncentivePolicyStatus(selectedPolicy.id, 'Archived');
                      setStatus('Archived');
                      toast.success('Policy archived.');
                    }}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </Button>
                )}
                {!lockedByIssuedOffers && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleSave('Draft')}
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Draft
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSave('Approved')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Policy
                    </Button>
                  </>
                )}
              </div>
            </div>

            {isDirty && !lockedByIssuedOffers && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                You have unsaved changes to this incentive policy.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label required>Incentive Policy Name</Label>
                <Input
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label required>Policy Version</Label>
                  <Input
                    disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                    value={version}
                    placeholder="1.0.0"
                    onChange={(e) => {
                      setVersion(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label required>Effective Date</Label>
                  <Input
                    type="date"
                    disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                    value={effectiveDate}
                    onChange={(e) => {
                      setEffectiveDate(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div>
                <Label required>Performance Measurement Period</Label>
                <Select
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  value={measurementPeriod}
                  onChange={(e) => {
                    setMeasurementPeriod(e.target.value as 'Monthly' | 'Quarterly' | 'Annual');
                    setIsDirty(true);
                  }}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Annual">Annual</option>
                </Select>
              </div>

              <div>
                <Label required>Incentive Calculation Method</Label>
                <Select
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  value={calculationMethod}
                  onChange={(e) => {
                    setCalculationMethod(e.target.value as IncentiveCalculationMethod);
                    setIsDirty(true);
                  }}
                >
                  {(Object.keys(INCENTIVE_CALCULATION_METHOD_LABELS) as IncentiveCalculationMethod[]).map(
                    (method) => (
                      <option key={method} value={method}>
                        {INCENTIVE_CALCULATION_METHOD_LABELS[method]}
                      </option>
                    ),
                  )}
                </Select>
              </div>

              <div>
                <Label required>Primary Target Metric</Label>
                <Select
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  value={primaryTargetMetric}
                  onChange={(e) => {
                    setPrimaryTargetMetric(e.target.value);
                    setIsDirty(true);
                  }}
                >
                  {INCENTIVE_PERFORMANCE_METRICS.map((metric) => (
                    <option key={metric} value={metric}>
                      {metric}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label required>Target Value (Confirmed Business Target)</Label>
                <Input
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Enter confirmed target (do not invent)"
                  value={targetValue}
                  onChange={(e) => {
                    setTargetValue(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label required>Incentive Amount or Percentage</Label>
                <Input
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Enter confirmed rate/amount or slab schedule"
                  value={incentiveRateOrAmount}
                  onChange={(e) => {
                    setIncentiveRateOrAmount(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label>Maximum Incentive Limit (If Applicable)</Label>
                <Input
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Optional cap or leave blank if uncapped"
                  value={maximumIncentiveLimit}
                  onChange={(e) => {
                    setMaximumIncentiveLimit(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label required>Incentive Payment Schedule</Label>
                <Input
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="e.g. Monthly payroll cycle after verification"
                  value={paymentSchedule}
                  onChange={(e) => {
                    setPaymentSchedule(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label>Approval Status</Label>
                <div className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{status}</span>
                  <span className="text-[11px] text-slate-500">
                    {status === 'Approved'
                      ? 'Authorized for target earnings disclosure'
                      : 'Draft / unconfirmed'}
                  </span>
                </div>
              </div>
            </div>

            {/* Measurable Performance Indicators */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Label>Supported Measurable Performance Indicators</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {INCENTIVE_PERFORMANCE_METRICS.map((metric) => {
                  const checked = targetMetrics.includes(metric);
                  return (
                    <label
                      key={metric}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        checked
                          ? 'border-indigo-300 bg-indigo-50/70 text-indigo-950 font-medium'
                          : 'border-slate-200 bg-white text-slate-600'
                      } ${lockedByIssuedOffers ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                        checked={checked}
                        onChange={() => handleToggleMetric(metric)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{metric}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-100">
              <div>
                <Label required>Minimum Eligibility Criteria</Label>
                <Textarea
                  rows={2}
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Specify attendance, active status, quality, or threshold requirements..."
                  value={minimumEligibilityCriteria}
                  onChange={(e) => {
                    setMinimumEligibilityCriteria(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label required>Conversion Verification Requirements</Label>
                <Textarea
                  rows={2}
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Specify how conversions or revenue are verified..."
                  value={conversionVerificationRequirements}
                  onChange={(e) => {
                    setConversionVerificationRequirements(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label required>Treatment of Cancelled Transactions</Label>
                <Textarea
                  rows={2}
                  disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                  placeholder="Specify how cancelled, refunded, or reversed transactions affect incentive eligibility..."
                  value={cancelledTransactionTreatment}
                  onChange={(e) => {
                    setCancelledTransactionTreatment(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>

            <label
              className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                achievableConfirmed
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                  : 'border-amber-200 bg-amber-50/70 text-amber-950'
              } ${lockedByIssuedOffers ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <input
                type="checkbox"
                disabled={lockedByIssuedOffers || !isAuthorizedAdmin}
                checked={achievableConfirmed}
                onChange={(e) => {
                  setAchievableConfirmed(e.target.checked);
                  setIsDirty(true);
                }}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <div>
                <div className="font-semibold">
                  Achievable Target Earnings &amp; Transparency Confirmation
                </div>
                <p className="text-[11px] mt-0.5">
                  I confirm that employees can understand and verify incentive calculations under this
                  policy, and any target annual earning opportunity disclosed in offer letters is
                  genuinely achievable under these approved terms.
                </p>
              </div>
            </label>

            {missingForApproval.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>Required before approval ({missingForApproval.length} remaining):</span>
                </div>
                <p className="text-[11px] text-slate-600">{missingForApproval.join(' · ')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingPolicy)}
        onClose={() => setDeletingPolicy(null)}
        onConfirm={() => {
          if (deletingPolicy) {
            const ok = deleteIncentivePolicy(deletingPolicy.id);
            if (ok) {
              toast.success(`Deleted "${deletingPolicy.name}".`);
            } else {
              toast.error('At least one incentive policy must remain in the workspace.');
            }
          }
          setDeletingPolicy(null);
        }}
        title="Delete Incentive Policy?"
        description={`Are you sure you want to delete "${deletingPolicy?.name}"? Existing finalized offer snapshots will remain intact.`}
        confirmLabel="Delete Policy"
        destructive
      />
    </div>
  );
}
