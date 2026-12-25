// Paginates compiled offer HTML into discrete A4 page HTML chunks
// using a single source of truth aligned with .offer-a4-page dimensions.
// Enforces heading keep-with-next, whole-table preservation, clean TR/LI splitting,
// and intact signature blocks with CSS margin-collapse accuracy.

export const A4_PAGE_METRICS = {
  pageWidthPx: 794, // 210mm at 96 DPI
  pageHeightPx: 1122, // 297mm at 96 DPI
  horizontalPaddingPx: 72, // ~19mm left/right margins (within 18-20mm spec)
  contentWidthPx: 650, // 794 - 72 * 2
  topPaddingPx: 42,
  bottomPaddingPx: 108, // reserve footer height and a larger clear gap above it
  page1HeaderReservePx: 122,
  subsequentHeaderReservePx: 48,
  safetyBufferPx: 18,
  page1MaxBodyHeight: 864, // 1122 - 42 - 84 - 122 - 10
  subsequentMaxBodyHeight: 938, // 1122 - 42 - 84 - 48 - 10
} as const;

export interface PaginateOptions {
  page1MaxHeight?: number;
  subsequentPageMaxHeight?: number;
}

interface BlockMetrics {
  height: number;
  marginTop: number;
  marginBottom: number;
}

function getBlockMetrics(el: HTMLElement): BlockMetrics {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return {
    height: rect.height,
    marginTop: Math.max(0, parseFloat(style.marginTop) || 0),
    marginBottom: Math.max(0, parseFloat(style.marginBottom) || 0),
  };
}

function isEmptySpacerBlock(el: HTMLElement): boolean {
  const tag = el.tagName.toUpperCase();
  if (tag !== 'P' && tag !== 'DIV') return false;
  if (el.querySelector('img, table, svg, hr, canvas')) return false;
  const text = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
  return text.length === 0;
}

function isHeadingTag(tag: string): boolean {
  return tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4';
}

function isProtectedAtomicBlock(el: HTMLElement): boolean {
  return (
    el.classList.contains('offer-signature-block') ||
    el.classList.contains('offer-acceptance-block') ||
    el.classList.contains('wds-doc-title-block') ||
    el.classList.contains('wds-recipient-block') ||
    el.classList.contains('pdf-avoid-break')
  );
}

function flattenGenericWrappers(container: HTMLElement): HTMLElement[] {
  const result: HTMLElement[] = [];

  for (const child of Array.from(container.children)) {
    const el = child as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'DIV' && !isProtectedAtomicBlock(el) && el.children.length > 0) {
      result.push(...flattenGenericWrappers(el));
    } else if (!isEmptySpacerBlock(el)) {
      result.push(el);
    }
  }

  return result;
}

function serializeAttributes(el: HTMLElement, excludeNames: string[] = []): string {
  const parts: string[] = [];
  for (const attr of Array.from(el.attributes)) {
    if (excludeNames.includes(attr.name.toLowerCase())) continue;
    const escaped = attr.value.replace(/"/g, '&quot;');
    parts.push(`${attr.name}="${escaped}"`);
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function getListStartHeight(listEl: HTMLElement, maxItems = 2): number {
  const style = window.getComputedStyle(listEl);
  const pt = parseFloat(style.paddingTop) || 0;
  const pb = parseFloat(style.paddingBottom) || 0;
  const items = Array.from(listEl.children).slice(0, maxItems) as HTMLElement[];
  let h = pt + pb;
  let prevMb = 0;
  for (let i = 0; i < items.length; i += 1) {
    const m = getBlockMetrics(items[i]);
    h += (i === 0 ? 0 : Math.max(prevMb, m.marginTop)) + m.height;
    prevMb = m.marginBottom;
  }
  return h;
}

function getTableStartHeight(tableEl: HTMLElement, minRows = 2): number {
  const thead = tableEl.querySelector('thead');
  const rows = Array.from(tableEl.querySelectorAll('tbody tr')) as HTMLElement[];
  const headH = thead ? thead.getBoundingClientRect().height : 0;
  let bodyH = 0;
  for (const row of rows.slice(0, minRows)) {
    bodyH += row.getBoundingClientRect().height;
  }
  return headH + bodyH + 4;
}

/**
 * Computes the height of a heading run (`blocks[startIdx..lastHeadingIdx]`)
 * plus the content block immediately following it so headings never orphan at page bottom.
 */
function getHeadingKeepWithNextHeight(
  blocks: HTMLElement[],
  startIdx: number,
  nextPageMaxHeight: number,
): number {
  let cursor = startIdx;
  let totalHeight = 0;
  let prevMb = 0;

  while (cursor < blocks.length && isHeadingTag(blocks[cursor].tagName.toUpperCase())) {
    const m = getBlockMetrics(blocks[cursor]);
    totalHeight += (cursor === startIdx ? 0 : Math.max(prevMb, m.marginTop)) + m.height;
    prevMb = m.marginBottom;
    cursor += 1;
  }

  if (cursor >= blocks.length) {
    return totalHeight;
  }

  const nextEl = blocks[cursor];
  const nextTag = nextEl.tagName.toUpperCase();
  const nextMetrics = getBlockMetrics(nextEl);
  const gapToNext = Math.max(prevMb, nextMetrics.marginTop);

  if (nextTag === 'TABLE') {
    const fullTableTotal = totalHeight + gapToNext + nextMetrics.height;
    // Keep heading + entire table together whenever they fit together on a single page
    if (fullTableTotal <= nextPageMaxHeight) {
      return fullTableTotal;
    }
    return totalHeight + gapToNext + getTableStartHeight(nextEl, 2);
  }

  if (nextTag === 'UL' || nextTag === 'OL') {
    return totalHeight + gapToNext + getListStartHeight(nextEl, 2);
  }

  if (isProtectedAtomicBlock(nextEl)) {
    return totalHeight + gapToNext + nextMetrics.height;
  }

  return totalHeight + gapToNext + nextMetrics.height;
}

export function paginateOfferHtml(html: string, options: PaginateOptions = {}): string[] {
  if (!html || typeof document === 'undefined') {
    return [html || ''];
  }

  const page1Max = options.page1MaxHeight ?? A4_PAGE_METRICS.page1MaxBodyHeight;
  const subsequentMax = options.subsequentPageMaxHeight ?? A4_PAGE_METRICS.subsequentMaxBodyHeight;

  const measureHost = document.createElement('div');
  measureHost.className = 'offer-a4-measure-host';
  measureHost.style.position = 'fixed';
  measureHost.style.left = '-99999px';
  measureHost.style.top = '0';
  measureHost.style.width = `${A4_PAGE_METRICS.contentWidthPx}px`;
  measureHost.style.visibility = 'hidden';
  measureHost.style.pointerEvents = 'none';
  measureHost.innerHTML = html;

  document.body.appendChild(measureHost);

  try {
    const blocks = flattenGenericWrappers(measureHost);
    if (blocks.length === 0) {
      return [html];
    }

    const pages: string[] = [];
    let currentHtmlParts: string[] = [];
    let currentHeight = 0;
    let prevMarginBottom = 0;
    let pageIndex = 0;

    const getMaxHeight = (idx: number) => (idx === 0 ? page1Max : subsequentMax);

    const flushPage = () => {
      if (currentHtmlParts.length > 0) {
        pages.push(currentHtmlParts.join('\n'));
        currentHtmlParts = [];
        currentHeight = 0;
        prevMarginBottom = 0;
        pageIndex += 1;
      }
    };

    const appendBlock = (htmlChunk: string, metrics: BlockMetrics) => {
      const gap = currentHtmlParts.length === 0 ? 0 : Math.max(prevMarginBottom, metrics.marginTop);
      currentHtmlParts.push(htmlChunk);
      currentHeight += gap + metrics.height;
      prevMarginBottom = metrics.marginBottom;
    };

    const canFitBlock = (metrics: BlockMetrics, maxH: number): boolean => {
      const gap = currentHtmlParts.length === 0 ? 0 : Math.max(prevMarginBottom, metrics.marginTop);
      return currentHeight + gap + metrics.height <= maxH;
    };

    for (let i = 0; i < blocks.length; i += 1) {
      const el = blocks[i];
      const tag = el.tagName.toUpperCase();
      const metrics = getBlockMetrics(el);
      const maxH = getMaxHeight(pageIndex);
      const nextPageMaxH = getMaxHeight(pageIndex + 1);

      const isHeading = isHeadingTag(tag);

      // Keep headings attached to their associated paragraph, list, table, or nested heading
      if (isHeading && i + 1 < blocks.length && currentHtmlParts.length > 0) {
        const keepHeight = getHeadingKeepWithNextHeight(blocks, i, nextPageMaxH);
        const gapBeforeHeading = Math.max(prevMarginBottom, metrics.marginTop);
        if (currentHeight + gapBeforeHeading + keepHeight > maxH) {
          flushPage();
        }
      }

      // Avoid stranding the signature block completely alone if moving its preceding closing sentence keeps them together
      if (
        tag === 'P' &&
        i + 1 === blocks.length - 1 &&
        blocks[i + 1].classList.contains('offer-signature-block') &&
        currentHtmlParts.length > 0
      ) {
        const sigMetrics = getBlockMetrics(blocks[i + 1]);
        const gapBeforeP = Math.max(prevMarginBottom, metrics.marginTop);
        const gapBetweenPSig = Math.max(metrics.marginBottom, sigMetrics.marginTop);
        const pFitsHere = currentHeight + gapBeforeP + metrics.height <= getMaxHeight(pageIndex);
        const bothFitHere =
          currentHeight + gapBeforeP + metrics.height + gapBetweenPSig + sigMetrics.height <=
          getMaxHeight(pageIndex);
        const bothFitNext =
          metrics.height + gapBetweenPSig + sigMetrics.height <= getMaxHeight(pageIndex + 1);

        if (pFitsHere && !bothFitHere && bothFitNext) {
          flushPage();
        }
      }

      // If single block fits on current page, append it cleanly
      if (canFitBlock(metrics, getMaxHeight(pageIndex))) {
        appendBlock(el.outerHTML, metrics);
        continue;
      }

      // Handle TABLE blocks: keep intact on next page unless taller than a full page
      if (tag === 'TABLE') {
        const fitsCurrent = canFitBlock(metrics, getMaxHeight(pageIndex));
        if (fitsCurrent) {
          appendBlock(el.outerHTML, metrics);
          continue;
        }

        const fullTableFitsFreshPage = metrics.height <= getMaxHeight(pageIndex + 1);
        if (fullTableFitsFreshPage && currentHtmlParts.length > 0) {
          flushPage();
          appendBlock(el.outerHTML, metrics);
          continue;
        }

        // Split oversized multi-page table at <tr> boundaries, repeating <thead>
        const theadEl = el.querySelector('thead') as HTMLElement | null;
        const theadHtml = theadEl ? theadEl.outerHTML : '';
        const theadH = theadEl ? theadEl.getBoundingClientRect().height : 0;
        const rows = Array.from(el.querySelectorAll('tbody > tr')) as HTMLElement[];

        if (rows.length > 1) {
          const tableAttrs = serializeAttributes(el);
          const tbodyEl = el.querySelector('tbody') as HTMLElement | null;
          const tbodyAttrs = tbodyEl ? serializeAttributes(tbodyEl) : '';
          let rowBatch: string[] = [];

          const flushTableChunk = () => {
            if (rowBatch.length === 0) return;
            const chunkHtml = `<table${tableAttrs}>${theadHtml}<tbody${tbodyAttrs}>${rowBatch.join('')}</tbody></table>`;
            currentHtmlParts.push(chunkHtml);
            rowBatch = [];
          };

          if (currentHtmlParts.length > 0) {
            const firstRowH = rows[0].getBoundingClientRect().height;
            const gapBeforeTable = Math.max(prevMarginBottom, metrics.marginTop);
            if (currentHeight + gapBeforeTable + theadH + firstRowH > getMaxHeight(pageIndex)) {
              flushPage();
            }
          }

          let tableStartGap =
            currentHtmlParts.length === 0 ? 0 : Math.max(prevMarginBottom, metrics.marginTop);
          let batchHasHeader = false;

          for (const row of rows) {
            const rowH = row.getBoundingClientRect().height;
            const headerCost = batchHasHeader ? 0 : theadH + tableStartGap;
            if (
              currentHeight + headerCost + rowH > getMaxHeight(pageIndex) &&
              (rowBatch.length > 0 || currentHtmlParts.length > 0)
            ) {
              flushTableChunk();
              flushPage();
              tableStartGap = 0;
              batchHasHeader = false;
            }
            if (!batchHasHeader) {
              currentHeight += tableStartGap + theadH;
              batchHasHeader = true;
            }
            rowBatch.push(row.outerHTML);
            currentHeight += rowH;
          }

          if (rowBatch.length > 0) {
            flushTableChunk();
            prevMarginBottom = metrics.marginBottom;
          }
          continue;
        }
      }

      // Split UL / OL across pages cleanly at <li> boundaries (preserving OL numbering)
      if ((tag === 'UL' || tag === 'OL') && el.children.length > 1) {
        const listItems = Array.from(el.children) as HTMLElement[];
        const tagLower = tag.toLowerCase();
        const listAttrs = serializeAttributes(el, ['start']);
        const baseStart = tag === 'OL' ? parseInt(el.getAttribute('start') || '1', 10) || 1 : 1;
        const listStyle = window.getComputedStyle(el);
        const listPt = parseFloat(listStyle.paddingTop) || 0;
        const listPb = parseFloat(listStyle.paddingBottom) || 0;

        let batchItems: string[] = [];
        let batchStartNum = baseStart;
        let itemPrevMb = 0;

        const openListTag = (startNum: number) =>
          tag === 'OL' && startNum !== 1
            ? `<ol${listAttrs} start="${startNum}">`
            : `<${tagLower}${listAttrs}>`;

        let startGap =
          currentHtmlParts.length === 0 ? listPt : Math.max(prevMarginBottom, metrics.marginTop) + listPt;

        for (let liIdx = 0; liIdx < listItems.length; liIdx += 1) {
          const li = listItems[liIdx];
          const liMetrics = getBlockMetrics(li);
          const liGap = batchItems.length === 0 ? startGap : Math.max(itemPrevMb, liMetrics.marginTop);
          const projected = currentHeight + liGap + liMetrics.height + listPb;

          if (projected > getMaxHeight(pageIndex) && (batchItems.length > 0 || currentHtmlParts.length > 0)) {
            if (batchItems.length > 0) {
              currentHtmlParts.push(`${openListTag(batchStartNum)}${batchItems.join('')}</${tagLower}>`);
              batchItems = [];
            }
            flushPage();
            batchStartNum = baseStart + liIdx;
            startGap = listPt;
            itemPrevMb = 0;
          }

          const effectiveLiGap =
            batchItems.length === 0 ? startGap : Math.max(itemPrevMb, liMetrics.marginTop);
          batchItems.push(li.outerHTML);
          currentHeight += effectiveLiGap + liMetrics.height;
          itemPrevMb = liMetrics.marginBottom;
          startGap = 0;
        }

        if (batchItems.length > 0) {
          currentHtmlParts.push(`${openListTag(batchStartNum)}${batchItems.join('')}</${tagLower}>`);
          currentHeight += listPb;
          prevMarginBottom = metrics.marginBottom;
        }
        continue;
      }

      // Otherwise flush current page and place block on next page
      if (currentHtmlParts.length > 0) {
        flushPage();
      }
      appendBlock(el.outerHTML, metrics);
    }

    if (currentHtmlParts.length > 0) {
      pages.push(currentHtmlParts.join('\n'));
    }

    return pages.length > 0 ? pages : [html];
  } finally {
    document.body.removeChild(measureHost);
  }
}
