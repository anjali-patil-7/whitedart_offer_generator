import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Copy, Download, ExternalLink, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { OfferLetter } from '@/src/types';
import {
  buildTemplateContext,
  htmlToPlainText,
  renderHandlebarsTemplate,
} from '@/src/services/template.service';
import { Dialog } from '@/src/components/ui/Dialog';
import { Button } from '@/src/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/src/components/ui/FormControls';

interface PrepareEmailModalProps {
  open: boolean;
  onClose: () => void;
  offer: OfferLetter | null;
  onDownloadPdf: () => Promise<void> | void;
}

export function PrepareEmailModal({
  open,
  onClose,
  offer,
  onDownloadPdf,
}: PrepareEmailModalProps) {
  const { emailTemplates } = useWorkspace();

  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const templateContext = useMemo(() => {
    if (!offer) return null;
    return buildTemplateContext({
      company: offer.companySnapshot,
      candidate: offer.candidate,
      employment: offer.employment,
      salaryBreakdown: offer.salaryBreakdown,
      documentSettings: offer.documentSettings,
    });
  }, [offer]);

  useEffect(() => {
    if (!open || !offer || !templateContext) return;
    const matching =
      emailTemplates.find((t) => t.employmentType === offer.employment.employmentType) ||
      emailTemplates.find((t) => t.isDefault) ||
      emailTemplates[0];

    if (matching) {
      setSelectedTemplateId(matching.id);
      const renderedSubject = renderHandlebarsTemplate(matching.subject, templateContext, {
        isPlainText: true,
      });
      const renderedBodyHtml = renderHandlebarsTemplate(matching.bodyHtml, templateContext);
      setSubject(renderedSubject);
      setBodyText(htmlToPlainText(renderedBodyHtml));
    }
    setRecipientEmail(offer.candidate.email || '');
  }, [open, offer, emailTemplates, templateContext]);

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = emailTemplates.find((t) => t.id === templateId);
    if (tpl && templateContext) {
      setSubject(
        renderHandlebarsTemplate(tpl.subject, templateContext, { isPlainText: true }),
      );
      setBodyText(htmlToPlainText(renderHandlebarsTemplate(tpl.bodyHtml, templateContext)));
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}. Please select and copy manually.`);
    }
  };

  const handleDownloadClick = async () => {
    setDownloadingPdf(true);
    try {
      await onDownloadPdf();
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenMailClient = () => {
    const mailtoHref = `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(bodyText)}`;
    const link = document.createElement('a');
    link.href = mailtoHref;
    link.click();
    toast.info('Opened your default email client. Attach the finalized PDF before sending.');
  };

  if (!offer) return null;

  const isDraftStatus = offer.status === 'Draft' || offer.status === 'Pending Approval';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Prepare Offer Email"
      description={`Compose and copy the personalized cover email for ${offer.candidate.fullName || 'candidate'} (${offer.referenceNumber}).`}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <Button
            variant="outline"
            onClick={handleDownloadClick}
            disabled={downloadingPdf}
          >
            <Download className="h-4 w-4" />
            {downloadingPdf ? 'Generating PDF...' : 'Download Offer PDF'}
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button onClick={handleOpenMailClient}>
              <ExternalLink className="h-4 w-4" />
              Open in Email App
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {isDraftStatus && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <strong>Draft Offer Warning:</strong> This offer is currently in{' '}
              <strong>{offer.status}</strong> status and carries a DRAFT watermark. Approve and
              finalize the offer before sending it as an official offer.
            </div>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" />
          <div>
            <strong>Manual attachment required:</strong> Download the approved offer letter PDF
            first, open your email application, and attach the PDF manually before sending.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="prepare-email-template">Email Template</Label>
            <Select
              id="prepare-email-template"
              value={selectedTemplateId}
              onChange={(e) => handleTemplateChange(e.target.value)}
            >
              {emailTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.employmentType})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="prepare-email-recipient">Candidate Email</Label>
            <Input
              id="prepare-email-recipient"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="candidate@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label htmlFor="prepare-email-subject" className="mb-0">
              Email Subject
            </Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(subject, 'Email subject')}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Subject
            </Button>
          </div>
          <Input
            id="prepare-email-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label htmlFor="prepare-email-body" className="mb-0">
              Personalized Email Body
            </Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(bodyText, 'Email body')}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Body
            </Button>
          </div>
          <Textarea
            id="prepare-email-body"
            rows={10}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="font-sans leading-relaxed"
          />
        </div>
      </div>
    </Dialog>
  );
}
