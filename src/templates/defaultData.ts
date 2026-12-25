import {
  Candidate,
  CompanySettings,
  EmailTemplate,
  IncentivePolicy,
  LetterTemplate,
  OfferLetter,
} from '@/src/types';
import { calculateSalaryBreakdown } from '@/src/services/salary.service';
import { buildTemplateContext, renderHandlebarsTemplate } from '@/src/services/template.service';

export const WHITE_DART_LOGO_DATA_URL =
  '/assets/aistudio/White_Dart_Colorful_Emblem_Logo_31837f70.png';

export function createDefaultCompanySettings(): CompanySettings {
  return {
    organizationId: 'wds-org-001',
    legalName: 'White Dart Solutions',
    displayName: 'White Dart Solutions',
    entityType: 'Limited Liability Partnership (LLP)',
    registrationStatusNote: 'Pending verification against registration documents',
    tagline: 'Your Trust, Our Responsibility',
    logoDataUrl: WHITE_DART_LOGO_DATA_URL,
    address: '1319, Marenahalli Road, Metro Pillar No. 66, Near Hotel Pai Comforts, Marenahalli',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560041',
    country: 'India',
    email: 'hr@whitedart.online',
    phone: '+91 8892330514',
    website: 'https://whitedart.in/',
    cin: '',
    gstin: '',
    signatoryName: 'Anjali A',
    signatoryDesignation: 'HR',
    signatureDataUrl: '/assets/anjali-hr-signature.png',
    hrEmail: 'hr@whitedart.online',
    hrPhone: '+91 8892330514',
    defaultCurrency: 'INR',
    defaultWorkLocation: 'Bengaluru, Karnataka',
    defaultWorkMode: 'On-site',
    defaultWorkingDays: 'Monday to Saturday',
    defaultWorkingHours: '9:30 AM – 6:30 PM IST',
    defaultProbationPeriod: 'Not Applicable',
    defaultNoticePeriod: '30 Days',
    defaultNoticePeriodDays: 30,
    defaultOfferValidityDays: 5,
    backgroundVerificationRequired: true,
    defaultBrandColor: '#4938A3',
    defaultSecondaryColor: '#5685C4',
    defaultAccentColor: '#F3B719',
    defaultFooter:
      'White Dart Solutions · 1319, Marenahalli Road, Metro Pillar No. 66, Near Hotel Pai Comforts, Bengaluru – 560041, Karnataka, India',
    updatedAt: '2026-12-16T09:00:00.000Z',
  };
}

export function createDefaultCandidates(): Candidate[] {
  return [
    {
      id: 'cand-wds-1',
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
      designation: 'Telecalling Executive',
      department: 'Telecalling Services',
      employmentType: 'Full-Time',
      joiningDate: '2027-01-04',
      annualCTC: 180000,
      fixedMonthlySalary: 15000,
      targetAnnualEarnings: 500000,
      createdAt: '2026-12-14T10:00:00.000Z',
      updatedAt: '2026-12-14T10:00:00.000Z',
    },
    {
      id: 'cand-wds-2',
      firstName: 'Ananya',
      lastName: 'Sharma',
      fullName: 'Ananya Sharma',
      email: 'ananya.sharma@example.com',
      phone: '+91 99001 44512',
      address: '18 Jayanagar 4th Block',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560011',
      country: 'India',
      designation: 'UI/UX Designer',
      department: 'Product Design',
      employmentType: 'Full-Time',
      joiningDate: '2027-01-11',
      annualCTC: 600000,
      createdAt: '2026-12-15T11:30:00.000Z',
      updatedAt: '2026-12-15T11:30:00.000Z',
    },
  ];
}

export function createDefaultIncentivePolicies(): IncentivePolicy[] {
  const now = '2026-12-16T09:00:00.000Z';
  return [
    {
      id: 'wds-inc-tc-001',
      name: 'Telecalling Executive Performance Incentive Policy',
      version: '1.0.0',
      effectiveDate: '',
      measurementPeriod: 'Monthly',
      targetMetrics: [
        'Outbound calls',
        'Connected calls',
        'Qualified leads',
        'Customer follow-ups',
        'Successful conversions',
        'CRM record accuracy',
        'Call quality',
        'Regulatory compliance',
      ],
      primaryTargetMetric: 'Successful conversions',
      targetValue: '',
      minimumEligibilityCriteria:
        'Verified active employment during the assessment period and compliance with CRM documentation and calling quality standards.',
      calculationMethod: 'per_verified_conversion',
      incentiveRateOrAmount: '',
      conversionVerificationRequirements:
        'Conversions must be verified against authorized CRM and billing records prior to incentive computation.',
      cancelledTransactionTreatment:
        'Cancelled, invalid, duplicate, or reversed transactions do not qualify for incentive credit.',
      paymentSchedule: '',
      maximumIncentiveLimit: '',
      status: 'Draft',
      targetEarningsAchievableConfirmed: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export const WHITE_DART_TELECALLER_TEMPLATE_HTML = `
<div class="wds-doc-intro">
  <div class="wds-doc-title-block">
    <h1 class="wds-doc-title">OFFER OF EMPLOYMENT</h1>
    <div class="wds-ref-meta">
      <div><strong>Reference Number:</strong> {{document.referenceNumber}}</div>
      <div><strong>Date of Issue:</strong> {{document.issueDate}}</div>
    </div>
  </div>

  <div class="wds-recipient-block">
    <p>To,<br/>
    <strong>{{candidate.fullName}}</strong>{{#if candidate.address}}<br/>{{candidate.address}}{{/if}}<br/>
    Email: {{candidate.email}}{{#if candidate.phone}}<br/>Contact: {{candidate.phone}}{{/if}}</p>
  </div>

  <p>{{#if candidate.firstName}}Dear {{candidate.firstName}},{{else}}Dear Candidate,{{/if}}</p>
  <p>Congratulations on your selection! We are pleased to offer you the position of <strong>{{employment.designation}}</strong> at <strong>{{company.name}}</strong>. Your selection reflects our confidence in your communication skills, customer orientation and ability to contribute to our customer engagement and business development operations.</p>
</div>

<h2>1. Employment Particulars</h2>
<table class="wds-particulars-table">
  <thead>
    <tr>
      <th style="width: 38%;">Particulars</th>
      <th style="width: 62%;">Details</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Candidate Name</td>
      <td><strong>{{candidate.fullName}}</strong></td>
    </tr>
    <tr>
      <td>Designation</td>
      <td>{{employment.designation}}</td>
    </tr>
    {{#if employment.department}}
    <tr>
      <td>Department</td>
      <td>{{employment.department}}</td>
    </tr>
    {{/if}}
    <tr>
      <td>Employment Type</td>
      <td>{{employment.type}}</td>
    </tr>
    <tr>
      <td>Date of Joining</td>
      <td>{{employment.joiningDate}}</td>
    </tr>
    <tr>
      <td>Work Location</td>
      <td>{{employment.workLocation}}</td>
    </tr>
    <tr>
      <td>Work Arrangement</td>
      <td>{{employment.workMode}}</td>
    </tr>
    <tr>
      <td>Working Days</td>
      <td>{{employment.workingDays}}</td>
    </tr>
    <tr>
      <td>Office Hours</td>
      <td>{{employment.workingHours}}</td>
    </tr>
    <tr>
      <td>Probation Period</td>
      <td>{{employment.probationPeriod}}</td>
    </tr>
    <tr>
      <td>Notice Period</td>
      <td>{{employment.noticePeriod}}</td>
    </tr>
    {{#if employment.reportingManager}}
    <tr>
      <td>Reporting Manager</td>
      <td>{{employment.reportingManager}}</td>
    </tr>
    {{/if}}
  </tbody>
</table>

<h2>2. Commencement of Employment</h2>
<p>Your employment with White Dart Solutions shall commence on <strong>{{employment.joiningDate}}</strong>, subject to satisfactory completion of applicable joining formalities{{#if policy.backgroundVerificationRequired}} and employment verification requirements{{/if}}.</p>
<p>Your appointment shall be on a {{employment.type}} basis{{#unless policy.probationEnabled}}, with no applicable probation period{{else}}, with a probation period of {{employment.probationPeriod}}{{/unless}}.</p>

<h2>3. Remuneration and Performance-Linked Compensation</h2>
<p>You shall receive a fixed gross monthly salary of <strong>₹15,000</strong>, subject to applicable statutory deductions.</p>
<h3>Monthly Collection-Based Compensation</h3>
<p>Based on verified monthly collections, your total gross monthly salary shall be determined as follows:</p>
<ul>
  <li>Verified monthly collections of at least <strong>₹3,00,000</strong>: gross monthly salary of <strong>₹30,000</strong>.</li>
  <li>Verified monthly collections of at least <strong>₹4,00,000</strong>: gross monthly salary of <strong>₹40,000</strong>.</li>
  <li>Verified monthly collections of at least <strong>₹5,00,000</strong>: gross monthly salary of <strong>₹50,000</strong>.</li>
</ul>
<p>The applicable tier shall be determined independently for each month based on collections recorded and verified by the Company. The highest achieved tier applies for that month. Each stated total includes the fixed monthly salary of ₹15,000; performance-linked pay is not an additional amount on top of the stated total.</p>
<p>Failure to achieve the minimum monthly collection target shall not reduce the fixed gross monthly salary payable for work performed. Performance remains subject to periodic review. Any future changes to the agreed collection target or compensation shall be communicated and agreed upon in writing. All payments are subject to applicable statutory deductions.</p>
{{#if compensation.showTargetEarnings}}
<p>Subject to achieving the performance benchmarks communicated under the approved incentive policy (<strong>{{incentivePolicy.name}}</strong>, Version {{incentivePolicy.version}}), your target annual earning opportunity shall be <strong>₹{{compensation.targetAnnualEarnings}}</strong> ({{compensation.targetAnnualEarningsInWords}}), comprising fixed annual salary of ₹{{compensation.fixedAnnualSalary}} and potential variable performance incentives of up to ₹{{compensation.targetAnnualIncentive}} per annum.</p>
<p>Variable incentive compensation does not constitute guaranteed salary or assured annual remuneration.</p>
{{/if}}

<h3>Performance Targets and Incentive Eligibility</h3>
<p>As this position involves target-oriented business activities, your performance shall be evaluated periodically against predefined and measurable performance indicators.</p>
<p>Specific performance targets, incentive calculation methods, eligibility requirements and payment schedules shall be communicated to you in writing through the applicable incentive policy.</p>
<p>Performance-linked incentives shall be calculated based on verified achievements during the relevant assessment period. Employees who consistently achieve or exceed their performance objectives may be eligible for additional incentive earnings and career advancement opportunities, subject to the applicable approved policy.</p>
<p>Where performance falls below communicated expectations, the Company may provide feedback, coaching, additional training or an appropriate performance improvement plan. Continued unsatisfactory performance may result in appropriate employment action in accordance with applicable law and agreed employment terms.</p>
<p>Failure to achieve a collection threshold in a particular month will not reduce the fixed gross monthly salary of ₹15,000 for work performed in that month. Collection-based salary levels are conditional monthly revisions and are not guaranteed in months when the corresponding target is not achieved.</p>

<h2>4. Roles and Responsibilities</h2>
<p>As a {{employment.designation}} at White Dart Solutions, you shall be responsible for customer communication, lead generation, business development support and assigned telecalling activities.</p>
<p>Your primary responsibilities shall include:</p>
<ul>
  <li>Making outbound calls to prospective and existing customers through authorized communication systems.</li>
  <li>Handling inbound customer inquiries wherever applicable.</li>
  <li>Explaining the Company's products and services accurately and professionally.</li>
  <li>Identifying and qualifying potential customers.</li>
  <li>Generating leads and scheduling appointments.</li>
  <li>Facilitating eligible business conversions.</li>
  <li>Conducting timely customer follow-ups.</li>
  <li>Maintaining accurate customer interaction records in the designated CRM or reporting system.</li>
  <li>Working towards communicated individual and team performance targets.</li>
  <li>Maintaining professional communication and customer service standards.</li>
  <li>Participating in training and performance review activities.</li>
  <li>Protecting confidential customer and business information.</li>
  <li>Complying with approved calling procedures and applicable regulatory requirements.</li>
</ul>
{{#if employment.roleResponsibilities}}
<p><strong>Additional Role-Specific Responsibilities:</strong> {{employment.roleResponsibilities}}</p>
{{/if}}
<p>Additional responsibilities relevant to the assigned business process may be communicated by the reporting authority from time to time.</p>

<h2>5. Working Hours, Attendance, Leave and Verification</h2>
<h3>Working Hours and Attendance</h3>
<p>The standard office schedule shall be {{employment.workingDays}}, from {{employment.workingHours}}, with a lunch break from 1:00 PM to 2:00 PM. Employees are expected to maintain regular attendance, punctuality and professional discipline. Actual working hours, rest intervals, weekly rest and overtime arrangements shall comply with applicable employment laws and approved Company policies. Any anticipated absence or delay should be communicated to the reporting authority or Human Resources as reasonably practicable.</p>

<h3>Leave and Holidays</h3>
<p>Employees shall be entitled to applicable leave, holidays and other time-off benefits in accordance with statutory requirements and approved Company policies. Planned leave shall be requested through the prescribed approval process.</p>

{{#if policy.backgroundVerificationRequired}}
<h3>Background Verification</h3>
<p>This offer is subject to satisfactory verification of relevant information provided during recruitment, including identity, educational qualifications, employment history and references, where applicable. Material misrepresentation may result in appropriate action in accordance with applicable law.</p>
{{/if}}

<h3>Joining Formalities</h3>
<p>Employees may be required to provide relevant identity documents, educational certificates, employment documents, tax information and bank account details necessary for employment administration.</p>

<h1 class="wds-section-banner">TERMS AND CONDITIONS OF EMPLOYMENT</h1>

<h2>6. Professional Conduct, Confidentiality and Customer Protection</h2>
<h3>Professional Conduct and Business Ethics</h3>
<p>Employees shall maintain integrity, honesty, accountability and professional behavior in all interactions with customers, colleagues, clients and business partners. Employees shall not provide misleading information, make unauthorized commitments, misrepresent products or services, or engage in inappropriate sales practices. Harassment, discrimination, fraud, misuse of organizational resources and other forms of serious misconduct are prohibited.</p>

<h3>Confidentiality and Customer Data Protection</h3>
<p>Customer contact information, lead databases, CRM records, call records, business information and other confidential information accessed during employment shall be used solely for authorized professional purposes. Employees shall not disclose, copy, transfer or misuse such information for unauthorized personal or commercial purposes. Confidentiality obligations shall continue after employment for as long as the relevant information remains confidential, subject to applicable legal exceptions.</p>

<h3>Customer Communication and Regulatory Compliance</h3>
<p>Employees shall follow approved communication procedures and comply with applicable commercial communication regulations, customer consent requirements and data protection obligations. Customer opt-out requests and applicable contact restrictions shall be respected. Employees shall not engage in unauthorized or prohibited commercial communications.</p>

<h3>Call Monitoring and Quality Assurance</h3>
<p>Business-related customer interactions may be monitored or recorded for legitimate training, quality assurance, compliance and service improvement purposes, subject to applicable law and appropriate notices.</p>

<h3>Company Assets and Resources</h3>
<p>Company-provided devices, communication systems, CRM access, credentials, documents and other resources shall be used only for authorized professional purposes. Employees shall take reasonable precautions to protect assigned assets and promptly report suspected misuse or security incidents. All assigned assets shall be returned upon separation in accordance with applicable exit procedures.</p>

<h3>Conflict of Interest</h3>
<p>Employees shall disclose material conflicts of interest and avoid activities that interfere with their employment responsibilities or involve unauthorized use of Company resources.</p>

<h1 class="wds-section-banner">RESIGNATION, TERMINATION AND GENERAL PROVISIONS</h1>

<h2>7. Separation and General Employment Provisions</h2>
<h3>Notice Period</h3>
<p>The standard notice period applicable to this employment shall be {{policy.noticePeriodDays}} days. Employees intending to resign shall submit written notice to Human Resources or the designated reporting authority. Any reduction, waiver or payment in lieu of notice shall be handled in accordance with applicable law and agreed written terms. Termination initiated by the Company shall comply with applicable statutory requirements and contractual obligations.</p>

<h3>Termination of Employment</h3>
<p>Employment may be terminated in accordance with applicable law and agreed employment terms. Material misconduct, fraud, serious policy violations, unauthorized disclosure of confidential information or substantial breach of employment obligations may result in appropriate disciplinary or termination proceedings, subject to applicable legal requirements and procedural safeguards.</p>

<h3>Handover and Exit Formalities</h3>
<p>Upon separation, employees shall cooperate in completing a reasonable handover of assigned responsibilities, customer records, ongoing follow-ups, Company assets and authorized system access. Employment-related dues and applicable separation documents shall be processed in accordance with statutory requirements and approved Company procedures.</p>

<h3>Organizational Policies</h3>
<p>Employees shall comply with applicable organizational policies and professional standards communicated during employment. Policy updates shall remain subject to applicable law and shall not override agreed contractual terms or statutory rights without lawful authority or appropriate agreement.</p>

<h3>Governing Law and General Provisions</h3>
<p>The employment relationship shall be governed by the applicable laws of India, including employment laws applicable to the place of employment. Employment-related concerns may be raised through appropriate internal or statutory grievance mechanisms. If any provision of this offer letter is determined to be invalid or unenforceable, the remaining provisions shall continue to apply to the extent permitted by law. Material amendments to agreed employment terms shall be appropriately documented and communicated.</p>

<h2>8. Offer Validity</h2>
<p>This offer shall remain valid until <strong>{{document.expiryDate}}</strong>. You are requested to communicate your acceptance on or before the specified date through the method communicated by our Human Resources team. Any extension or revision of this offer shall be communicated through authorized written correspondence.</p>
<p>For any clarification regarding this offer, please contact our Human Resources team at {{company.email}} or {{company.phone}}.</p>
<p>We congratulate you on your selection and look forward to your contribution to {{company.name}}. We wish you a successful and rewarding professional journey with our organization.</p>

<div class="offer-signature-block pdf-avoid-break">
  <p>Warm regards,</p>
  <p><strong>For {{company.name}}</strong></p>
  {{#if signatory.signatureUrl}}
  <img src="{{signatory.signatureUrl}}" alt="Authorized Signatory" class="authorized-signature" style="max-height: 52px; max-width: 190px; width: auto; height: auto; object-fit: contain; display: block; margin: 4px 0;" />
  {{else}}
  <div class="authorized-signature-line" style="height: 36px; display: flex; align-items: flex-end; font-size: 11px; color: #64748b;">______________________________</div>
  {{/if}}
  <p><strong>{{signatory.fullName}}</strong><br/>
  {{signatory.designation}}<br/>
  Authorized Signatory<br/>
  Date: {{document.issueDate}}</p>
</div>
`.trim();

export const WHITE_DART_MASTER_TEMPLATE_HTML = WHITE_DART_TELECALLER_TEMPLATE_HTML;

export const WHITE_DART_GENERAL_TEMPLATE_HTML = `
<div class="wds-doc-intro">
  <div class="wds-doc-title-block">
    <h1 class="wds-doc-title">OFFER OF EMPLOYMENT</h1>
    <div class="wds-ref-meta">
      <div><strong>Reference Number:</strong> {{document.referenceNumber}}</div>
      <div><strong>Date of Issue:</strong> {{document.issueDate}}</div>
    </div>
  </div>

  <div class="wds-recipient-block">
    <p>To,<br/>
    <strong>{{candidate.fullName}}</strong>{{#if candidate.address}}<br/>{{candidate.address}}{{/if}}<br/>
    Email: {{candidate.email}}{{#if candidate.phone}}<br/>Contact: {{candidate.phone}}{{/if}}</p>
  </div>

  <p>{{#if candidate.firstName}}Dear {{candidate.firstName}},{{else}}Dear Candidate,{{/if}}</p>
  <p>Congratulations on your selection!</p>
  <p>We are pleased to offer you the position of <strong>{{employment.designation}}</strong> at <strong>{{company.name}}</strong>.</p>
  <p>Your selection reflects our confidence in your communication skills, professional abilities and potential to contribute to our organization's customer engagement and business development operations.</p>
  <p>We look forward to welcoming you to our team. Your employment shall be governed by the particulars, terms and conditions outlined in this offer letter.</p>
</div>

<h2>1. Employment Particulars</h2>
<table class="wds-particulars-table">
  <thead>
    <tr>
      <th style="width: 38%;">Particulars</th>
      <th style="width: 62%;">Details</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Candidate Name</td>
      <td><strong>{{candidate.fullName}}</strong></td>
    </tr>
    <tr>
      <td>Designation</td>
      <td>{{employment.designation}}</td>
    </tr>
    {{#if employment.department}}
    <tr>
      <td>Department</td>
      <td>{{employment.department}}</td>
    </tr>
    {{/if}}
    <tr>
      <td>Employment Type</td>
      <td>{{employment.type}}</td>
    </tr>
    <tr>
      <td>Date of Joining</td>
      <td>{{employment.joiningDate}}</td>
    </tr>
    <tr>
      <td>Work Location</td>
      <td>{{employment.workLocation}}</td>
    </tr>
    <tr>
      <td>Work Arrangement</td>
      <td>{{employment.workMode}}</td>
    </tr>
    <tr>
      <td>Working Days</td>
      <td>{{employment.workingDays}}</td>
    </tr>
    <tr>
      <td>Office Hours</td>
      <td>{{employment.workingHours}}</td>
    </tr>
    <tr>
      <td>Probation Period</td>
      <td>{{employment.probationPeriod}}</td>
    </tr>
    <tr>
      <td>Notice Period</td>
      <td>{{employment.noticePeriod}}</td>
    </tr>
    {{#if employment.reportingManager}}
    <tr>
      <td>Reporting Manager</td>
      <td>{{employment.reportingManager}}</td>
    </tr>
    {{/if}}
  </tbody>
</table>

<h2>2. Commencement and Nature of Employment</h2>
<p>Your employment with {{company.name}} shall commence on <strong>{{employment.joiningDate}}</strong>, subject to satisfactory completion of applicable joining formalities and employment verification requirements.</p>
<p>Your appointment is on a {{employment.type}} basis, and probation policy applies as: {{employment.probationPeriod}}.</p>
<p>Your employment shall continue until terminated in accordance with the agreed employment terms and applicable law.</p>

<h2>3. Remuneration</h2>
<p>Your annual Cost to Company (CTC) shall be <strong>₹{{compensation.annualCTC}}</strong> ({{compensation.annualCTCInWords}}), subject to applicable statutory deductions and Company payroll procedures.</p>
{{#if compensation.showMonthlyCTC}}
<p>The monthly equivalent of your annual CTC is <strong>₹{{compensation.monthlyCTC}}</strong> per month.</p>
{{/if}}
<p>Applicable statutory deductions such as tax deducted at source (TDS), Provident Fund or Employees' State Insurance, where legally applicable, shall be administered in accordance with prevailing law.</p>

<h2>4. Working Schedule and Attendance</h2>
<p>The standard office schedule of {{company.name}} is as follows:</p>
<ul>
  <li><strong>Working Days:</strong> {{employment.workingDays}}.</li>
  <li><strong>Office Hours:</strong> {{employment.workingHours}}.</li>
  <li><strong>Work Arrangement:</strong> {{employment.workMode}}.</li>
</ul>
<p>Actual working hours, rest intervals, weekly rest and overtime arrangements shall be administered in accordance with applicable employment laws and approved Company policies.</p>
<p>Employees are expected to maintain regular attendance, punctuality and professional discipline.</p>
<p>Any anticipated absence, delay or inability to attend work should be communicated to the reporting authority or Human Resources as reasonably practicable.</p>

<h2>5. Roles and Responsibilities</h2>
<p>You shall perform the duties associated with your designated position and undertake reasonable additional responsibilities consistent with your professional capabilities and organizational requirements.</p>
{{#if employment.roleResponsibilities}}
<p><strong>Role-Specific Responsibilities:</strong> {{employment.roleResponsibilities}}</p>
{{/if}}
<p>You are expected to:</p>
<ul>
  <li>Deliver assigned responsibilities with diligence and accountability.</li>
  <li>Maintain appropriate quality and professional standards.</li>
  <li>Collaborate effectively with colleagues, management and clients.</li>
  <li>Communicate progress, challenges and operational concerns promptly.</li>
  <li>Follow lawful and reasonable instructions issued by authorized management.</li>
  <li>Contribute to continuous improvement and organizational objectives.</li>
</ul>
<p>Role-specific responsibilities and performance expectations may be communicated separately by your reporting authority.</p>

<h2>6. Performance and Professional Development</h2>
<p>Your performance may be reviewed periodically based on the responsibilities, objectives and expectations associated with your position.</p>
<p>Performance evaluations may consider work quality, productivity, technical competence, collaboration, professional conduct and contribution to organizational objectives.</p>
<p>Any revision to compensation, designation or responsibilities shall be subject to applicable Company procedures and appropriate written communication.</p>
<p>Performance reviews do not constitute an automatic guarantee of salary increments, promotions or additional benefits.</p>

<h2>7. Leave and Holidays</h2>
<p>You shall be entitled to leave, holidays and other applicable time-off benefits in accordance with prevailing statutory requirements and approved Company policies.</p>
<p>Planned leave should be requested through the prescribed approval process.</p>
<p>In the event of illness, emergencies or unforeseen circumstances, employees should notify their reporting authority or Human Resources as reasonably practicable.</p>
<p>Nothing in this provision shall restrict statutory leave entitlements.</p>

<h2>8. Employment Verification</h2>
{{#if policy.backgroundVerificationRequired}}
<p>This offer is subject to satisfactory completion of applicable employment verification requirements.</p>
{{/if}}
<p>Verification may include identity, educational qualifications, professional experience, employment history and references, where relevant.</p>
<p>You are expected to provide accurate and complete information during recruitment and onboarding.</p>
<p>Material misrepresentation or falsification may result in withdrawal of the offer or appropriate employment action, subject to applicable law and procedures.</p>

<h2>9. Joining Formalities</h2>
<p>You may be required to submit the following documents, where applicable:</p>
<ul>
  <li>Government-issued identity proof.</li>
  <li>Address proof.</li>
  <li>PAN card and applicable tax documentation.</li>
  <li>Educational qualification certificates.</li>
  <li>Previous employment documents.</li>
  <li>Relieving or resignation acceptance letter, where relevant.</li>
  <li>Bank account details for salary processing.</li>
  <li>Other documentation reasonably required for employment administration or statutory compliance.</li>
</ul>
<p>Personal information shall be collected and processed for legitimate employment-related purposes in accordance with applicable law.</p>

<h1 class="wds-section-banner">TERMS AND CONDITIONS OF EMPLOYMENT</h1>

<h2>10. Professional Conduct</h2>
<p>{{company.name}} is committed to maintaining a professional, inclusive, respectful and collaborative workplace.</p>
<p>Employees are expected to demonstrate integrity, honesty, accountability and appropriate professional behavior in all interactions with colleagues, clients, vendors and business partners.</p>
<p>Harassment, discrimination, intimidation, fraud, unauthorized disclosure of information and other forms of serious misconduct are prohibited.</p>
<p>Concerns relating to workplace conduct should be reported through appropriate organizational or statutory grievance mechanisms.</p>

<h2>11. Code of Business Ethics</h2>
<p>Employees shall conduct business activities in an ethical, transparent and responsible manner.</p>
<p>Employees shall not misuse their professional position, organizational resources, confidential information or business relationships for unauthorized personal benefit.</p>
<p>Offering, requesting or accepting improper payments, kickbacks or unauthorized benefits in connection with Company business is prohibited.</p>
<p>Any suspected ethical violation should be reported to the appropriate management representative.</p>

<h2>12. Conflict of Interest and Outside Employment</h2>
<p>Employees shall avoid activities that create a material conflict between their professional responsibilities and personal or external business interests.</p>
<p>Any actual or potential conflict of interest shall be disclosed to the Company.</p>
<p>Outside professional engagements that materially interfere with assigned responsibilities, involve misuse of Company resources or create a legitimate conflict of interest shall be subject to applicable Company policies and lawful restrictions.</p>
<p>This provision does not impose a general prohibition on lawful employment following separation from the Company.</p>

<h2>13. Confidentiality and Non-Disclosure</h2>
<p>During the course of your employment, you may have access to confidential information belonging to the Company, its clients or authorized business partners.</p>
<p>Confidential information may include:</p>
<ul>
  <li>Software source code and repositories.</li>
  <li>Technical architecture and system documentation.</li>
  <li>Database records and application credentials.</li>
  <li>Business strategies and operational procedures.</li>
  <li>Client and customer information.</li>
  <li>Financial and commercial information.</li>
  <li>Product development plans.</li>
  <li>Proprietary designs, research and intellectual property.</li>
</ul>
<p>You shall use confidential information solely for authorized professional purposes and shall take reasonable precautions to prevent unauthorized access, disclosure or misuse.</p>
<p>You shall not transfer confidential information to unauthorized individuals, personal accounts, external platforms or storage devices without appropriate authorization.</p>
<p>These obligations shall continue after the cessation of employment for as long as the relevant information remains confidential.</p>
<p>Information that is lawfully public, independently obtained or required to be disclosed by law shall be subject to applicable exceptions.</p>
<p>Nothing in this clause shall prevent lawful reporting to regulatory authorities, protected disclosures or the exercise of statutory rights.</p>

<h2>14. Intellectual Property and Work Products</h2>
<p>Subject to applicable law, intellectual property and work products developed within the scope of your employment or specifically commissioned as part of your assigned duties shall belong to the Company or its designated rights holder.</p>
<p>Such work products may include software applications, source code, documentation, databases, designs, technical solutions, processes and other deliverables created as part of your employment responsibilities.</p>
<p>You shall reasonably cooperate in documenting, transferring and protecting applicable intellectual property rights.</p>
<p>Pre-existing intellectual property and independently developed work unrelated to your employment shall not automatically become Company property.</p>
<p>Any use of third-party software, open-source components or licensed materials shall comply with applicable licensing requirements and Company policies.</p>

<h2>15. Information Security and Data Protection</h2>
<p>Employees shall protect Company and client information against unauthorized access, modification, disclosure, loss or misuse.</p>
<p>Employees are expected to:</p>
<ul>
  <li>Maintain the confidentiality of assigned credentials.</li>
  <li>Use authorized systems and software.</li>
  <li>Follow applicable access-control and security procedures.</li>
  <li>Protect sensitive personal and business information.</li>
  <li>Report suspected security incidents promptly.</li>
  <li>Avoid unauthorized copying or transfer of Company data.</li>
</ul>
<p>Company systems and information shall be handled in accordance with applicable data protection requirements and approved information security policies.</p>

<h2>16. Company Assets and Resources</h2>
<p>All equipment, software licenses, access credentials, documents, devices and other resources provided for employment purposes shall remain the property of the Company or their respective owners.</p>
<p>Employees shall exercise reasonable care while using assigned assets and promptly report any loss, damage or security concern.</p>
<p>Upon separation from employment, all assigned assets and access credentials shall be returned, transferred or revoked in accordance with applicable exit procedures.</p>
<p>Any recovery relating to loss or damage shall be handled in accordance with applicable law and appropriate procedures.</p>

<h2>17. Client Engagement and Business Relationships</h2>
<p>Employees assigned to client projects shall maintain professional conduct and comply with applicable project-specific confidentiality, security and delivery requirements.</p>
<p>Employees shall not make unauthorized commercial commitments, contractual representations or financial arrangements on behalf of the Company.</p>
<p>Client information and business relationships obtained through employment shall not be misused for unauthorized purposes.</p>

<h2>18. Organizational Policies</h2>
<p>Employees shall comply with applicable organizational policies, operational procedures and professional standards communicated during their employment.</p>
<p>The Company may update its policies to reflect operational requirements, technological developments or statutory changes.</p>
<p>Any such updates shall remain subject to applicable law and shall not override agreed contractual terms or statutory rights without lawful authority or appropriate agreement.</p>

<h2>19. Workplace Grievances and Disciplinary Procedures</h2>
<p>Employees may raise employment-related concerns through their reporting authority, Human Resources or other applicable grievance mechanisms.</p>
<p>Alleged misconduct or policy violations may be investigated through appropriate procedures.</p>
<p>Disciplinary action, where warranted, shall be proportionate to the circumstances and administered in accordance with applicable law and Company policies.</p>

<h1 class="wds-section-banner">RESIGNATION, TERMINATION AND GENERAL PROVISIONS</h1>

<h2>20. Notice Period</h2>
<p>The standard notice period applicable to this employment is <strong>{{policy.noticePeriodDays}} days</strong>.</p>
<p>An employee intending to resign shall submit written notice to the appropriate reporting authority or Human Resources.</p>
<p>Termination initiated by the Company shall comply with applicable statutory requirements and contractual obligations, including the applicable notice period.</p>
<p>Any reduction, waiver or payment in lieu of notice shall be handled in accordance with applicable law and agreed written terms.</p>

<h2>21. Termination of Employment</h2>
<p>Employment may be terminated in accordance with applicable law and the terms of employment.</p>
<p>Grounds for disciplinary or termination proceedings may include material misconduct, fraud, serious security violations, unauthorized disclosure of confidential information or substantial breach of employment obligations.</p>
<p>Any such action shall be subject to the procedures and safeguards required by applicable law.</p>

<h2>22. Handover and Exit Formalities</h2>
<p>Upon resignation or termination, employees shall cooperate in completing a reasonable and orderly transition of assigned responsibilities.</p>
<p>Exit formalities may include:</p>
<ul>
  <li>Handover of ongoing projects and documentation.</li>
  <li>Transfer of relevant organizational knowledge.</li>
  <li>Return of Company equipment and property.</li>
  <li>Revocation or transfer of system access.</li>
  <li>Completion of applicable clearance procedures.</li>
</ul>
<p>Employment-related dues and applicable separation documents shall be processed in accordance with statutory requirements and approved Company procedures.</p>

<h2>23. Continuing Obligations</h2>
<p>Confidentiality, intellectual property protection and other obligations that lawfully survive the cessation of employment shall continue to apply following separation.</p>
<p>Nothing in this document shall be interpreted as restricting an employee's statutory rights or imposing an unlawful restraint on future employment.</p>

<h2>24. Governing Law and Dispute Resolution</h2>
<p>The employment relationship shall be governed by the applicable laws of India, including relevant employment laws applicable to the place of employment.</p>
<p>The parties are encouraged to resolve employment-related concerns through appropriate internal discussions and grievance procedures wherever practicable.</p>
<p>Unresolved disputes may be referred to the competent statutory authority, tribunal or court in accordance with applicable law.</p>

<h2>25. Severability</h2>
<p>If any provision of this document is determined to be invalid or unenforceable, the remaining provisions shall continue to apply to the extent permitted by law.</p>

<h2>26. Employment Agreement and Amendments</h2>
<p>This offer letter and any separately executed employment agreements constitute the agreed written employment terms, subject to applicable law.</p>
<p>Material amendments to agreed contractual terms shall be appropriately documented and communicated.</p>

<h2>27. Offer Validity and Acceptance</h2>
<p>This offer shall remain valid until <strong>{{document.expiryDate}}</strong>.</p>
<p>You are requested to communicate your acceptance on or before the specified date.</p>
<p>Any extension or revision of the offer shall be communicated through authorized written correspondence.</p>
<p>For clarification regarding this offer, please contact the Human Resources team at {{company.email}} or {{company.phone}}.</p>
<p>We congratulate you on your selection and look forward to your professional growth and contribution to {{company.name}}.</p>
<p>We are delighted to welcome you to our organization and wish you a successful and rewarding professional journey with us.</p>

<div class="offer-signature-block pdf-avoid-break">
  <p>Warm regards,</p>
  <p><strong>For {{company.name}}</strong></p>
  {{#if signatory.signatureUrl}}
  <img src="{{signatory.signatureUrl}}" alt="Authorized Signatory" class="authorized-signature" style="max-height: 52px; max-width: 190px; object-fit: contain; display: block; margin: 6px 0;" />
  {{else}}
  <div class="authorized-signature-line" style="height: 44px; display: flex; align-items: flex-end; font-size: 11px; color: #64748b;">______________________________</div>
  {{/if}}
  <p><strong>{{signatory.fullName}}</strong><br/>
  {{signatory.designation}}<br/>
  Authorized Signatory<br/>
  Date: {{document.issueDate}}</p>
</div>
`.trim();

export function createDefaultLetterTemplates(): LetterTemplate[] {
  const now = '2026-12-16T09:00:00.000Z';

  return [
    {
      id: 'wds-oft-tc-001',
      code: 'WDS-OFL-TC-001',
      version: '1.0.0',
      status: 'Draft',
      name: 'White Dart Solutions — Telecaller Employment Offer',
      description:
        'Official White Dart Solutions Telecaller offer letter template. Uses fixed gross salary (₹15,000/month · ₹1,80,000/year default), optional approved target annual earning opportunity, telecaller-specific roles & customer data protection clauses, and authorized signatory closing without candidate acceptance declaration.',
      employmentType: 'Full-Time',
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      includesInlineSignatoryAndAcceptance: true,
      isDefault: true,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      versionHistory: [
        {
          version: '1.0.0',
          contentHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
          savedAt: now,
          note: 'Initial White Dart Solutions Telecaller Employment Offer template (WDS-OFL-TC-001)',
        },
      ],
      contentHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
    },
    {
      id: 'wds-oft-ft-001',
      code: 'WDS-OFL-FT-001',
      version: '1.0.0',
      status: 'Draft',
      name: 'White Dart Solutions — General Employment Offer',
      description:
        'General full-time employment offer template for non-telecaller roles (technology, design, operations). Preserves general clauses and standard CTC formatting without salary breakdown annexure.',
      employmentType: 'Full-Time',
      compensationModel: 'simple_ctc',
      disableSalaryBreakdown: true,
      includesInlineSignatoryAndAcceptance: true,
      isDefault: false,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      versionHistory: [
        {
          version: '1.0.0',
          contentHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
          savedAt: now,
          note: 'General White Dart Solutions full-time offer letter template',
        },
      ],
      contentHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    },
    {
      id: 'wds-oft-int-001',
      code: 'WDS-OFL-INT-001',
      version: '1.0.0',
      status: 'Draft',
      name: 'White Dart Solutions — Internship Offer Letter',
      description:
        'Fixed-term internship offer letter for White Dart Solutions with stipend and learning terms.',
      employmentType: 'Internship',
      compensationModel: 'simple_ctc',
      disableSalaryBreakdown: true,
      includesInlineSignatoryAndAcceptance: false,
      isDefault: false,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      contentHtml: `
        <p><strong>Reference Number:</strong> {{document.referenceNumber}}<br/><strong>Date of Issue:</strong> {{document.issueDate}}</p>
        <p>To,<br/><strong>{{candidate.fullName}}</strong><br/>{{#if candidate.address}}{{candidate.address}}<br/>{{/if}}Email: {{candidate.email}}{{#if candidate.phone}}<br/>Contact: {{candidate.phone}}{{/if}}</p>
        <h1>OFFER OF INTERNSHIP</h1>
        <p>Dear {{candidate.firstName}},</p>
        <p>We are pleased to offer you an internship opportunity at <strong>{{company.name}}</strong> as <strong>{{employment.designation}}</strong>.</p>
        <h2>1. Internship Particulars</h2>
        <ul>
          <li><strong>Position:</strong> {{employment.designation}} ({{employment.type}})</li>
          {{#if employment.department}}<li><strong>Department:</strong> {{employment.department}}</li>{{/if}}
          <li><strong>Start Date:</strong> {{employment.joiningDate}}</li>
          {{#if employment.contractEndDate}}<li><strong>Expected End Date:</strong> {{employment.contractEndDate}}</li>{{/if}}
          <li><strong>Work Arrangement:</strong> {{employment.workMode}} — {{employment.workLocation}}</li>
          <li><strong>Working Schedule:</strong> {{employment.workingDays}}, {{employment.workingHours}}</li>
        </ul>
        <h2>2. Stipend &amp; Terms</h2>
        <p>Your annualized stipend equivalent will be <strong>₹{{compensation.annualCTC}} ({{compensation.annualCTCInWords}})</strong>{{#if compensation.showMonthlyCTC}}, equivalent to <strong>₹{{compensation.monthlyCTC}}</strong> per month{{/if}}.</p>
        <h2>3. Confidentiality &amp; Validity</h2>
        <p>You agree to uphold strict confidentiality regarding all proprietary materials and client information. Kindly confirm your acceptance before <strong>{{document.expiryDate}}</strong>.</p>
      `.trim(),
    },
    {
      id: 'wds-oft-con-001',
      code: 'WDS-OFL-CON-001',
      version: '1.0.0',
      status: 'Draft',
      name: 'White Dart Solutions — Contract Engagement Offer',
      description:
        'Fixed-term contract engagement offer letter for White Dart Solutions.',
      employmentType: 'Contract',
      compensationModel: 'simple_ctc',
      disableSalaryBreakdown: true,
      includesInlineSignatoryAndAcceptance: false,
      isDefault: false,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      contentHtml: `
        <p><strong>Reference Number:</strong> {{document.referenceNumber}}<br/><strong>Date of Issue:</strong> {{document.issueDate}}</p>
        <p>To,<br/><strong>{{candidate.fullName}}</strong><br/>{{#if candidate.address}}{{candidate.address}}<br/>{{/if}}Email: {{candidate.email}}{{#if candidate.phone}}<br/>Contact: {{candidate.phone}}{{/if}}</p>
        <h1>OFFER OF CONTRACT ENGAGEMENT</h1>
        <p>Dear {{candidate.firstName}},</p>
        <p><strong>{{company.name}}</strong> is pleased to offer you a fixed-term contract engagement as <strong>{{employment.designation}}</strong>.</p>
        <h2>1. Engagement Details</h2>
        <ul>
          <li><strong>Role:</strong> {{employment.designation}} ({{employment.type}})</li>
          {{#if employment.department}}<li><strong>Department:</strong> {{employment.department}}</li>{{/if}}
          <li><strong>Commencement Date:</strong> {{employment.joiningDate}}</li>
          {{#if employment.contractEndDate}}<li><strong>Contract End Date:</strong> {{employment.contractEndDate}}</li>{{/if}}
          <li><strong>Work Location:</strong> {{employment.workLocation}} ({{employment.workMode}})</li>
        </ul>
        <h2>2. Compensation &amp; Notice</h2>
        <p>Your annualized contract fee shall be <strong>₹{{compensation.annualCTC}} ({{compensation.annualCTCInWords}})</strong>. Standard notice period is {{policy.noticePeriodDays}} days. Please sign and return your acceptance by <strong>{{document.expiryDate}}</strong>.</p>
      `.trim(),
    },
  ];
}

export function createDefaultEmailTemplates(): EmailTemplate[] {
  const now = '2026-12-16T09:00:00.000Z';

  return [
    {
      id: 'wds-email-ft-001',
      name: 'White Dart Solutions — Offer Delivery Email',
      description:
        'Official White Dart Solutions candidate offer delivery email template.',
      employmentType: 'Full-Time',
      isDefault: true,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      subject: 'Offer of Employment – {{employment.designation}} | White Dart Solutions',
      bodyHtml: `
        <p>Dear {{candidate.firstName}},</p>
        <p>Congratulations!</p>
        <p>We are pleased to offer you the position of <strong>{{employment.designation}}</strong> at White Dart Solutions.</p>
        <p>We appreciate your interest in joining our organization and look forward to your contribution to our team.</p>
        <p>Please find attached your offer letter containing your employment particulars, agreed compensation and applicable terms and conditions.</p>
        <p><strong>Designation:</strong> {{employment.designation}}<br/>
        <strong>Date of Joining:</strong> {{employment.joiningDate}}<br/>
        <strong>Work Location:</strong> {{employment.workLocation}}<br/>
        <strong>Offer Acceptance Deadline:</strong> {{document.expiryDate}}</p>
        <p>Kindly review the attached document and communicate your acceptance on or before the specified deadline.</p>
        <p>Should you require any clarification, please feel free to contact our Human Resources team.</p>
        <p>We look forward to welcoming you to White Dart Solutions.</p>
        <p>Warm regards,<br/>
        <strong>Human Resources Team</strong><br/>
        White Dart Solutions<br/>
        Email: hr@whitedart.online<br/>
        Contact: +91 8892330514<br/>
        Website: https://whitedart.in/<br/>
        <em>Your Trust, Our Responsibility</em></p>
      `.trim(),
    },
    {
      id: 'wds-email-int-001',
      name: 'White Dart Solutions — Internship Offer Email',
      description: 'Email cover note for internship offer delivery.',
      employmentType: 'Internship',
      isDefault: false,
      isStarter: true,
      createdAt: now,
      updatedAt: now,
      subject: 'Internship Offer – {{employment.designation}} | White Dart Solutions',
      bodyHtml: `
        <p>Dear {{candidate.firstName}},</p>
        <p>Congratulations! We are pleased to offer you an internship as <strong>{{employment.designation}}</strong> at White Dart Solutions.</p>
        <p>Please find your internship offer letter (Ref: {{document.referenceNumber}}) attached for review. Your proposed start date is <strong>{{employment.joiningDate}}</strong>.</p>
        <p>Kindly confirm your acceptance on or before <strong>{{document.expiryDate}}</strong>.</p>
        <p>Warm regards,<br/>Human Resources Team<br/>White Dart Solutions<br/>hr@whitedart.online · +91 8892330514</p>
      `.trim(),
    },
  ];
}

export function createDefaultOffers(
  company: CompanySettings,
  candidates: Candidate[],
  templates: LetterTemplate[],
): OfferLetter[] {
  const telecallerTemplate =
    templates.find((t) => t.id === 'wds-oft-tc-001') || templates[0];
  const c1 = candidates[0];

  const salary1Config = {
    compensationModel: 'fixed_plus_variable' as const,
    annualCTC: 180000,
    basicPercent: 0,
    hraPercentOfBasic: 0,
    additionalAllowances: [],
    fixedMonthlySalary: c1.fixedMonthlySalary || 15000,
    fixedSalaryConfirmed: false,
    showTargetEarnings: false,
    incentiveSchemeApproved: false,
    targetAnnualEarnings: c1.targetAnnualEarnings || 500000,
  };
  const salary1Breakdown = calculateSalaryBreakdown(salary1Config);
  const emp1 = {
    designation: c1.designation,
    department: c1.department,
    employmentType: c1.employmentType,
    joiningDate: c1.joiningDate,
    workLocation: company.defaultWorkLocation,
    workMode: company.defaultWorkMode,
    reportingManager: '',
    probationPeriod: company.defaultProbationPeriod,
    noticePeriod: company.defaultNoticePeriod,
    workingDays: company.defaultWorkingDays,
    workingHours: company.defaultWorkingHours,
    roleResponsibilities: '',
    contractEndDate: '',
  };
  const doc1 = {
    templateId: telecallerTemplate.id,
    templateVersion: telecallerTemplate.version,
    incentivePolicyId: 'wds-inc-tc-001',
    referenceNumber: 'WDS/OFL/2026/000001',
    issueDate: '2026-12-16',
    expiryDate: '2026-12-21',
    showMonthlyCTC: true,
    includeSalaryAnnexure: false,
    includeLogo: true,
    includeSignature: true,
    includeAcceptanceSection: false,
  };
  const ctx1 = buildTemplateContext({
    company,
    candidate: { ...c1, id: c1.id },
    employment: emp1,
    salaryBreakdown: salary1Breakdown,
    documentSettings: doc1,
    templateVersion: telecallerTemplate.version,
  });

  return [
    {
      id: 'offer-wds-demo-1',
      organizationId: company.organizationId || 'wds-org-001',
      referenceNumber: doc1.referenceNumber,
      status: 'Draft',
      candidateId: c1.id,
      candidate: {
        id: c1.id,
        firstName: c1.firstName,
        lastName: c1.lastName,
        fullName: c1.fullName,
        email: c1.email,
        phone: c1.phone,
        address: c1.address,
        city: c1.city,
        state: c1.state,
        postalCode: c1.postalCode,
        country: c1.country,
      },
      employment: emp1,
      salaryConfig: salary1Config,
      salaryBreakdown: salary1Breakdown,
      documentSettings: doc1,
      companySnapshot: company,
      customBodyHtml: telecallerTemplate.contentHtml,
      hasCustomEdits: false,
      renderedHtml: renderHandlebarsTemplate(telecallerTemplate.contentHtml, ctx1),
      acceptanceStatus: 'Pending',
      createdAt: '2026-12-16T09:00:00.000Z',
      updatedAt: '2026-12-16T09:00:00.000Z',
    },
  ];
}
