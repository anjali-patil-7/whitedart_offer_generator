# OfferDesk — Offer Letter Generator

**Tagline:** Professional offers, made simple.

OfferDesk is a standalone React + TypeScript productivity tool for HR teams to manage company branding, candidate records, customizable offer letter templates, email templates, salary breakdowns, and A4 PDF offer exports entirely in the browser.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4
- **Routing & Forms:** React Router, React Hook Form
- **Rich Text & Templating:** Tiptap Rich Text Editor, Handlebars.js
- **PDF Export:** `html2pdf.js` + browser Print / Save as PDF fallback
- **Icons & Notifications:** Lucide React, Sonner
- **Persistence:** Browser `localStorage` (with JSON backup export & import)

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Core Capabilities

- **Dashboard:** Live workspace metrics (total candidates, total offers, drafts, finalized offers) and quick actions.
- **Company Settings:** Legal & display name, logo and authorized signature uploads (PNG/JPG/WEBP/SVG), registered office address, CIN/GSTIN, document defaults, and JSON backup export/import.
- **Candidates:** Add, edit, search, filter, view, delete, and launch offer generation directly from a candidate record.
- **Offer Letter & Email Template Builders:** Tiptap rich text editors with searchable Handlebars dynamic variable insertion (`{{company.*}}`, `{{candidate.*}}`, `{{employment.*}}`, `{{salary.*}}`, `{{document.*}}`, `{{signatory.*}}`), sample data previews, duplication, and default selection.
- **Generate Offer:** Split-screen configuration form + live A4 document preview, salary breakdown calculator (with Indian currency formatting and CTC in words), individual offer letter editing without altering master templates, validation prior to finalization, snapshot locking, A4 PDF download, browser print, and personalized email preparation.

## Data Storage Notice

All data (company settings, candidates, templates, and offer letters) is persisted locally in your browser's `localStorage`. Records do not synchronize across devices or browsers. Use **Export JSON** in Company Settings to create a local backup.
