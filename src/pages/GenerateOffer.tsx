import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Editor } from '@tiptap/react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  FileCheck2,
  Lock,
  Mail,
  PenLine,
  Printer,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import {
  CompensationModel,
  EmploymentType,
  OfferCandidateSnapshot,
  OfferDocumentSettings,
  OfferEmploymentDetails,
  OfferLetter,
  OfferStatus,
  SalaryConfig,
  WorkMode,
} from '@/src/types';
import { generateId } from '@/src/services/storage.service';
import {
  calculateSalaryBreakdown,
  DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY,
  DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS,
} from '@/src/services/salary.service';
import {
  renderOfferLetterPipeline,
  validateTemplateSource,
} from '@/src/services/template.service';
import {
  buildOfferPdfFilename,
  downloadElementAsPdf,
  triggerBrowserPrint,
} from '@/src/services/pdf.service';
import {
  addDaysToISODate,
  formatCurrency,
  numberToCurrencyWords,
  todayISODate,
} from '@/src/utils/formatters';
import { Button } from '@/src/components/ui/Button';
import {
  Input,
  Label,
  Select,
  Textarea,
  ToggleSwitch,
} from '@/src/components/ui/FormControls';
import { ConfirmDialog, Dialog } from '@/src/components/ui/Dialog';
import { FixedVariableCompensationForm } from '@/src/components/document/FixedVariableCompensationForm';
import { SalaryCalculator } from '@/src/components/document/SalaryCalculator';
import { OfferDocumentPreview } from '@/src/components/document/OfferDocumentPreview';
import { PrepareEmailModal } from '@/src/components/document/PrepareEmailModal';
import { RichTextEditor } from '@/src/components/editor/RichTextEditor';
import { VariableSidebar } from '@/src/components/editor/VariableSidebar';

function CollapsibleSection({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
        )}
      </button>
      {open && <div className="px-5 pb-5 pt-2 border-t border-slate-100">{children}</div>}
    </div>
  );
}

function splitFullName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

export default function GenerateOffer() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    companySettings,
    candidates,
    letterTemplates,
    incentivePolicies,
    offers,
    currentUserRole,
    saveOffer,
    duplicateOfferAsDraft,
    peekNextReferenceNumber,
  } = useWorkspace();

  const offerIdParam = searchParams.get('offerId');
  const candidateIdParam = searchParams.get('candidateId');

  const defaultTemplate = useMemo(
    () => letterTemplates.find((t) => t.isDefault) || letterTemplates[0],
    [letterTemplates],
  );

  // Accordion state
  const [openSections, setOpenSections] = useState({
    candidate: true,
    employment: true,
    compensation: true,
    policies: false,
    document: true,
  });

  // Offer State
  const [offerId, setOfferId] = useState<string>(() => generateId());
  const [status, setStatus] = useState<OfferStatus>('Draft');
  const [acceptanceStatus, setAcceptanceStatus] = useState<
    'Pending' | 'Accepted' | 'Declined'
  >('Pending');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [candidate, setCandidate] = useState<OfferCandidateSnapshot>({
    firstName: '',
    lastName: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [employment, setEmployment] = useState<OfferEmploymentDetails>({
    designation: '',
    department: 'Telecalling Services',
    employmentType: 'Full-Time',
    joiningDate: addDaysToISODate(todayISODate(), 14),
    workLocation:
      companySettings.defaultWorkLocation || 'Bengaluru, Karnataka',
    workMode: companySettings.defaultWorkMode || 'On-site',
    reportingManager: '',
    probationPeriod: companySettings.defaultProbationPeriod || 'Not Applicable',
    noticePeriod: companySettings.defaultNoticePeriod || '30 Days',
    workingDays: companySettings.defaultWorkingDays || 'Monday to Saturday',
    workingHours: companySettings.defaultWorkingHours || '9:30 AM – 6:30 PM IST',
    roleResponsibilities: '',
    contractEndDate: '',
  });
  const initialCompModel: CompensationModel =
    defaultTemplate?.compensationModel ||
    (defaultTemplate?.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');
  const [salaryUnit, setSalaryUnit] = useState<'INR' | 'LPA'>('INR');
  const [lpaInput, setLpaInput] = useState<string>('4.8');
  const [salaryConfig, setSalaryConfig] = useState<SalaryConfig>(() =>
    initialCompModel === 'fixed_plus_variable'
      ? {
          compensationModel: 'fixed_plus_variable',
          annualCTC: DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY * 12,
          basicPercent: 0,
          hraPercentOfBasic: 0,
          additionalAllowances: [],
          fixedMonthlySalary: DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY,
          fixedSalaryConfirmed: false,
          showTargetEarnings: false,
          incentiveSchemeApproved: false,
          targetAnnualEarnings: DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS,
        }
      : {
          compensationModel: initialCompModel,
          annualCTC: 480000,
          basicPercent: 50,
          hraPercentOfBasic: 50,
          additionalAllowances: [],
        },
  );
  const defaultApprovedPolicy = useMemo(
    () =>
      incentivePolicies.find(
        (p) => p.status === 'Approved' && p.targetEarningsAchievableConfirmed,
      ) || incentivePolicies[0],
    [incentivePolicies],
  );

  const [documentSettings, setDocumentSettings] = useState<OfferDocumentSettings>(() => {
    const issue = todayISODate();
    return {
      templateId: defaultTemplate?.id || '',
      templateVersion: defaultTemplate?.version || '1.0.0',
      incentivePolicyId: defaultApprovedPolicy?.id || '',
      referenceNumber: peekNextReferenceNumber(),
      issueDate: issue,
      expiryDate: addDaysToISODate(issue, companySettings.defaultOfferValidityDays || 5),
      showMonthlyCTC: true,
      includeSalaryAnnexure: !(defaultTemplate?.disableSalaryBreakdown ?? true),
      includeLogo: true,
      includeSignature: true,
      includeAcceptanceSection: false,
    };
  });

  const [companySnapshot, setCompanySnapshot] = useState(companySettings);
  const [customBodyHtml, setCustomBodyHtml] = useState<string>(
    defaultTemplate?.contentHtml || '',
  );
  const [hasCustomEdits, setHasCustomEdits] = useState(false);
  const [createdAt, setCreatedAt] = useState<string>('');
  const [finalizedAt, setFinalizedAt] = useState<string | undefined>(undefined);
  const [isDirty, setIsDirty] = useState(false);

  // Modals & action states
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [editLetterOpen, setEditLetterOpen] = useState(false);
  const [editLetterDraftHtml, setEditLetterDraftHtml] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [confirmTemplateSwitchOpen, setConfirmTemplateSwitchOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const letterEditorRef = useRef<Editor | null>(null);

  const isLocked =
    status === 'Finalized' ||
    status === 'Approved' ||
    status === 'Accepted' ||
    status === 'Declined';

  const activeTemplate = useMemo(
    () =>
      letterTemplates.find((t) => t.id === documentSettings.templateId) || defaultTemplate,
    [letterTemplates, documentSettings.templateId, defaultTemplate],
  );

  const disableSalaryBreakdown = Boolean(activeTemplate?.disableSalaryBreakdown);
  const compensationModel: CompensationModel =
    activeTemplate?.compensationModel ||
    (disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');
  const includesInlineSignatory = Boolean(
    activeTemplate?.includesInlineSignatoryAndAcceptance,
  );

  useEffect(() => {
    if (!isLocked) {
      setCompanySnapshot(companySettings);
    }
  }, [companySettings, isLocked]);

  useEffect(() => {
    if (offerIdParam) {
      const existing = offers.find((o) => o.id === offerIdParam);
      if (existing) {
        setOfferId(existing.id);
        setStatus(existing.status);
        setAcceptanceStatus(existing.acceptanceStatus || 'Pending');
        setSelectedCandidateId(existing.candidateId || '');
        setCandidate(existing.candidate);
        setEmployment(existing.employment);
        setSalaryConfig(existing.salaryConfig);
        setLpaInput(String(Number((existing.salaryConfig.annualCTC / 100000).toFixed(2))));
        setDocumentSettings(existing.documentSettings);
        setCompanySnapshot(existing.companySnapshot);
        setCustomBodyHtml(existing.customBodyHtml);
        setHasCustomEdits(existing.hasCustomEdits);
        setCreatedAt(existing.createdAt);
        setFinalizedAt(existing.finalizedAt);
        setIsDirty(false);
        return;
      }
    }

    if (candidateIdParam) {
      const cand = candidates.find((c) => c.id === candidateIdParam);
      if (cand) {
        applyCandidateSelection(cand.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerIdParam, candidateIdParam]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty && !isLocked) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty, isLocked]);

  const applyCandidateSelection = (candId: string) => {
    setSelectedCandidateId(candId);
    if (!candId) return;
    const found = candidates.find((c) => c.id === candId);
    if (!found) return;

    setCandidate({
      id: found.id,
      firstName: found.firstName,
      lastName: found.lastName,
      fullName: found.fullName,
      email: found.email,
      phone: found.phone,
      address: found.address,
      city: found.city,
      state: found.state,
      postalCode: found.postalCode,
      country: found.country,
    });

    setEmployment((prev) => ({
      ...prev,
      designation: found.designation,
      department: found.department,
      employmentType: found.employmentType,
      joiningDate: found.joiningDate || prev.joiningDate,
      probationPeriod:
        found.employmentType === 'Full-Time'
          ? companySettings.defaultProbationPeriod || 'Not Applicable'
          : 'Not Applicable',
    }));

    let nextModel = compensationModel;
    if (!hasCustomEdits) {
      const isTelecallerRole = found.designation.toLowerCase().includes('telecall');
      const matchedTpl = isTelecallerRole
        ? letterTemplates.find(
            (t) => t.id === 'wds-oft-tc-001' || t.code === 'WDS-OFL-TC-001',
          ) || defaultTemplate
        : found.employmentType === 'Full-Time'
          ? letterTemplates.find((t) => t.id === 'wds-oft-ft-001') || defaultTemplate
          : letterTemplates.find((t) => t.employmentType === found.employmentType) ||
            defaultTemplate;
      if (matchedTpl) {
        nextModel =
          matchedTpl.compensationModel ||
          (matchedTpl.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');
        setDocumentSettings((prev) => ({
          ...prev,
          templateId: matchedTpl.id,
          templateVersion: matchedTpl.version,
          includeSalaryAnnexure:
            nextModel === 'fixed_plus_variable' || matchedTpl.disableSalaryBreakdown
              ? false
              : prev.includeSalaryAnnexure,
        }));
        setCustomBodyHtml(matchedTpl.contentHtml);
      }
    }

    if (nextModel === 'fixed_plus_variable') {
      const fixedMonthly =
        found.fixedMonthlySalary ??
        (found.annualCTC > 0 && found.annualCTC <= 360000
          ? Math.round(found.annualCTC / 12)
          : DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY);
      const targetAnnual =
        found.targetAnnualEarnings ?? DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS;
      setSalaryConfig((prev) => ({
        ...prev,
        compensationModel: 'fixed_plus_variable',
        fixedMonthlySalary: fixedMonthly,
        annualCTC: fixedMonthly * 12,
        targetAnnualEarnings: targetAnnual,
      }));
    } else {
      const nextCtc = found.annualCTC || salaryConfig.annualCTC;
      setSalaryConfig((prev) => ({
        ...prev,
        compensationModel: nextModel,
        annualCTC: nextCtc,
      }));
      setLpaInput(String(Number((nextCtc / 100000).toFixed(2))));
    }

    setIsDirty(true);
  };

  const salaryBreakdown = useMemo(
    () =>
      calculateSalaryBreakdown({
        ...salaryConfig,
        compensationModel,
      }),
    [salaryConfig, compensationModel],
  );

  const selectedIncentivePolicy = useMemo(() => {
    if (isLocked) {
      const existing = offers.find((o) => o.id === offerId);
      if (existing?.incentivePolicySnapshot) return existing.incentivePolicySnapshot;
    }
    return (
      incentivePolicies.find((p) => p.id === documentSettings.incentivePolicyId) ||
      undefined
    );
  }, [isLocked, offers, offerId, incentivePolicies, documentSettings.incentivePolicyId]);

  const draftPipelineResult = useMemo(
    () =>
      renderOfferLetterPipeline({
        templateHtml: customBodyHtml,
        company: companySnapshot,
        candidate,
        employment,
        salaryBreakdown,
        documentSettings,
        incentivePolicy: selectedIncentivePolicy,
        templateVersion: activeTemplate?.version || '1.0.0',
        acceptanceStatus,
        compensationModel,
        disableSalaryBreakdown,
        existingOffers: offers,
        currentOfferId: offerId,
        requireSignatureAsset: false,
        actorRole: currentUserRole,
        offerOrganizationId: companySnapshot.organizationId || 'wds-org-001',
      }),
    [
      customBodyHtml,
      companySnapshot,
      candidate,
      employment,
      salaryBreakdown,
      documentSettings,
      selectedIncentivePolicy,
      activeTemplate,
      acceptanceStatus,
      compensationModel,
      disableSalaryBreakdown,
      offers,
      offerId,
      currentUserRole,
    ],
  );

  const finalizePipelineResult = useMemo(
    () =>
      renderOfferLetterPipeline({
        templateHtml: customBodyHtml,
        company: companySnapshot,
        candidate,
        employment,
        salaryBreakdown,
        documentSettings,
        incentivePolicy: selectedIncentivePolicy,
        templateVersion: activeTemplate?.version || '1.0.0',
        acceptanceStatus,
        compensationModel,
        disableSalaryBreakdown,
        existingOffers: offers,
        currentOfferId: offerId,
        requireSignatureAsset: true,
        actorRole: currentUserRole,
        offerOrganizationId: companySnapshot.organizationId || 'wds-org-001',
      }),
    [
      customBodyHtml,
      companySnapshot,
      candidate,
      employment,
      salaryBreakdown,
      documentSettings,
      selectedIncentivePolicy,
      activeTemplate,
      acceptanceStatus,
      compensationModel,
      disableSalaryBreakdown,
      offers,
      offerId,
      currentUserRole,
    ],
  );

  const renderedBodyHtml = useMemo(() => {
    if (isLocked) {
      const existing = offers.find((o) => o.id === offerId);
      if (existing) return existing.renderedHtml;
    }
    return draftPipelineResult.renderedHtml;
  }, [isLocked, offers, offerId, draftPipelineResult.renderedHtml]);

  const unresolvedPlaceholders = useMemo(
    () => (isLocked ? [] : draftPipelineResult.unresolvedPlaceholders),
    [isLocked, draftPipelineResult.unresolvedPlaceholders],
  );

  const applySelectedTemplate = (tplId: string) => {
    const tpl = letterTemplates.find((t) => t.id === tplId);
    if (!tpl) return;
    const nextModel: CompensationModel =
      tpl.compensationModel || (tpl.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown');
    setDocumentSettings((prev) => ({
      ...prev,
      templateId: tpl.id,
      templateVersion: tpl.version,
      includeSalaryAnnexure:
        nextModel === 'fixed_plus_variable' || tpl.disableSalaryBreakdown
          ? false
          : prev.includeSalaryAnnexure,
    }));
    setSalaryConfig((prev) =>
      nextModel === 'fixed_plus_variable'
        ? {
            ...prev,
            compensationModel: 'fixed_plus_variable',
            fixedMonthlySalary:
              prev.fixedMonthlySalary ?? DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY,
            targetAnnualEarnings:
              prev.targetAnnualEarnings ?? DEFAULT_TELECALLER_TARGET_ANNUAL_EARNINGS,
            annualCTC:
              (prev.fixedMonthlySalary ?? DEFAULT_TELECALLER_FIXED_MONTHLY_SALARY) * 12,
          }
        : {
            ...prev,
            compensationModel: nextModel,
            annualCTC: prev.annualCTC || 480000,
          },
    );
    setCustomBodyHtml(tpl.contentHtml);
    setHasCustomEdits(false);
    setIsDirty(true);
  };

  const handleTemplateSelect = (nextTemplateId: string) => {
    if (isLocked) return;
    if (hasCustomEdits) {
      setPendingTemplateId(nextTemplateId);
      setConfirmTemplateSwitchOpen(true);
      return;
    }
    applySelectedTemplate(nextTemplateId);
  };

  const handleResetToTemplate = () => {
    const tpl = activeTemplate || defaultTemplate;
    if (!tpl) return;
    setCustomBodyHtml(tpl.contentHtml);
    setHasCustomEdits(false);
    setIsDirty(true);
    toast.success('Offer letter content reset to master template.');
  };

  const buildOfferRecord = (targetStatus: OfferStatus): OfferLetter => {
    const now = new Date().toISOString();
    const frozenCompany = { ...companySnapshot };
    const cleanDocSettings: OfferDocumentSettings = {
      ...documentSettings,
      includeSalaryAnnexure: disableSalaryBreakdown
        ? false
        : documentSettings.includeSalaryAnnexure,
    };

    const nameParts = splitFullName(candidate.fullName);

    return {
      id: offerId,
      organizationId: frozenCompany.organizationId || 'wds-org-001',
      referenceNumber: cleanDocSettings.referenceNumber.trim() || peekNextReferenceNumber(),
      status: targetStatus,
      candidateId: selectedCandidateId || undefined,
      candidate: {
        ...candidate,
        firstName: candidate.firstName.trim() || nameParts.firstName,
        lastName: candidate.lastName.trim() || nameParts.lastName,
        fullName:
          candidate.fullName.trim() ||
          `${candidate.firstName} ${candidate.lastName}`.trim(),
      },
      employment,
      salaryConfig: {
        ...salaryConfig,
        compensationModel,
      },
      salaryBreakdown,
      documentSettings: cleanDocSettings,
      companySnapshot: frozenCompany,
      incentivePolicySnapshot: selectedIncentivePolicy,
      customBodyHtml,
      hasCustomEdits,
      renderedHtml: renderedBodyHtml,
      acceptanceStatus,
      finalizedAt:
        targetStatus === 'Finalized' || targetStatus === 'Approved'
          ? finalizedAt || now
          : undefined,
      createdAt: createdAt || now,
      updatedAt: now,
    };
  };

  const handleSaveDraft = (nextStatus: OfferStatus = 'Draft') => {
    if (isLocked) return;
    const isNew = !offers.some((o) => o.id === offerId);
    const saved = saveOffer(buildOfferRecord(nextStatus), isNew);
    setStatus(nextStatus);
    setCreatedAt(saved.createdAt);
    setIsDirty(false);
    setSearchParams({ offerId: saved.id }, { replace: true });
    toast.success(
      nextStatus === 'Pending Approval'
        ? `Offer ${saved.referenceNumber} submitted for approval.`
        : `Draft ${saved.referenceNumber} saved locally.`,
    );
  };

  const handleFinalize = () => {
    if (isLocked) return;
    if (!finalizePipelineResult.canFinalize) {
      const firstIssue = finalizePipelineResult.allIssues[0];
      toast.error(
        firstIssue?.message || 'Please resolve validation errors before finalizing this offer.',
      );
      return;
    }
    const isNew = !offers.some((o) => o.id === offerId);
    const finalizedRecord = buildOfferRecord('Finalized');
    const saved = saveOffer(finalizedRecord, isNew);
    setStatus('Finalized');
    setFinalizedAt(saved.finalizedAt);
    setCreatedAt(saved.createdAt);
    setIsDirty(false);
    setSearchParams({ offerId: saved.id }, { replace: true });
    toast.success(`Offer ${saved.referenceNumber} approved, finalized, and locked.`);
  };

  const handleDownloadPdf = async () => {
    if (!previewRef.current) return;
    setDownloadingPdf(true);
    try {
      const filename = buildOfferPdfFilename(
        candidate.fullName || `${candidate.firstName} ${candidate.lastName}`,
        documentSettings.referenceNumber,
        companySnapshot.displayName,
      );
      await downloadElementAsPdf(previewRef.current, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      console.error(err);
      toast.error('PDF export failed. You can also use Print / Save as PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDuplicate = () => {
    const dup = duplicateOfferAsDraft(offerId);
    if (dup) {
      toast.success(`Duplicated as draft ${dup.referenceNumber}.`);
      navigate(`/generate-offer?offerId=${dup.id}`);
    }
  };

  const handleAcceptanceStatusChange = (nextAcceptance: 'Pending' | 'Accepted' | 'Declined') => {
    setAcceptanceStatus(nextAcceptance);
    const current = offers.find((o) => o.id === offerId);
    if (current) {
      saveOffer({
        ...current,
        acceptanceStatus: nextAcceptance,
        acceptedAt: nextAcceptance === 'Accepted' ? new Date().toISOString() : undefined,
        status:
          nextAcceptance === 'Accepted'
            ? 'Accepted'
            : nextAcceptance === 'Declined'
              ? 'Declined'
              : 'Finalized',
      });
      setStatus(
        nextAcceptance === 'Accepted'
          ? 'Accepted'
          : nextAcceptance === 'Declined'
            ? 'Declined'
            : 'Finalized',
      );
      toast.success(`Updated candidate acceptance status to ${nextAcceptance}.`);
    }
  };

  const currentOfferForEmail: OfferLetter = useMemo(
    () => buildOfferRecord(status),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      offerId,
      status,
      selectedCandidateId,
      candidate,
      employment,
      salaryConfig,
      salaryBreakdown,
      documentSettings,
      companySnapshot,
      customBodyHtml,
      hasCustomEdits,
      renderedBodyHtml,
    ],
  );

  return (
    <div className="space-y-4">
      {/* Finalized Lock Banner */}
      {isLocked && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 no-print">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              <strong>
                {status} Offer ({documentSettings.referenceNumber}):
              </strong>{' '}
              This official snapshot is locked and has no DRAFT watermark. Duplicate it as a
              draft to issue a revision.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Select
              aria-label="Candidate acceptance status"
              value={acceptanceStatus}
              onChange={(e) =>
                handleAcceptanceStatusChange(
                  e.target.value as 'Pending' | 'Accepted' | 'Declined',
                )
              }
              className="h-8 w-36 text-xs"
            >
              <option value="Pending">Status: Pending</option>
              <option value="Accepted">Status: Accepted</option>
              <option value="Declined">Status: Declined</option>
            </Select>
            <Button size="sm" variant="outline" onClick={handleDuplicate}>
              <Copy className="h-3.5 w-3.5" />
              Duplicate as Draft
            </Button>
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 no-print">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-mono-tabular font-semibold text-slate-900">
            {documentSettings.referenceNumber}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={`font-semibold ${
              isLocked ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {status}
          </span>
          {!isLocked && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">DRAFT watermark active</span>
            </>
          )}
          {hasCustomEdits && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-700 font-medium">Custom letter edits</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isLocked && (
            <>
              <Button variant="outline" size="sm" onClick={() => handleSaveDraft('Draft')}>
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSaveDraft('Pending Approval')}
              >
                <Send className="h-3.5 w-3.5" />
                Submit for Approval
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditLetterDraftHtml(customBodyHtml);
                  setEditLetterOpen(true);
                }}
              >
                <PenLine className="h-3.5 w-3.5" />
                Edit Letter
              </Button>
              {hasCustomEdits && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmResetOpen(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewModalOpen(true)}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Offer Letter
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingPdf
              ? 'Exporting...'
              : isLocked
                ? 'Generate Approved PDF'
                : 'Download PDF'}
          </Button>
          <Button variant="outline" size="sm" onClick={triggerBrowserPrint}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEmailModalOpen(true)}
          >
            <Mail className="h-3.5 w-3.5" />
            Send Offer Letter
          </Button>
          {!isLocked && (
            <Button size="sm" onClick={handleFinalize}>
              <FileCheck2 className="h-3.5 w-3.5" />
              Approve &amp; Finalize
            </Button>
          )}
        </div>
      </div>

      {/* Split-Screen Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Simplified HR Offer Configuration Form */}
        <div className="xl:col-span-5 space-y-4 no-print">
          {/* 1. Candidate Details */}
          <CollapsibleSection
            title="1. Candidate Details"
            subtitle="Select a saved candidate or enter candidate information"
            open={openSections.candidate}
            onToggle={() =>
              setOpenSections((s) => ({ ...s, candidate: !s.candidate }))
            }
          >
            <div className="space-y-3">
              <div>
                <Label htmlFor="select-candidate">Select Existing Candidate</Label>
                <Select
                  id="select-candidate"
                  disabled={isLocked}
                  value={selectedCandidateId}
                  onChange={(e) => applyCandidateSelection(e.target.value)}
                >
                  <option value="">-- Enter candidate details manually --</option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.designation})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label required>Full Name</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="e.g. Aarav Kulkarni"
                    value={candidate.fullName}
                    onChange={(e) => {
                      const fullName = e.target.value;
                      const { firstName, lastName } = splitFullName(fullName);
                      setCandidate((prev) => ({
                        ...prev,
                        fullName,
                        firstName,
                        lastName,
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label required>Email Address</Label>
                  <Input
                    type="email"
                    disabled={isLocked}
                    placeholder="candidate@example.com"
                    value={candidate.email}
                    onChange={(e) => {
                      setCandidate((prev) => ({ ...prev, email: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Phone Number (Optional)</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="+91 98450 11223"
                    value={candidate.phone}
                    onChange={(e) => {
                      setCandidate((prev) => ({ ...prev, phone: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label>City (Optional)</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="Bengaluru"
                    value={candidate.city}
                    onChange={(e) => {
                      setCandidate((prev) => ({ ...prev, city: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div>
                <Label>Residential Address (Optional)</Label>
                <Input
                  disabled={isLocked}
                  placeholder="Street address"
                  value={candidate.address}
                  onChange={(e) => {
                    setCandidate((prev) => ({ ...prev, address: e.target.value }));
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>
          </CollapsibleSection>

          {/* 2. Employment Details */}
          <CollapsibleSection
            title="2. Employment Details"
            subtitle="Role, joining date, and optional overrides"
            open={openSections.employment}
            onToggle={() =>
              setOpenSections((s) => ({ ...s, employment: !s.employment }))
            }
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label required>Job Designation</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="e.g. Telecalling Executive"
                    value={employment.designation}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, designation: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label required>Date of Joining</Label>
                  <Input
                    type="date"
                    disabled={isLocked}
                    value={employment.joiningDate}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, joiningDate: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Department</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="e.g. Telecalling Services"
                    value={employment.department}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, department: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label>Reporting Manager (Optional)</Label>
                  <Input
                    disabled={isLocked}
                    placeholder="e.g. Team Lead / Operations Manager"
                    value={employment.reportingManager}
                    onChange={(e) => {
                      setEmployment((prev) => ({
                        ...prev,
                        reportingManager: e.target.value,
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div>
                <Label>Work Location Override</Label>
                <Input
                  disabled={isLocked}
                  value={employment.workLocation}
                  onChange={(e) => {
                    setEmployment((prev) => ({ ...prev, workLocation: e.target.value }));
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label>Role-Specific Responsibilities (Optional)</Label>
                <Textarea
                  rows={2}
                  disabled={isLocked}
                  placeholder="Optional concise summary of role-specific responsibilities..."
                  value={employment.roleResponsibilities || ''}
                  onChange={(e) => {
                    setEmployment((prev) => ({
                      ...prev,
                      roleResponsibilities: e.target.value,
                    }));
                    setIsDirty(true);
                  }}
                />
              </div>

              {(employment.employmentType === 'Contract' ||
                employment.employmentType === 'Internship') && (
                <div>
                  <Label required>
                    {employment.employmentType === 'Internship'
                      ? 'Internship End Date'
                      : 'Contract End Date'}
                  </Label>
                  <Input
                    type="date"
                    disabled={isLocked}
                    value={employment.contractEndDate}
                    onChange={(e) => {
                      setEmployment((prev) => ({
                        ...prev,
                        contractEndDate: e.target.value,
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              )}
            </div>
          </CollapsibleSection>

          {/* 3. Compensation */}
          <CollapsibleSection
            title="3. Compensation"
            subtitle={
              compensationModel === 'fixed_plus_variable'
                ? 'Fixed gross salary & approved performance-linked opportunity'
                : disableSalaryBreakdown
                  ? 'Agreed Annual CTC (no salary breakdown or annexure)'
                  : 'Configure CTC and salary breakdown annexure'
            }
            open={openSections.compensation}
            onToggle={() =>
              setOpenSections((s) => ({ ...s, compensation: !s.compensation }))
            }
          >
            {compensationModel === 'fixed_plus_variable' ? (
              <FixedVariableCompensationForm
                config={salaryConfig}
                breakdown={salaryBreakdown}
                currency={companySnapshot.defaultCurrency}
                incentivePolicies={incentivePolicies}
                selectedPolicyId={documentSettings.incentivePolicyId || ''}
                onSelectPolicy={(policyId) => {
                  setDocumentSettings((prev) => ({
                    ...prev,
                    incentivePolicyId: policyId,
                  }));
                  setIsDirty(true);
                }}
                onOpenPolicies={() => navigate('/incentive-policies')}
                disabled={isLocked}
                onChange={(next) => {
                  setSalaryConfig(next);
                  setIsDirty(true);
                }}
              />
            ) : disableSalaryBreakdown ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <Label>Input Unit</Label>
                    <Select
                      disabled={isLocked}
                      value={salaryUnit}
                      onChange={(e) => {
                        const unit = e.target.value as 'INR' | 'LPA';
                        setSalaryUnit(unit);
                        if (unit === 'LPA') {
                          setLpaInput(
                            String(Number((salaryConfig.annualCTC / 100000).toFixed(2))),
                          );
                        }
                      }}
                    >
                      <option value="INR">Annual INR (₹)</option>
                      <option value="LPA">Annual LPA</option>
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label required>
                      {salaryUnit === 'LPA' ? 'Annual CTC (in LPA)' : 'Annual CTC (INR)'}
                    </Label>
                    {salaryUnit === 'INR' ? (
                      <Input
                        type="number"
                        min={0}
                        step={10000}
                        disabled={isLocked}
                        className="font-mono-tabular"
                        value={salaryConfig.annualCTC}
                        onChange={(e) => {
                          const annualCTC = Math.max(0, Math.round(Number(e.target.value) || 0));
                          setSalaryConfig((prev) => ({ ...prev, annualCTC }));
                          setLpaInput(String(Number((annualCTC / 100000).toFixed(2))));
                          setIsDirty(true);
                        }}
                      />
                    ) : (
                      <Input
                        type="number"
                        min={0}
                        step={0.1}
                        disabled={isLocked}
                        className="font-mono-tabular"
                        value={lpaInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setLpaInput(raw);
                          const num = Math.max(0, Number(raw) || 0);
                          const annualCTC = Math.round(num * 100000);
                          setSalaryConfig((prev) => ({ ...prev, annualCTC }));
                          setIsDirty(true);
                        }}
                      />
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Agreed Annual CTC</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {formatCurrency(
                        salaryBreakdown.annualCTC,
                        companySnapshot.defaultCurrency,
                      )}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>In Words:</strong>{' '}
                    {numberToCurrencyWords(
                      salaryBreakdown.annualCTC,
                      companySnapshot.defaultCurrency,
                    )}
                  </div>
                  {documentSettings.showMonthlyCTC && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-slate-600">Monthly CTC Equivalent (Annual / 12)</span>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {formatCurrency(
                          salaryBreakdown.monthlyCTC,
                          companySnapshot.defaultCurrency,
                        )}
                      </span>
                    </div>
                  )}
                </div>

                <ToggleSwitch
                  label="Show Monthly CTC Equivalent in Letter"
                  description="Not net take-home pay; displays annualized CTC / 12"
                  disabled={isLocked}
                  checked={documentSettings.showMonthlyCTC}
                  onChange={(val) => {
                    setDocumentSettings((prev) => ({ ...prev, showMonthlyCTC: val }));
                    setIsDirty(true);
                  }}
                />
              </div>
            ) : (
              <SalaryCalculator
                config={salaryConfig}
                breakdown={salaryBreakdown}
                currency={companySnapshot.defaultCurrency}
                disabled={isLocked}
                onChange={(next) => {
                  setSalaryConfig(next);
                  setIsDirty(true);
                }}
              />
            )}
          </CollapsibleSection>

          {/* 4. Inherited Policies (Read-only summary + optional overrides) */}
          <CollapsibleSection
            title="4. Inherited Company Policies"
            subtitle={`${employment.employmentType} · ${employment.workMode} · ${employment.workingDays}`}
            open={openSections.policies}
            onToggle={() =>
              setOpenSections((s) => ({ ...s, policies: !s.policies }))
            }
          >
            <div className="space-y-3">
              <div className="flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-[11px] text-indigo-900">
                <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  Automatically inherited from {companySnapshot.displayName} Company Settings
                  (company profile, logo, contact details, signatory, clauses, offer validity, and
                  approved incentive policy). Review Karnataka minimum wage and working-hours
                  compliance before final issuance.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px] text-slate-600">
                <div>
                  <strong className="text-slate-800">Offer Validity:</strong>{' '}
                  {companySnapshot.defaultOfferValidityDays || 5} Days
                </div>
                <div>
                  <strong className="text-slate-800">Background Verification:</strong>{' '}
                  {companySnapshot.backgroundVerificationRequired ? 'Required' : 'Not Required'}
                </div>
                <div>
                  <strong className="text-slate-800">Authorized Signatory:</strong>{' '}
                  {companySnapshot.signatoryName} ({companySnapshot.signatoryDesignation})
                </div>
                <div>
                  <strong className="text-slate-800">Incentive Policy:</strong>{' '}
                  {selectedIncentivePolicy
                    ? `${selectedIncentivePolicy.name} (${selectedIncentivePolicy.status})`
                    : 'None selected'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Employment Type</Label>
                  <Select
                    disabled={isLocked}
                    value={employment.employmentType}
                    onChange={(e) => {
                      setEmployment((prev) => ({
                        ...prev,
                        employmentType: e.target.value as EmploymentType,
                      }));
                      setIsDirty(true);
                    }}
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                  </Select>
                </div>
                <div>
                  <Label>Work Arrangement</Label>
                  <Select
                    disabled={isLocked}
                    value={employment.workMode}
                    onChange={(e) => {
                      setEmployment((prev) => ({
                        ...prev,
                        workMode: e.target.value as WorkMode,
                      }));
                      setIsDirty(true);
                    }}
                  >
                    <option value="On-site">On-site</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                  </Select>
                </div>
                <div>
                  <Label>Working Days</Label>
                  <Input
                    disabled={isLocked}
                    value={employment.workingDays}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, workingDays: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label>Working Hours</Label>
                  <Input
                    disabled={isLocked}
                    value={employment.workingHours}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, workingHours: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label>Probation Period</Label>
                  <Input
                    disabled={isLocked}
                    value={employment.probationPeriod}
                    onChange={(e) => {
                      setEmployment((prev) => ({
                        ...prev,
                        probationPeriod: e.target.value,
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label>Notice Period</Label>
                  <Input
                    disabled={isLocked}
                    value={employment.noticePeriod}
                    onChange={(e) => {
                      setEmployment((prev) => ({ ...prev, noticePeriod: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* 5. Document Settings */}
          <CollapsibleSection
            title="5. Document Controls"
            subtitle="Template, reference number, dates, and display toggles"
            open={openSections.document}
            onToggle={() =>
              setOpenSections((s) => ({ ...s, document: !s.document }))
            }
          >
            <div className="space-y-3">
              <div>
                <Label htmlFor="doc-template">Master Letter Template</Label>
                <Select
                  id="doc-template"
                  disabled={isLocked}
                  value={documentSettings.templateId}
                  onChange={(e) => handleTemplateSelect(e.target.value)}
                >
                  {letterTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code} · {t.status})
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label required>Offer Reference Number</Label>
                <Input
                  disabled={isLocked}
                  className="font-mono-tabular"
                  value={documentSettings.referenceNumber}
                  onChange={(e) => {
                    setDocumentSettings((prev) => ({
                      ...prev,
                      referenceNumber: e.target.value,
                    }));
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label required>Issue Date</Label>
                  <Input
                    type="date"
                    disabled={isLocked}
                    value={documentSettings.issueDate}
                    onChange={(e) => {
                      const issueDate = e.target.value;
                      setDocumentSettings((prev) => ({
                        ...prev,
                        issueDate,
                        expiryDate: addDaysToISODate(
                          issueDate,
                          companySnapshot.defaultOfferValidityDays || 5,
                        ),
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
                <div>
                  <Label required>Offer Expiry Date</Label>
                  <Input
                    type="date"
                    disabled={isLocked}
                    value={documentSettings.expiryDate}
                    onChange={(e) => {
                      setDocumentSettings((prev) => ({
                        ...prev,
                        expiryDate: e.target.value,
                      }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 pt-2">
                {!disableSalaryBreakdown && (
                  <ToggleSwitch
                    label="Include Salary Annexure"
                    description="Append compensation breakdown page"
                    disabled={isLocked}
                    checked={documentSettings.includeSalaryAnnexure}
                    onChange={(val) => {
                      setDocumentSettings((prev) => ({
                        ...prev,
                        includeSalaryAnnexure: val,
                      }));
                      setIsDirty(true);
                    }}
                  />
                )}
                <ToggleSwitch
                  label="Include Company Logo"
                  disabled={isLocked}
                  checked={documentSettings.includeLogo}
                  onChange={(val) => {
                    setDocumentSettings((prev) => ({ ...prev, includeLogo: val }));
                    setIsDirty(true);
                  }}
                />
                <ToggleSwitch
                  label="Include Authorized Signature"
                  disabled={isLocked}
                  checked={documentSettings.includeSignature}
                  onChange={(val) => {
                    setDocumentSettings((prev) => ({ ...prev, includeSignature: val }));
                    setIsDirty(true);
                  }}
                />
              </div>
            </div>
          </CollapsibleSection>
        </div>

        {/* Right: Paginated A4 Live Document Preview */}
        <div className="xl:col-span-7">
          {finalizePipelineResult.allIssues.length > 0 && !isLocked && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 no-print space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                <span>Action required before finalizing ({finalizePipelineResult.allIssues.length})</span>
              </div>
              <ul className="space-y-1 pl-6 list-disc">
                {finalizePipelineResult.allIssues.map((issue, idx) => (
                  <li key={`${issue.category}-${issue.field || idx}`}>
                    <span>{issue.message}</span>
                    {issue.actionPath && issue.actionLabel && (
                      <>
                        {' '}
                        <button
                          type="button"
                          onClick={() => navigate(issue.actionPath!)}
                          className="font-semibold text-indigo-700 underline hover:text-indigo-800 cursor-pointer"
                        >
                          {issue.actionLabel}
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!draftPipelineResult.templateValidation.valid && !isLocked ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
              <div className="font-semibold">Template Syntax or Variable Error</div>
              <p className="mt-1 text-xs text-red-800">
                {draftPipelineResult.templateValidation.syntaxError ||
                  draftPipelineResult.templateValidation.issues[0]?.message}
              </p>
              <div className="mt-4 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditLetterDraftHtml(customBodyHtml);
                    setEditLetterOpen(true);
                  }}
                >
                  Edit Offer Content
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate('/letter-templates')}>
                  Open Letter Templates
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-200/70 p-4 sm:p-6 overflow-x-auto print-only-container">
              <OfferDocumentPreview
                documentRef={previewRef}
                company={companySnapshot}
                candidate={candidate}
                employment={employment}
                salaryBreakdown={salaryBreakdown}
                documentSettings={documentSettings}
                offerStatus={status}
                showDraftWatermark={false}
                includesInlineSignatoryAndAcceptance={includesInlineSignatory}
                renderedBodyHtml={renderedBodyHtml}
                unresolvedPlaceholders={unresolvedPlaceholders}
              />
            </div>
          )}
        </div>
      </div>

      {/* Preview Offer Letter Modal */}
      <Dialog
        open={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title={`Offer Letter Preview — ${documentSettings.referenceNumber}`}
        description={`Paginated A4 preview (${status}).`}
        maxWidthClass="max-w-5xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreviewModalOpen(false)}>
              Close
            </Button>
            <Button
              variant="outline"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
            >
              <Download className="h-4 w-4" />
              {downloadingPdf ? 'Exporting...' : 'Download PDF'}
            </Button>
          </>
        }
      >
        <div className="bg-slate-200/70 p-4 rounded-xl overflow-x-auto max-h-[75vh]">
          <OfferDocumentPreview
            company={companySnapshot}
            candidate={candidate}
            employment={employment}
            salaryBreakdown={salaryBreakdown}
            documentSettings={documentSettings}
            offerStatus={status}
            showDraftWatermark={false}
            includesInlineSignatoryAndAcceptance={includesInlineSignatory}
            renderedBodyHtml={renderedBodyHtml}
            unresolvedPlaceholders={unresolvedPlaceholders}
          />
        </div>
      </Dialog>

      {/* Edit Individual Letter Modal */}
      <Dialog
        open={editLetterOpen}
        onClose={() => setEditLetterOpen(false)}
        title="Edit Individual Offer Letter"
        description="Edits apply only to this offer letter and will not modify your reusable master template."
        maxWidthClass="max-w-5xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditLetterOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const check = validateTemplateSource(editLetterDraftHtml);
                if (!check.valid) {
                  toast.error(
                    check.issues[0]?.message || 'Fix Handlebars template errors before applying.',
                  );
                  return;
                }
                setCustomBodyHtml(check.normalizedSource);
                setHasCustomEdits(true);
                setIsDirty(true);
                setEditLetterOpen(false);
                toast.success('Updated individual offer letter content.');
              }}
            >
              Apply Letter Edits
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <RichTextEditor
              value={editLetterDraftHtml}
              onChange={setEditLetterDraftHtml}
              onEditorReady={(ed) => {
                letterEditorRef.current = ed;
              }}
            />
          </div>
          <div className="lg:col-span-4">
            <VariableSidebar
              onInsertVariable={(token) => {
                letterEditorRef.current?.chain().focus().insertContent(token).run();
              }}
            />
          </div>
        </div>
      </Dialog>

      {/* Confirm Reset to Template */}
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetToTemplate}
        title="Reset Letter to Master Template?"
        description="This will discard your custom edits on this individual offer letter and restore the selected master template content."
        confirmLabel="Reset to Template"
        destructive
      />

      {/* Confirm Switching Template when custom edits exist */}
      <ConfirmDialog
        open={confirmTemplateSwitchOpen}
        onClose={() => {
          setConfirmTemplateSwitchOpen(false);
          setPendingTemplateId(null);
        }}
        onConfirm={() => {
          if (pendingTemplateId) {
            applySelectedTemplate(pendingTemplateId);
            toast.success('Switched offer letter template.');
          }
          setPendingTemplateId(null);
        }}
        title="Replace Custom Letter Edits?"
        description="Switching templates will replace your individual letter edits on this offer. Do you want to continue?"
        confirmLabel="Switch Template"
      />

      {/* Prepare Email Modal */}
      <PrepareEmailModal
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        offer={currentOfferForEmail}
        onDownloadPdf={handleDownloadPdf}
      />
    </div>
  );
}
