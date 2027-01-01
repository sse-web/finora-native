const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');

// Local date and time (toISOString would give the UTC date)
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const currentMonthId = (d = new Date()) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** "January 2027" -> "2027-01"; "All Time" -> "" */
export const monthPrefix = (id: string) => {
  const [name, year] = id.split(' ');
  const i = MONTHS.indexOf(name);
  return i < 0 ? '' : `${year}-${pad(i + 1)}`;
};

/** Current and previous two months, every month that has records, then All Time */
export const getMonthOptions = (txs: { date: string }[], now = new Date()) => {
  const set = new Set<string>();
  for (let back = 0; back < 3; back++) set.add(todayISO(new Date(now.getFullYear(), now.getMonth() - back, 1)).slice(0, 7));
  txs.forEach((t) => {
    if (/^\d{4}-(0[1-9]|1[0-2])/.test(t.date || '')) set.add(t.date.slice(0, 7));
  });
  const months = [...set].sort().reverse().map((p) => {
    const id = `${MONTHS[Number(p.slice(5)) - 1]} ${p.slice(0, 4)}`;
    return { id, label: id };
  });
  return [...months, { id: 'All Time', label: 'All Time' }];
};

/** Accepts 1000, 1000.50, 1,000 and 1,00,000. Returns NaN for anything else, such as 12,50. */
export const parseAmount = (s: string) => {
  const v = s.trim();
  const ok = /^-?(\d+(\.\d*)?|\.\d+|\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?)$/.test(v);
  return ok ? Number(v.replace(/,/g, '')) : NaN;
};

/** Converts with the app's fixed rates (rateToINR in theme/colors), not live ones */
export const convert = (n: number, from: number, to: number) => (from === to ? n : Math.round(((n * from) / to) * 100) / 100);

export const byNewest = (a: { date: string; time: string }, b: { date: string; time: string }) =>
  `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);

const day = (y: number, m: number, d: number) => new Date(y, m, d);
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
const lastDay = (y: number, m: number) => day(y, m + 1, 0);
const lastWorkday = (y: number, m: number) => {
  const d = lastDay(y, m);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1); // public holidays are not known
  return d;
};

export const paydayLabel = (mode: string) =>
  mode === 'friday' ? 'Every Friday (weekly)' : mode === 'last' ? 'Last working day' : mode === 'month-end' ? 'Last day of month'
    : mode === 'varies' ? 'It varies' : mode.startsWith('day-') ? `Day ${mode.slice(4)} of every month` : 'On the 1st';

/** Also understands the labels that older versions saved */
export const paydayId = (mode: string) =>
  ({ '1st of every month': '1st', '25th of every month': 'day-25', 'Last day of month': 'month-end', 'Every Friday (Weekly)': 'friday', set: '1st' } as Record<string, string>)[mode] || mode;

/** The budget period containing today. end is the next payday (not included). */
export function payCycle(mode: string, now = new Date()) {
  const id = paydayId(mode);
  const y = now.getFullYear(), m = now.getMonth(), today = day(y, m, now.getDate());
  let start: Date, end: Date;
  if (id === 'friday') {
    start = day(y, m, today.getDate() - ((today.getDay() + 2) % 7));
    end = day(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  } else {
    const n = id.startsWith('day-') ? Number(id.slice(4)) : 1;
    const payday = (mm: number) => (id === 'last' ? lastWorkday(y, mm) : id === 'month-end' ? lastDay(y, mm) : day(y, mm, n));
    const k = today >= payday(m) ? m : m - 1;
    start = payday(k);
    end = payday(k + 1);
  }
  return { start: todayISO(start), end: todayISO(end), daysLeft: Math.max(1, daysBetween(today, end)), days: daysBetween(start, end), weekly: id === 'friday' };
}

/** Days the average spend is spread over */
export function periodDays(prefix: string, dates: string[], now = new Date()) {
  const today = todayISO(now);
  if (!prefix) {
    const first = dates.filter((d) => d && d <= today).sort()[0];
    return first ? Math.round((Date.parse(today) - Date.parse(first)) / 86400000) + 1 : 1;
  }
  if (today.startsWith(prefix)) return now.getDate();
  return lastDay(Number(prefix.slice(0, 4)), Number(prefix.slice(5)) - 1).getDate();
}

/** Real weekly totals for a month, or the last four months for All Time */
export function chartSeries(txs: { date: string; type: string; value: number }[], prefix: string, now = new Date()) {
  const keys = [3, 2, 1, 0].map((back) => todayISO(day(now.getFullYear(), now.getMonth() - back, 1)).slice(0, 7));
  const labels = prefix ? ['1–7', '8–14', '15–21', '22+'] : keys.map((k) => MONTHS[Number(k.slice(5)) - 1].slice(0, 3));
  const inc = [0, 0, 0, 0], exp = [0, 0, 0, 0];
  txs.forEach((t) => {
    const i = prefix ? (t.date.startsWith(prefix) ? Math.min(3, Math.floor((Number(t.date.slice(8, 10)) - 1) / 7)) : -1) : keys.indexOf(t.date.slice(0, 7));
    if (i < 0 || Number.isNaN(i)) return;
    if (t.type === 'income') inc[i] += t.value;
    else if (t.type === 'expense') exp[i] += t.value;
  });
  return { labels, inc, exp };
}
