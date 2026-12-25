import { useEffect, useMemo, useRef, useState } from 'react';
import { Editor } from '@tiptap/react';
import {
  Check,
  Copy,
  Eye,
  MailPlus,
  PenLine,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { EmailTemplate, EmploymentType } from '@/src/types';
import {
  buildSampleTemplateContext,
  renderHandlebarsTemplate,
  validateTemplateSource,
} from '@/src/services/template.service';
import { RichTextEditor } from '@/src/components/editor/RichTextEditor';
import { VariableSidebar } from '@/src/components/editor/VariableSidebar';
import { Button } from '@/src/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/src/components/ui/FormControls';
import { ConfirmDialog } from '@/src/components/ui/Dialog';

export default function EmailTemplates() {
  const {
    emailTemplates,
    companySettings,
    upsertEmailTemplate,
    duplicateEmailTemplate,
    deleteEmailTemplate,
    setDefaultEmailTemplate,
  } = useWorkspace();

  const [selectedId, setSelectedId] = useState<string>(emailTemplates[0]?.id || '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-Time');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [focusTarget, setFocusTarget] = useState<'subject' | 'body'>('body');
  const [deletingTemplate, setDeletingTemplate] = useState<EmailTemplate | null>(null);

  const editorRef = useRef<Editor | null>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);

  const selectedTemplate = useMemo(
    () => emailTemplates.find((t) => t.id === selectedId) || emailTemplates[0],
    [emailTemplates, selectedId],
  );

  useEffect(() => {
    if (!selectedTemplate) return;
    setSelectedId(selectedTemplate.id);
    setName(selectedTemplate.name);
    setDescription(selectedTemplate.description);
    setEmploymentType(selectedTemplate.employmentType);
    setSubject(selectedTemplate.subject);
    setBodyHtml(selectedTemplate.bodyHtml);
    setIsDefault(selectedTemplate.isDefault);
    setIsDirty(false);
  }, [selectedTemplate]);

  const handleInsertVariable = (token: string) => {
    if (previewMode) {
      toast.info('Switch to Edit mode to insert variables.');
      return;
    }

    if (focusTarget === 'subject' && subjectInputRef.current) {
      const input = subjectInputRef.current;
      const start = input.selectionStart ?? subject.length;
      const end = input.selectionEnd ?? subject.length;
      const nextSubject = `${subject.slice(0, start)}${token}${subject.slice(end)}`;
      setSubject(nextSubject);
      setIsDirty(true);
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(start + token.length, start + token.length);
      });
      return;
    }

    const ed = editorRef.current;
    if (!ed) return;
    ed.chain().focus().insertContent(token).run();
    setIsDirty(true);
  };

  const handleCreateNew = () => {
    const created = upsertEmailTemplate({
      name: 'New Email Template',
      description: 'Custom candidate offer delivery email',
      employmentType: 'Full-Time',
      isDefault: false,
      isStarter: false,
      subject: 'Offer of Employment – {{employment.designation}} – {{company.name}}',
      bodyHtml: `
        <p>Dear {{candidate.fullName}},</p>
        <p>Please find attached your offer letter for the position of <strong>{{employment.designation}}</strong> at <strong>{{company.name}}</strong>.</p>
        <p>Your proposed joining date is <strong>{{employment.joiningDate}}</strong>. Kindly confirm your acceptance before <strong>{{document.expiryDate}}</strong>.</p>
        <p>Regards,<br/>{{signatory.name}}<br/>{{signatory.designation}}<br/>{{company.name}}</p>
      `.trim(),
    });
    setSelectedId(created.id);
    setPreviewMode(false);
    toast.success('Created new email template.');
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast.error('Template name is required.');
      return;
    }
    if (!subject.trim()) {
      toast.error('Email subject is required.');
      return;
    }
    const subjectCheck = validateTemplateSource(subject);
    if (!subjectCheck.valid) {
      toast.error(subjectCheck.issues[0]?.message || 'Invalid variable or syntax in email subject.');
      return;
    }
    const bodyCheck = validateTemplateSource(bodyHtml);
    if (!bodyCheck.valid) {
      toast.error(bodyCheck.issues[0]?.message || 'Invalid variable or syntax in email body.');
      return;
    }
    upsertEmailTemplate({
      id: selectedTemplate?.id,
      name: name.trim(),
      description: description.trim(),
      employmentType,
      subject: subjectCheck.normalizedSource.trim(),
      bodyHtml: bodyCheck.normalizedSource,
      isDefault,
      isStarter: selectedTemplate?.isStarter || false,
    });
    setIsDirty(false);
    toast.success('Email template saved.');
  };

  const sampleContext = useMemo(
    () => buildSampleTemplateContext(companySettings),
    [companySettings],
  );
  const renderedSampleSubject = useMemo(() => {
    try {
      return renderHandlebarsTemplate(subject, sampleContext, { isPlainText: true });
    } catch {
      return subject;
    }
  }, [subject, sampleContext]);
  const renderedSampleBodyHtml = useMemo(() => {
    try {
      return renderHandlebarsTemplate(bodyHtml, sampleContext);
    } catch {
      return '<p style="color:#b91c1c;">Invalid Handlebars syntax in email body.</p>';
    }
  }, [bodyHtml, sampleContext]);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Email Template Builder
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Personalize offer delivery email subjects and bodies with dynamic variables.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleCreateNew}>
            <MailPlus className="h-3.5 w-3.5" />
            New Email Template
          </Button>
          {selectedTemplate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const copy = duplicateEmailTemplate(selectedTemplate.id);
                if (copy) {
                  setSelectedId(copy.id);
                  setPreviewMode(false);
                  toast.success(`Duplicated "${selectedTemplate.name}".`);
                }
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicate
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewMode((p) => !p)}
          >
            {previewMode ? (
              <>
                <PenLine className="h-3.5 w-3.5" />
                Edit Template
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Sample Preview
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
              Email Templates ({emailTemplates.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {emailTemplates.map((tpl) => {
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
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{tpl.employmentType}</span>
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
                        aria-label="Set as default email template"
                        onClick={() => {
                          setDefaultEmailTemplate(tpl.id);
                          toast.success(`"${tpl.name}" set as default email template.`);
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
                        title="Delete email template"
                        aria-label="Delete email template"
                        disabled={emailTemplates.length <= 1}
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

        {/* Center: Email Template Editor or Preview */}
        <section className="xl:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label htmlFor="email-tpl-name" required>
                  Template Name
                </Label>
                <Input
                  id="email-tpl-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div>
                <Label htmlFor="email-tpl-type">Employment Type</Label>
                <Select
                  id="email-tpl-type"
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
            </div>

            <div>
              <Label htmlFor="email-tpl-desc">Description</Label>
              <Textarea
                id="email-tpl-desc"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDirty(true);
                }}
              />
            </div>

            <div>
              <Label htmlFor="email-tpl-subject" required>
                Email Subject (Supports Variables)
              </Label>
              <Input
                ref={subjectInputRef}
                id="email-tpl-subject"
                value={subject}
                onFocus={() => setFocusTarget('subject')}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Offer of Employment – {{employment.designation}} – {{company.name}}"
              />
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
                <span>Use as default email template</span>
              </label>

              {isDirty ? (
                <span className="text-xs font-medium text-amber-700">Unsaved edits</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                  <Check className="h-3.5 w-3.5" /> Saved locally
                </span>
              )}
            </div>
          </div>

          {previewMode ? (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 space-y-1">
                <div className="text-xs text-slate-500">
                  Sample Email Preview · To: ananya.deshmukh@example.com
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  Subject: {renderedSampleSubject}
                </div>
              </div>
              <div
                className="p-6 text-sm leading-relaxed text-slate-700 space-y-3 [&_p]:mb-3 [&_strong]:text-slate-900"
                dangerouslySetInnerHTML={{ __html: renderedSampleBodyHtml }}
              />
            </div>
          ) : (
            <RichTextEditor
              compact
              value={bodyHtml}
              onFocusEditor={() => setFocusTarget('body')}
              onChange={(html) => {
                setBodyHtml(html);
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
          <VariableSidebar
            subtitle={`Inserting into: ${focusTarget === 'subject' ? 'Email Subject' : 'Email Body'}`}
            onInsertVariable={handleInsertVariable}
          />
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deletingTemplate)}
        onClose={() => setDeletingTemplate(null)}
        onConfirm={() => {
          if (deletingTemplate) {
            const ok = deleteEmailTemplate(deletingTemplate.id);
            if (ok) {
              toast.success(`Deleted email template "${deletingTemplate.name}".`);
            } else {
              toast.error('At least one email template must remain.');
            }
          }
        }}
        title="Delete Email Template?"
        description={`Are you sure you want to delete "${deletingTemplate?.name}"?`}
        confirmLabel="Delete Template"
        destructive
      />
    </div>
  );
}
