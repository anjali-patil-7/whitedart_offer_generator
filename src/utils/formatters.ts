import { CurrencyCode } from '@/src/types';

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; symbol: string; unitName: string }> = {
  INR: { locale: 'en-IN', symbol: '₹', unitName: 'Rupees' },
  USD: { locale: 'en-US', symbol: '$', unitName: 'Dollars' },
  EUR: { locale: 'en-IE', symbol: '€', unitName: 'Euros' },
  GBP: { locale: 'en-GB', symbol: '£', unitName: 'Pounds' },
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${cfg.symbol}${safeAmount.toLocaleString(cfg.locale)}`;
  }
}

export function formatNumberLocale(amount: number, currency: CurrencyCode = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const locale = CURRENCY_CONFIG[currency]?.locale || 'en-IN';
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(safeAmount);
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(' ');
}

export function numberToCurrencyWords(amount: number, currency: CurrencyCode = 'INR'): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  const unit = CURRENCY_CONFIG[currency]?.unitName || 'Rupees';
  if (safe === 0) return `${unit} Zero Only`;

  if (currency === 'INR') {
    const crores = Math.floor(safe / 10000000);
    const lakhs = Math.floor((safe % 10000000) / 100000);
    const thousands = Math.floor((safe % 100000) / 1000);
    const remainder = safe % 1000;

    const parts: string[] = [];
    if (crores > 0) parts.push(`${numberToPlainWordsWestern(crores)} Crore`);
    if (lakhs > 0) parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
    if (thousands > 0) parts.push(`${twoDigitsToWords(thousands)} Thousand`);
    if (remainder > 0) parts.push(threeDigitsToWords(remainder));

    return `${unit} ${parts.join(' ').trim()} Only`;
  }

  return `${numberToPlainWordsWestern(safe)} ${unit} Only`;
}

function numberToPlainWordsWestern(n: number): string {
  if (n === 0) return 'Zero';
  const scales = ['', 'Thousand', 'Million', 'Billion'];
  let remaining = n;
  let scaleIdx = 0;
  const parts: string[] = [];

  while (remaining > 0 && scaleIdx < scales.length) {
    const chunk = remaining % 1000;
    if (chunk > 0) {
      const chunkWords = threeDigitsToWords(chunk);
      parts.unshift(scales[scaleIdx] ? `${chunkWords} ${scales[scaleIdx]}` : chunkWords);
    }
    remaining = Math.floor(remaining / 1000);
    scaleIdx += 1;
  }

  return parts.join(' ').trim();
}

export function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function addDaysToISODate(isoDate: string, days: number): string {
  const base = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function sanitizeFilenameSegment(value: string): string {
  return (
    value
      .trim()
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'Document'
  );
}

export function formatFullAddress(parts: Array<string | undefined>): string {
  return parts
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(', ');
}

export function validateImageFile(
  file: File,
  maxSizeMB = 1.5,
): { valid: boolean; error?: string } {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a PNG, JPG, WEBP, or SVG file.',
    };
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image exceeds ${maxSizeMB} MB limit. Please choose a smaller file.`,
    };
  }
  return { valid: true };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
