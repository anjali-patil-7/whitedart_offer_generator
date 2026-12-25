import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paginateOfferHtml, A4_PAGE_METRICS } from '../src/utils/paginator';
import { buildOfferPdfFilename, sanitizePdfWinAnsiText } from '../src/services/pdf.service';
import { renderOfferLetterPipeline } from '../src/services/template.service';
import {
  createDefaultCandidates,
  createDefaultCompanySettings,
  createDefaultLetterTemplates,
} from '../src/templates/defaultData';
import { calculateSalaryBreakdown } from '../src/services/salary.service';

interface MockStyle {
  marginTop: string;
  marginBottom: string;
  paddingTop: string;
  paddingBottom: string;
}

class MockElement {
  tagName: string;
  attributes: Array<{ name: string; value: string }> = [];
  classList: { contains: (cls: string) => boolean };
  children: MockElement[] = [];
  textContent = '';
  outerHTML = '';
  style: Record<string, string> = {};
  private _innerHTML = '';
  private _height: number;
  private _marginTop: number;
  private _marginBottom: number;
  private _classes: Set<string>;
  private _selectorMap: Record<string, MockElement[]> = {};

  constructor(opts: {
    tagName: string;
    classes?: string[];
    attrs?: Array<{ name: string; value: string }>;
    text?: string;
    outerHTML?: string;
    height?: number;
    marginTop?: number;
    marginBottom?: number;
    children?: MockElement[];
  }) {
    this.tagName = opts.tagName.toUpperCase();
    this._classes = new Set(opts.classes || []);
    this.attributes = opts.attrs || [];
    if (opts.classes && opts.classes.length > 0 && !this.attributes.some((a) => a.name === 'class')) {
      this.attributes.push({ name: 'class', value: opts.classes.join(' ') });
    }
    this.textContent = opts.text ?? '';
    this.children = opts.children || [];
    this._height = opts.height ?? 0;
    this._marginTop = opts.marginTop ?? 0;
    this._marginBottom = opts.marginBottom ?? 0;
    this.outerHTML = opts.outerHTML ?? this.buildDefaultOuterHtml();

    this.classList = {
      contains: (cls: string) => this._classes.has(cls),
    };
  }

  private buildDefaultOuterHtml(): string {
    const tag = this.tagName.toLowerCase();
    const attrStr =
      this.attributes.length > 0
        ? ' ' + this.attributes.map((a) => `${a.name}="${a.value}"`).join(' ')
        : '';
    const inner =
      this.children.length > 0
        ? this.children.map((c) => c.outerHTML).join('')
        : this.textContent;
    return `<${tag}${attrStr}>${inner}</${tag}>`;
  }

  set innerHTML(val: string) {
    this._innerHTML = val;
    this.children = parseTopLevelBlocks(val);
  }

  get innerHTML(): string {
    return this._innerHTML;
  }

  setSelectorResult(selector: string, nodes: MockElement[]) {
    this._selectorMap[selector] = nodes;
  }

  getAttribute(name: string): string | null {
    return this.attributes.find((a) => a.name.toLowerCase() === name.toLowerCase())?.value ?? null;
  }

  getBoundingClientRect() {
    return {
      height: this._height,
      width: A4_PAGE_METRICS.contentWidthPx,
      top: 0,
      left: 0,
      bottom: this._height,
      right: A4_PAGE_METRICS.contentWidthPx,
    };
  }

  querySelector(selector: string): MockElement | null {
    const list = this.querySelectorAll(selector);
    return list[0] || null;
  }

  querySelectorAll(selector: string): MockElement[] {
    if (this._selectorMap[selector]) return this._selectorMap[selector];
    if (selector === 'img, table, svg, hr, canvas') {
      return this.children.filter((c) =>
        ['IMG', 'TABLE', 'SVG', 'HR', 'CANVAS'].includes(c.tagName),
      );
    }
    if (selector === 'thead') {
      return this.children.filter((c) => c.tagName === 'THEAD');
    }
    if (selector === 'tbody') {
      return this.children.filter((c) => c.tagName === 'TBODY');
    }
    if (selector === 'tbody tr' || selector === 'tbody > tr') {
      const tbody = this.children.find((c) => c.tagName === 'TBODY');
      return tbody ? tbody.children.filter((c) => c.tagName === 'TR') : [];
    }
    return [];
  }

  getComputedStyleMock(): MockStyle {
    return {
      marginTop: `${this._marginTop}px`,
      marginBottom: `${this._marginBottom}px`,
      paddingTop: this.tagName === 'UL' || this.tagName === 'OL' ? '3px' : '0px',
      paddingBottom: this.tagName === 'UL' || this.tagName === 'OL' ? '7px' : '0px',
    };
  }
}

function estimateLines(text: string, charsPerLine = 92): number {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 0;
  return Math.max(1, Math.ceil(clean.length / charsPerLine));
}

function parseTopLevelBlocks(html: string): MockElement[] {
  const elements: MockElement[] = [];
  const trimmed = html.trim();
  if (!trimmed) return elements;

  let pos = 0;
  while (pos < trimmed.length) {
    const openIdx = trimmed.indexOf('<', pos);
    if (openIdx === -1) break;
    if (trimmed.startsWith('<!--', openIdx)) {
      const endComment = trimmed.indexOf('-->', openIdx + 4);
      pos = endComment === -1 ? trimmed.length : endComment + 3;
      continue;
    }

    const tagMatch = /^<([a-zA-Z0-9]+)([^>]*)>/.exec(trimmed.slice(openIdx));
    if (!tagMatch) {
      pos = openIdx + 1;
      continue;
    }

    const tagName = tagMatch[1].toLowerCase();
    const rawAttrs = tagMatch[2];
    const openEnd = openIdx + tagMatch[0].length;

    if (rawAttrs.endsWith('/') || ['br', 'hr', 'img'].includes(tagName)) {
      pos = openEnd;
      continue;
    }

    // Track balanced nested tags of same name
    let depth = 1;
    let cursor = openEnd;
    const tagRe = new RegExp(`<(\\/)?${tagName}(?:\\s[^>]*)?>`, 'gi');
    tagRe.lastIndex = openEnd;
    let closeEnd = trimmed.length;
    let m: RegExpExecArray | null;
    while ((m = tagRe.exec(trimmed)) !== null) {
      if (m[1]) {
        depth -= 1;
        if (depth === 0) {
          closeEnd = m.index + m[0].length;
          break;
        }
      } else if (!m[0].endsWith('/>')) {
        depth += 1;
      }
      cursor = m.index + m[0].length;
    }
    void cursor;

    const fullOuter = trimmed.slice(openIdx, closeEnd);
    const innerOnly = trimmed.slice(openEnd, closeEnd - `</${tagName}>`.length);
    const classMatch = /class="([^"]*)"/i.exec(rawAttrs);
    const classes = classMatch ? classMatch[1].split(/\s+/).filter(Boolean) : [];
    const attrs: Array<{ name: string; value: string }> = [];
    const attrRe = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(rawAttrs)) !== null) {
      attrs.push({ name: am[1], value: am[2] });
    }

    const plainText = innerOnly.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    elements.push(buildMeasuredElement(tagName, classes, attrs, fullOuter, innerOnly, plainText));
    pos = closeEnd;
  }

  return elements;
}

function buildMeasuredElement(
  tagName: string,
  classes: string[],
  attrs: Array<{ name: string; value: string }>,
  fullOuter: string,
  innerOnly: string,
  plainText: string,
): MockElement {
  const tag = tagName.toUpperCase();

  if (tag === 'DIV') {
    const isProtected =
      classes.includes('offer-signature-block') ||
      classes.includes('wds-doc-title-block') ||
      classes.includes('wds-recipient-block') ||
      classes.includes('pdf-avoid-break');
    const children = isProtected ? [] : parseTopLevelBlocks(innerOnly);

    let height = 24;
    let mt = 0;
    let mb = 8;
    if (classes.includes('wds-doc-title-block')) {
      height = 54;
      mb = 10;
    } else if (classes.includes('wds-recipient-block')) {
      height = 76;
      mb = 8;
    } else if (classes.includes('offer-signature-block')) {
      height = 148;
      mt = 12;
      mb = 0;
    }

    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height,
      marginTop: mt,
      marginBottom: mb,
      children,
    });
  }

  if (tag === 'H1') {
    const isBanner = classes.includes('wds-section-banner');
    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height: isBanner ? 24 : 22,
      marginTop: isBanner ? 14 : 12,
      marginBottom: isBanner ? 8 : 6,
    });
  }

  if (tag === 'H2') {
    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height: 20,
      marginTop: 11,
      marginBottom: 4,
    });
  }

  if (tag === 'P') {
    const brCount = (innerOnly.match(/<br\s*\/?>/gi) || []).length;
    const lines = Math.max(estimateLines(plainText, 92), brCount + 1);
    const height = plainText ? lines * 19 : 0;
    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height,
      marginTop: 0,
      marginBottom: 6,
    });
  }

  if (tag === 'UL' || tag === 'OL') {
    const liMatches = innerOnly.match(/<li[\s\S]*?<\/li>/gi) || [];
    const liEls = liMatches.map((liHtml) => {
      const liText = liHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const lines = estimateLines(liText, 85);
      return new MockElement({
        tagName: 'LI',
        text: liText,
        outerHTML: liHtml,
        height: lines * 19,
        marginTop: 0,
        marginBottom: 2.5,
      });
    });
    const listHeight =
      10 + liEls.reduce((sum, li, idx) => sum + li.getBoundingClientRect().height + (idx > 0 ? 2.5 : 0), 0);
    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height: listHeight,
      marginTop: 3,
      marginBottom: 7,
      children: liEls,
    });
  }

  if (tag === 'TABLE') {
    const theadMatch = /<thead[\s\S]*?<\/thead>/i.exec(innerOnly);
    const tbodyMatch = /<tbody[\s\S]*?<\/tbody>/i.exec(innerOnly);
    const theadEl = theadMatch
      ? new MockElement({
          tagName: 'THEAD',
          outerHTML: theadMatch[0],
          height: 28,
        })
      : null;

    const rowSource = tbodyMatch ? tbodyMatch[0] : innerOnly;
    const rowMatches = rowSource.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    const trEls = rowMatches.map((trHtml) => {
      const trText = trHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const lines = Math.max(1, Math.ceil(trText.length / 72));
      return new MockElement({
        tagName: 'TR',
        text: trText,
        outerHTML: trHtml,
        height: 11 + lines * 16.5,
      });
    });
    const tbodyEl = new MockElement({
      tagName: 'TBODY',
      outerHTML: tbodyMatch ? tbodyMatch[0] : `<tbody>${rowMatches.join('')}</tbody>`,
      children: trEls,
    });

    const tableHeight =
      (theadEl ? theadEl.getBoundingClientRect().height : 0) +
      trEls.reduce((acc, r) => acc + r.getBoundingClientRect().height, 0);

    return new MockElement({
      tagName: tag,
      classes,
      attrs,
      text: plainText,
      outerHTML: fullOuter,
      height: tableHeight,
      marginTop: 6,
      marginBottom: 10,
      children: [...(theadEl ? [theadEl] : []), tbodyEl],
    });
  }

  return new MockElement({
    tagName: tag,
    classes,
    attrs,
    text: plainText,
    outerHTML: fullOuter,
    height: 24,
    marginTop: 0,
    marginBottom: 6,
  });
}

function installDomEnv() {
  const prevDoc = (globalThis as unknown as { document?: unknown }).document;
  const prevWin = (globalThis as unknown as { window?: unknown }).window;

  const mockBody = {
    appendChild: () => undefined,
    removeChild: () => undefined,
  };

  (globalThis as unknown as { document: unknown }).document = {
    body: mockBody,
    createElement: (tag: string) =>
      new MockElement({
        tagName: tag,
      }),
  };

  (globalThis as unknown as { window: unknown }).window = {
    getComputedStyle: (el: MockElement) => el.getComputedStyleMock(),
  };

  return () => {
    (globalThis as unknown as { document?: unknown }).document = prevDoc;
    (globalThis as unknown as { window?: unknown }).window = prevWin;
  };
}

test('keeps heading attached to its full table instead of orphaning heading at page bottom', () => {
  const restore = installDomEnv();
  try {
    // 10 paragraphs (~250px each? No, ~25px each) filling ~630px, leaving ~214px (>140px old cap!),
    // followed by <h2>1. Employment Particulars</h2> + 11-row table (~320px).
    // Old paginator capped lookahead at 140px and orphaned the <h2> on page 1 while pushing the table to page 2!
    const introParagraphs = Array.from({ length: 24 }, (_, idx) => `<p>Intro sentence ${idx + 1}.</p>`).join('');
    const tableRows = Array.from(
      { length: 11 },
      (_, idx) => `<tr><td>Field ${idx + 1}</td><td>Value ${idx + 1}</td></tr>`,
    ).join('');
    const html = `
      ${introParagraphs}
      <h2>1. Employment Particulars</h2>
      <table class="wds-particulars-table">
        <thead><tr><th>Particulars</th><th>Details</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    `;

    const pages = paginateOfferHtml(html);
    assert.equal(pages.length, 2, 'Should produce 2 pages cleanly');
    assert.ok(
      !pages[0].includes('1. Employment Particulars'),
      'Heading must NOT be orphaned at the bottom of page 1 without its table',
    );
    assert.ok(
      pages[1].includes('1. Employment Particulars') && pages[1].includes('<table'),
      'Heading and its table must stay together on page 2',
    );
  } finally {
    restore();
  }
});

test('splits oversized multi-page table cleanly at tr boundaries with repeated thead', () => {
  const restore = installDomEnv();
  try {
    const manyRows = Array.from(
      { length: 45 },
      (_, idx) => `<tr><td>Row ${idx + 1}</td><td>Detail item ${idx + 1}</td></tr>`,
    ).join('');
    const html = `
      <table class="wds-particulars-table">
        <thead><tr><th>Column A</th><th>Column B</th></tr></thead>
        <tbody>${manyRows}</tbody>
      </table>
    `;

    const pages = paginateOfferHtml(html);
    assert.ok(pages.length >= 2, 'Oversized table should span at least 2 pages');
    for (let i = 0; i < pages.length; i += 1) {
      assert.ok(pages[i].includes('<thead>'), `Page ${i + 1} table segment must repeat <thead>`);
      assert.ok(pages[i].includes('<tbody>'), `Page ${i + 1} table segment must contain <tbody>`);
    }
  } finally {
    restore();
  }
});

test('preserves ordered list start numbering across split pages and strips trailing empty spacers', () => {
  const restore = installDomEnv();
  try {
    const filler = Array.from({ length: 30 }, (_, i) => `<p>Clause line ${i + 1}</p>`).join('');
    const items = Array.from({ length: 10 }, (_, i) => `<li>List item ${i + 1}</li>`).join('');
    const html = `${filler}<ol>${items}</ol><p><br/></p><p>&nbsp;</p>`;

    const pages = paginateOfferHtml(html);
    assert.equal(pages.length, 2);
    assert.ok(pages[1].includes('<ol start='), 'Second page continuation <ol> must preserve start attribute');
    assert.ok(
      pages.every((p) => p.replace(/<[^>]+>/g, '').trim().length > 0),
      'No blank page may be generated from trailing empty paragraphs',
    );
  } finally {
    restore();
  }
});

test('paginates White Dart Telecaller (3-4 pages) and General offer letters cleanly with zero blank pages', () => {
  const restore = installDomEnv();
  try {
    const company = createDefaultCompanySettings();
    company.signatureDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const candidate = createDefaultCandidates()[0];
    const templates = createDefaultLetterTemplates();
    const telecallerTemplate = templates.find((t) => t.code === 'WDS-OFL-TC-001')!;
    const generalTemplate = templates.find((t) => t.code === 'WDS-OFL-FT-001')!;

    const tcSalary = calculateSalaryBreakdown({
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

    const tcPipeline = renderOfferLetterPipeline({
      templateHtml: telecallerTemplate.contentHtml,
      company,
      candidate,
      employment: {
        designation: 'Telecalling Executive',
        department: 'Telecalling Services',
        employmentType: 'Full-Time',
        joiningDate: candidate.joiningDate,
        workLocation: company.defaultWorkLocation,
        workMode: company.defaultWorkMode,
        workingDays: company.defaultWorkingDays,
        workingHours: company.defaultWorkingHours,
        probationPeriod: company.defaultProbationPeriod,
        noticePeriod: company.defaultNoticePeriod,
        reportingManager: 'Sadiq, Founder & CEO',
        contractEndDate: '',
      },
      documentSettings: {
        templateId: telecallerTemplate.id,
        templateVersion: telecallerTemplate.version,
        referenceNumber: 'WDS/OFL/2026/001',
        issueDate: '2026-12-16',
        expiryDate: '2026-12-21',
        includeLogo: true,
        includeSignature: true,
        includeSalaryAnnexure: false,
        showMonthlyCTC: true,
        includeAcceptanceSection: false,
      },
      salaryBreakdown: tcSalary,
      incentivePolicy: {
        id: 'wds-inc-tc-001',
        name: 'Telecalling Executive Performance Incentive Policy',
        version: '1.0.0',
        effectiveDate: '2026-12-16',
        measurementPeriod: 'Monthly',
        targetMetrics: ['Outbound calls', 'Successful conversions'],
        primaryTargetMetric: 'Successful conversions',
        targetValue: '25 verified conversions/month',
        minimumEligibilityCriteria: 'Active employment',
        calculationMethod: 'per_verified_conversion',
        incentiveRateOrAmount: 'INR 500 per conversion',
        conversionVerificationRequirements: 'CRM verification',
        cancelledTransactionTreatment: 'Excluded',
        paymentSchedule: 'Monthly',
        maximumIncentiveLimit: '',
        status: 'Approved',
        targetEarningsAchievableConfirmed: true,
        createdAt: '2026-12-16T09:00:00.000Z',
        updatedAt: '2026-12-16T09:00:00.000Z',
      },
      compensationModel: 'fixed_plus_variable',
      disableSalaryBreakdown: true,
      requireSignatureAsset: true,
    });

    assert.equal(tcPipeline.allIssues.length, 0, JSON.stringify(tcPipeline.allIssues));
    const tcPages = paginateOfferHtml(tcPipeline.renderedHtml);
    assert.ok(tcPages.length >= 3 && tcPages.length <= 5, `Expected 3-5 pages for Telecaller template, got ${tcPages.length}`);
    for (let idx = 0; idx < tcPages.length; idx += 1) {
      const visibleText = tcPages[idx].replace(/<[^>]+>/g, '').trim();
      assert.ok(visibleText.length > 40, `Telecaller Page ${idx + 1} must not be blank`);
    }
    const tcPageWithHeading = tcPages.findIndex((p) => p.includes('1. Employment Particulars'));
    const tcPageWithTable = tcPages.findIndex((p) => p.includes('wds-particulars-table'));
    assert.equal(tcPageWithHeading, tcPageWithTable);
    const tcLastPage = tcPages[tcPages.length - 1];
    assert.ok(tcLastPage.includes('offer-signature-block'));
    assert.ok(tcLastPage.includes(company.signatoryName));
    console.log('Telecaller template page count:', tcPages.length, 'Particulars page:', tcPageWithHeading + 1);

    const salary = calculateSalaryBreakdown({
      annualCTC: 600000,
      basicPercent: 40,
      hraPercentOfBasic: 50,
      additionalAllowances: [],
    });

    const pipeline = renderOfferLetterPipeline({
      templateHtml: generalTemplate.contentHtml,
      company,
      candidate,
      employment: {
        designation: 'UI/UX Designer',
        department: 'Product Design',
        employmentType: 'Full-Time',
        joiningDate: candidate.joiningDate,
        workLocation: company.defaultWorkLocation,
        workMode: company.defaultWorkMode,
        workingDays: company.defaultWorkingDays,
        workingHours: company.defaultWorkingHours,
        probationPeriod: company.defaultProbationPeriod,
        noticePeriod: company.defaultNoticePeriod,
        reportingManager: 'Design Lead',
        contractEndDate: '',
      },
      documentSettings: {
        templateId: generalTemplate.id,
        templateVersion: generalTemplate.version,
        referenceNumber: 'WDS/OFL/2026/002',
        issueDate: '2026-12-16',
        expiryDate: '2026-12-21',
        includeLogo: true,
        includeSignature: true,
        includeSalaryAnnexure: false,
        showMonthlyCTC: true,
        includeAcceptanceSection: false,
      },
      salaryBreakdown: salary,
    });

    assert.equal(pipeline.allIssues.length, 0);
    const pages = paginateOfferHtml(pipeline.renderedHtml);

    assert.ok(pages.length >= 4 && pages.length <= 8, `Expected 4-8 pages, got ${pages.length}`);
    for (let idx = 0; idx < pages.length; idx += 1) {
      const visibleText = pages[idx].replace(/<[^>]+>/g, '').trim();
      assert.ok(visibleText.length > 40, `Page ${idx + 1} must not be blank or nearly blank`);
    }

    const pageWithHeading = pages.findIndex((p) => p.includes('1. Employment Particulars'));
    const pageWithTable = pages.findIndex((p) => p.includes('wds-particulars-table'));
    assert.ok(pageWithHeading >= 0, '1. Employment Particulars heading must be present');
    assert.equal(pageWithHeading, pageWithTable);

    const lastPage = pages[pages.length - 1];
    assert.ok(lastPage.includes('offer-signature-block'), 'Signature block must be on the final page');
    assert.ok(lastPage.includes(company.signatoryName), 'Signatory name must be intact in signature block');
    console.log(
      'General template page count:',
      pages.length,
      'Particulars page:',
      pageWithHeading + 1,
    );
  } finally {
    restore();
  }
});

test('sanitizes PDF WinAnsi text and builds clean PDF filename', () => {
  assert.equal(sanitizePdfWinAnsiText('₹4,80,000\u00a0— Annual'), 'INR 4,80,000 - Annual');
  assert.equal(
    buildOfferPdfFilename('Aarav Kulkarni', 'WDS/OFL/2026/001', 'White Dart Solutions'),
    'White_Dart_OfferLetter_Aarav_Kulkarni_WDS-OFL-2026-001.pdf',
  );
});
