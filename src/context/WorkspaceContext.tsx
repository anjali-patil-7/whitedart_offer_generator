import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  Candidate,
  CompanySettings,
  EmailTemplate,
  IncentivePolicy,
  LetterTemplate,
  OfferLetter,
  TemplateStatus,
  WorkspaceUserRole,
} from '@/src/types';
import {
  generateId,
  initializeAndLoadWorkspace,
  PersistedWorkspaceState,
  storageService,
} from '@/src/services/storage.service';

interface WorkspaceContextValue extends PersistedWorkspaceState {
  currentUserRole: WorkspaceUserRole;
  updateCompanySettings: (settings: CompanySettings) => void;
  addCandidate: (candidate: Omit<Candidate, 'id' | 'createdAt' | 'updatedAt'>) => Candidate;
  updateCandidate: (id: string, updates: Partial<Candidate>) => void;
  deleteCandidate: (id: string) => void;
  upsertLetterTemplate: (
    template: Omit<LetterTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => LetterTemplate;
  duplicateLetterTemplate: (id: string) => LetterTemplate | null;
  deleteLetterTemplate: (id: string) => boolean;
  setDefaultLetterTemplate: (id: string) => void;
  setLetterTemplateStatus: (id: string, status: TemplateStatus) => void;
  restoreLetterTemplateVersion: (id: string, versionIndex: number) => void;
  upsertEmailTemplate: (
    template: Omit<EmailTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => EmailTemplate;
  duplicateEmailTemplate: (id: string) => EmailTemplate | null;
  deleteEmailTemplate: (id: string) => boolean;
  setDefaultEmailTemplate: (id: string) => void;
  upsertIncentivePolicy: (
    policy: Omit<IncentivePolicy, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => IncentivePolicy;
  setIncentivePolicyStatus: (id: string, status: TemplateStatus) => void;
  duplicateIncentivePolicy: (id: string) => IncentivePolicy | null;
  deleteIncentivePolicy: (id: string) => boolean;
  saveOffer: (offer: OfferLetter, incrementCounter?: boolean) => OfferLetter;
  duplicateOfferAsDraft: (id: string) => OfferLetter | null;
  deleteOffer: (id: string) => void;
  peekNextReferenceNumber: () => string;
  exportAllDataJson: () => string;
  importAllDataJson: (rawJson: string) => void;
  resetToDemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function bumpMinorVersion(ver: string): string {
  const parts = ver.split('.').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '1.0.1';
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedWorkspaceState>(() =>
    initializeAndLoadWorkspace(),
  );

  const updateCompanySettings = useCallback((settings: CompanySettings) => {
    const updated: CompanySettings = {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    storageService.saveCompanySettings(updated);
    setState((prev) => ({ ...prev, companySettings: updated }));
  }, []);

  const addCandidate = useCallback(
    (input: Omit<Candidate, 'id' | 'createdAt' | 'updatedAt'>): Candidate => {
      const now = new Date().toISOString();
      const created: Candidate = {
        ...input,
        id: generateId(),
        fullName:
          input.fullName.trim() || `${input.firstName} ${input.lastName}`.trim(),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        const next = [created, ...prev.candidates];
        storageService.saveCandidates(next);
        return { ...prev, candidates: next };
      });
      return created;
    },
    [],
  );

  const updateCandidate = useCallback((id: string, updates: Partial<Candidate>) => {
    setState((prev) => {
      const next = prev.candidates.map((c) => {
        if (c.id !== id) return c;
        const merged = { ...c, ...updates, updatedAt: new Date().toISOString() };
        if (
          !updates.fullName &&
          (updates.firstName !== undefined || updates.lastName !== undefined)
        ) {
          merged.fullName = `${merged.firstName} ${merged.lastName}`.trim();
        }
        return merged;
      });
      storageService.saveCandidates(next);
      return { ...prev, candidates: next };
    });
  }, []);

  const deleteCandidate = useCallback((id: string) => {
    setState((prev) => {
      const next = prev.candidates.filter((c) => c.id !== id);
      storageService.saveCandidates(next);
      return { ...prev, candidates: next };
    });
  }, []);

  const upsertLetterTemplate = useCallback(
    (
      input: Omit<LetterTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    ): LetterTemplate => {
      const now = new Date().toISOString();
      let savedItem: LetterTemplate | null = null;

      setState((prev) => {
        const existing = input.id
          ? prev.letterTemplates.find((t) => t.id === input.id)
          : undefined;

        let nextList: LetterTemplate[];
        if (existing) {
          const contentChanged = existing.contentHtml !== input.contentHtml;
          const nextVersion = contentChanged
            ? bumpMinorVersion(existing.version || '1.0.0')
            : existing.version || '1.0.0';
          const history = [...(existing.versionHistory || [])];
          if (contentChanged) {
            history.unshift({
              version: nextVersion,
              contentHtml: input.contentHtml,
              savedAt: now,
              note: 'Updated via Template Builder',
            });
          }
          savedItem = {
            ...existing,
            ...input,
            id: existing.id,
            version: nextVersion,
            versionHistory: history.slice(0, 15),
            updatedAt: now,
          };
          nextList = prev.letterTemplates.map((t) =>
            t.id === existing.id ? savedItem! : t,
          );
        } else {
          const ver = input.version || '1.0.0';
          savedItem = {
            ...input,
            id: generateId(),
            version: ver,
            isStarter: false,
            versionHistory: [
              {
                version: ver,
                contentHtml: input.contentHtml,
                savedAt: now,
                note: 'Created template',
              },
            ],
            createdAt: now,
            updatedAt: now,
          };
          nextList = [savedItem, ...prev.letterTemplates];
        }

        if (savedItem.isDefault) {
          nextList = nextList.map((t) => ({
            ...t,
            isDefault: t.id === savedItem!.id,
          }));
        }

        storageService.saveLetterTemplates(nextList);
        return { ...prev, letterTemplates: nextList };
      });

      return savedItem!;
    },
    [],
  );

  const duplicateLetterTemplate = useCallback((id: string): LetterTemplate | null => {
    let created: LetterTemplate | null = null;
    setState((prev) => {
      const source = prev.letterTemplates.find((t) => t.id === id);
      if (!source) return prev;
      const now = new Date().toISOString();
      created = {
        ...source,
        id: generateId(),
        code: `${source.code}-COPY`,
        version: '1.0.0',
        status: 'Draft',
        name: `${source.name} (Copy)`,
        isDefault: false,
        isStarter: false,
        versionHistory: [
          {
            version: '1.0.0',
            contentHtml: source.contentHtml,
            savedAt: now,
            note: `Duplicated from ${source.name}`,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...prev.letterTemplates];
      storageService.saveLetterTemplates(next);
      return { ...prev, letterTemplates: next };
    });
    return created;
  }, []);

  const deleteLetterTemplate = useCallback((id: string): boolean => {
    let deleted = false;
    setState((prev) => {
      if (prev.letterTemplates.length <= 1) return prev;
      const target = prev.letterTemplates.find((t) => t.id === id);
      if (!target) return prev;
      deleted = true;
      let next = prev.letterTemplates.filter((t) => t.id !== id);
      if (target.isDefault && next.length > 0) {
        next = next.map((t, idx) => (idx === 0 ? { ...t, isDefault: true } : t));
      }
      storageService.saveLetterTemplates(next);
      return { ...prev, letterTemplates: next };
    });
    return deleted;
  }, []);

  const setDefaultLetterTemplate = useCallback((id: string) => {
    setState((prev) => {
      const next = prev.letterTemplates.map((t) => ({
        ...t,
        isDefault: t.id === id,
      }));
      storageService.saveLetterTemplates(next);
      return { ...prev, letterTemplates: next };
    });
  }, []);

  const setLetterTemplateStatus = useCallback((id: string, status: TemplateStatus) => {
    setState((prev) => {
      const next = prev.letterTemplates.map((t) =>
        t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t,
      );
      storageService.saveLetterTemplates(next);
      return { ...prev, letterTemplates: next };
    });
  }, []);

  const restoreLetterTemplateVersion = useCallback((id: string, versionIndex: number) => {
    setState((prev) => {
      const next = prev.letterTemplates.map((t) => {
        if (t.id !== id || !t.versionHistory?.[versionIndex]) return t;
        const targetVer = t.versionHistory[versionIndex];
        return {
          ...t,
          contentHtml: targetVer.contentHtml,
          version: targetVer.version,
          updatedAt: new Date().toISOString(),
        };
      });
      storageService.saveLetterTemplates(next);
      return { ...prev, letterTemplates: next };
    });
  }, []);

  const upsertEmailTemplate = useCallback(
    (
      input: Omit<EmailTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    ): EmailTemplate => {
      const now = new Date().toISOString();
      let savedItem: EmailTemplate | null = null;

      setState((prev) => {
        const existing = input.id
          ? prev.emailTemplates.find((t) => t.id === input.id)
          : undefined;

        let nextList: EmailTemplate[];
        if (existing) {
          savedItem = {
            ...existing,
            ...input,
            id: existing.id,
            updatedAt: now,
          };
          nextList = prev.emailTemplates.map((t) =>
            t.id === existing.id ? savedItem! : t,
          );
        } else {
          savedItem = {
            ...input,
            id: generateId(),
            isStarter: false,
            createdAt: now,
            updatedAt: now,
          };
          nextList = [savedItem, ...prev.emailTemplates];
        }

        if (savedItem.isDefault) {
          nextList = nextList.map((t) => ({
            ...t,
            isDefault: t.id === savedItem!.id,
          }));
        }

        storageService.saveEmailTemplates(nextList);
        return { ...prev, emailTemplates: nextList };
      });

      return savedItem!;
    },
    [],
  );

  const duplicateEmailTemplate = useCallback((id: string): EmailTemplate | null => {
    let created: EmailTemplate | null = null;
    setState((prev) => {
      const source = prev.emailTemplates.find((t) => t.id === id);
      if (!source) return prev;
      const now = new Date().toISOString();
      created = {
        ...source,
        id: generateId(),
        name: `${source.name} (Copy)`,
        isDefault: false,
        isStarter: false,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...prev.emailTemplates];
      storageService.saveEmailTemplates(next);
      return { ...prev, emailTemplates: next };
    });
    return created;
  }, []);

  const deleteEmailTemplate = useCallback((id: string): boolean => {
    let deleted = false;
    setState((prev) => {
      if (prev.emailTemplates.length <= 1) return prev;
      const target = prev.emailTemplates.find((t) => t.id === id);
      if (!target) return prev;
      deleted = true;
      let next = prev.emailTemplates.filter((t) => t.id !== id);
      if (target.isDefault && next.length > 0) {
        next = next.map((t, idx) => (idx === 0 ? { ...t, isDefault: true } : t));
      }
      storageService.saveEmailTemplates(next);
      return { ...prev, emailTemplates: next };
    });
    return deleted;
  }, []);

  const setDefaultEmailTemplate = useCallback((id: string) => {
    setState((prev) => {
      const next = prev.emailTemplates.map((t) => ({
        ...t,
        isDefault: t.id === id,
      }));
      storageService.saveEmailTemplates(next);
      return { ...prev, emailTemplates: next };
    });
  }, []);

  const upsertIncentivePolicy = useCallback(
    (
      input: Omit<IncentivePolicy, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    ): IncentivePolicy => {
      const now = new Date().toISOString();
      let savedItem: IncentivePolicy | null = null;

      setState((prev) => {
        const existing = input.id
          ? prev.incentivePolicies.find((p) => p.id === input.id)
          : undefined;
        let nextList: IncentivePolicy[];
        if (existing) {
          savedItem = {
            ...existing,
            ...input,
            id: existing.id,
            updatedAt: now,
          };
          nextList = prev.incentivePolicies.map((p) =>
            p.id === existing.id ? savedItem! : p,
          );
        } else {
          savedItem = {
            ...input,
            id: generateId(),
            createdAt: now,
            updatedAt: now,
          };
          nextList = [savedItem, ...prev.incentivePolicies];
        }
        storageService.saveIncentivePolicies(nextList);
        return { ...prev, incentivePolicies: nextList };
      });

      return savedItem!;
    },
    [],
  );

  const setIncentivePolicyStatus = useCallback((id: string, status: TemplateStatus) => {
    setState((prev) => {
      const next = prev.incentivePolicies.map((p) =>
        p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p,
      );
      storageService.saveIncentivePolicies(next);
      return { ...prev, incentivePolicies: next };
    });
  }, []);

  const duplicateIncentivePolicy = useCallback((id: string): IncentivePolicy | null => {
    let created: IncentivePolicy | null = null;
    setState((prev) => {
      const source = prev.incentivePolicies.find((p) => p.id === id);
      if (!source) return prev;
      const now = new Date().toISOString();
      created = {
        ...source,
        id: generateId(),
        name: `${source.name} (Copy)`,
        version: bumpMinorVersion(source.version || '1.0.0'),
        status: 'Draft',
        targetEarningsAchievableConfirmed: false,
        createdAt: now,
        updatedAt: now,
      };
      const next = [created, ...prev.incentivePolicies];
      storageService.saveIncentivePolicies(next);
      return { ...prev, incentivePolicies: next };
    });
    return created;
  }, []);

  const deleteIncentivePolicy = useCallback((id: string): boolean => {
    let deleted = false;
    setState((prev) => {
      if (prev.incentivePolicies.length <= 1) return prev;
      const exists = prev.incentivePolicies.some((p) => p.id === id);
      if (!exists) return prev;
      deleted = true;
      const next = prev.incentivePolicies.filter((p) => p.id !== id);
      storageService.saveIncentivePolicies(next);
      return { ...prev, incentivePolicies: next };
    });
    return deleted;
  }, []);

  const peekNextReferenceNumber = useCallback(() => {
    return storageService.formatReferenceNumber(state.documentCounter + 1);
  }, [state.documentCounter]);

  const saveOffer = useCallback((offer: OfferLetter, incrementCounter = false): OfferLetter => {
    const now = new Date().toISOString();
    const stamped: OfferLetter = {
      ...offer,
      updatedAt: now,
      createdAt: offer.createdAt || now,
    };

    setState((prev) => {
      const exists = prev.offers.some((o) => o.id === stamped.id);
      const nextOffers = exists
        ? prev.offers.map((o) => (o.id === stamped.id ? stamped : o))
        : [stamped, ...prev.offers];

      const nextCounter =
        incrementCounter || !exists
          ? Math.max(prev.documentCounter + 1, nextOffers.length)
          : prev.documentCounter;

      storageService.saveOffers(nextOffers);
      storageService.saveDocumentCounter(nextCounter);

      return {
        ...prev,
        offers: nextOffers,
        documentCounter: nextCounter,
      };
    });

    return stamped;
  }, []);

  const duplicateOfferAsDraft = useCallback((id: string): OfferLetter | null => {
    let duplicated: OfferLetter | null = null;
    setState((prev) => {
      const source = prev.offers.find((o) => o.id === id);
      if (!source) return prev;
      const now = new Date().toISOString();
      const nextCounter = prev.documentCounter + 1;
      const newRef = storageService.formatReferenceNumber(nextCounter);
      duplicated = {
        ...source,
        id: generateId(),
        referenceNumber: newRef,
        status: 'Draft',
        acceptanceStatus: 'Pending',
        acceptedAt: undefined,
        finalizedAt: undefined,
        documentSettings: {
          ...source.documentSettings,
          referenceNumber: newRef,
        },
        createdAt: now,
        updatedAt: now,
      };
      const nextOffers = [duplicated, ...prev.offers];
      storageService.saveOffers(nextOffers);
      storageService.saveDocumentCounter(nextCounter);
      return {
        ...prev,
        offers: nextOffers,
        documentCounter: nextCounter,
      };
    });
    return duplicated;
  }, []);

  const deleteOffer = useCallback((id: string) => {
    setState((prev) => {
      const next = prev.offers.filter((o) => o.id !== id);
      storageService.saveOffers(next);
      return { ...prev, offers: next };
    });
  }, []);

  const exportAllDataJson = useCallback(() => {
    return JSON.stringify(storageService.exportBackup(state), null, 2);
  }, [state]);

  const importAllDataJson = useCallback((rawJson: string) => {
    const parsed = storageService.parseBackup(rawJson);
    setState(parsed);
  }, []);

  const resetToDemoData = useCallback(() => {
    const fresh = storageService.resetDemoData();
    setState(fresh);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        currentUserRole: 'Admin',
        updateCompanySettings,
        addCandidate,
        updateCandidate,
        deleteCandidate,
        upsertLetterTemplate,
        duplicateLetterTemplate,
        deleteLetterTemplate,
        setDefaultLetterTemplate,
        setLetterTemplateStatus,
        restoreLetterTemplateVersion,
        upsertEmailTemplate,
        duplicateEmailTemplate,
        deleteEmailTemplate,
        setDefaultEmailTemplate,
        upsertIncentivePolicy,
        setIncentivePolicyStatus,
        duplicateIncentivePolicy,
        deleteIncentivePolicy,
        saveOffer,
        duplicateOfferAsDraft,
        deleteOffer,
        peekNextReferenceNumber,
        exportAllDataJson,
        importAllDataJson,
        resetToDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
