import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultCandidates,
  createDefaultCompanySettings,
  createDefaultIncentivePolicies,
  createDefaultLetterTemplates,
  WHITE_DART_GENERAL_TEMPLATE_HTML,
  WHITE_DART_MASTER_TEMPLATE_HTML,
  WHITE_DART_TELECALLER_TEMPLATE_HTML,
} from '../src/templates/defaultData';
import { calculateSalaryBreakdown } from '../src/services/salary.service';
import {
  buildOfferTemplateContext,
  isValidImageAssetSrc,
  normalizeTemplateHtmlForCompile,
  prepareTemplateHtmlForEditor,
  renderOfferLetterPipeline,
  restoreTemplateHtmlFromEditor,
  validateTemplateSource,
} from '../src/services/template.service';
import {
  CompanySettings,
  OfferCandidateSnapshot,
  OfferDocumentSettings,
  OfferEmploymentDetails,
} from '../src/types';

function makeFixtures() {
  const company: CompanySettings = {
    ...createDefaultCompanySettings(),
    signatureDataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  };
  const baseCand = createDefaultCandidates()[0];
  const candidate: OfferCandidateSnapshot = {
    id: baseCand.id,
    firstName: baseCand.firstName,
    lastName: baseCand.lastName,
    fullName: baseCand.fullName,
    email: baseCand.email,
    phone: baseCand.phone,
    address: baseCand.address,
    city: baseCand.city,
    state: baseCand.state,
    postalCode: baseCand.postalCode,
    country: baseCand.country,
  };
  const employment: OfferEmploymentDetails = {
    designation: 'Software Engineer',
    department: 'Technology & Engineering',
    employmentType: 'Full-Time',
    joiningDate: '2027-01-04',
    workLocation: 'Bengaluru, Karnataka, India',
    workMode: 'On-site',
    reportingManager: 'Sadiq, Founder & CEO',
    probationPeriod: 'Not Applicable',
    noticePeriod: '30 Days',
    workingDays: 'Monday to Saturday',
    workingHours: '9:30 AM – 6:30 PM IST',
    roleResponsibilities: 'Build reliable web platforms.',
    contractEndDate: '',
  };
  const salaryBreakdown = calculateSalaryBreakdown({
    annualCTC: 480000,
    basicPercent: 50,
    hraPercentOfBasic: 50,
    additionalAllowances: [],
  });
  const documentSettings: OfferDocumentSettings = {
    templateId: 'wds-oft-ft-001',
    templateVersion: '1.0.0',
    referenceNumber: 'WDS/OFL/2026/000001',
    issueDate: '2026-12-16',
    expiryDate: '2026-12-21',
    showMonthlyCTC: true,
    includeSalaryAnnexure: false,
    includeLogo: true,
    includeSignature: true,
    includeAcceptanceSection: true,
  };
  return { company, candidate, employment, salaryBreakdown, documentSettings };
}

test('1. Complete offer data renders cleanly with zero unresolved placeholders', () => {
  const f = makeFixtures();
  const result = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });

  assert.equal(result.ok, true);
  assert.equal(result.canFinalize, true);
  assert.deepEqual(result.unresolvedPlaceholders, []);
  assert.deepEqual(result.allIssues, []);
  assert.match(result.renderedHtml, /WDS\/OFL\/2026\/000001/);
  assert.match(result.renderedHtml, /Aarav Kulkarni/);
  assert.match(result.renderedHtml, /4,80,000/);
  assert.match(result.renderedHtml, /Rupees Four Lakh Eighty Thousand Only/);
  assert.match(result.renderedHtml, /40,000/);
  assert.doesNotMatch(result.renderedHtml, /\{\{/);
  assert.doesNotMatch(result.renderedHtml, /Annexure A/i);
  assert.doesNotMatch(result.renderedHtml, /CANDIDATE ACCEPTANCE DECLARATION/i);
});

test('2-6. Missing optional candidate & employment fields omit blocks without blocking finalization', () => {
  const f = makeFixtures();
  f.candidate.phone = '';
  f.candidate.address = '';
  f.candidate.city = '';
  f.candidate.state = '';
  f.candidate.postalCode = '';
  f.candidate.country = '';
  f.employment.department = '';
  f.employment.reportingManager = '';
  f.employment.roleResponsibilities = '';

  const result = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });

  assert.equal(result.canFinalize, true, `Unexpected issues: ${JSON.stringify(result.allIssues)}`);
  assert.doesNotMatch(result.renderedHtml, /Contact:/);
  assert.doesNotMatch(result.renderedHtml, /<td>Department<\/td>/);
  assert.doesNotMatch(result.renderedHtml, /<td>Reporting Manager<\/td>/);
  assert.doesNotMatch(result.renderedHtml, /Role-Specific Responsibilities:/);
});

test('7-8. Monthly CTC toggle enables or suppresses monthly equivalent row cleanly', () => {
  const f = makeFixtures();
  const enabledRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
  });
  assert.match(enabledRes.renderedHtml, /monthly equivalent of your annual CTC/i);
  assert.match(enabledRes.renderedHtml, /40,000/);

  f.documentSettings.showMonthlyCTC = false;
  const disabledRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
  });
  assert.equal(disabledRes.canFinalize, true);
  assert.doesNotMatch(disabledRes.renderedHtml, /monthly equivalent of your annual CTC/i);
});

test('9-10. Background verification boolean renders clause only when true and never prints raw boolean', () => {
  const f = makeFixtures();
  f.company.backgroundVerificationRequired = true;
  const enabledRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
  });
  assert.match(enabledRes.renderedHtml, /satisfactory completion of applicable employment verification requirements/i);
  assert.doesNotMatch(enabledRes.renderedHtml, /\btrue\b/i);

  f.company.backgroundVerificationRequired = false;
  const disabledRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_GENERAL_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
  });
  assert.equal(disabledRes.canFinalize, true);
  assert.doesNotMatch(disabledRes.renderedHtml, /satisfactory completion of applicable employment verification requirements/i);
  assert.doesNotMatch(disabledRes.renderedHtml, /\bfalse\b/i);

  const tcDisabled = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
  });
  assert.doesNotMatch(tcDisabled.renderedHtml, /<h3>Background Verification<\/h3>/i);
});

test('11-13. Invalid Handlebars syntax, unclosed conditionals, and unknown variables are caught by AST validation', () => {
  const f = makeFixtures();

  const syntaxErr = validateTemplateSource('<p>{{unclosed</p>');
  assert.equal(syntaxErr.valid, false);
  assert.match(syntaxErr.issues[0].message, /Invalid Handlebars syntax/i);

  const unclosedIf = validateTemplateSource('{{#if candidate.fullName}}<p>Hello</p>');
  assert.equal(unclosedIf.valid, false);
  assert.match(unclosedIf.issues[0].message, /unclosed or mismatched conditional block/i);

  const unknownVar = validateTemplateSource('<p>Hello {{candidate.ssn}}</p>');
  assert.equal(unknownVar.valid, false);
  assert.deepEqual(unknownVar.unsupportedVariables, ['candidate.ssn']);
  assert.match(unknownVar.issues[0].message, /unsupported variable.*candidate\.ssn/i);

  const pipeUnknown = renderOfferLetterPipeline({
    templateHtml: '<p>Hello {{candidate.ssn}}</p>',
    ...f,
  });
  assert.equal(pipeUnknown.canFinalize, false);
});

test('14-16. Missing required candidate, company, and signature assets report actionable field-level errors', () => {
  const f = makeFixtures();
  f.candidate.fullName = '';
  f.candidate.email = 'not-an-email';
  f.company.hrEmail = '';
  f.company.email = '';
  f.company.signatureDataUrl = '';

  const draftRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    requireSignatureAsset: false,
  });
  assert.equal(draftRes.canFinalize, false);
  assert.ok(draftRes.sourceIssues.some((i) => i.field === 'candidate.fullName'));
  assert.ok(draftRes.sourceIssues.some((i) => i.field === 'candidate.email'));
  assert.ok(draftRes.sourceIssues.some((i) => i.field === 'company.email'));
  // Draft preview leaves unsigned signature placeholder rather than blocking signature line
  assert.match(draftRes.renderedHtml, /authorized-signature-line/);

  const finalizeRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    requireSignatureAsset: true,
  });
  assert.ok(finalizeRes.sourceIssues.some((i) => i.field === 'signatory.signature'));
});

test('17. Legacy triple-brace {{{signatory.signature}}} renders cleanly without quadruple-brace corruption', () => {
  const f = makeFixtures();
  const legacyTemplate = '<p>Regards,</p>{{{signatory.signature}}}<p>{{signatory.fullName}}</p>';
  const normalized = normalizeTemplateHtmlForCompile(legacyTemplate);
  assert.doesNotMatch(normalized, /\{\{\{\{/);

  const res = renderOfferLetterPipeline({
    templateHtml: legacyTemplate,
    ...f,
    requireSignatureAsset: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.canFinalize, true);
  assert.match(res.renderedHtml, /<img[^>]+class="authorized-signature"/);
});

test('18. Image asset validator rejects remote URLs, javascript URIs, and SVG scripts (SSRF/XSS)', () => {
  assert.equal(isValidImageAssetSrc('/assets/aistudio/White_Dart_Colorful_Emblem_Logo_31837f70.png'), true);
  assert.equal(
    isValidImageAssetSrc('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
    true,
  );
  assert.equal(isValidImageAssetSrc('https://evil.example.com/sig.png'), false);
  assert.equal(isValidImageAssetSrc('javascript:alert(1)'), false);
  assert.equal(isValidImageAssetSrc('data:image/svg+xml;utf8,<svg><script>alert(1)</script></svg>'), false);
});

test('19-20. CTC formatting avoids double rupee symbols and preserves numeric zero notice days', () => {
  const f = makeFixtures();
  f.company.defaultNoticePeriodDays = 0;
  const ctx = buildOfferTemplateContext(f);
  assert.equal(ctx.compensation.annualCTC, '4,80,000');
  assert.equal(ctx.compensation.monthlyCTC, '40,000');
  assert.equal(ctx.compensation.annualCTCInWords, 'Rupees Four Lakh Eighty Thousand Only');
  assert.equal(ctx.policy.noticePeriodDays, 0);

  const zeroNoticeRes = renderOfferLetterPipeline({
    templateHtml: '<p>Notice: {{policy.noticePeriodDays}} days</p>',
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });
  assert.equal(zeroNoticeRes.canFinalize, true);
  assert.match(zeroNoticeRes.renderedHtml, /Notice: 0 days/);
});

test('21. Duplicate reference numbers are rejected before finalization', () => {
  const f = makeFixtures();
  const res = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    existingOffers: [{ id: 'other-offer', referenceNumber: 'WDS/OFL/2026/000001' }],
    currentOfferId: 'new-offer',
    requireSignatureAsset: true,
  });
  assert.equal(res.canFinalize, false);
  assert.ok(res.sourceIssues.some((i) => i.field === 'document.referenceNumber'));
});

test('22. Tiptap table conditional round-trip and inline tag repair preserve Handlebars blocks intact', () => {
  const rawTableHtml =
    '<table><tbody>{{#if employment.department}}<tr><td>Dept</td><td>{{employment.department}}</td></tr>{{/if}}</tbody></table>';
  const forEditor = prepareTemplateHtmlForEditor(rawTableHtml);
  assert.match(forEditor, /<tr[^>]*data-hbs-if="employment\.department"/);
  assert.doesNotMatch(forEditor, /\{\{#if/);

  const simulatedEditorOutput =
    '<table><tbody><tr data-hbs-if="employment.department"><td>Dept</td><td><strong>{{employment.</strong><strong>&nbsp;department}}</strong></td></tr></tbody></table>';
  const restored = restoreTemplateHtmlFromEditor(simulatedEditorOutput);
  assert.match(restored, /\{\{#if employment\.department\}\}<tr>/);
  assert.match(restored, /\{\{employment\.department\}\}/);
  assert.match(restored, /<\/tr>\{\{\/if\}\}/);

  const validation = validateTemplateSource(restored);
  assert.equal(validation.valid, true);
});

test('23. Phase 03: renders Telecalling Services introduction, full particulars table, and blocks invalid joiningDate or undefined/null leakage', () => {
  const f = makeFixtures();
  f.employment.designation = 'Telecalling Executive';
  f.employment.department = 'Telecalling Services';
  f.employment.workLocation = 'Bengaluru, Karnataka';
  f.employment.reportingManager = '';

  const cleanRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });
  assert.equal(cleanRes.canFinalize, true);
  assert.match(cleanRes.renderedHtml, /customer engagement and business development operations/i);
  assert.match(cleanRes.renderedHtml, /<td>Department<\/td>\s*<td>Telecalling Services<\/td>/);
  assert.match(cleanRes.renderedHtml, /<td>Office Hours<\/td>\s*<td>9:30 AM – 6:30 PM IST<\/td>/);
  assert.doesNotMatch(cleanRes.renderedHtml, /<td>Reporting Manager<\/td>/);

  // Undefined/null strings in optional candidate fields must be scrubbed silently
  f.candidate.phone = 'undefined';
  f.candidate.address = 'null';
  const scrubbedRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });
  assert.equal(scrubbedRes.canFinalize, true);
  assert.doesNotMatch(scrubbedRes.renderedHtml, /Contact:/);
  assert.doesNotMatch(scrubbedRes.renderedHtml, /\bundefined\b|\bnull\b/i);

  // Invalid calendar joiningDate & invalid email & missing designation must block finalization
  f.candidate.firstName = '';
  f.candidate.lastName = '';
  f.candidate.fullName = '';
  f.candidate.email = 'invalid-email';
  f.employment.designation = '';
  f.employment.joiningDate = '2026-02-31';
  const invalidRes = renderOfferLetterPipeline({
    templateHtml: WHITE_DART_MASTER_TEMPLATE_HTML,
    ...f,
    disableSalaryBreakdown: true,
    requireSignatureAsset: true,
  });
  assert.equal(invalidRes.canFinalize, false);
  assert.ok(invalidRes.sourceIssues.some((i) => i.field === 'candidate.fullName'));
  assert.ok(invalidRes.sourceIssues.some((i) => i.field === 'candidate.email'));
  assert.ok(invalidRes.sourceIssues.some((i) => i.field === 'employment.designation'));
  assert.ok(invalidRes.sourceIssues.some((i) => i.field === 'employment.joiningDate'));
  // Even when missing candidate name in draft preview, greeting never shows "Dear ,"
  assert.doesNotMatch(invalidRes.renderedHtml, /Dear\s*,/);
  assert.match(invalidRes.renderedHtml, /Dear Candidate,/);
});

test('24. Phase 05-12: Telecaller template WDS-OFL-TC-001 separates from general template and enforces all 10 QA scenarios', () => {
  const templates = createDefaultLetterTemplates();
  const tcTemplate = templates.find((t) => t.code === 'WDS-OFL-TC-001');
  const ftTemplate = templates.find((t) => t.code === 'WDS-OFL-FT-001');
  assert.ok(tcTemplate, 'Telecaller template WDS-OFL-TC-001 must exist');
  assert.ok(ftTemplate, 'General template WDS-OFL-FT-001 must remain separate');
  assert.notEqual(tcTemplate.id, ftTemplate.id);
  assert.equal(tcTemplate.isDefault, true);

  const defaultPolicies = createDefaultIncentivePolicies();
  assert.equal(defaultPolicies[0].status, 'Draft');
  assert.equal(defaultPolicies[0].targetValue, '');
  assert.equal(defaultPolicies[0].incentiveRateOrAmount, '');

  const approvedPolicy = {
    ...defaultPolicies[0],
    effectiveDate: '2026-12-16',
    targetValue: '25 verified conversions/month',
    incentiveRateOrAmount: 'INR 500 per verified conversion',
    paymentSchedule: 'Monthly payroll cycle',
    status: 'Approved' as const,
    targetEarningsAchievableConfirmed: true,
  };

  const makeTelecallerFixture = () => {
    const f = makeFixtures();
    f.employment.designation = 'Telecalling Executive';
    f.employment.department = 'Telecalling Services';
    f.documentSettings.templateId = tcTemplate.id;
    f.documentSettings.includeAcceptanceSection = false;
    return f;
  };

  // Scenario 1: ₹15,000 fixed monthly salary without target earnings
  {
    const f = makeTelecallerFixture();
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: false,
      incentiveSchemeApproved: false,
      targetAnnualEarnings: 500000,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, true, JSON.stringify(res.allIssues));
    assert.match(res.renderedHtml, /15,000/);
    assert.match(res.renderedHtml, /collections of at least <strong>₹3,00,000<\/strong>/);
    assert.match(res.renderedHtml, /gross monthly salary of <strong>₹50,000<\/strong>/);
    assert.match(res.renderedHtml, /₹5,00,000/);
    assert.doesNotMatch(res.renderedHtml, /software source code/i);
    assert.doesNotMatch(res.renderedHtml, /candidate acceptance declaration/i);
    assert.doesNotMatch(res.renderedHtml, /accenlearn/i);
  }

  // Scenario 2 & 3: ₹15,000 fixed monthly salary with approved ₹4 LPA and ₹5 LPA target earnings
  for (const target of [400000, 500000]) {
    const f = makeTelecallerFixture();
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: true,
      incentiveSchemeApproved: true,
      targetAnnualEarnings: target,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      incentivePolicy: approvedPolicy,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, true, JSON.stringify(res.allIssues));
    assert.match(res.renderedHtml, /does not constitute guaranteed salary/i);
  }

  // Scenario 4 & 5 & 6: Long name, long residential address, missing optional contact info
  {
    const f = makeTelecallerFixture();
    f.candidate.fullName = 'Venkatanarasimharajuvaripeta Subramanyam Krishnamurthy';
    f.candidate.firstName = 'Venkatanarasimharajuvaripeta';
    f.candidate.lastName = 'Subramanyam Krishnamurthy';
    f.candidate.address =
      'Flat 408, Tower C, Sri Lakshmi Narasimha Residency, 14th Cross, 2nd Phase, J.P. Nagar Outer Ring Road';
    f.candidate.phone = '';
    f.employment.reportingManager = '';
    f.employment.roleResponsibilities = '';
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: false,
      incentiveSchemeApproved: false,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, true, JSON.stringify(res.allIssues));
    assert.doesNotMatch(res.renderedHtml, /Contact:/);
    assert.doesNotMatch(res.renderedHtml, /Additional Role-Specific Responsibilities:/);
  }

  // Scenario 7: Missing mandatory candidate information blocks finalization
  {
    const f = makeTelecallerFixture();
    f.candidate.fullName = '';
    f.candidate.firstName = '';
    f.candidate.email = '';
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: false,
      incentiveSchemeApproved: false,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, false);
    assert.ok(res.sourceIssues.some((i) => i.field === 'candidate.fullName'));
    assert.ok(res.sourceIssues.some((i) => i.field === 'candidate.email'));
  }

  // Scenario 8: Missing approved incentive policy blocks target earnings finalization & suppresses disclosure
  {
    const f = makeTelecallerFixture();
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: true,
      incentiveSchemeApproved: true,
      targetAnnualEarnings: 400000,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      incentivePolicy: defaultPolicies[0], // Draft policy
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, false);
    assert.ok(
      res.sourceIssues.some((i) => i.field === 'compensation.incentiveSchemeApproved'),
    );
    assert.doesNotMatch(res.renderedHtml, /target annual earning opportunity shall <strong>₹4,00,000/);
  }

  // Scenario 9: Missing authorized signature blocks finalization
  {
    const f = makeTelecallerFixture();
    f.company.signatureDataUrl = '';
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: false,
      incentiveSchemeApproved: false,
    });
    const res = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });
    assert.equal(res.canFinalize, false);
    assert.ok(res.sourceIssues.some((i) => i.field === 'signatory.signature'));
  }

  // Scenario 10: Unauthorized finalization attempt (Viewer role or cross-organization mismatch)
  {
    const f = makeTelecallerFixture();
    const salary = calculateSalaryBreakdown({
      compensationModel: 'fixed_plus_variable',
      annualCTC: 180000,
      basicPercent: 0,
      hraPercentOfBasic: 0,
      additionalAllowances: [],
      fixedMonthlySalary: 15000,
      fixedSalaryConfirmed: true,
      showTargetEarnings: false,
      incentiveSchemeApproved: false,
    });
    const viewerRes = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
      actorRole: 'Viewer',
    });
    assert.equal(viewerRes.canFinalize, false);
    assert.ok(viewerRes.sourceIssues.some((i) => i.category === 'authorization'));

    const crossOrgRes = renderOfferLetterPipeline({
      templateHtml: WHITE_DART_TELECALLER_TEMPLATE_HTML,
      ...f,
      salaryBreakdown: salary,
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
      offerOrganizationId: 'other-org-999',
    });
    assert.equal(crossOrgRes.canFinalize, false);
    assert.ok(crossOrgRes.sourceIssues.some((i) => i.field === 'authorization.organizationId'));
  }
});
