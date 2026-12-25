import { useEffect, useMemo, useRef, useState } from 'react';
import { Editor } from '@tiptap/react';
import {
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FilePlus,
  History,
  PenLine,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import {
  CompensationModel,
  EmploymentType,
  LetterTemplate,
  TemplateStatus,
} from '@/src/types';
import { calculateSalaryBreakdown } from '@/src/services/salary.service';
import {
  renderOfferLetterPipeline,
  validateTemplateSource,
} from '@/src/services/template.service';
import { addDaysToISODate, formatDisplayDate, todayISODate } from '@/src/utils/formatters';
import { RichTextEditor } from '@/src/components/editor/RichTextEditor';
import { VariableSidebar } from '@/src/components/editor/VariableSidebar';
import { OfferDocumentPreview } from '@/src/components/document/OfferDocumentPreview';
import { Button } from '@/src/components/ui/Button';
import {
  Input,
  Label,
  Select,
  Textarea,
  ToggleSwitch,
} from '@/src/components/ui/FormControls';
import { ConfirmDialog, Dialog } from '@/src/components/ui/Dialog';

export default function LetterTemplates() {
  const {
    letterTemplates,
    companySettings,
    upsertLetterTemplate,
    duplicateLetterTemplate,
    deleteLetterTemplate,
    setDefaultLetterTemplate,
    setLetterTemplateStatus,
    restoreLetterTemplateVersion,
  } = useWorkspace();

  const [selectedId, setSelectedId] = useState<string>(letterTemplates[0]?.id || '');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<TemplateStatus>('Draft');
  const [description, setDescription] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-Time');
  const [contentHtml, setContentHtml] = useState('');
  const [compensationModel, setCompensationModel] =
    useState<CompensationModel>('fixed_plus_variable');
  const [disableSalaryBreakdown, setDisableSalaryBreakdown] = useState(true);
  const [includesInlineSignatory, setIncludesInlineSignatory] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState<LetterTemplate | null>(null);

  const editorRef = useRef<Editor | null>(null);

  const selectedTemplate = useMemo(
    () => letterTemplates.find((t) => t.id === selectedId) || letterTemplates[0],
    [letterTemplates, selectedId],
  );

  useEffect(() => {
    if (!selectedTemplate) return;
    setSelectedId(selectedTemplate.id);
    setName(selectedTemplate.name);
    setCode(selectedTemplate.code || 'WDS-OFL-CUSTOM');
    setStatus(selectedTemplate.status || 'Draft');
    setDescription(selectedTemplate.description);
    setEmploymentType(selectedTemplate.employmentType);
    setContentHtml(selectedTemplate.contentHtml);
    const derivedModel: CompensationModel =
      selectedTemplate.compensationModel ||
      (selectedTemplate.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');
    setCompensationModel(derivedModel);
    setDisableSalaryBreakdown(
      derivedModel === 'fixed_plus_variable'
        ? true
        : Boolean(selectedTemplate.disableSalaryBreakdown),
    );
    setIncludesInlineSignatory(
      Boolean(selectedTemplate.includesInlineSignatoryAndAcceptance),
    );
    setIsDefault(selectedTemplate.isDefault);
    setIsDirty(false);
  }, [selectedTemplate]);

  const handleInsertVariable = (token: string) => {
    if (previewMode) {
      toast.info('Switch to Edit mode to insert variables.');
      return;
    }
    const ed = editorRef.current;
    if (!ed) return;
    ed.chain().focus().insertContent(token).run();
    setIsDirty(true);
  };

  const handleCreateNew = () => {
    const created = upsertLetterTemplate({
      code: `WDS-OFL-${Math.floor(100 + Math.random() * 900)}`,
      version: '1.0.0',
      status: 'Draft',
      name: 'New White Dart Offer Letter Template',
      description: 'Custom offer letter template',
      employmentType: 'Full-Time',
      compensationModel: 'simple_ctc',
      disableSalaryBreakdown: true,
      includesInlineSignatoryAndAcceptance: false,
      isDefault: false,
      isStarter: false,
      contentHtml: `
        <p><strong>Reference Number:</strong> {{document.referenceNumber}}<br/><strong>Date of Issue:</strong> {{document.issueDate}}</p>
        <p>To,<br/><strong>{{candidate.fullName}}</strong><br/>{{candidate.address}}<br/>Email: {{candidate.email}}</p>
        <h1>OFFER OF EMPLOYMENT</h1>
        <p>Dear {{candidate.firstName}},</p>
        <p>We are pleased to offer you the position of <strong>{{employment.designation}}</strong> at <strong>{{company.name}}</strong>, commencing on <strong>{{employment.joiningDate}}</strong>.</p>
        <p>Your annual Cost to Company (CTC) will be <strong>₹{{compensation.annualCTC}} ({{compensation.annualCTCInWords}})</strong>.</p>
        <p>Kindly confirm your acceptance on or before <strong>{{document.expiryDate}}</strong>.</p>
      `.trim(),
    });
    setSelectedId(created.id);
    setPreviewMode(false);
    toast.success('Created new offer letter template.');
  };

  const templateValidation = useMemo(
    () => validateTemplateSource(contentHtml),
    [contentHtml],
  );

  const handleSave = () => {
    if (!name.trim()) {
      toast.error('Template name is required.');
      return;
    }
    if (!contentHtml.trim()) {
      toast.error('Template body cannot be empty.');
      return;
    }
    if (!templateValidation.valid) {
      toast.error(
        templateValidation.issues[0]?.message || 'Please fix Handlebars template errors before saving.',
      );
      return;
    }
    upsertLetterTemplate({
      id: selectedTemplate?.id,
      code: code.trim() || 'WDS-OFL-CUSTOM',
      version: selectedTemplate?.version || '1.0.0',
      status,
      name: name.trim(),
      description: description.trim(),
      employmentType,
      compensationModel,
      disableSalaryBreakdown:
        compensationModel === 'fixed_plus_variable' ? true : disableSalaryBreakdown,
      includesInlineSignatoryAndAcceptance: includesInlineSignatory,
      contentHtml: templateValidation.normalizedSource,
      isDefault,
      isStarter: selectedTemplate?.isStarter || false,
    });
    setIsDirty(false);
    toast.success('Offer letter template saved (version updated if body changed).');
  };

  const handleDuplicate = (tpl: LetterTemplate) => {
    const copy = duplicateLetterTemplate(tpl.id);
    if (copy) {
      setSelectedId(copy.id);
      setPreviewMode(false);
      toast.success(`Duplicated "${tpl.name}".`);
    }
  };

  const sampleBreakdown = useMemo(
    () =>
      compensationModel === 'fixed_plus_variable'
        ? calculateSalaryBreakdown({
            compensationModel: 'fixed_plus_variable',
            annualCTC: 180000,
            basicPercent: 0,
            hraPercentOfBasic: 0,
            additionalAllowances: [],
            fixedMonthlySalary: 15000,
            fixedSalaryConfirmed: true,
            showTargetEarnings: true,
            incentiveSchemeApproved: true,
            targetAnnualEarnings: 500000,
          })
        : calculateSalaryBreakdown({
            compensationModel,
            annualCTC: 480000,
            basicPercent: 50,
            hraPercentOfBasic: 50,
            additionalAllowances: [],
          }),
    [compensationModel],
  );

  const sampleDocSettings = useMemo(
    () => ({
      templateId: selectedTemplate?.id || '',
      templateVersion: selectedTemplate?.version || '1.0.0',
      referenceNumber: 'WDS/OFL/2026/000001',
      issueDate: todayISODate(),
      expiryDate: addDaysToISODate(
        todayISODate(),
        companySettings.defaultOfferValidityDays || 5,
      ),
      showMonthlyCTC: true,
      includeSalaryAnnexure: !disableSalaryBreakdown,
      includeLogo: true,
      includeSignature: true,
      includeAcceptanceSection: false,
    }),
    [selectedTemplate, companySettings.defaultOfferValidityDays, disableSalaryBreakdown],
  );

  const samplePipelineResult = useMemo(
    () =>
      renderOfferLetterPipeline({
        templateHtml: contentHtml,
        company: companySettings,
        candidate: {
          id: 'CAND-SAMPLE',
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
          employmentType,
          joiningDate: addDaysToISODate(todayISODate(), 14),
          workLocation: companySettings.defaultWorkLocation,
          workMode: companySettings.defaultWorkMode,
          reportingManager: '',
          probationPeriod: companySettings.defaultProbationPeriod,
          noticePeriod: companySettings.defaultNoticePeriod,
          workingDays: companySettings.defaultWorkingDays,
          workingHours: companySettings.defaultWorkingHours,
          contractEndDate: addDaysToISODate(todayISODate(), 180),
        },
        salaryBreakdown: sampleBreakdown,
        documentSettings: sampleDocSettings,
        incentivePolicy:
          compensationModel === 'fixed_plus_variable'
            ? {
                id: 'wds-inc-sample',
                name: 'Telecalling Executive Performance Incentive Policy',
                version: '1.0.0',
                effectiveDate: todayISODate(),
                measurementPeriod: 'Monthly',
                targetMetrics: ['Outbound calls', 'Connected calls', 'Qualified leads', 'Successful conversions'],
                primaryTargetMetric: 'Successful conversions',
                targetValue: 'As communicated in writing',
                minimumEligibilityCriteria: 'Active employment during assessment period',
                calculationMethod: 'per_verified_conversion',
                incentiveRateOrAmount: 'As per approved policy',
                conversionVerificationRequirements: 'Verified CRM and billing records',
                cancelledTransactionTreatment: 'Excluded from incentive credit',
                paymentSchedule: 'Monthly payroll cycle',
                maximumIncentiveLimit: '',
                status: 'Approved',
                targetEarningsAchievableConfirmed: true,
                createdAt: todayISODate(),
                updatedAt: todayISODate(),
              }
            : undefined,
        templateVersion: selectedTemplate?.version || '1.0.0',
        compensationModel,
        disableSalaryBreakdown:
          compensationModel === 'fixed_plus_variable' ? true : disableSalaryBreakdown,
      }),
    [
      contentHtml,
      companySettings,
      employmentType,
      sampleBreakdown,
      sampleDocSettings,
      selectedTemplate?.version,
      compensationModel,
      disableSalaryBreakdown,
    ],
  );
  const sampleRenderedHtml = samplePipelineResult.renderedHtml;

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Offer Letter Template Builder
            </h2>
            {selectedTemplate && (
              <span className="text-xs font-mono-tabular text-slate-500">
                {selectedTemplate.code} · v{selectedTemplate.version} · {selectedTemplate.status}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Keep master templates in Draft until company particulars and employment clauses are reviewed and approved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleCreateNew}>
            <FilePlus className="h-3.5 w-3.5" />
            New Template
          </Button>
          {selectedTemplate && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDuplicate(selectedTemplate)}
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
              >
                <History className="h-3.5 w-3.5" />
                Versions ({selectedTemplate.versionHistory?.length || 1})
              </Button>
              {selectedTemplate.status !== 'Approved' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const check = validateTemplateSource(selectedTemplate.contentHtml);
                    if (!check.valid) {
                      toast.error(
                        check.issues[0]?.message || 'Fix template syntax errors before approving.',
                      );
                      return;
                    }
                    setLetterTemplateStatus(selectedTemplate.id, 'Approved');
                    toast.success(`Approved "${selectedTemplate.name}".`);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Approve
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLetterTemplateStatus(selectedTemplate.id, 'Archived');
                    toast.info(`Archived "${selectedTemplate.name}".`);
                  }}
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </Button>
              )}
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewMode((p) => !p)}
          >
            {previewMode ? (
              <>
                <PenLine className="h-3.5 w-3.5" />
                Back to Editor
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Paginated Preview
              </>
            )}
          </Button>
          <Button size="sm" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            Save Template
          </Button>
        </div>
      </div>

      {/* Main 3-Column Builder Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Template List */}
        <aside className="xl:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
            <h3 className="text-xs font-semibold text-slate-700">
              Saved Templates ({letterTemplates.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {letterTemplates.map((tpl) => {
              const active = tpl.id === selectedTemplate?.id;
              return (
                <div
                  key={tpl.id}
                  onClick={() => {
                    setSelectedId(tpl.id);
                    setPreviewMode(false);
                  }}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    active ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold truncate ${
                          active ? 'text-indigo-900' : 'text-slate-900'
                        }`}
                      >
                        {tpl.name}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-mono-tabular">{tpl.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>v{tpl.version}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            tpl.status === 'Approved'
                              ? 'text-emerald-700 font-medium'
                              : tpl.status === 'Archived'
                                ? 'text-slate-400'
                                : 'text-amber-700 font-medium'
                          }
                        >
                          {tpl.status}
                        </span>
                        {tpl.isDefault && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-indigo-700">Default</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title={tpl.isDefault ? 'Default template' : 'Set as default'}
                        aria-label="Set as default template"
                        onClick={() => {
                          setDefaultLetterTemplate(tpl.id);
                          toast.success(`"${tpl.name}" set as default template.`);
                        }}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          tpl.isDefault
                            ? 'text-indigo-600'
                            : 'text-slate-400 hover:text-indigo-600 hover:bg-slate-100'
                        }`}
                      >
                        <Star
                          className="h-3.5 w-3.5"
                          fill={tpl.isDefault ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        title="Delete template"
                        aria-label="Delete template"
                        disabled={letterTemplates.length <= 1}
                        onClick={() => setDeletingTemplate(tpl)}
                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center: Metadata + Editor or Sample Preview */}
        <section className="xl:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label htmlFor="tpl-name" required>
                  Template Name
                </Label>
                <Input
                  id="tpl-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label htmlFor="tpl-code">Template Code</Label>
                <Input
                  id="tpl-code"
                  className="font-mono-tabular"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label htmlFor="tpl-type">Employment Type</Label>
                <Select
                  id="tpl-type"
                  value={employmentType}
                  onChange={(e) => {
                    setEmploymentType(e.target.value as EmploymentType);
                    setIsDirty(true);
                  }}
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="tpl-status">Approval Status</Label>
                <Select
                  id="tpl-status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as TemplateStatus);
                    setIsDirty(true);
                  }}
                >
                  <option value="Draft">Draft (Pending Approval)</option>
                  <option value="Approved">Approved / Active</option>
                  <option value="Archived">Archived</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="tpl-desc">Description</Label>
              <Textarea
                id="tpl-desc"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDirty(true);
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div>
                <Label htmlFor="tpl-comp-model">Compensation Model</Label>
                <Select
                  id="tpl-comp-model"
                  value={compensationModel}
                  onChange={(e) => {
                    const nextModel = e.target.value as CompensationModel;
                    setCompensationModel(nextModel);
                    setDisableSalaryBreakdown(nextModel !== 'ctc_breakdown');
                    setIsDirty(true);
                  }}
                >
                  <option value="fixed_plus_variable">
                    Fixed Salary + Performance-Linked (Telecaller)
                  </option>
                  <option value="simple_ctc">Single Annual CTC / Stipend (No Annexure)</option>
                  <option value="ctc_breakdown">CTC with Basic/HRA &amp; Annexure A</option>
                </Select>
              </div>
              <div className="flex items-end">
                <ToggleSwitch
                  label="Template Includes Inline Signatory"
                  description="Avoids appending duplicate signature blocks"
                  checked={includesInlineSignatory}
                  onChange={(val) => {
                    setIncludesInlineSignatory(val);
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => {
                    setIsDefault(e.target.checked);
                    setIsDirty(true);
                  }}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Use as default template for new offers</span>
              </label>

              {isDirty ? (
                <span className="text-xs font-medium text-amber-700">Unsaved edits</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                  <Check className="h-3.5 w-3.5" /> Saved locally
                </span>
              )}
            </div>

            {!templateValidation.valid && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 space-y-1">
                <div className="font-semibold">Template Validation Error</div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {templateValidation.issues.map((issue, idx) => (
                    <li key={idx}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {previewMode ? (
            <div className="rounded-xl border border-slate-200 bg-slate-200/60 p-4 overflow-x-auto">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-600">
                <span>
                  {compensationModel === 'fixed_plus_variable'
                    ? 'Paginated A4 Preview (Sample: ₹15,000/mo fixed · ₹5,00,000/yr target)'
                    : 'Paginated A4 Preview rendered with fictional sample data (₹4,80,000 CTC)'}
                </span>
                <Button size="sm" variant="outline" onClick={() => setPreviewMode(false)}>
                  Edit Template
                </Button>
              </div>
              <OfferDocumentPreview
                company={companySettings}
                candidate={{
                  id: 'CAND-SAMPLE',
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
                }}
                employment={{
                  designation: 'Telecalling Executive',
                  department: 'Telecalling Services',
                  employmentType,
                  joiningDate: addDaysToISODate(todayISODate(), 14),
                  workLocation: companySettings.defaultWorkLocation,
                  workMode: companySettings.defaultWorkMode,
                  reportingManager: '',
                  probationPeriod: companySettings.defaultProbationPeriod,
                  noticePeriod: companySettings.defaultNoticePeriod,
                  workingDays: companySettings.defaultWorkingDays,
                  workingHours: companySettings.defaultWorkingHours,
                  contractEndDate: addDaysToISODate(todayISODate(), 180),
                }}
                salaryBreakdown={sampleBreakdown}
                documentSettings={{
                  templateId: selectedTemplate?.id || '',
                  templateVersion: selectedTemplate?.version || '1.0.0',
                  referenceNumber: 'WDS/OFL/2026/000001',
                  issueDate: todayISODate(),
                  expiryDate: addDaysToISODate(
                    todayISODate(),
                    companySettings.defaultOfferValidityDays || 5,
                  ),
                  showMonthlyCTC: true,
                  includeSalaryAnnexure: !disableSalaryBreakdown,
                  includeLogo: true,
                  includeSignature: true,
                  includeAcceptanceSection: false,
                }}
                offerStatus={status === 'Approved' ? 'Approved' : 'Draft'}
                includesInlineSignatoryAndAcceptance={includesInlineSignatory}
                renderedBodyHtml={sampleRenderedHtml}
              />
            </div>
          ) : (
            <RichTextEditor
              value={contentHtml}
              onChange={(html) => {
                setContentHtml(html);
                setIsDirty(true);
              }}
              onEditorReady={(ed) => {
                editorRef.current = ed;
              }}
            />
          )}
        </section>

        {/* Right: Dynamic Variable Panel */}
        <aside className="xl:col-span-3">
          <VariableSidebar onInsertVariable={handleInsertVariable} />
        </aside>
      </div>

      {/* Version History Modal */}
      <Dialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Version History — ${selectedTemplate?.name || ''}`}
        description="Restore any previously saved revision of this template."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-2.5">
          {!selectedTemplate?.versionHistory?.length ? (
            <p className="text-xs text-slate-500">No saved revisions yet.</p>
          ) : (
            selectedTemplate.versionHistory.map((ver, idx) => (
              <div
                key={`${ver.version}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Version {ver.version}
                    {idx === 0 && (
                      <span className="ml-2 text-indigo-700 font-medium">(Latest)</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {formatDisplayDate(ver.savedAt)} · {ver.note || 'Saved revision'}
                  </div>
                </div>
                {idx > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      restoreLetterTemplateVersion(selectedTemplate.id, idx);
                      setHistoryOpen(false);
                      toast.success(`Restored version ${ver.version}.`);
                    }}
                  >
                    Restore
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingTemplate)}
        onClose={() => setDeletingTemplate(null)}
        onConfirm={() => {
          if (deletingTemplate) {
            const ok = deleteLetterTemplate(deletingTemplate.id);
            if (ok) {
              toast.success(`Deleted template "${deletingTemplate.name}".`);
            } else {
              toast.error('At least one offer letter template must remain.');
            }
          }
        }}
        title="Delete Offer Letter Template?"
        description={`Are you sure you want to delete "${deletingTemplate?.name}"? Existing finalized offer letters will not be affected.`}
        confirmLabel="Delete Template"
        destructive
      />
    </div>
  );
}
