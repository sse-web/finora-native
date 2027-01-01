type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (): never => {
  throw new Error('Invalid backup');
};

/** Checks a list, fills missing text fields and rejects bad numbers. A missing list becomes empty. */
const list = (v: unknown, text: string[] = [], nums: string[] = []): Obj[] => {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return fail();
  return v.map((item) => {
    if (!isObj(item) || typeof item.id !== 'string') return fail();
    const out: Obj = { ...item };
    text.forEach((k) => {
      if (out[k] === undefined || out[k] === null) out[k] = '';
      else if (typeof out[k] !== 'string') fail();
    });
    nums.forEach((k) => {
      if (typeof out[k] !== 'number' || !Number.isFinite(out[k])) fail();
    });
    return out;
  });
};
const strings = (v: unknown): string[] => (v == null ? [] : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : fail());
const cats = (v: unknown) => list(v, ['name', 'icon', 'bg', 'text', 'hex']);

/** Returns a cleaned copy of a backup laid over the defaults, or throws */
export function validateBackup<T extends Obj>(raw: unknown, defaults: T): T {
  if (!isObj(raw) || !Array.isArray(raw.profiles) || !raw.profiles.length) return fail();
  const base = (defaults as Obj).profiles[0];
  const profiles = raw.profiles.map((p: unknown): Obj => {
    if (!isObj(p) || typeof p.id !== 'string' || typeof p.name !== 'string') return fail();
    const accounts = list(p.accounts, ['name', 'type', 'holder', 'number', 'colorId', 'icon'], ['initialBalance']).map((a) => ({
      ...a,
      shapeId: a.shapeId ?? 'squircle',
      isOwed: a.isOwed ?? false,
      isDefault: a.isDefault ?? false,
      countInTotal: a.countInTotal ?? true,
      excluded: a.excluded ?? false,
      archived: a.archived ?? false,
      instalments: list(a.instalments, ['title'], ['total', 'months', 'paidMonths']),
    }));
    if (!accounts.length) fail();
    const transactions = list(p.transactions, ['title', 'category', 'accountId', 'description', 'date', 'time', 'attachmentName'], ['amount']).map((t) => {
      if (!['expense', 'income', 'transfer'].includes(t.type)) fail();
      return { ...t, labels: strings(t.labels) };
    });
    return {
      ...p,
      currencyCode: typeof p.currencyCode === 'string' ? p.currencyCode : base.currencyCode,
      paydayMode: typeof p.paydayMode === 'string' ? p.paydayMode : base.paydayMode,
      monthlyBudget: Number.isFinite(p.monthlyBudget) ? p.monthlyBudget : base.monthlyBudget,
      accounts,
      transactions,
      goals: list(p.goals, ['name', 'icon', 'bg', 'text'], ['saved', 'target']),
      recurring: list(p.recurring, ['title', 'category', 'accountId', 'cycle'], ['amount']),
      templates: list(p.templates, ['title', 'category', 'accountId'], ['amount']),
      lendBorrow: list(p.lendBorrow, ['person', 'kind', 'note'], ['amount']),
      assets: list(p.assets, ['name'], ['value']),
      loans: list(p.loans, ['name'], ['remaining', 'emi']),
      labels: strings(p.labels),
      customExpenseCats: cats(p.customExpenseCats),
      customIncomeCats: cats(p.customIncomeCats),
    };
  });
  const d = defaults as Obj;
  const active = profiles.find((p) => p.id === raw.activeProfileId) ?? profiles[0];
  const accounts = active.accounts as Obj[];
  const merged = (k: string) => ({ ...d[k], ...(isObj(raw[k]) ? raw[k] : {}) });
  return {
    ...d,
    ...raw,
    profiles,
    activeProfileId: active.id,
    selectedAccountId: accounts.some((a) => a.id === raw.selectedAccountId) ? raw.selectedAccountId : accounts[0].id,
    homeWidgets: merged('homeWidgets'),
    prefs: merged('prefs'),
    backupSettings: merged('backupSettings'),
    addTxDraft: d.addTxDraft,
    editingTxId: null,
    editingAccountId: null,
  } as unknown as T;
}
