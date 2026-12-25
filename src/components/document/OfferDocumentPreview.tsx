import React, { useMemo } from 'react';
import { Building2 } from 'lucide-react';
import {
  CompanySettings,
  OfferCandidateSnapshot,
  OfferDocumentSettings,
  OfferEmploymentDetails,
  OfferStatus,
  SalaryBreakdown,
} from '@/src/types';
import {
  formatCurrency,
  formatDisplayDate,
  formatFullAddress,
  numberToCurrencyWords,
} from '@/src/utils/formatters';
import { paginateOfferHtml } from '@/src/utils/paginator';

interface OfferDocumentPreviewProps {
  company: CompanySettings;
  candidate: OfferCandidateSnapshot;
  employment: OfferEmploymentDetails;
  salaryBreakdown: SalaryBreakdown;
  documentSettings: OfferDocumentSettings;
  renderedBodyHtml: string;
  offerStatus?: OfferStatus;
  showDraftWatermark?: boolean;
  includesInlineSignatoryAndAcceptance?: boolean;
  unresolvedPlaceholders?: string[];
  documentRef?: React.RefObject<HTMLDivElement | null>;
}

export function OfferDocumentPreview({
  company,
  candidate,
  employment,
  salaryBreakdown,
  documentSettings,
  renderedBodyHtml,
  offerStatus = 'Draft',
  showDraftWatermark: showDraftWatermarkOverride,
  includesInlineSignatoryAndAcceptance = true,
  unresolvedPlaceholders = [],
  documentRef,
}: OfferDocumentPreviewProps) {
  const primaryColor = company.defaultBrandColor || '#4938A3';
  const secondaryColor = company.defaultSecondaryColor || '#5685C4';
  const accentColor = company.defaultAccentColor || '#F3B719';
  const currency = company.defaultCurrency || 'INR';

  const companyAddress = formatFullAddress([
    company.address,
    company.city,
    company.state,
    company.postalCode,
    company.country,
  ]);
  const candidateName =
    candidate.fullName.trim() ||
    [candidate.firstName, candidate.lastName].filter(Boolean).join(' ').trim() ||
    'Candidate Name';

  const rawWebsiteClean = (company.website || 'https://whitedart.in/')
    .replace(/^https?:\/\//i, '')
    .replace(/\/$/, '');
  const websiteDisplay =
    rawWebsiteClean.toLowerCase() === 'whitedart.in'
      ? 'www.whitedart.in'
      : rawWebsiteClean;
  const contactEmail = company.hrEmail || company.email || 'hr@whitedart.online';
  const contactPhone = company.hrPhone || company.phone || '+91 8892330514';

  const showDraftWatermark = showDraftWatermarkOverride ??
    (offerStatus === 'Draft' || offerStatus === 'Pending Approval');

  // Build complete flow HTML (appending signatory/acceptance if a custom non-inline template is used)
  const fullBodyHtml = useMemo(() => {
    if (includesInlineSignatoryAndAcceptance) {
      return renderedBodyHtml;
    }

    const sigImg =
      documentSettings.includeSignature && company.signatureDataUrl
        ? `<img src="${company.signatureDataUrl}" alt="Authorized signature" class="authorized-signature" style="max-height:52px;max-width:190px;width:auto;height:auto;object-fit:contain;display:block;margin:4px 0;" />`
        : `<div class="authorized-signature-line" style="height:36px;display:flex;align-items:flex-end;font-size:11px;color:#64748b;">______________________________</div>`;

    const signatoryHtml = `
      <div class="offer-signature-block pdf-avoid-break">
        <p>Warm regards,</p>
        <p><strong>For ${company.displayName || company.legalName}</strong></p>
        ${sigImg}
        <p><strong>${company.signatoryName || 'Authorized Signatory'}</strong><br/>
        ${company.signatoryDesignation || 'Authorized Signatory'}<br/>
        Authorized Signatory<br/>
        Date: ${formatDisplayDate(documentSettings.issueDate)}</p>
      </div>
    `;

    return `${renderedBodyHtml}\n${signatoryHtml}`;
  }, [
    includesInlineSignatoryAndAcceptance,
    renderedBodyHtml,
    documentSettings,
    company,
  ]);

  // Paginate naturally across A4 pages
  const contentPages = useMemo(() => paginateOfferHtml(fullBodyHtml), [fullBodyHtml]);

  const totalPages =
    contentPages.length + (documentSettings.includeSalaryAnnexure ? 1 : 0);

  const renderPageHeader = (pageIdx: number) => {
    if (pageIdx === 0) {
      // First Page Minimal Corporate Letterhead
      return (
        <div className="offer-a4-header" style={{ marginBottom: '12px', flexShrink: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '20px',
              paddingBottom: '10px',
            }}
          >
            {/* Upper Left: Official Company Logo */}
            <div style={{ maxWidth: '42%', flexShrink: 0 }}>
              {documentSettings.includeLogo && company.logoDataUrl ? (
                <img
                  src={company.logoDataUrl}
                  alt={`${company.displayName} logo`}
                  referrerPolicy="no-referrer"
                  style={{
                    maxHeight: '62px',
                    maxWidth: '205px',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '6px',
                      backgroundColor: primaryColor,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#182032' }}>
                      {company.displayName || company.legalName}
                    </div>
                    {company.tagline && (
                      <div style={{ fontSize: '9.5px', color: secondaryColor, fontWeight: 600 }}>
                        {company.tagline}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Upper Right: Company Name & Contact Information */}
            <div
              style={{
                textAlign: 'right',
                fontSize: '9pt',
                color: '#555555',
                lineHeight: 1.38,
                maxWidth: '58%',
              }}
            >
              <div style={{ fontSize: '11.5pt', fontWeight: 700, color: '#182032', marginBottom: '2px' }}>
                {company.displayName || company.legalName}
              </div>
              {companyAddress && <div>{companyAddress}</div>}
              <div>
                {contactEmail} | {contactPhone} | {websiteDisplay}
              </div>
              {company.cin && (
                <div style={{ fontSize: '8.5pt', color: '#555555' }}>
                  LLPIN: {company.cin}
                  {company.gstin ? ` · GSTIN: ${company.gstin}` : ''}
                </div>
              )}
            </div>
          </div>

          {/* Subtle Horizontal Brand-Colored Divider */}
          <div style={{ display: 'flex', height: '2px', width: '100%' }}>
            <div style={{ flex: 74, backgroundColor: primaryColor }} />
            <div style={{ flex: 18, backgroundColor: secondaryColor }} />
            <div style={{ flex: 8, backgroundColor: accentColor }} />
          </div>
        </div>
      );
    }

    // Compact Subsequent Page Header
    return (
      <div className="offer-a4-header" style={{ marginBottom: '10px', flexShrink: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            paddingBottom: '6px',
            borderBottom: `1px solid ${primaryColor}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {documentSettings.includeLogo && company.logoDataUrl ? (
              <img
                src={company.logoDataUrl}
                alt={company.displayName}
                referrerPolicy="no-referrer"
                style={{
                  maxHeight: '26px',
                  maxWidth: '120px',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            ) : (
              <span style={{ fontSize: '10pt', fontWeight: 700, color: '#182032' }}>
                {company.displayName || company.legalName}
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: '9pt',
              color: '#555555',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Offer Reference: <strong style={{ color: '#182032' }}>{documentSettings.referenceNumber}</strong>
          </div>
        </div>
      </div>
    );
  };

  const renderPageFooter = (pageNum: number) => (
    <div className="offer-a4-footer">
      <div style={{ maxWidth: '68%' }}>
        <div style={{ fontWeight: 700, color: '#182032' }}>
          {company.displayName || company.legalName}
          {company.cin ? ` · LLPIN: ${company.cin}` : ''}
        </div>
        <div>
          {companyAddress ||
            '1319, Marenahalli Road, Metro Pillar No. 66, Near Hotel Pai Comforts, Bengaluru – 560041, Karnataka, India.'}
        </div>
        <div>
          {contactEmail} | {contactPhone} | {websiteDisplay}
        </div>
      </div>
      <div
        style={{
          textAlign: 'right',
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
          color: '#555555',
        }}
      >
        Private &amp; Confidential |{' '}
        <strong style={{ color: '#182032', fontWeight: 600 }}>
          Page {pageNum}{'\u00a0'}of{'\u00a0'}{totalPages}
        </strong>
      </div>
    </div>
  );

  return (
    <div>
      <div ref={documentRef} className="offer-pages-stack">
        {contentPages.map((pageHtml, idx) => {
          const isLastPage =
            idx === contentPages.length - 1 && !documentSettings.includeSalaryAnnexure;
          return (
            <div
              key={`offer-page-${idx + 1}`}
              data-page-number={idx + 1}
              data-total-pages={totalPages}
              className={`offer-a4-page ${isLastPage ? '' : 'offer-a4-page-break'}`}
            >
              {showDraftWatermark && (
                <div className="offer-a4-watermark" aria-hidden="true">
                  DRAFT
                </div>
              )}

              {renderPageHeader(idx)}

              <div
                className="offer-a4-page-content"
                style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0 }}
                dangerouslySetInnerHTML={{ __html: pageHtml }}
              />

              {renderPageFooter(idx + 1)}
            </div>
          );
        })}

        {/* Optional Salary Annexure Page (Only when enabled for non-Telecaller CTC breakdown templates) */}
        {documentSettings.includeSalaryAnnexure &&
          salaryBreakdown.compensationModel !== 'fixed_plus_variable' && (
          <div
            data-page-number={totalPages}
            data-total-pages={totalPages}
            className="offer-a4-page"
          >
            {showDraftWatermark && (
              <div className="offer-a4-watermark" aria-hidden="true">
                DRAFT
              </div>
            )}

            {renderPageHeader(contentPages.length)}

            <div className="offer-a4-page-content" style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  borderBottom: `2px solid ${primaryColor}`,
                  paddingBottom: '6px',
                  marginBottom: '12px',
                }}
              >
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#182032' }}>
                  Annexure A — Compensation Breakdown
                </div>
                <div style={{ fontSize: '11px', color: '#555555' }}>
                  Ref: {documentSettings.referenceNumber} · Issue Date:{' '}
                  {formatDisplayDate(documentSettings.issueDate)}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '8px',
                  fontSize: '12px',
                  marginBottom: '14px',
                  padding: '10px 12px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                }}
              >
                <div>
                  <strong>Candidate:</strong> {candidateName}
                </div>
                <div>
                  <strong>Designation:</strong> {employment.designation || '—'}
                </div>
                <div>
                  <strong>Department:</strong> {employment.department || '—'}
                </div>
                <div>
                  <strong>Employment Type:</strong> {employment.employmentType}
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th style={{ width: '50%' }}>Compensation Component</th>
                    <th style={{ width: '25%', textAlign: 'right' }}>Monthly ({currency})</th>
                    <th style={{ width: '25%', textAlign: 'right' }}>Annual ({currency})</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Basic Salary</td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.monthlyBasic, currency)}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.annualBasic, currency)}
                    </td>
                  </tr>
                  <tr>
                    <td>House Rent Allowance (HRA)</td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.monthlyHRA, currency)}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.annualHRA, currency)}
                    </td>
                  </tr>
                  {salaryBreakdown.additionalAllowances.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(item.monthlyAmount, currency)}
                      </td>
                      <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(item.annualAmount, currency)}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>Special Allowance</td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.monthlySpecialAllowance, currency)}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(salaryBreakdown.annualSpecialAllowance, currency)}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: '#eef2ff', fontWeight: 700 }}>
                    <td style={{ color: '#182032' }}>Total Cost to Company (CTC)</td>
                    <td
                      style={{
                        textAlign: 'right',
                        color: '#182032',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(salaryBreakdown.totalMonthly, currency)}
                    </td>
                    <td
                      style={{
                        textAlign: 'right',
                        color: '#182032',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(salaryBreakdown.totalAnnual, currency)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p style={{ fontSize: '12px', color: '#222222', marginTop: '8px' }}>
                <strong>Annual CTC in Words:</strong>{' '}
                {numberToCurrencyWords(salaryBreakdown.totalAnnual, currency)}
              </p>
            </div>

            {renderPageFooter(totalPages)}
          </div>
        )}
      </div>
    </div>
  );
}
