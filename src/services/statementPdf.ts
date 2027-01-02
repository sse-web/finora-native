import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset';
import type { ImageSourcePropType } from 'react-native';
import type { Transaction } from '../types';

export interface StatementPdfInput {
  profileName: string;
  accountsLabel: string;
  periodLabel: string;
  dateRangeLabel: string;
  generatedOn: string;
  totalIn: string;
  totalOut: string;
  netAmount: string;
  appIconDataUri?: string;
  transactions: {
    id: string;
    date: string;
    monthKey: string;
    monthLabel: string;
    description: string;
    category: string;
    account: string;
    amountDisplay: string;
    type: Transaction['type'];
    rawIn: number;
    rawOut: number;
  }[];
  formatShort: (n: number) => string;
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Resolves the user's currently selected Finora app icon asset (require(...))
 * into an inline base64 data URI so the exported PDF always displays the latest
 * Finora app icon instead of a hardcoded placeholder badge.
 */
export async function resolveAppIconDataUri(iconSource: ImageSourcePropType): Promise<string | undefined> {
  try {
    if (typeof iconSource !== 'number') return undefined;
    const asset = Asset.fromModule(iconSource);
    await asset.downloadAsync();
    const uri = asset.localUri || asset.uri;
    if (!uri) return undefined;
    const b64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    if (!b64) return undefined;
    return `data:image/png;base64,${b64}`;
  } catch {
    return undefined;
  }
}

export function buildStatementHtml(data: StatementPdfInput): string {
  const groups = new Map<
    string,
    { label: string; inc: number; exp: number; rows: StatementPdfInput['transactions'] }
  >();

  for (const row of data.transactions) {
    const existing = groups.get(row.monthKey) || {
      label: row.monthLabel,
      inc: 0,
      exp: 0,
      rows: [],
    };
    existing.inc += row.rawIn;
    existing.exp += row.rawOut;
    existing.rows.push(row);
    groups.set(row.monthKey, existing);
  }

  const brandIconHtml = data.appIconDataUri
    ? `<img class="brand-icon" src="${data.appIconDataUri}" alt="Finora" />`
    : `<div class="brand-badge">F</div>`;

  const sectionsHtml =
    groups.size === 0
      ? `<div style="text-align:center;color:#64748B;padding:32px 0;font-size:13px;">No transactions recorded in this period.</div>`
      : Array.from(groups.values())
          .map(
            (g) => `
      <div class="month-block">
        <div class="month-head">
          <span class="month-title">${escapeHtml(g.label)}</span>
          <span class="month-totals">
            <span class="inc">${escapeHtml(data.formatShort(g.inc))}</span>
            <span class="exp" style="margin-left:10px;">-${escapeHtml(data.formatShort(g.exp).replace(/^-/, ''))}</span>
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:16%;">Date</th>
              <th style="width:30%;">Description</th>
              <th style="width:18%;">Category</th>
              <th style="width:18%;">Account</th>
              <th style="width:18%;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${g.rows
              .map(
                (r) => `
              <tr>
                <td>${escapeHtml(r.date)}</td>
                <td>${escapeHtml(r.description)}</td>
                <td>${escapeHtml(r.category)}</td>
                <td>${escapeHtml(r.account)}</td>
                <td style="text-align:right;font-weight:700;color:${
                  r.type === 'income' ? '#0F7653' : r.type === 'expense' ? '#DC2626' : '#475569'
                };">${escapeHtml(r.amountDisplay)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`
          )
          .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 28px; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; margin: 0; padding: 0; }
    .top { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; border-bottom: 1.5px solid #0F172A; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-icon { width: 34px; height: 34px; border-radius: 9px; object-fit: cover; display: block; }
    .brand-badge { width: 34px; height: 34px; border-radius: 9px; background: #0F7653; color: #FFFFFF; font-weight: 900; font-size: 18px; display: flex; align-items: center; justify-content: center; }
    .brand-name { font-size: 20px; font-weight: 800; color: #0F172A; }
    .doc-title { text-align: right; }
    .doc-title h1 { margin: 0; font-size: 20px; font-weight: 800; }
    .doc-title p { margin: 2px 0 0; font-size: 12px; color: #64748B; }
    .meta { display: flex; justify-content: space-between; margin: 14px 0; font-size: 11px; }
    .meta-label { color: #64748B; margin-bottom: 3px; }
    .meta-val { font-weight: 700; color: #0F172A; font-size: 12px; }
    .summary { display: flex; background: #F6F8F7; border-radius: 10px; padding: 12px 14px; margin-bottom: 20px; }
    .sum-col { flex: 1; }
    .sum-label { font-size: 10px; color: #64748B; margin-bottom: 4px; }
    .sum-val { font-size: 14px; font-weight: 800; }
    .inc { color: #0F7653; }
    .exp { color: #DC2626; }
    .month-block { margin-bottom: 18px; }
    .month-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .month-title { font-size: 13px; font-weight: 800; color: #0F172A; }
    .month-totals { font-size: 11px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { text-align: left; background: #F1F5F4; color: #334155; padding: 7px 8px; font-weight: 700; border-bottom: 1px solid #E2E8F0; }
    td { padding: 7px 8px; border-bottom: 1px solid #F1F5F9; color: #1E293B; }
    .footer { margin-top: 36px; padding-top: 10px; border-top: 1px solid #E2E8F0; display: flex; justify-content: space-between; font-size: 10px; color: #94A3B8; }
  </style>
</head>
<body>
  <div class="top">
    <div class="brand">
      ${brandIconHtml}
      <div class="brand-name">Finora</div>
    </div>
    <div class="doc-title">
      <h1>Statement</h1>
      <p>${escapeHtml(data.periodLabel)}</p>
    </div>
  </div>

  <div class="meta">
    <div>
      <div class="meta-label">Profile</div>
      <div class="meta-val">${escapeHtml(data.profileName)}</div>
    </div>
    <div>
      <div class="meta-label">Accounts</div>
      <div class="meta-val">${escapeHtml(data.accountsLabel)}</div>
    </div>
    <div style="text-align:right;">
      <div class="meta-label">Generated on</div>
      <div class="meta-val">${escapeHtml(data.generatedOn)}</div>
    </div>
  </div>

  <div class="summary">
    <div class="sum-col">
      <div class="sum-label">Income</div>
      <div class="sum-val inc">${escapeHtml(data.totalIn)}</div>
    </div>
    <div class="sum-col">
      <div class="sum-label">Expense</div>
      <div class="sum-val exp">${escapeHtml(data.totalOut)}</div>
    </div>
    <div class="sum-col">
      <div class="sum-label">Net</div>
      <div class="sum-val">${escapeHtml(data.netAmount)}</div>
    </div>
    <div class="sum-col">
      <div class="sum-label">Transactions</div>
      <div class="sum-val">${data.transactions.length}</div>
    </div>
  </div>

  ${sectionsHtml}

  <div class="footer">
    <span>A personal record made with Finora. Not a bank statement or a tax document.</span>
    <span>Page 1 of 1</span>
  </div>
</body>
</html>`;
}

export async function exportStatementPdf(
  data: StatementPdfInput,
  iconSource?: ImageSourcePropType
): Promise<boolean> {
  const appIconDataUri =
    data.appIconDataUri || (iconSource ? await resolveAppIconDataUri(iconSource) : undefined);
  const html = buildStatementHtml({ ...data, appIconDataUri });
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export Finora Statement PDF',
      UTI: 'com.adobe.pdf',
    });
    return true;
  }
  return false;
}
