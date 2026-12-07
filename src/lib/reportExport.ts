import type { ActionStep, ProblemCategory, UrgencyState, VerifiedResource } from '@/types';

export interface PrintableReportInput {
  title: string;
  problemSummary: string;
  category: ProblemCategory;
  urgency: UrgencyState;
  actionSteps: ActionStep[];
  resources: VerifiedResource[];
  grievance?: {
    subject: string;
    narrative: string;
    state?: string;
    district?: string;
    locality?: string;
    suggestedAuthority?: string;
    portalName?: string;
    portalUrl?: string;
    officialReferenceNumber?: string;
  };
  generatedAtIso?: string;
  language?: 'en' | 'hi';
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildPrintableReportHtml(input: PrintableReportInput): string {
  const dateStr = new Date(input.generatedAtIso ?? new Date().toISOString()).toLocaleString(
    input.language === 'hi' ? 'hi-IN' : 'en-IN',
  );

  const stepsHtml = input.actionSteps
    .map(
      (s) => `
      <li style="margin-bottom: 10px;">
        <strong>${escapeHtml(String(s.stepNumber))}. ${escapeHtml(s.title)}</strong><br/>
        <span>${escapeHtml(s.summary)}</span>
      </li>`,
    )
    .join('');

  const resourcesHtml = input.resources
    .map(
      (r) => `
      <li style="margin-bottom: 8px;">
        <strong>${escapeHtml(r.name)}</strong> (${escapeHtml(r.jurisdiction)})<br/>
        ${r.helplineNumber ? `Helpline: <strong>${escapeHtml(r.helplineNumber)}</strong> &middot; ` : ''}
        Official URL: ${escapeHtml(r.officialUrl)}<br/>
        <span style="color:#475569;font-size:13px;">${escapeHtml(
          input.language === 'hi' ? r.descriptionHi : r.descriptionEn,
        )}</span>
      </li>`,
    )
    .join('');

  const grievanceHtml = input.grievance
    ? `
    <section style="margin-top: 24px; border-top: 1px solid #cbd5e1; padding-top: 16px;">
      <h2 style="font-size: 16px; margin-bottom: 8px;">Prepared Grievance Draft</h2>
      <p><strong>Subject:</strong> ${escapeHtml(input.grievance.subject)}</p>
      <p><strong>Location:</strong> ${escapeHtml(
        [input.grievance.locality, input.grievance.district, input.grievance.state]
          .filter(Boolean)
          .join(', ') || 'Not specified',
      )}</p>
      ${
        input.grievance.suggestedAuthority
          ? `<p><strong>Suggested Authority:</strong> ${escapeHtml(input.grievance.suggestedAuthority)}</p>`
          : ''
      }
      ${
        input.grievance.portalName
          ? `<p><strong>Official Portal:</strong> ${escapeHtml(input.grievance.portalName)} (${escapeHtml(input.grievance.portalUrl ?? '')})</p>`
          : ''
      }
      ${
        input.grievance.officialReferenceNumber
          ? `<p><strong>Citizen-Recorded Official Reference #:</strong> ${escapeHtml(input.grievance.officialReferenceNumber)}</p>`
          : ''
      }
      <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:8px;white-space:pre-wrap;margin-top:8px;">${escapeHtml(input.grievance.narrative)}</div>
    </section>`
    : '';

  return `<!doctype html>
<html lang="${input.language === 'hi' ? 'hi' : 'en'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(input.title)} — civic. Solution Report</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    body {
      font-family: 'Inter', 'Noto Sans Devanagari', system-ui, sans-serif;
      color: #0f172a;
      max-width: 780px;
      margin: 28px auto;
      padding: 0 20px;
      line-height: 1.6;
    }
    h1 { font-size: 22px; margin-bottom: 4px; }
    h2 { font-size: 16px; margin-top: 20px; margin-bottom: 8px; color: #1e293b; }
    .meta { font-size: 13px; color: #475569; margin-bottom: 18px; }
    .disclaimer {
      font-size: 12px;
      color: #475569;
      background: #f1f5f9;
      padding: 10px 12px;
      border-radius: 6px;
      margin-top: 24px;
    }
    @media print {
      body { margin: 12px; }
    }
  </style>
</head>
<body>
  <header>
    <div style="font-size:13px;font-weight:700;color:#2563eb;">civic. — Solution & Guidance Report</div>
    <h1>${escapeHtml(input.title)}</h1>
    <div class="meta">
      <strong>Category:</strong> ${escapeHtml(input.category)} &nbsp;|&nbsp;
      <strong>Urgency:</strong> ${escapeHtml(input.urgency)} &nbsp;|&nbsp;
      <strong>Date:</strong> ${escapeHtml(dateStr)}
    </div>
  </header>

  <section>
    <h2>Problem Summary</h2>
    <p style="white-space:pre-wrap;">${escapeHtml(input.problemSummary)}</p>
  </section>

  ${
    input.actionSteps.length > 0
      ? `<section>
          <h2>Three Practical Action Steps</h2>
          <ol style="padding-left:20px;">${stepsHtml}</ol>
        </section>`
      : ''
  }

  ${
    input.resources.length > 0
      ? `<section>
          <h2>Verified Official Resources</h2>
          <ul style="padding-left:20px;">${resourcesHtml}</ul>
        </section>`
      : ''
  }

  ${grievanceHtml}

  <div class="disclaimer">
    civic. is an independent citizen assistance platform, not an official government application. Review all details and submit complaints directly on official government portals.
  </div>
</body>
</html>`;
}

/**
 * Triggers browser print-to-PDF using a hidden sandboxed iframe (avoids window.open popup blocks).
 */
export function printSolutionReport(input: PrintableReportInput): void {
  const html = buildPrintableReportHtml(input);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.srcdoc = html;

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        iframe.remove();
      }, 1500);
    }
  };

  document.body.appendChild(iframe);
}

/**
 * Downloads a standalone UTF-8 HTML report file that opens cleanly in any browser or PDF viewer.
 */
export function downloadSolutionReportHtml(input: PrintableReportInput): void {
  const html = buildPrintableReportHtml(input);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeSlug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  anchor.href = url;
  anchor.download = `civic-report-${safeSlug || 'solution'}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
