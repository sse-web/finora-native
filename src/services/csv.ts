import { parseAmount } from '../utils/finance';

export const CSV_HEADER = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Currency', 'Account', 'To Account', 'Time', 'Description', 'Labels'];

export const toCsv = (rows: string[][]) => rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');

/** Handles quoted fields, including commas, quotes and line breaks inside them */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === ',' || c === '\n') {
      row.push(cell.trim());
      cell = '';
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  return rows;
}

const validDate = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
};

/** Reads the app's own export (by header names) or plain Title,Amount,Category,Date rows */
export function readCsv(text: string, today: string) {
  const rows = parseCsv(text);
  const head = (rows[0] || []).map((h) => h.toLowerCase());
  const hasHeader = head.includes('title') && head.includes('amount');
  const cols = hasHeader ? head : ['title', 'amount', 'category', 'date'];
  let skipped = 0;
  const items = rows.slice(hasHeader ? 1 : 0).flatMap((r) => {
    const get = (name: string) => r[cols.indexOf(name)] || '';
    const amount = parseAmount(get('amount'));
    const date = get('date') || today;
    const type = (get('type') || 'expense').toLowerCase();
    if (!(amount > 0) || !validDate(date) || !['expense', 'income', 'transfer'].includes(type)) {
      skipped++;
      return [];
    }
    return [{
      title: get('title') || 'Imported Item',
      amount,
      date,
      type: type as 'expense' | 'income' | 'transfer',
      category: get('category') || 'Others',
      currency: get('currency'),
      account: get('account'),
      toAccount: get('to account'),
      time: get('time') || '12:00',
      description: get('description') || 'Imported from CSV',
      labels: get('labels') ? get('labels').split(';').filter(Boolean) : ['Imported'],
    }];
  });
  return { items, skipped };
}
