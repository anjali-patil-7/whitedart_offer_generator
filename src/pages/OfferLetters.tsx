import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  Mail,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { OfferLetter } from '@/src/types';
import { formatCurrency, formatDisplayDate } from '@/src/utils/formatters';
import {
  buildOfferPdfFilename,
  downloadElementAsPdf,
  triggerBrowserPrint,
} from '@/src/services/pdf.service';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/FormControls';
import { ConfirmDialog, Dialog } from '@/src/components/ui/Dialog';
import { OfferDocumentPreview } from '@/src/components/document/OfferDocumentPreview';
import { PrepareEmailModal } from '@/src/components/document/PrepareEmailModal';

export default function OfferLetters() {
  const navigate = useNavigate();
  const { offers, letterTemplates, duplicateOfferAsDraft, deleteOffer } = useWorkspace();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Draft' | 'Finalized'>('All');
  const [viewingOffer, setViewingOffer] = useState<OfferLetter | null>(null);
  const [emailOffer, setEmailOffer] = useState<OfferLetter | null>(null);
  const [deletingOffer, setDeletingOffer] = useState<OfferLetter | null>(null);
  const [pdfRenderOffer, setPdfRenderOffer] = useState<OfferLetter | null>(null);

  const hiddenPdfRef = useRef<HTMLDivElement | null>(null);
  const viewModalPdfRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...offers]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((o) => {
        if (statusFilter === 'Draft' && o.status !== 'Draft' && o.status !== 'Pending Approval') {
          return false;
        }
        if (
          statusFilter === 'Finalized' &&
          o.status !== 'Finalized' &&
          o.status !== 'Approved' &&
          o.status !== 'Accepted' &&
          o.status !== 'Declined'
        ) {
          return false;
        }
        if (!q) return true;
        return (
          o.referenceNumber.toLowerCase().includes(q) ||
          o.candidate.fullName.toLowerCase().includes(q) ||
          o.employment.designation.toLowerCase().includes(q) ||
          o.employment.employmentType.toLowerCase().includes(q)
        );
      });
  }, [offers, search, statusFilter]);

  const isInlineTemplate = (offer: OfferLetter) => {
    const tpl = letterTemplates.find((t) => t.id === offer.documentSettings.templateId);
    return tpl?.includesInlineSignatoryAndAcceptance ?? true;
  };

  const handleDownloadSnapshotPdf = async (offer: OfferLetter) => {
    setPdfRenderOffer(offer);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const target =
      viewModalPdfRef.current && viewingOffer?.id === offer.id
        ? viewModalPdfRef.current
        : hiddenPdfRef.current;
    if (!target) {
      toast.error('Unable to render PDF snapshot.');
      return;
    }
    try {
      const filename = buildOfferPdfFilename(
        offer.candidate.fullName,
        offer.referenceNumber,
        offer.companySnapshot.displayName,
      );
      await downloadElementAsPdf(target, filename);
      toast.success(`Downloaded ${filename}`);
    } catch {
      toast.error('Failed to generate PDF. Try opening View and using Print.');
    }
  };

  const handlePrintSnapshot = async (offer: OfferLetter) => {
    setViewingOffer(offer);
    await new Promise((resolve) => setTimeout(resolve, 140));
    triggerBrowserPrint();
  };

  const isOfferDraft = (status: OfferLetter['status']) =>
    status === 'Draft' || status === 'Pending Approval';

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4 no-print">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference #, candidate, role..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'Draft', 'Finalized'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={() => navigate('/generate-offer')}>
          <FilePlus2 className="h-4 w-4" />
          Generate Offer
        </Button>
      </div>

      {/* Offers Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden no-print">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileCheck2 className="h-9 w-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {offers.length === 0 ? 'No offer letters generated yet' : 'No matching offer letters'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {offers.length === 0
                ? 'Generate your first offer letter to track drafts and finalized snapshots.'
                : 'Try adjusting your search or status filter.'}
            </p>
            {offers.length === 0 && (
              <Button size="sm" className="mt-4" onClick={() => navigate('/generate-offer')}>
                <FilePlus2 className="h-4 w-4" />
                Generate First Offer
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="text-left font-medium px-5 py-3">Reference No.</th>
                  <th className="text-left font-medium px-4 py-3">Candidate</th>
                  <th className="text-left font-medium px-4 py-3">Designation</th>
                  <th className="text-left font-medium px-4 py-3">Type</th>
                  <th className="text-right font-medium px-4 py-3">Compensation</th>
                  <th className="text-left font-medium px-4 py-3">Issue Date</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((offer) => {
                  const draftLike = isOfferDraft(offer.status);
                  return (
                    <tr key={offer.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-mono-tabular text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {offer.referenceNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">
                          {offer.candidate.fullName || 'Unnamed Candidate'}
                        </div>
                        <div className="text-xs text-slate-500">{offer.candidate.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <div>{offer.employment.designation}</div>
                        <div className="text-xs text-slate-500">{offer.employment.department}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                        {offer.employment.employmentType}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono-tabular whitespace-nowrap">
                        {offer.salaryBreakdown.compensationModel === 'fixed_plus_variable' ? (
                          <div>
                            <div className="font-medium text-slate-900">
                              {formatCurrency(
                                offer.salaryBreakdown.fixedAnnualSalary ??
                                  offer.salaryBreakdown.annualCTC,
                                offer.companySnapshot.defaultCurrency,
                              )}{' '}
                              <span className="font-sans text-[11px] font-normal text-slate-500">
                                Fixed/yr
                              </span>
                            </div>
                            {offer.salaryBreakdown.showTargetEarnings &&
                              offer.salaryBreakdown.incentiveSchemeApproved &&
                              offer.salaryBreakdown.targetAnnualEarnings && (
                                <div className="text-[11px] text-indigo-700">
                                  Target:{' '}
                                  {formatCurrency(
                                    offer.salaryBreakdown.targetAnnualEarnings,
                                    offer.companySnapshot.defaultCurrency,
                                  )}
                                  /yr
                                </div>
                              )}
                          </div>
                        ) : (
                          <span className="font-medium text-slate-900">
                            {formatCurrency(
                              offer.salaryBreakdown.annualCTC,
                              offer.companySnapshot.defaultCurrency,
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDisplayDate(offer.documentSettings.issueDate)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            draftLike ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {draftLike ? (
                            <Clock className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {offer.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="View Offer Snapshot"
                            onClick={() => setViewingOffer(offer)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {draftLike && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Edit Draft"
                              onClick={() => navigate(`/generate-offer?offerId=${offer.id}`)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Duplicate as New Draft"
                            onClick={() => {
                              const copy = duplicateOfferAsDraft(offer.id);
                              if (copy) {
                                toast.success(`Duplicated as draft ${copy.referenceNumber}.`);
                              }
                            }}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Download PDF"
                            onClick={() => handleDownloadSnapshotPdf(offer)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Print Offer"
                            onClick={() => handlePrintSnapshot(offer)}
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Prepare Email"
                            onClick={() => setEmailOffer(offer)}
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete Offer"
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => setDeletingOffer(offer)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Offer Snapshot Modal */}
      <Dialog
        open={Boolean(viewingOffer)}
        onClose={() => setViewingOffer(null)}
        title={
          viewingOffer
            ? `${viewingOffer.referenceNumber} — ${viewingOffer.candidate.fullName}`
            : 'Offer Preview'
        }
        description={
          viewingOffer
            ? `${viewingOffer.employment.designation} · ${viewingOffer.status} Snapshot`
            : undefined
        }
        maxWidthClass="max-w-5xl"
        footer={
          viewingOffer && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2">
                {isOfferDraft(viewingOffer.status) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const id = viewingOffer.id;
                      setViewingOffer(null);
                      navigate(`/generate-offer?offerId=${id}`);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Draft
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const dup = duplicateOfferAsDraft(viewingOffer.id);
                      if (dup) {
                        setViewingOffer(null);
                        toast.success(`Duplicated as draft ${dup.referenceNumber}.`);
                        navigate(`/generate-offer?offerId=${dup.id}`);
                      }
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate as Draft
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadSnapshotPdf(viewingOffer)}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </Button>
                <Button variant="outline" size="sm" onClick={triggerBrowserPrint}>
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setEmailOffer(viewingOffer);
                  }}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Prepare Email
                </Button>
              </div>
            </div>
          )
        }
      >
        {viewingOffer && (
          <div className="bg-slate-200/70 p-4 rounded-lg overflow-x-auto print-only-container">
            <OfferDocumentPreview
              documentRef={viewModalPdfRef}
              company={viewingOffer.companySnapshot}
              candidate={viewingOffer.candidate}
              employment={viewingOffer.employment}
              salaryBreakdown={viewingOffer.salaryBreakdown}
              documentSettings={viewingOffer.documentSettings}
              offerStatus={viewingOffer.status}
              showDraftWatermark={false}
              includesInlineSignatoryAndAcceptance={isInlineTemplate(viewingOffer)}
              renderedBodyHtml={viewingOffer.renderedHtml}
            />
          </div>
        )}
      </Dialog>

      {/* Off-screen PDF renderer for direct row Download PDF action */}
      {pdfRenderOffer && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 w-[794px] bg-white pointer-events-none no-print"
        >
          <OfferDocumentPreview
            documentRef={hiddenPdfRef}
            company={pdfRenderOffer.companySnapshot}
            candidate={pdfRenderOffer.candidate}
            employment={pdfRenderOffer.employment}
            salaryBreakdown={pdfRenderOffer.salaryBreakdown}
            documentSettings={pdfRenderOffer.documentSettings}
            offerStatus={pdfRenderOffer.status}
            showDraftWatermark={false}
            includesInlineSignatoryAndAcceptance={isInlineTemplate(pdfRenderOffer)}
            renderedBodyHtml={pdfRenderOffer.renderedHtml}
          />
        </div>
      )}

      {/* Prepare Email Modal */}
      <PrepareEmailModal
        open={Boolean(emailOffer)}
        onClose={() => setEmailOffer(null)}
        offer={emailOffer}
        onDownloadPdf={() => {
          if (emailOffer) return handleDownloadSnapshotPdf(emailOffer);
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingOffer)}
        onClose={() => setDeletingOffer(null)}
        onConfirm={() => {
          if (deletingOffer) {
            deleteOffer(deletingOffer.id);
            toast.success(`Deleted offer ${deletingOffer.referenceNumber}.`);
          }
        }}
        title="Delete Offer Letter?"
        description={`Are you sure you want to delete ${deletingOffer?.referenceNumber} for ${deletingOffer?.candidate.fullName}? This action cannot be undone.`}
        confirmLabel="Delete Offer"
        destructive
      />
    </div>
  );
}
