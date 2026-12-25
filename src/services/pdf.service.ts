import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { sanitizeFilenameSegment } from '@/src/utils/formatters';
import { A4_PAGE_METRICS } from '@/src/utils/paginator';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PX_TO_MM_X = A4_WIDTH_MM / A4_PAGE_METRICS.pageWidthPx;
const PX_TO_MM_Y = A4_HEIGHT_MM / A4_PAGE_METRICS.pageHeightPx;
const PX_TO_PT = 72 / 96;

export interface PdfTextRun {
  text: string;
  xMm: number;
  yMm: number;
  fontSizePt: number;
  fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic';
}

export interface PdfLinkAnnotation {
  url: string;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}

export function buildOfferPdfFilename(
  candidateName: string,
  referenceNumber: string,
  companyDisplayName = 'WhiteDart',
): string {
  const safeCompany = sanitizeFilenameSegment(
    companyDisplayName.replace(/\s*Solutions\s*/i, '') || 'WhiteDart',
  );
  const safeName = sanitizeFilenameSegment(candidateName || 'Candidate');
  const safeRef = sanitizeFilenameSegment((referenceNumber || 'DRAFT').replace(/\//g, '-'));
  return `${safeCompany}_OfferLetter_${safeName}_${safeRef}.pdf`;
}

export function sanitizePdfWinAnsiText(raw: string): string {
  return raw
    .replace(/\u20b9/g, 'INR ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function waitForAssets(element: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Ignore decode failures
        }
      }
    }),
  );
}

function splitTextNodeByVisualLines(
  node: Text,
  range: Range,
): Array<{ text: string; rect: DOMRect }> {
  const content = node.textContent || '';
  if (!content.trim()) return [];

  range.selectNodeContents(node);
  const allRects = Array.from(range.getClientRects()).filter(
    (r) => r.width > 0.5 && r.height > 0.5,
  );
  if (allRects.length === 0) return [];

  if (allRects.length === 1) {
    return [{ text: content, rect: allRects[0] }];
  }

  // Group character indices into visual lines based on rect.top
  const lines: Array<{ text: string; rect: DOMRect }> = [];
  let lineStart = 0;

  while (lineStart < content.length) {
    // Skip leading spaces at line wraps
    while (lineStart < content.length && content[lineStart] === '\n') {
      lineStart += 1;
    }
    if (lineStart >= content.length) break;

    range.setStart(node, lineStart);
    range.setEnd(node, lineStart + 1);
    const firstCharRect = range.getBoundingClientRect();
    const lineTop = firstCharRect.top;

    // Binary search for end of current visual line
    let lo = lineStart + 1;
    let hi = content.length;
    let bestEnd = lineStart + 1;

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      range.setStart(node, lineStart);
      range.setEnd(node, mid);
      const rects = Array.from(range.getClientRects()).filter(
        (r) => r.width > 0.2 && r.height > 0.5,
      );
      const distinctLines = new Set(rects.map((r) => Math.round(r.top / 2)));
      if (distinctLines.size <= 1) {
        bestEnd = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    range.setStart(node, lineStart);
    range.setEnd(node, bestEnd);
    const lineRect = range.getBoundingClientRect();
    const segment = content.slice(lineStart, bestEnd);

    if (segment.trim() && lineRect.width > 0.5 && Math.abs(lineRect.top - lineTop) < 30) {
      lines.push({ text: segment, rect: lineRect });
    }
    lineStart = bestEnd;
  }

  return lines;
}

export function extractPageTextRuns(pageEl: HTMLElement): {
  textRuns: PdfTextRun[];
  links: PdfLinkAnnotation[];
} {
  const pageRect = pageEl.getBoundingClientRect();
  if (pageRect.width <= 0 || pageRect.height <= 0) {
    return { textRuns: [], links: [] };
  }

  const textRuns: PdfTextRun[] = [];
  const walker = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (
        parent.closest('.offer-a4-watermark') ||
        parent.closest('[aria-hidden="true"]')
      ) {
        return NodeFilter.FILTER_REJECT;
      }
      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.textContent || !node.textContent.trim()) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const range = document.createRange();
  let current = walker.nextNode();
  while (current) {
    const textNode = current as Text;
    const parentEl = textNode.parentElement;
    if (parentEl) {
      const style = window.getComputedStyle(parentEl);
      const fontSizePx = parseFloat(style.fontSize) || 13;
      const weightNum = parseInt(style.fontWeight, 10);
      const isBold = style.fontWeight === 'bold' || (!Number.isNaN(weightNum) && weightNum >= 600);
      const isItalic = style.fontStyle === 'italic' || style.fontStyle === 'oblique';
      const fontStyle: PdfTextRun['fontStyle'] =
        isBold && isItalic
          ? 'bolditalic'
          : isBold
            ? 'bold'
            : isItalic
              ? 'italic'
              : 'normal';

      const visualLines = splitTextNodeByVisualLines(textNode, range);
      for (const line of visualLines) {
        const cleaned = sanitizePdfWinAnsiText(line.text);
        if (!cleaned) continue;

        const xMm = Math.max(0, (line.rect.left - pageRect.left) * PX_TO_MM_X);
        // Place baseline near bottom of DOM line box (~80% down from top)
        const baselinePx = line.rect.top - pageRect.top + line.rect.height * 0.78;
        const yMm = Math.min(A4_HEIGHT_MM - 1, Math.max(1, baselinePx * PX_TO_MM_Y));
        const fontSizePt = Math.max(6, Math.min(28, fontSizePx * PX_TO_PT));

        textRuns.push({
          text: cleaned,
          xMm,
          yMm,
          fontSizePt,
          fontStyle,
        });
      }
    }
    current = walker.nextNode();
  }

  const links: PdfLinkAnnotation[] = [];
  for (const anchor of Array.from(pageEl.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    const href = anchor.getAttribute('href');
    if (!href) continue;
    const r = anchor.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    links.push({
      url: href,
      xMm: Math.max(0, (r.left - pageRect.left) * PX_TO_MM_X),
      yMm: Math.max(0, (r.top - pageRect.top) * PX_TO_MM_Y),
      wMm: r.width * PX_TO_MM_X,
      hMm: r.height * PX_TO_MM_Y,
    });
  }

  return { textRuns, links };
}

function normalizeClonedDomForCapture(clonedDoc: Document, clonedPage: HTMLElement): void {
  // Replace modern CSS color functions unsupported by html2canvas 1.4.x
  const styleTags = Array.from(clonedDoc.querySelectorAll('style'));
  for (const styleTag of styleTags) {
    if (styleTag.textContent && /(oklch|oklab|color-mix)\(/i.test(styleTag.textContent)) {
      styleTag.textContent = styleTag.textContent
        .replace(/oklch\([^)]+\)/gi, '#182032')
        .replace(/oklab\([^)]+\)/gi, '#182032');
    }
  }

  // Neutralize off-screen fixed positioning (e.g. OfferLetters hidden snapshot container)
  let ancestor: HTMLElement | null = clonedPage.parentElement;
  while (ancestor && ancestor !== clonedDoc.body) {
    ancestor.style.position = 'static';
    ancestor.style.left = '0px';
    ancestor.style.top = '0px';
    ancestor.style.transform = 'none';
    ancestor.style.margin = '0px';
    ancestor.style.padding = '0px';
    ancestor.style.border = 'none';
    ancestor.style.gap = '0px';
    ancestor.style.display = 'block';
    ancestor.style.width = `${A4_PAGE_METRICS.pageWidthPx}px`;
    ancestor = ancestor.parentElement;
  }

  clonedDoc.documentElement.style.margin = '0px';
  clonedDoc.documentElement.style.padding = '0px';
  clonedDoc.body.style.margin = '0px';
  clonedDoc.body.style.padding = '0px';
  clonedDoc.body.style.background = '#ffffff';

  clonedPage.style.position = 'relative';
  clonedPage.style.border = 'none';
  clonedPage.style.boxShadow = 'none';
  clonedPage.style.margin = '0px';
  clonedPage.style.width = `${A4_PAGE_METRICS.pageWidthPx}px`;
  clonedPage.style.height = `${A4_PAGE_METRICS.pageHeightPx}px`;
  clonedPage.style.minHeight = `${A4_PAGE_METRICS.pageHeightPx}px`;
  clonedPage.style.overflow = 'hidden';
}

export async function generateOfferPdfDocument(element: HTMLElement): Promise<jsPDF> {
  await waitForAssets(element);

  const rawPages = Array.from(element.querySelectorAll<HTMLElement>('.offer-a4-page'));
  const pageElements = rawPages.length > 0 ? rawPages : [element];

  // Filter out any degenerate zero-dimension node
  const validPages = pageElements.filter((pageEl) => {
    const rect = pageEl.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  if (validPages.length === 0) {
    throw new Error('No rendered A4 pages found to export.');
  }

  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    compress: true,
  });

  for (let i = 0; i < validPages.length; i += 1) {
    const pageEl = validPages[i];
    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const { textRuns, links } = extractPageTextRuns(pageEl);

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: A4_PAGE_METRICS.pageWidthPx,
      height: A4_PAGE_METRICS.pageHeightPx,
      windowWidth: A4_PAGE_METRICS.pageWidthPx,
      windowHeight: A4_PAGE_METRICS.pageHeightPx,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc, clonedTarget) => {
        normalizeClonedDomForCapture(clonedDoc, clonedTarget as HTMLElement);
      },
    });

    const imageDataUrl = canvas.toDataURL('image/png');
    pdf.addImage(imageDataUrl, 'PNG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, undefined, 'FAST');

    // Invisible selectable & searchable text layer matching DOM positions
    for (const run of textRuns) {
      pdf.setFont('helvetica', run.fontStyle);
      pdf.setFontSize(run.fontSizePt);
      pdf.text(run.text, run.xMm, run.yMm, { renderingMode: 'invisible' });
    }

    // Clickable hyperlinks
    for (const link of links) {
      pdf.link(link.xMm, link.yMm, link.wMm, link.hMm, { url: link.url });
    }
  }

  return pdf;
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const pdf = await generateOfferPdfDocument(element);
  pdf.save(filename);
}

export function triggerBrowserPrint(): void {
  window.print();
}
