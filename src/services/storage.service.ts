import {
  Candidate,
  CompanySettings,
  EmailTemplate,
  IncentivePolicy,
  LetterTemplate,
  OfferDeskBackup,
  OfferLetter,
} from '@/src/types';
import {
  WHITE_DART_GENERAL_TEMPLATE_HTML,
  WHITE_DART_LOGO_DATA_URL,
  WHITE_DART_TELECALLER_TEMPLATE_HTML,
  createDefaultCandidates,
  createDefaultCompanySettings,
  createDefaultEmailTemplates,
  createDefaultIncentivePolicies,
  createDefaultLetterTemplates,
  createDefaultOffers,
} from '@/src/templates/defaultData';
import { calculateSalaryBreakdown } from '@/src/services/salary.service';
import { renderOfferLetterPipeline } from '@/src/services/template.service';

const STORAGE_KEYS = {
  INITIALIZED: 'offerdesk:v2:initialized',
  COMPANY: 'offerdesk:v2:company',
  CANDIDATES: 'offerdesk:v2:candidates',
  LETTER_TEMPLATES: 'offerdesk:v2:letter_templates',
  EMAIL_TEMPLATES: 'offerdesk:v2:email_templates',
  INCENTIVE_POLICIES: 'offerdesk:v2:incentive_policies',
  OFFERS: 'offerdesk:v2:offers',
  DOC_COUNTER: 'offerdesk:v2:doc_counter',
} as const;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `od-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || parsed === undefined) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`Failed to persist ${key} to LocalStorage:`, err);
    return false;
  }
}

export interface PersistedWorkspaceState {
  companySettings: CompanySettings;
  candidates: Candidate[];
  letterTemplates: LetterTemplate[];
  emailTemplates: EmailTemplate[];
  incentivePolicies: IncentivePolicy[];
  offers: OfferLetter[];
  documentCounter: number;
}

export function initializeAndLoadWorkspace(): PersistedWorkspaceState {
  const alreadyInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED) === 'true';

  if (!alreadyInitialized) {
    const defaultCompany = createDefaultCompanySettings();
    const defaultCandidates = createDefaultCandidates();
    const defaultLetters = createDefaultLetterTemplates();
    const defaultEmails = createDefaultEmailTemplates();
    const defaultPolicies = createDefaultIncentivePolicies();
    const defaultOffers = createDefaultOffers(defaultCompany, defaultCandidates, defaultLetters);
    const initialCounter = defaultOffers.length;

    // Preserve any non-demo user candidates added in v1 if present
    const legacyCandidates = safeRead<Candidate[]>('offerdesk:v1:candidates', []).filter(
      (c) => !c.id.startsWith('cand-demo-'),
    );
    const mergedCandidates = [...legacyCandidates, ...defaultCandidates];

    safeWrite(STORAGE_KEYS.COMPANY, defaultCompany);
    safeWrite(STORAGE_KEYS.CANDIDATES, mergedCandidates);
    safeWrite(STORAGE_KEYS.LETTER_TEMPLATES, defaultLetters);
    safeWrite(STORAGE_KEYS.EMAIL_TEMPLATES, defaultEmails);
    safeWrite(STORAGE_KEYS.INCENTIVE_POLICIES, defaultPolicies);
    safeWrite(STORAGE_KEYS.OFFERS, defaultOffers);
    safeWrite(STORAGE_KEYS.DOC_COUNTER, initialCounter);
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

    return {
      companySettings: defaultCompany,
      candidates: mergedCandidates,
      letterTemplates: defaultLetters,
      emailTemplates: defaultEmails,
      incentivePolicies: defaultPolicies,
      offers: defaultOffers,
      documentCounter: initialCounter,
    };
  }

  const isLegacyPlaceholderLogo = (url?: string) =>
    Boolean(url && url.startsWith('data:image/svg+xml') && (url.includes('White%20Dart') || url.includes('White Dart')));

  const defaultCompany = createDefaultCompanySettings();
  const loadedCompany = {
    ...defaultCompany,
    ...safeRead<Partial<CompanySettings>>(STORAGE_KEYS.COMPANY, {}),
  };
  const companySettings = {
    ...loadedCompany,
    ...(loadedCompany.signatoryName.trim().toLowerCase() === 'sadiq'
      ? { signatoryName: defaultCompany.signatoryName, signatoryDesignation: defaultCompany.signatoryDesignation }
      : {}),
    ...(isLegacyPlaceholderLogo(loadedCompany.logoDataUrl)
      ? { logoDataUrl: WHITE_DART_LOGO_DATA_URL }
      : {}),
    ...(!loadedCompany.signatureDataUrl
      ? { signatureDataUrl: defaultCompany.signatureDataUrl }
      : {}),
  };

  if (
    companySettings.logoDataUrl !== loadedCompany.logoDataUrl ||
    companySettings.signatureDataUrl !== loadedCompany.signatureDataUrl ||
    companySettings.signatoryName !== loadedCompany.signatoryName ||
    companySettings.signatoryDesignation !== loadedCompany.signatoryDesignation
  ) {
    safeWrite(STORAGE_KEYS.COMPANY, companySettings);
  }

  const candidatesRaw = safeRead<unknown>(STORAGE_KEYS.CANDIDATES, []);
  const candidates = Array.isArray(candidatesRaw) ? (candidatesRaw as Candidate[]) : [];

  const lettersRaw = safeRead<unknown>(STORAGE_KEYS.LETTER_TEMPLATES, []);
  let letterTemplates =
    Array.isArray(lettersRaw) && lettersRaw.length > 0
      ? (lettersRaw as LetterTemplate[])
      : createDefaultLetterTemplates();
  let lettersUpgraded = false;
  const hasTelecallerTemplate = letterTemplates.some(
    (t) => t.id === 'wds-oft-tc-001' || t.code === 'WDS-OFL-TC-001',
  );
  if (!hasTelecallerTemplate) {
    const telecallerTpl = createDefaultLetterTemplates().find(
      (t) => t.id === 'wds-oft-tc-001',
    );
    if (telecallerTpl) {
      lettersUpgraded = true;
      letterTemplates = [
        telecallerTpl,
        ...letterTemplates.map((tpl) => ({
          ...tpl,
          isDefault: false,
        })),
      ];
    }
  }

  letterTemplates = letterTemplates.map((tpl) => {
    if (
      tpl.id === 'wds-oft-ft-001' &&
      tpl.version === '1.0.0' &&
      (tpl.name.includes('Telecaller') ||
        tpl.contentHtml.includes('fixedMonthlySalary') ||
        tpl.contentHtml.includes('{{{signatory.signature}}}') ||
        tpl.contentHtml.includes('(Background Verification: {{policy.backgroundVerificationRequired}})'))
    ) {
      lettersUpgraded = true;
      return {
        ...tpl,
        code: 'WDS-OFL-FT-001',
        name: 'White Dart Solutions — General Employment Offer',
        description:
          'General full-time employment offer template for non-telecaller roles (technology, design, operations). Preserves general clauses and standard CTC formatting without salary breakdown annexure.',
        compensationModel: 'simple_ctc',
        disableSalaryBreakdown: true,
        isDefault: false,
        contentHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
      };
    }
    if (
      tpl.id === 'wds-oft-tc-001' &&
      tpl.version === '1.0.0' &&
      tpl.contentHtml !== WHITE_DART_TELECALLER_TEMPLATE_HTML &&
      tpl.isStarter
    ) {
      lettersUpgraded = true;
      return {
        ...tpl,
        code: 'WDS-OFL-TC-001',
        name: 'White Dart Solutions — Telecaller Employment Offer',
        compensationModel: 'fixed_plus_variable',
        disableSalaryBreakdown: true,
        includesInlineSignatoryAndAcceptance: true,
        contentHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      };
    }
    if (!tpl.compensationModel) {
      lettersUpgraded = true;
      return {
        ...tpl,
        compensationModel: tpl.disableSalaryBreakdown ? 'simple_ctc' : 'ctc_breakdown',
      };
    }
    return tpl;
  });
  if (lettersUpgraded) {
    safeWrite(STORAGE_KEYS.LETTER_TEMPLATES, letterTemplates);
  }

  const emailsRaw = safeRead<unknown>(STORAGE_KEYS.EMAIL_TEMPLATES, []);
  const emailTemplates =
    Array.isArray(emailsRaw) && emailsRaw.length > 0
      ? (emailsRaw as EmailTemplate[])
      : createDefaultEmailTemplates();

  const policiesRaw = safeRead<unknown>(STORAGE_KEYS.INCENTIVE_POLICIES, []);
  const incentivePolicies =
    Array.isArray(policiesRaw) && policiesRaw.length > 0
      ? (policiesRaw as IncentivePolicy[])
      : createDefaultIncentivePolicies();
  if (!Array.isArray(policiesRaw) || policiesRaw.length === 0) {
    safeWrite(STORAGE_KEYS.INCENTIVE_POLICIES, incentivePolicies);
  }

  const offersRaw = safeRead<unknown>(STORAGE_KEYS.OFFERS, []);
  let offers = Array.isArray(offersRaw) ? (offersRaw as OfferLetter[]) : [];
  let offersUpgraded = false;
  offers = offers.map((offer) => {
    let next = offer;
    if (
      (offer.status === 'Draft' || offer.status === 'Pending Approval') &&
      offer.companySnapshot?.signatoryName?.trim().toLowerCase() === 'sadiq'
    ) {
      offersUpgraded = true;
      next = { ...next, companySnapshot: { ...next.companySnapshot, ...companySettings } };
    }
    if (isLegacyPlaceholderLogo(offer.companySnapshot?.logoDataUrl)) {
      offersUpgraded = true;
      next = {
        ...next,
        companySnapshot: {
          ...next.companySnapshot,
          logoDataUrl: WHITE_DART_LOGO_DATA_URL,
        },
      };
    }
    // Heal draft offers that still carry unrendered raw Handlebars tokens or outdated unedited starter body;
    // never alter Finalized / Approved / Accepted / Declined snapshots
    const isDraftLike = next.status === 'Draft' || next.status === 'Pending Approval';
    if (isDraftLike) {
      let bodyToUse = next.customBodyHtml;
      let nextSalaryConfig = next.salaryConfig;
      let nextSalaryBreakdown = next.salaryBreakdown;
      let nextDocSettings = next.documentSettings;
      const isTelecallerOffer =
        next.documentSettings?.templateId === 'wds-oft-tc-001' ||
        (next.documentSettings?.templateId === 'wds-oft-ft-001' &&
          next.employment?.designation?.toLowerCase().includes('telecall'));

      if (!next.hasCustomEdits && isTelecallerOffer && bodyToUse !== WHITE_DART_TELECALLER_TEMPLATE_HTML) {
        bodyToUse = WHITE_DART_TELECALLER_TEMPLATE_HTML;
        nextSalaryConfig = {
          ...next.salaryConfig,
          compensationModel: 'fixed_plus_variable',
          fixedMonthlySalary: next.salaryConfig?.fixedMonthlySalary ?? 15000,
          fixedSalaryConfirmed: next.salaryConfig?.fixedSalaryConfirmed ?? false,
          showTargetEarnings: next.salaryConfig?.showTargetEarnings ?? false,
          incentiveSchemeApproved: next.salaryConfig?.incentiveSchemeApproved ?? false,
          targetAnnualEarnings: next.salaryConfig?.targetAnnualEarnings ?? 500000,
          annualCTC: (next.salaryConfig?.fixedMonthlySalary ?? 15000) * 12,
        };
        nextSalaryBreakdown = calculateSalaryBreakdown(nextSalaryConfig);
        nextDocSettings = {
          ...next.documentSettings,
          templateId: 'wds-oft-tc-001',
          includeSalaryAnnexure: false,
          includeAcceptanceSection: false,
        };
      }

      const linkedPolicy = incentivePolicies.find(
        (p) => p.id === nextDocSettings?.incentivePolicyId,
      );

      if (
        /\{\{[^}]+\}\}/.test(next.renderedHtml || '') ||
        bodyToUse !== next.customBodyHtml ||
        next.companySnapshot?.signatoryName !== offer.companySnapshot?.signatoryName
      ) {
        const healed = renderOfferLetterPipeline({
          templateHtml: bodyToUse,
          company: next.companySnapshot || companySettings,
          candidate: next.candidate,
          employment: next.employment,
          salaryBreakdown: nextSalaryBreakdown,
          documentSettings: nextDocSettings,
          incentivePolicy: linkedPolicy,
          templateVersion: nextDocSettings?.templateVersion || '1.0.0',
          acceptanceStatus: next.acceptanceStatus,
          acceptedAt: next.acceptedAt,
          compensationModel: isTelecallerOffer
            ? 'fixed_plus_variable'
            : nextSalaryBreakdown?.compensationModel,
          disableSalaryBreakdown: true,
        });
        if (healed.renderedHtml) {
          offersUpgraded = true;
          next = {
            ...next,
            salaryConfig: nextSalaryConfig,
            salaryBreakdown: nextSalaryBreakdown,
            documentSettings: nextDocSettings,
            customBodyHtml: bodyToUse,
            renderedHtml: healed.renderedHtml,
          };
        }
      }
    }
    return next;
  });
  if (offersUpgraded) {
    safeWrite(STORAGE_KEYS.OFFERS, offers);
  }

  const counterRaw = safeRead<number>(STORAGE_KEYS.DOC_COUNTER, offers.length);
  const documentCounter =
    Number.isFinite(counterRaw) && counterRaw >= 0 ? counterRaw : offers.length;

  return {
    companySettings,
    candidates,
    letterTemplates,
    emailTemplates,
    incentivePolicies,
    offers,
    documentCounter,
  };
}

export const storageService = {
  saveCompanySettings(settings: CompanySettings): boolean {
    return safeWrite(STORAGE_KEYS.COMPANY, settings);
  },
  saveCandidates(candidates: Candidate[]): boolean {
    return safeWrite(STORAGE_KEYS.CANDIDATES, candidates);
  },
  saveLetterTemplates(templates: LetterTemplate[]): boolean {
    return safeWrite(STORAGE_KEYS.LETTER_TEMPLATES, templates);
  },
  saveEmailTemplates(templates: EmailTemplate[]): boolean {
    return safeWrite(STORAGE_KEYS.EMAIL_TEMPLATES, templates);
  },
  saveIncentivePolicies(policies: IncentivePolicy[]): boolean {
    return safeWrite(STORAGE_KEYS.INCENTIVE_POLICIES, policies);
  },
  saveOffers(offers: OfferLetter[]): boolean {
    return safeWrite(STORAGE_KEYS.OFFERS, offers);
  },
  saveDocumentCounter(counter: number): boolean {
    return safeWrite(STORAGE_KEYS.DOC_COUNTER, counter);
  },
  formatReferenceNumber(counterValue: number): string {
    const year = new Date().getFullYear();
    const padded = String(Math.max(1, counterValue)).padStart(6, '0');
    return `WDS/OFL/${year}/${padded}`;
  },
  exportBackup(state: PersistedWorkspaceState): OfferDeskBackup {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      ...state,
    };
  },
  parseBackup(rawJson: string): PersistedWorkspaceState {
    const parsed = JSON.parse(rawJson) as Partial<OfferDeskBackup>;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid backup file format.');
    }
    if (!parsed.companySettings || !Array.isArray(parsed.candidates)) {
      throw new Error('Backup file is missing required OfferDesk records.');
    }

    const fallbackCompany = createDefaultCompanySettings();
    const state: PersistedWorkspaceState = {
      companySettings: { ...fallbackCompany, ...parsed.companySettings },
      candidates: parsed.candidates,
      letterTemplates:
        Array.isArray(parsed.letterTemplates) && parsed.letterTemplates.length > 0
          ? parsed.letterTemplates
          : createDefaultLetterTemplates(),
      emailTemplates:
        Array.isArray(parsed.emailTemplates) && parsed.emailTemplates.length > 0
          ? parsed.emailTemplates
          : createDefaultEmailTemplates(),
      incentivePolicies:
        Array.isArray(parsed.incentivePolicies) && parsed.incentivePolicies.length > 0
          ? parsed.incentivePolicies
          : createDefaultIncentivePolicies(),
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      documentCounter:
        typeof parsed.documentCounter === 'number' && parsed.documentCounter >= 0
          ? parsed.documentCounter
          : Array.isArray(parsed.offers)
            ? parsed.offers.length
            : 0,
    };

    safeWrite(STORAGE_KEYS.COMPANY, state.companySettings);
    safeWrite(STORAGE_KEYS.CANDIDATES, state.candidates);
    safeWrite(STORAGE_KEYS.LETTER_TEMPLATES, state.letterTemplates);
    safeWrite(STORAGE_KEYS.EMAIL_TEMPLATES, state.emailTemplates);
    safeWrite(STORAGE_KEYS.INCENTIVE_POLICIES, state.incentivePolicies);
    safeWrite(STORAGE_KEYS.OFFERS, state.offers);
    safeWrite(STORAGE_KEYS.DOC_COUNTER, state.documentCounter);
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

    return state;
  },
  resetDemoData(): PersistedWorkspaceState {
    localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
    return initializeAndLoadWorkspace();
  },
};
