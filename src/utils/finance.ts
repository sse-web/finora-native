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
