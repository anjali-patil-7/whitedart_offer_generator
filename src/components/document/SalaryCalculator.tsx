import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import { CurrencyCode, SalaryAllowance, SalaryBreakdown, SalaryConfig } from '@/src/types';
import { generateId } from '@/src/services/storage.service';
import { formatCurrency } from '@/src/utils/formatters';
import { Button } from '@/src/components/ui/Button';
import { Input, Label } from '@/src/components/ui/FormControls';

interface SalaryCalculatorProps {
  config: SalaryConfig;
  breakdown: SalaryBreakdown;
  currency: CurrencyCode;
  onChange: (next: SalaryConfig) => void;
  disabled?: boolean;
}

export function SalaryCalculator({
  config,
  breakdown,
  currency,
  onChange,
  disabled = false,
}: SalaryCalculatorProps) {
  const handleAddAllowance = () => {
    const nextAllowance: SalaryAllowance = {
      id: generateId(),
      name: 'Travel / Wellness Allowance',
      annualAmount: 0,
    };
    onChange({
      ...config,
      additionalAllowances: [...config.additionalAllowances, nextAllowance],
    });
  };

  const handleUpdateAllowance = (
    id: string,
    updates: Partial<SalaryAllowance>,
  ) => {
    onChange({
      ...config,
      additionalAllowances: config.additionalAllowances.map((a) =>
        a.id === id ? { ...a, ...updates } : a,
      ),
    });
  };

  const handleRemoveAllowance = (id: string) => {
    onChange({
      ...config,
      additionalAllowances: config.additionalAllowances.filter((a) => a.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <Label required>Annual CTC ({currency})</Label>
          <Input
            type="number"
            min={0}
            step={10000}
            disabled={disabled}
            value={config.annualCTC}
            onChange={(e) =>
              onChange({
                ...config,
                annualCTC: Math.max(0, Number(e.target.value) || 0),
              })
            }
          />
        </div>
        <div>
          <Label>Basic Salary (% of CTC)</Label>
          <Input
            type="number"
            min={0}
            max={100}
            step={1}
            disabled={disabled}
            value={config.basicPercent}
            onChange={(e) =>
              onChange({
                ...config,
                basicPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
              })
            }
          />
        </div>
        <div>
          <Label>HRA (% of Basic)</Label>
          <Input
            type="number"
            min={0}
            max={100}
            step={1}
            disabled={disabled}
            value={config.hraPercentOfBasic}
            onChange={(e) =>
              onChange({
                ...config,
                hraPercentOfBasic: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
              })
            }
          />
        </div>
      </div>

      {/* Additional Fixed Allowances */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">
            Optional Fixed Allowances (Annual)
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={handleAddAllowance}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Allowance
          </Button>
        </div>

        {config.additionalAllowances.length > 0 && (
          <div className="space-y-2">
            {config.additionalAllowances.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Allowance name"
                  disabled={disabled}
                  value={item.name}
                  onChange={(e) =>
                    handleUpdateAllowance(item.id, { name: e.target.value })
                  }
                  className="flex-1"
                />
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  placeholder="Annual amount"
                  disabled={disabled}
                  value={item.annualAmount}
                  onChange={(e) =>
                    handleUpdateAllowance(item.id, {
                      annualAmount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-36 tabular-nums"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  onClick={() => handleRemoveAllowance(item.id)}
                  aria-label="Remove allowance"
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!breakdown.isValid && breakdown.validationError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{breakdown.validationError}</span>
        </div>
      )}

      {/* Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="text-left font-semibold px-3 py-2">Component</th>
              <th className="text-right font-semibold px-3 py-2">Monthly CTC</th>
              <th className="text-right font-semibold px-3 py-2">Annual CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            <tr>
              <td className="px-3 py-2">Basic Salary ({config.basicPercent}%)</td>
              <td className="px-3 py-2 text-right font-mono-tabular">
                {formatCurrency(breakdown.monthlyBasic, currency)}
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular">
                {formatCurrency(breakdown.annualBasic, currency)}
              </td>
            </tr>
            <tr>
              <td className="px-3 py-2">HRA ({config.hraPercentOfBasic}% of Basic)</td>
              <td className="px-3 py-2 text-right font-mono-tabular">
                {formatCurrency(breakdown.monthlyHRA, currency)}
              </td>
              <td className="px-3 py-2 text-right font-mono-tabular">
                {formatCurrency(breakdown.annualHRA, currency)}
              </td>
            </tr>
            {breakdown.additionalAllowances.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2">{a.name}</td>
                <td className="px-3 py-2 text-right font-mono-tabular">
                  {formatCurrency(a.monthlyAmount, currency)}
                </td>
                <td className="px-3 py-2 text-right font-mono-tabular">
                  {formatCurrency(a.annualAmount, currency)}
                </td>
              </tr>
            ))}
            <tr>
              <td className="px-3 py-2">Special Allowance (Balancing)</td>
              <td
                className={`px-3 py-2 text-right font-mono-tabular ${
                  breakdown.annualSpecialAllowance < 0 ? 'text-red-600 font-semibold' : ''
                }`}
              >
                {formatCurrency(breakdown.monthlySpecialAllowance, currency)}
              </td>
              <td
                className={`px-3 py-2 text-right font-mono-tabular ${
                  breakdown.annualSpecialAllowance < 0 ? 'text-red-600 font-semibold' : ''
                }`}
              >
                {formatCurrency(breakdown.annualSpecialAllowance, currency)}
              </td>
            </tr>
            <tr className="bg-indigo-50/70 font-semibold text-slate-900">
              <td className="px-3 py-2.5">Total Cost to Company (CTC)</td>
              <td className="px-3 py-2.5 text-right font-mono-tabular">
                {formatCurrency(breakdown.totalMonthly, currency)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono-tabular">
                {formatCurrency(breakdown.totalAnnual, currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-500">
        Monthly CTC shows annualized CTC divided by 12 and is not net take-home pay.
      </p>
    </div>
  );
}
