import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { WHITE_DART_LOGO_DATA_URL } from '@/src/templates/defaultData';
import { CompanySettings as CompanySettingsType } from '@/src/types';
import { fileToDataUrl, validateImageFile } from '@/src/utils/formatters';
import { Button } from '@/src/components/ui/Button';
import {
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
  ToggleSwitch,
} from '@/src/components/ui/FormControls';
import { ConfirmDialog } from '@/src/components/ui/Dialog';

export default function CompanySettings() {
  const {
    companySettings,
    updateCompanySettings,
    exportAllDataJson,
    importAllDataJson,
    resetToDemoData,
  } = useWorkspace();

  const [logoDataUrl, setLogoDataUrl] = useState(companySettings.logoDataUrl);
  const [signatureDataUrl, setSignatureDataUrl] = useState(companySettings.signatureDataUrl);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<CompanySettingsType>({
    defaultValues: companySettings,
  });

  const brandColorValue = watch('defaultBrandColor');
  const secondaryColorValue = watch('defaultSecondaryColor');
  const accentColorValue = watch('defaultAccentColor');
  const bgvRequired = watch('backgroundVerificationRequired');

  const hasUnsavedChanges =
    isDirty ||
    logoDataUrl !== companySettings.logoDataUrl ||
    signatureDataUrl !== companySettings.signatureDataUrl;

  useEffect(() => {
    reset(companySettings);
    setLogoDataUrl(companySettings.logoDataUrl);
    setSignatureDataUrl(companySettings.signatureDataUrl);
  }, [companySettings, reset]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'signature',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = target === 'signature'
      ? (['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)
          ? { valid: true }
          : { valid: false, error: 'Upload the signature as a PNG or JPG image.' })
      : validateImageFile(file, 1.5);
    if (!validation.valid) {
      toast.error(validation.error);
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      if (target === 'logo') {
        setLogoDataUrl(dataUrl);
      } else {
        setSignatureDataUrl(dataUrl);
      }
      toast.success(
        `${target === 'logo' ? 'Company logo' : 'Signature image'} ready. Click Save Settings to apply.`,
      );
    } catch {
      toast.error('Failed to process image file.');
    }
    e.target.value = '';
  };

  const onSubmit = (data: CompanySettingsType) => {
    const noticeDays = Math.max(0, Number(data.defaultNoticePeriodDays) || 30);
    updateCompanySettings({
      ...data,
      defaultNoticePeriodDays: noticeDays,
      defaultNoticePeriod: data.defaultNoticePeriod || `${noticeDays} Days`,
      defaultOfferValidityDays: Math.max(1, Number(data.defaultOfferValidityDays) || 5),
      logoDataUrl,
      signatureDataUrl,
    });
    toast.success('Company settings saved locally.');
  };

  const handleExportBackup = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `offerdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Workspace backup exported.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importAllDataJson(text);
      toast.success('Backup restored into browser storage.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to import backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl space-y-6">
      {hasUnsavedChanges && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span>You have unsaved changes to your company settings.</span>
          <Button size="sm" onClick={handleSubmit(onSubmit)}>
            <Save className="h-3.5 w-3.5" />
            Save Now
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Company Information */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Company Master Profile</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically inherited across all offer letter headers, footers, clauses, and email templates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="displayName" required>
                Company Display Name
              </Label>
              <Input
                id="displayName"
                {...register('displayName', { required: 'Display name is required' })}
              />
              <FieldError message={errors.displayName?.message} />
            </div>

            <div>
              <Label htmlFor="legalName" required>
                Registered Legal Name
              </Label>
              <Input
                id="legalName"
                {...register('legalName', { required: 'Legal company name is required' })}
              />
              <FieldError message={errors.legalName?.message} />
            </div>

            <div>
              <Label htmlFor="entityType">Entity Type</Label>
              <Input
                id="entityType"
                placeholder="e.g. Limited Liability Partnership (LLP)"
                {...register('entityType')}
              />
            </div>

            <div>
              <Label htmlFor="tagline">Company Tagline</Label>
              <Input
                id="tagline"
                placeholder="e.g. Your Trust, Our Responsibility"
                {...register('tagline')}
              />
            </div>
          </div>

          {/* Logo Upload & Preview */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <Label>Company Logo</Label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-1">
              <div className="h-20 w-52 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-2 overflow-hidden shrink-0">
                {logoDataUrl ? (
                  <img
                    src={logoDataUrl}
                    alt="Company logo preview"
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">No logo uploaded</span>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'logo')}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Logo
                  </Button>
                  {logoDataUrl !== WHITE_DART_LOGO_DATA_URL && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLogoDataUrl(WHITE_DART_LOGO_DATA_URL)}
                    >
                      Use White Dart Logo
                    </Button>
                  )}
                  {logoDataUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setLogoDataUrl('')}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Upload your official high-resolution logo (PNG, JPG, WEBP, or SVG up to 1.5 MB).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="address" required>
                Registered Office Address
              </Label>
              <Input
                id="address"
                {...register('address', { required: 'Registered address is required' })}
              />
              <FieldError message={errors.address?.message} />
            </div>

            <div>
              <Label htmlFor="city" required>
                City
              </Label>
              <Input id="city" {...register('city', { required: 'City is required' })} />
              <FieldError message={errors.city?.message} />
            </div>

            <div>
              <Label htmlFor="state" required>
                State
              </Label>
              <Input id="state" {...register('state', { required: 'State is required' })} />
              <FieldError message={errors.state?.message} />
            </div>

            <div>
              <Label htmlFor="postalCode" required>
                Postal Code
              </Label>
              <Input
                id="postalCode"
                {...register('postalCode', { required: 'Postal code is required' })}
              />
              <FieldError message={errors.postalCode?.message} />
            </div>

            <div>
              <Label htmlFor="country" required>
                Country
              </Label>
              <Input
                id="country"
                {...register('country', { required: 'Country is required' })}
              />
              <FieldError message={errors.country?.message} />
            </div>

            <div>
              <Label htmlFor="email" required>
                Company / HR Email
              </Label>
              <Input
                id="email"
                type="email"
                {...register('email', {
                  required: 'Company email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                })}
              />
              <FieldError message={errors.email?.message} />
            </div>

            <div>
              <Label htmlFor="phone" required>
                Contact Number
              </Label>
              <Input
                id="phone"
                {...register('phone', { required: 'Contact number is required' })}
              />
              <FieldError message={errors.phone?.message} />
            </div>

            <div>
              <Label htmlFor="website">Official Website</Label>
              <Input id="website" placeholder="https://whitedart.in/" {...register('website')} />
            </div>

            <div>
              <Label htmlFor="cin">LLPIN / CIN / Registration Number (Only if confirmed)</Label>
              <Input
                id="cin"
                placeholder="Leave blank if pending verification"
                {...register('cin')}
              />
            </div>

            <div>
              <Label htmlFor="gstin">GSTIN (Optional)</Label>
              <Input id="gstin" placeholder="Optional" {...register('gstin')} />
            </div>

            <div>
              <Label htmlFor="registrationStatusNote">Registration Verification Note</Label>
              <Input
                id="registrationStatusNote"
                placeholder="e.g. Pending verification against registration documents"
                {...register('registrationStatusNote')}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Authorized Signatory */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Authorized Signatory</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Appears in the signature block of generated offer letters and emails.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="signatoryName" required>
                Full Name
              </Label>
              <Input
                id="signatoryName"
                {...register('signatoryName', { required: 'Signatory name is required' })}
              />
              <FieldError message={errors.signatoryName?.message} />
            </div>

            <div>
              <Label htmlFor="signatoryDesignation" required>
                Designation
              </Label>
              <Input
                id="signatoryDesignation"
                {...register('signatoryDesignation', {
                  required: 'Signatory designation is required',
                })}
              />
              <FieldError message={errors.signatoryDesignation?.message} />
            </div>

            <div>
              <Label htmlFor="hrEmail" required>
                HR Contact Email
              </Label>
              <Input
                id="hrEmail"
                type="email"
                {...register('hrEmail', { required: 'HR contact email is required' })}
              />
              <FieldError message={errors.hrEmail?.message} />
            </div>

            <div>
              <Label htmlFor="hrPhone">HR Contact Number</Label>
              <Input id="hrPhone" {...register('hrPhone')} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <Label>Authorized Signature Image</Label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-1">
              <div className="h-16 w-52 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-2 overflow-hidden shrink-0">
                {signatureDataUrl ? (
                  <img
                    src={signatureDataUrl}
                    alt="Authorized signature preview"
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">No signature uploaded</span>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={signatureInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'signature')}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => signatureInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Signature
                  </Button>
                  {signatureDataUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSignatureDataUrl('')}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Upload an officially authorized handwritten signature (PNG or JPG, up to 1.5 MB). Save Settings to reuse it on future offers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Default Employment Policies & Document Branding */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Default Employment Policies &amp; Branding
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Confirmed company-wide defaults inherited into newly created offer letters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="defaultCurrency">Default Currency</Label>
              <Select id="defaultCurrency" {...register('defaultCurrency')}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="defaultWorkMode">Default Work Arrangement</Label>
              <Select id="defaultWorkMode" {...register('defaultWorkMode')}>
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="defaultWorkLocation">Default Work Location</Label>
              <Input id="defaultWorkLocation" {...register('defaultWorkLocation')} />
            </div>

            <div>
              <Label htmlFor="defaultWorkingDays">Working Days</Label>
              <Input id="defaultWorkingDays" {...register('defaultWorkingDays')} />
            </div>

            <div>
              <Label htmlFor="defaultWorkingHours">Working Hours</Label>
              <Input id="defaultWorkingHours" {...register('defaultWorkingHours')} />
            </div>

            <div>
              <Label htmlFor="defaultProbationPeriod">Probation Period</Label>
              <Input
                id="defaultProbationPeriod"
                placeholder="Not Applicable"
                {...register('defaultProbationPeriod')}
              />
            </div>

            <div>
              <Label htmlFor="defaultNoticePeriodDays">Notice Period (Days)</Label>
              <Input
                id="defaultNoticePeriodDays"
                type="number"
                min={0}
                max={180}
                {...register('defaultNoticePeriodDays', { valueAsNumber: true })}
              />
            </div>

            <div>
              <Label htmlFor="defaultOfferValidityDays">Offer Validity (Days)</Label>
              <Input
                id="defaultOfferValidityDays"
                type="number"
                min={1}
                max={90}
                {...register('defaultOfferValidityDays', { valueAsNumber: true })}
              />
            </div>

            <div className="flex items-end">
              <ToggleSwitch
                label="Background Verification Required"
                checked={Boolean(bgvRequired)}
                onChange={(val) =>
                  setValue('backgroundVerificationRequired', val, { shouldDirty: true })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <Label htmlFor="defaultBrandColor">Primary Brand Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick primary color"
                  value={brandColorValue || '#4938A3'}
                  onChange={(e) =>
                    setValue('defaultBrandColor', e.target.value, { shouldDirty: true })
                  }
                  className="h-9 w-12 rounded-lg border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
                />
                <Input
                  id="defaultBrandColor"
                  {...register('defaultBrandColor')}
                  className="font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="defaultSecondaryColor">Corporate Blue Accent</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick secondary color"
                  value={secondaryColorValue || '#5685C4'}
                  onChange={(e) =>
                    setValue('defaultSecondaryColor', e.target.value, { shouldDirty: true })
                  }
                  className="h-9 w-12 rounded-lg border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
                />
                <Input
                  id="defaultSecondaryColor"
                  {...register('defaultSecondaryColor')}
                  className="font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="defaultAccentColor">Gold Highlight Accent</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pick accent color"
                  value={accentColorValue || '#F3B719'}
                  onChange={(e) =>
                    setValue('defaultAccentColor', e.target.value, { shouldDirty: true })
                  }
                  className="h-9 w-12 rounded-lg border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
                />
                <Input
                  id="defaultAccentColor"
                  {...register('defaultAccentColor')}
                  className="font-mono-tabular"
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="defaultFooter">Default Document Footer</Label>
            <Textarea id="defaultFooter" rows={2} {...register('defaultFooter')} />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset(companySettings);
                setLogoDataUrl(companySettings.logoDataUrl);
                setSignatureDataUrl(companySettings.signatureDataUrl);
              }}
              disabled={!hasUnsavedChanges}
            >
              Discard Changes
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              Save Company Settings
            </Button>
          </div>
        </section>
      </form>

      {/* Local Backup & Demo Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Local Backup &amp; Workspace Data
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Export your candidates, templates, settings, and offer letters as JSON, or restore a backup.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportBackup}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleExportBackup}>
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => backupInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => setConfirmResetOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Defaults
            </Button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetToDemoData();
          toast.success('Workspace reset to default White Dart Solutions configuration.');
        }}
        title="Reset Workspace to Default Configuration?"
        description="This will replace all locally saved candidates, custom templates, company settings, and offer letters in this browser with the default White Dart Solutions configuration."
        confirmLabel="Reset Data"
        destructive
      />
    </div>
  );
}
