import { convert, currentMonthId, monthPrefix, byNewest, chartSeries, payCycle, periodDays, nowTime, todayISO } from '../utils/finance';
import { useTheme } from './ThemeContext';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import { validateBackup } from '../services/validateBackup';
import { detectCityAndWeather, fetchLiveWeatherForCity } from '../services/weatherAmbient';
import { writeAutoBackupFile } from '../services/autoBackup';
import { fetchLiveExchangeRates } from '../services/exchangeRates';
import { FinoraNative } from '../../modules/finora-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ACCOUNT_COLORS,
  CURRENCIES,
  DEFAULT_EXPENSE_CATS,
  DEFAULT_INCOME_CATS,
} from '../theme/colors';
import type {
  Account,
  AddTxDraft,
  CategoryMeta,
  CurrencyMeta,
  Phase2Config,
  ProfileData,
  QuickTemplate,
  RecurringBill,
  RootState,
  ScreenName,
  Transaction,
} from '../types';

const STORAGE_KEY = '@finora_native_v1';
const RECOVERY_KEY = '@finora_native_recovery_v1';
const DAMAGED_KEY = '@finora_native_damaged_v1';

export const DEFAULT_PHASE2: Phase2Config = {
  addedWidgets: {
    'financial-summary': true,
    'quick-add': true,
    'recent-tx': true,
    'today-widget': true,
  },
  formats: {
    language: 'English',
    calendarFormat: 'Same as app language',
    weekStart: 'Monday',
    monthStartDay: 1,
    monthLastWorkingDay: false,
    fyStartMonth: 'April',
    shortAmounts: false,
    allowDecimals: true,
    hideKeyboard: false,
    pickerStyle: 'sheet',
    outlinedPills: false,
    largePills: false,
    autofill: {
      enabled: true,
      names: true,
      amount: true,
      txType: true,
      account: true,
      category: true,
      description: true,
      labels: true,
      place: false,
      person: false,
    },
  },
  navBar: {
    customEnabled: false,
    style: 'Material You',
    align: 'Center',
    fabPos: 'Default FAB',
    itemContent: 'Icon and label',
    labelVisibility: 'Always show',
    labelPos: 'Below',
    indicatorShape: 'Full pill',
    selectedStyle: 'Translucent',
    barBg: 'Solid',
    barOpacity: 100,
    barHeight: 68,
    destinations: ['home', 'accounts', 'reports', 'search'],
  },
  homeLayout: {
    balanceStyle: 'Bold',
    overviewStyle: 'Glance',
  },
  profileShortcuts: ['hide-amounts', 'data-backup', 'export', 'customize'],
  iconStyle: {
    filled: false,
    weight: 400,
    opticalSize: 24,
    grade: 0,
    shape: 'Squircle',
  },
  txRowLayout: {
    showDate: true,
    showTime: false,
    showAccount: true,
    showLabels: true,
    showBudget: false,
    showLendBorrow: false,
    showPlaces: false,
    showPeople: false,
    showImageIndicator: true,
    showExcludedIndicator: true,
    compactRows: false,
  },
  exchangeRates: [
    { id: 'er-1', from: 'USD', to: 'INR', rate: 84.5, updated: 'Today' },
    { id: 'er-2', from: 'EUR', to: 'INR', rate: 91.2, updated: 'Today' },
    { id: 'er-3', from: 'GBP', to: 'INR', rate: 107.8, updated: 'Today' },
    { id: 'er-4', from: 'AED', to: 'INR', rate: 23.0, updated: 'Today' },
  ],
  security: {
    fingerprint: false,
    pinEnabled: false,
    pinCode: '',
    reminderLead: 'Same day · 8:00 PM',
    budgetAlerts: true,
    quietHours: false,
    quietStart: '22:00',
    quietEnd: '08:00',
    vibration: true,
  },
  labs: {
    hideWidgetAmounts: false,
    widgetBgOpacity: 95,
  },
  ambient: {
    enabled: true,
    mode: 'auto',
    intensity: 'balanced',
    liveWeatherEnabled: true,
    city: '',
    lat: null,
    lon: null,
    lastWeatherCode: null,
    lastTempC: null,
    lastWeatherLabel: '',
    lastFetchedAt: 0,
  },
};

export function mergePhase2(saved?: Partial<Phase2Config>): Phase2Config {
  if (!saved) return DEFAULT_PHASE2;
  return {
    addedWidgets: { ...DEFAULT_PHASE2.addedWidgets, ...(saved.addedWidgets || {}) },
    formats: {
      ...DEFAULT_PHASE2.formats,
      ...(saved.formats || {}),
      autofill: {
        ...DEFAULT_PHASE2.formats.autofill,
        ...(saved.formats?.autofill || {}),
      },
    },
    navBar: {
      ...DEFAULT_PHASE2.navBar,
      ...(saved.navBar || {}),
      destinations:
        saved.navBar?.destinations && saved.navBar.destinations.length >= 2
          ? saved.navBar.destinations
          : DEFAULT_PHASE2.navBar.destinations,
    },
    homeLayout: { ...DEFAULT_PHASE2.homeLayout, ...(saved.homeLayout || {}) },
    profileShortcuts:
      saved.profileShortcuts && saved.profileShortcuts.length > 0
        ? saved.profileShortcuts
        : DEFAULT_PHASE2.profileShortcuts,
    iconStyle: { ...DEFAULT_PHASE2.iconStyle, ...(saved.iconStyle || {}) },
    txRowLayout: { ...DEFAULT_PHASE2.txRowLayout, ...(saved.txRowLayout || {}) },
    exchangeRates:
      Array.isArray(saved.exchangeRates) && saved.exchangeRates.length > 0
        ? saved.exchangeRates
        : DEFAULT_PHASE2.exchangeRates,
    security: { ...DEFAULT_PHASE2.security, ...(saved.security || {}) },
    labs: { ...DEFAULT_PHASE2.labs, ...(saved.labs || {}) },
    ambient: { ...DEFAULT_PHASE2.ambient, ...(saved.ambient || {}) },
  };
}

export function createProfileData(name: string, currencyCode = 'INR', withSample = true): ProfileData {
  const now = Date.now();
  if (!withSample) {
    return {
      id: 'prof-' + now,
      name,
      currencyCode,
      paydayMode: '1st',
      monthlyBudget: 20000,
      accounts: [
        {
          id: 'acc-bank-' + now, name: 'Bank', type: 'Bank', currencyCode, holder: name,
          number: '0001', initialBalance: 0, isOwed: false, colorId: 'ocean', shapeId: 'squircle',
          icon: 'business-outline', isDefault: true, countInTotal: true, excluded: false, archived: false, instalments: [],
        },
        {
          id: 'acc-cash-' + now, name: 'Cash', type: 'Cash', currencyCode, holder: name,
          number: 'Wallet', initialBalance: 0, isOwed: false, colorId: 'emerald', shapeId: 'leaf',
          icon: 'cash-outline', isDefault: false, countInTotal: true, excluded: false, archived: false, instalments: [],
        },
      ],
      transactions: [],
      goals: [],
      recurring: [],
      templates: [],
      lendBorrow: [],
      assets: [],
      loans: [],
      labels: ['Work', 'Personal', 'Family', 'Travel', 'Reimbursable'],
      customExpenseCats: [],
      customIncomeCats: [],
    };
  }

  // Sample dates follow today: this month (never before the 1st) and last month
  const [year, month, dayOfMonth] = todayISO().split('-').map(Number);
  const thisMonth = (back: number) => todayISO(new Date(year, month - 1, Math.max(1, dayOfMonth - back)));
  const lastMonth = (d: number) => todayISO(new Date(year, month - 2, Math.min(d, new Date(year, month - 1, 0).getDate())));

  return {
    id: 'prof-main',
    name: name || 'Ayesha Khan',
    currencyCode,
    paydayMode: '1st',
    monthlyBudget: 30000,
    accounts: [
      {
        id: 'acc-bank', name: 'Bank', type: 'Bank', currencyCode, holder: name || 'Ayesha Khan',
        number: '4287', initialBalance: 38500, isOwed: false, colorId: 'ocean', shapeId: 'squircle',
        icon: 'business-outline', isDefault: true, countInTotal: true, excluded: false, archived: false, instalments: [],
      },
      {
        id: 'acc-cash', name: 'Cash', type: 'Cash', currencyCode, holder: name || 'Ayesha Khan',
        number: 'Wallet', initialBalance: 4200, isOwed: false, colorId: 'emerald', shapeId: 'leaf',
        icon: 'cash-outline', isDefault: false, countInTotal: true, excluded: false, archived: false, instalments: [],
      },
      {
        id: 'acc-cc', name: 'Credit card', type: 'Credit card', currencyCode, holder: name || 'Ayesha Khan',
        number: '9914', initialBalance: 3450, isOwed: true, colorId: 'violet', shapeId: 'circle',
        icon: 'card-outline', isDefault: false, countInTotal: true, excluded: false, archived: false,
        instalments: [{ id: 'emi-1', title: 'Noise-Cancelling Headphones', total: 12000, months: 6, paidMonths: 2 }],
      },
    ],
    transactions: [
      { id: 'tx-1', title: 'Starbucks Coffee', category: 'Food', type: 'expense', amount: 380, accountId: 'acc-bank', description: 'Iced latte', date: thisMonth(0), time: '10:24', attachmentName: 'starbucks_receipt.jpg', labels: ['Personal'] },
      { id: 'tx-2', title: 'Uber Ride', category: 'Transport', type: 'expense', amount: 245, accountId: 'acc-bank', description: 'City commute', date: thisMonth(0), time: '09:15', attachmentName: '', labels: ['Work'] },
      { id: 'tx-3', title: 'Monthly Salary', category: 'Salary', type: 'income', amount: 65000, accountId: 'acc-bank', description: 'Monthly payroll', date: thisMonth(1), time: '08:30', attachmentName: '', labels: ['Work'] },
      { id: 'tx-4', title: 'Fresh Mart Groceries', category: 'Groceries', type: 'expense', amount: 2840, accountId: 'acc-bank', description: 'Weekly essentials', date: thisMonth(1), time: '18:45', attachmentName: 'grocery_bill.pdf', labels: ['Family'] },
      { id: 'tx-5', title: 'Netflix Subscription', category: 'Entertainment', type: 'expense', amount: 649, accountId: 'acc-cc', description: 'Standard plan', date: thisMonth(2), time: '20:15', attachmentName: '', labels: ['Personal'] },
      { id: 'tx-6', title: 'Street Snacks', category: 'Food', type: 'expense', amount: 180, accountId: 'acc-cash', description: 'Evening tea', date: thisMonth(2), time: '17:30', attachmentName: '', labels: [] },
      { id: 'tx-7', title: 'Apollo Pharmacy', category: 'Health', type: 'expense', amount: 920, accountId: 'acc-cc', description: 'Vitamins', date: thisMonth(7), time: '14:20', attachmentName: 'pharmacy_slip.png', labels: ['Family'] },
      { id: 'tx-8', title: 'Electricity Bill', category: 'Utilities', type: 'expense', amount: 2150, accountId: 'acc-bank', description: 'Power bill', date: thisMonth(13), time: '11:10', attachmentName: '', labels: ['Family'] },
      { id: 'tx-9', title: 'Winter Jacket', category: 'Shopping', type: 'expense', amount: 3499, accountId: 'acc-cc', description: 'Mall purchase', date: thisMonth(19), time: '16:40', attachmentName: '', labels: ['Personal'] },
      { id: 'tx-10', title: 'Last Month Salary', category: 'Salary', type: 'income', amount: 65000, accountId: 'acc-bank', description: 'Previous payroll', date: lastMonth(30), time: '09:00', attachmentName: '', labels: ['Work'] },
      { id: 'tx-11', title: 'Festival Gifts & Sweets', category: 'Shopping', type: 'expense', amount: 4800, accountId: 'acc-cc', description: 'Family gifts', date: lastMonth(18), time: '19:20', attachmentName: '', labels: ['Family'] },
      { id: 'tx-12', title: 'Train Tickets', category: 'Travel', type: 'expense', amount: 1850, accountId: 'acc-bank', description: 'Weekend trip', date: lastMonth(10), time: '07:45', attachmentName: '', labels: ['Travel'] },
    ],
    goals: [
      { id: 'g-1', name: 'Emergency Fund', saved: 42000, target: 100000, icon: 'shield-checkmark-outline', bg: '#D1FAE5', text: '#047857' },
      { id: 'g-2', name: 'Dream Vacation', saved: 18500, target: 60000, icon: 'airplane-outline', bg: '#E0F2FE', text: '#0369A1' },
      { id: 'g-3', name: 'New Laptop', saved: 32000, target: 80000, icon: 'laptop-outline', bg: '#EDE9FE', text: '#6D28D9' },
    ],
    recurring: [
      { id: 'rec-1', title: 'Netflix Plan', amount: 649, category: 'Entertainment', accountId: 'acc-cc', cycle: 'Monthly · 29th' },
      { id: 'rec-2', title: 'Fiber Wi-Fi', amount: 999, category: 'Utilities', accountId: 'acc-bank', cycle: 'Monthly · 5th' },
    ],
    templates: [
      { id: 'tpl-1', title: 'Morning Coffee', amount: 220, category: 'Food', accountId: 'acc-bank', type: 'expense' },
      { id: 'tpl-2', title: 'Metro Commute', amount: 60, category: 'Transport', accountId: 'acc-cash', type: 'expense' },
    ],
    lendBorrow: [
      { id: 'lb-1', person: 'Rohan', amount: 1500, kind: 'lent', note: 'Concert tickets', settled: false },
      { id: 'lb-2', person: 'Meera', amount: 650, kind: 'borrowed', note: 'Dinner split', settled: false },
    ],
    assets: [
      { id: 'as-1', name: 'Mutual Funds Portfolio', value: 85000, category: 'Investments' },
      { id: 'as-2', name: 'Digital Gold', value: 24000, category: 'Gold' },
    ],
    loans: [
      { id: 'ln-1', name: 'Two-Wheeler Loan', remaining: 18500, emi: 2800 },
    ],
    labels: ['Work', 'Personal', 'Family', 'Travel', 'Reimbursable'],
    customExpenseCats: [],
    customIncomeCats: [],
  };
}

export function createDefaultRoot(): RootState {
  const main = createProfileData('Ayesha Khan', 'INR', true);
  return {
    currentScreen: 'home',
    theme: 'light',
    hideBalance: false,
    activeProfileId: main.id,
    profiles: [main],
    selectedMonth: currentMonthId(),
    accountViewMode: 'carousel',
    selectedAccountId: 'acc-bank',
    editingAccountId: null,
    editingTxId: null,
    addTxDraft: {
      type: 'expense',
      name: '',
      amount: '',
      description: '',
      date: todayISO(),
      time: nowTime(),
      accountId: 'acc-bank',
      toAccountId: 'acc-cash',
      category: 'Food',
      attachmentName: '',
      labels: [],
    },
    homeWidgets: {
      safeDay: true,
      netWorth: true,
      calendar: true,
      lendBorrow: true,
      goals: true,
      labels: true,
      habits: true,
      templates: true,
    },
    prefs: { dailyReminder: false, appLock: false },
    backupSettings: { encrypt: true, deviceAuth: true },
    phase2: DEFAULT_PHASE2,
  };
}

export interface TotalsSummary {
  totalBalance: number;
  totalIn: number;
  totalOut: number;
  budgetSpent: number;
  budgetLimit: number;
  daysLeft: number;
  days: number;
  monthDays: number;
  chart: { labels: string[]; inc: number[]; exp: number[] };
  kept: number;
  savingsRate: number;
  avgDaily: number;
  avgTx: number;
  peakDay: string;
  peakAmt: number;
  largestExp: Transaction | null;
  monthlyRemaining: number;
  budgetPct: number;
  dailySafe: number;
  habitsScore: number;
  assetsTotal: number;
  loansTotal: number;
  netWorth: number;
  activeDays: Set<number>;
  expenseCount: number;
}

interface FinoraContextValue {
  root: RootState;
  profile: ProfileData;
  currency: CurrencyMeta;
  phase2: Phase2Config;
  toastMsg: string | null;
  showToast: (msg: string) => void;
  navigate: (screen: ScreenName) => void;
  goBack: () => boolean;
  canGoBack: boolean;
  openNewAccount: () => void;
  downloadLiveExchangeRates: () => Promise<boolean>;
  triggerAutoBackupNow: () => Promise<boolean>;
  updateRoot: (updater: (prev: RootState) => RootState) => void;
  updateProfile: (updater: (prev: ProfileData) => ProfileData) => void;
  updatePhase2: (updater: (prev: Phase2Config) => Phase2Config) => void;
  refreshLiveWeather: (cityOverride?: string) => Promise<boolean>;
  fmtMoney: (n: number, code?: string) => string;
  fmtShort: (n: number, code?: string) => string;
  getAllExpenseCats: () => CategoryMeta[];
  getAllIncomeCats: () => CategoryMeta[];
  getCatMeta: (name: string) => CategoryMeta;
  getAccountColor: (id: string) => { id: string; hex: string; hex2: string };
  getAccountById: (id: string) => Account;
  curOf: (accountId: string) => string;
  toMain: (amount: number, accountId: string) => number;
  setCurrency: (code: string) => void;
  logSaved: (item: QuickTemplate | RecurringBill, description: string, labels: string[]) => string | null;
  getAccountStats: (acc: Account, upTo?: string) => { inc: number; exp: number; balance: number };
  getFilteredTx: () => Transaction[];
  getTotals: () => TotalsSummary;
  getCategoryBreakdown: (accountFilterId?: string) => {
    total: number;
    items: { name: string; amount: number; pct: number; meta: CategoryMeta }[];
  };
  openEditTx: (tx: Transaction) => void;
  openNewTx: (type?: 'expense' | 'income' | 'transfer', accountId?: string) => void;
  restoreRecovery: () => Promise<boolean>;
  clearAllData: () => Promise<boolean>;
  importBackupJson: (jsonStr: string) => Promise<boolean>;
}

const rateOf = (code: string) => (CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]).rateToINR;

const FinoraContext = createContext<FinoraContextValue | null>(null);

export const FinoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [root, setRoot] = useState<RootState>(() => createDefaultRoot());
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Screens (and therefore saves) stay blocked until saved data has loaded safely
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [damagedRaw, setDamagedRaw] = useState<string | null>(null);
  const [hasRecovery, setHasRecovery] = useState(false);
  const weatherBootedRef = useRef(false);
  const navHistoryRef = useRef<ScreenName[]>([]);
  const [historyLen, setHistoryLen] = useState(0);
  const lastAutoHashRef = useRef<string>('');
  const { theme } = useTheme();

  const load = useCallback(async () => {
    setLoadState('loading');
    let raw: string | null = null;
    try {
      raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as Partial<RootState>;
        if (!parsed.profiles?.length) throw new Error('No profiles in saved data');
        setRoot({
          ...createDefaultRoot(),
          ...parsed,
          currentScreen: 'home',
          phase2: mergePhase2(parsed.phase2),
          selectedMonth: currentMonthId(),
        });
      } else {
        // first launch: an empty profile and the welcome screens
        const own = createProfileData('My Profile', 'INR', false);
        setRoot({
          ...createDefaultRoot(),
          profiles: [own],
          activeProfileId: own.id,
          selectedAccountId: own.accounts[0].id,
          currentScreen: 'onboarding',
        });
      }
      setLoadState('ready');
    } catch {
      setDamagedRaw(raw);
      setHasRecovery(!!(await AsyncStorage.getItem(RECOVERY_KEY).catch(() => null)));
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startFresh = () =>
    Alert.alert('Start fresh?', 'A copy of the unreadable data is kept on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Start fresh',
        style: 'destructive',
        onPress: async () => {
          try {
            await AsyncStorage.setItem(DAMAGED_KEY, damagedRaw ?? '');
            const fresh = createDefaultRoot();
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
            setRoot(fresh);
            setLoadState('ready');
          } catch {
            Alert.alert('Could not save', 'Your data was left as it was.');
          }
        },
      },
    ]);

  const persist = useCallback((next: RootState) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const updateRoot = useCallback(
    (updater: (prev: RootState) => RootState) => {
      setRoot((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const updateProfile = useCallback(
    (updater: (prev: ProfileData) => ProfileData) => {
      updateRoot((prev) => ({
        ...prev,
        profiles: prev.profiles.map((pr) =>
          pr.id === prev.activeProfileId ? updater(pr) : pr
        ),
      }));
    },
    [updateRoot]
  );

  const phase2 = useMemo(() => mergePhase2(root.phase2), [root.phase2]);

  const updatePhase2 = useCallback(
    (updater: (prev: Phase2Config) => Phase2Config) => {
      updateRoot((prev) => ({
        ...prev,
        phase2: updater(mergePhase2(prev.phase2)),
      }));
    },
    [updateRoot]
  );

  const refreshLiveWeather = useCallback(
    async (cityOverride?: string): Promise<boolean> => {
      const targetCity =
        typeof cityOverride === 'string' ? cityOverride.trim() : (phase2.ambient.city || '').trim();
      const res = targetCity
        ? await fetchLiveWeatherForCity(targetCity)
        : await detectCityAndWeather();
      if (!res) return false;
      updatePhase2((p) => ({
        ...p,
        ambient: {
          ...p.ambient,
          city: res.city,
          lat: res.lat,
          lon: res.lon,
          lastWeatherCode: res.weatherCode,
          lastTempC: res.tempC,
          lastWeatherLabel: res.label,
          lastFetchedAt: Date.now(),
        },
      }));
      return true;
    },
    [phase2.ambient.city, updatePhase2]
  );

  // Auto-sync live local weather once per session if stale (>30 min) and enabled
  useEffect(() => {
    if (loadState !== 'ready' || weatherBootedRef.current) return;
    weatherBootedRef.current = true;
    if (!phase2.ambient.enabled || !phase2.ambient.liveWeatherEnabled) return;
    const stale = Date.now() - (phase2.ambient.lastFetchedAt || 0) > 30 * 60 * 1000;
    if (stale) {
      refreshLiveWeather().catch(() => {});
    }
  }, [loadState, phase2.ambient.enabled, phase2.ambient.liveWeatherEnabled, phase2.ambient.lastFetchedAt, refreshLiveWeather]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const navigate = useCallback(
    (screen: ScreenName) => {
      updateRoot((prev) => {
        if (prev.currentScreen !== screen && prev.currentScreen !== 'onboarding') {
          const stack = navHistoryRef.current;
          if (stack[stack.length - 1] !== prev.currentScreen) {
            stack.push(prev.currentScreen);
            if (stack.length > 30) stack.shift();
            setHistoryLen(stack.length);
          }
        }
        return { ...prev, currentScreen: screen };
      });
    },
    [updateRoot]
  );

  const goBack = useCallback((): boolean => {
    const stack = navHistoryRef.current;
    if (stack.length > 0) {
      const prevScreen = stack.pop() || 'home';
      setHistoryLen(stack.length);
      updateRoot((prev) => ({ ...prev, currentScreen: prevScreen }));
      return true;
    }
    if (root.currentScreen !== 'home') {
      updateRoot((prev) => ({ ...prev, currentScreen: 'home' }));
      return true;
    }
    return false;
  }, [root.currentScreen, updateRoot]);

  const openNewAccount = useCallback(() => {
    updateRoot((prev) => {
      if (prev.currentScreen !== 'edit-account' && prev.currentScreen !== 'onboarding') {
        navHistoryRef.current.push(prev.currentScreen);
        if (navHistoryRef.current.length > 30) navHistoryRef.current.shift();
        setHistoryLen(navHistoryRef.current.length);
      }
      return { ...prev, editingAccountId: null, currentScreen: 'edit-account' };
    });
  }, [updateRoot]);

  const profile = useMemo(
    () => root.profiles.find((p) => p.id === root.activeProfileId) || root.profiles[0],
    [root.profiles, root.activeProfileId]
  );

  const currency = useMemo(
    () => CURRENCIES.find((c) => c.code === profile.currencyCode) || CURRENCIES[0],
    [profile.currencyCode]
  );

  const fmtMoney = useCallback(
    (n: number, code?: string) => {
      const c = code ? CURRENCIES.find((x) => x.code === code) || currency : currency;
      const val = Number(n) || 0;
      const abs = Math.abs(val);
      const sign = val < 0 ? '-' : '';
      if (phase2.formats.shortAmounts && abs >= 1000) {
        if (c.code === 'INR') {
          if (abs >= 1e7) return `${sign}${c.symbol}${(abs / 1e7).toFixed(2).replace(/\.00$/, '')}Cr`;
          if (abs >= 1e5) return `${sign}${c.symbol}${(abs / 1e5).toFixed(2).replace(/\.00$/, '')}L`;
          return `${sign}${c.symbol}${(abs / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
        }
        if (abs >= 1e9) return `${sign}${c.symbol}${(abs / 1e9).toFixed(2).replace(/\.00$/, '')}B`;
        if (abs >= 1e6) return `${sign}${c.symbol}${(abs / 1e6).toFixed(2).replace(/\.00$/, '')}M`;
        return `${sign}${c.symbol}${(abs / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
      }
      const decimals = phase2.formats.allowDecimals ? 2 : 0;
      const absStr = abs.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return `${sign}${c.symbol}${absStr}`;
    },
    [currency, phase2.formats.shortAmounts, phase2.formats.allowDecimals]
  );

  const fmtShort = useCallback(
    (n: number, code?: string) => {
      const c = code ? CURRENCIES.find((x) => x.code === code) || currency : currency;
      const val = Math.round(Number(n) || 0);
      const abs = Math.abs(val);
      const sign = val < 0 ? '-' : '';
      if (phase2.formats.shortAmounts && abs >= 1000) {
        if (c.code === 'INR') {
          if (abs >= 1e7) return `${sign}${c.symbol}${(abs / 1e7).toFixed(1).replace(/\.0$/, '')}Cr`;
          if (abs >= 1e5) return `${sign}${c.symbol}${(abs / 1e5).toFixed(1).replace(/\.0$/, '')}L`;
          return `${sign}${c.symbol}${(abs / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
        }
        if (abs >= 1e6) return `${sign}${c.symbol}${(abs / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
        return `${sign}${c.symbol}${(abs / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
      }
      const absStr = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return `${sign}${c.symbol}${absStr}`;
    },
    [currency, phase2.formats.shortAmounts]
  );

  const getAllExpenseCats = useCallback(
    () => [...DEFAULT_EXPENSE_CATS, ...(profile.customExpenseCats || [])],
    [profile.customExpenseCats]
  );

  const getAllIncomeCats = useCallback(
    () => [...DEFAULT_INCOME_CATS, ...(profile.customIncomeCats || [])],
    [profile.customIncomeCats]
  );

  const getCatMeta = useCallback(
    (name: string): CategoryMeta => {
      const all = [...getAllExpenseCats(), ...getAllIncomeCats()];
      const found = all.find((c) => c.id === name || c.name === name);
      if (found) return found;
      if (name === 'Transfer') {
        return { id: 'Transfer', name: 'Transfer', icon: 'swap-horizontal-outline', bg: '#CCFBF1', text: '#0F766E', hex: '#0D9488' };
      }
      return { id: name || 'Others', name: name || 'Others', icon: 'pricetag-outline', bg: '#F1F5F9', text: '#475569', hex: '#64748B' };
    },
    [getAllExpenseCats, getAllIncomeCats]
  );

  const getAccountColor = useCallback(
    (id: string) => ACCOUNT_COLORS.find((c) => c.id === id) || ACCOUNT_COLORS[0],
    []
  );

  const getAccountById = useCallback(
    (id: string) =>
      profile.accounts.find((a) => a.id === id) || { ...profile.accounts[0], id, name: 'Deleted account', currencyCode: profile.currencyCode },
    [profile.accounts, profile.currencyCode]
  );

  // Amounts on a record are in its account's currency; totals are in the profile's currency
  const curOf = useCallback(
    (accountId: string) => profile.accounts.find((a) => a.id === accountId)?.currencyCode || profile.currencyCode,
    [profile.accounts, profile.currencyCode]
  );

  const toMain = useCallback(
    (amount: number, accountId: string) => convert(Number(amount) || 0, rateOf(curOf(accountId)), rateOf(profile.currencyCode)),
    [curOf, profile.currencyCode]
  );

  const setCurrency = useCallback(
    (code: string) =>
      updateProfile((p) => {
        // Nothing entered yet: just relabel. Otherwise accounts keep their currency and plan amounts are converted.
        const unused =
          !p.transactions.length && !p.goals.length && !p.assets.length && !p.loans.length &&
          !p.lendBorrow.length && p.accounts.every((a) => !a.initialBalance);
        if (unused) return { ...p, currencyCode: code, accounts: p.accounts.map((a) => ({ ...a, currencyCode: code })) };
        const c = (n: number) => convert(n, rateOf(p.currencyCode), rateOf(code));
        return {
          ...p,
          currencyCode: code,
          accounts: p.accounts.map((a) => ({ ...a, currencyCode: a.currencyCode || p.currencyCode })),
          monthlyBudget: c(p.monthlyBudget),
          goals: p.goals.map((g) => ({ ...g, saved: c(g.saved), target: c(g.target) })),
          assets: p.assets.map((a) => ({ ...a, value: c(a.value) })),
          loans: p.loans.map((l) => ({ ...l, remaining: c(l.remaining), emi: c(l.emi) })),
          lendBorrow: p.lendBorrow.map((x) => ({ ...x, amount: c(x.amount) })),
        };
      }),
    [updateProfile]
  );

  const logSaved = useCallback(
    (item: QuickTemplate | RecurringBill, description: string, labels: string[]) => {
      const isIncomeCat = [...DEFAULT_INCOME_CATS, ...profile.customIncomeCats].some((c) => c.id === item.category);
      // Items saved by older versions have no type, so work it out from the category
      const type = item.type || (item.category === 'Transfer' ? 'transfer' : isIncomeCat ? 'income' : 'expense');
      const usable = (id?: string | null) => profile.accounts.some((a) => a.id === id && !a.archived);
      if (!usable(item.accountId)) return 'Its account is archived or deleted';
      if (type === 'transfer' && (!usable(item.toAccountId) || item.toAccountId === item.accountId))
        return 'No destination account. Save this transfer again.';
      const tx: Transaction = {
        id: 'tx-' + Date.now(), title: item.title, category: item.category, type, amount: item.amount,
        accountId: item.accountId, toAccountId: type === 'transfer' ? item.toAccountId : null,
        description, date: todayISO(), time: nowTime(), attachmentName: '', labels,
      };
      updateProfile((p) => ({ ...p, transactions: [tx, ...p.transactions] }));
      return null;
    },
    [profile.accounts, profile.customIncomeCats, updateProfile]
  );

  const getAccountStats = useCallback(
    (acc: Account, upTo?: string) => {
      let inc = 0;
      let exp = 0;
      for (const tx of profile.transactions) {
        if (upTo && tx.date > upTo) continue;
        const amt = Number(tx.amount) || 0;
        if (tx.type === 'income' && tx.accountId === acc.id) inc += amt;
        else if (tx.type === 'expense' && tx.accountId === acc.id) exp += amt;
        else if (tx.type === 'transfer') {
          if (tx.accountId === acc.id) exp += amt;
          if (tx.toAccountId === acc.id) inc += convert(amt, rateOf(curOf(tx.accountId)), rateOf(curOf(acc.id)));
        }
      }
      const start = Number(acc.initialBalance) || 0;
      const balance = acc.isOwed ? start + exp - inc : start + inc - exp; // negative owed = in credit
      return { inc, exp, balance };
    },
    [profile.transactions, curOf]
  );

  const getFilteredTx = useCallback(() => {
    const prefix = monthPrefix(root.selectedMonth);
    const list = prefix ? profile.transactions.filter((tx) => (tx.date || '').startsWith(prefix)) : profile.transactions;
    return [...list].sort(byNewest);
  }, [profile.transactions, root.selectedMonth]);

  const getTotals = useCallback((): TotalsSummary => {
    const periodTx = getFilteredTx();
    let totalBalance = 0;
    let totalIn = 0;
    let totalOut = 0;
    const activeAccs = profile.accounts.filter((a) => !a.archived);
    const includedIds = new Set(profile.accounts.filter((a) => !a.excluded).map((a) => a.id));

    for (const acc of activeAccs) {
      if (acc.excluded || !acc.countInTotal) continue;
      const st = getAccountStats(acc);
      totalBalance += toMain(acc.isOwed ? -st.balance : st.balance, acc.id);
    }

    const expensesList: Transaction[] = [];
    const dayMap: Record<string, number> = {};
    for (const tx of periodTx) {
      if (!includedIds.has(tx.accountId)) continue;
      const amt = toMain(tx.amount, tx.accountId);
      if (tx.type === 'income') totalIn += amt;
      else if (tx.type === 'expense') {
        totalOut += amt;
        expensesList.push(tx);
        dayMap[tx.date] = (dayMap[tx.date] || 0) + amt;
      }
    }

    const kept = totalIn - totalOut;
    const savingsRate = totalIn > 0 ? Math.round(((totalIn - totalOut) / totalIn) * 1000) / 10 : 0;
    const prefix = monthPrefix(root.selectedMonth);
    const included = profile.transactions.filter((t) => includedIds.has(t.accountId));
    const days = periodDays(prefix, included.map((t) => t.date));
    const avgDaily = totalOut / days;
    const avgTx = expensesList.length ? totalOut / expensesList.length : 0;
    let peakDay = '—';
    let peakAmt = 0;
    Object.entries(dayMap).forEach(([d, v]) => {
      if (v > peakAmt) {
        peakAmt = v;
        peakDay = d;
      }
    });
    const largestExp = [...expensesList].sort((a, b) => toMain(b.amount, b.accountId) - toMain(a.amount, a.accountId))[0] || null;
    // Budget figures follow the current pay cycle, unless an earlier or later month is being viewed
    const cycle = payCycle(profile.paydayMode);
    const current = !prefix || todayISO().startsWith(prefix);
    const budgetLimit = current && cycle.weekly ? Math.round((profile.monthlyBudget * 12) / 52) : profile.monthlyBudget;
    const budgetSpent = current
      ? included.filter((t) => t.type === 'expense' && t.date >= cycle.start && t.date < cycle.end).reduce((s, t) => s + toMain(t.amount, t.accountId), 0)
      : totalOut;
    const monthlyRemaining = Math.max(0, budgetLimit - budgetSpent);
    const budgetPct = budgetLimit > 0 ? Math.min(100, Math.round((budgetSpent / budgetLimit) * 100)) : 0;
    const daysLeft = current ? cycle.daysLeft : 0;
    const dailySafe = daysLeft ? monthlyRemaining / daysLeft : 0;
    const chart = chartSeries(included.map((t) => ({ date: t.date, type: t.type, value: toMain(t.amount, t.accountId) })), prefix);
    const shownMonth = prefix || todayISO().slice(0, 7);
    const monthDays = new Date(Number(shownMonth.slice(0, 4)), Number(shownMonth.slice(5)), 0).getDate();
    const habitsScore = Math.max(25, Math.min(98, Math.round(100 - Math.max(0, budgetPct - 25) * 0.6)));
    const assetsTotal = (profile.assets || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
    const loansTotal = (profile.loans || []).reduce((s, l) => s + (Number(l.remaining) || 0), 0);
    const netWorth = totalBalance + assetsTotal - loansTotal;
    const activeDays = new Set(
      periodTx.filter((t) => t.date.startsWith(shownMonth)).map((t) => parseInt((t.date || '').split('-')[2] || '0', 10)).filter((n) => n > 0)
    );

    return {
      totalBalance,
      totalIn,
      totalOut,
      budgetSpent,
      budgetLimit,
      daysLeft,
      days,
      monthDays,
      chart,
      kept,
      savingsRate,
      avgDaily,
      avgTx,
      peakDay,
      peakAmt,
      largestExp,
      monthlyRemaining,
      budgetPct,
      dailySafe,
      habitsScore,
      assetsTotal,
      loansTotal,
      netWorth,
      activeDays,
      expenseCount: expensesList.length,
    };
  }, [getFilteredTx, profile, getAccountStats, toMain, root.selectedMonth]);

  const getCategoryBreakdown = useCallback(
    (accountFilterId?: string) => {
      const map: Record<string, number> = {};
      for (const tx of getFilteredTx()) {
        if (tx.type !== 'expense') continue;
        if (accountFilterId && tx.accountId !== accountFilterId) continue;
        if (!profile.accounts.some((a) => a.id === tx.accountId && !a.excluded)) continue;
        map[tx.category] = (map[tx.category] || 0) + toMain(tx.amount, tx.accountId);
      }
      const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
      const total = entries.reduce((s, [, v]) => s + v, 0);
      return {
        total,
        items: entries.map(([name, amount]) => ({
          name,
          amount,
          pct: total > 0 ? Math.round((amount / total) * 100) : 0,
          meta: getCatMeta(name),
        })),
      };
    },
    [getFilteredTx, getCatMeta, profile.accounts, toMain]
  );

  const openNewTx = useCallback(
    (type: 'expense' | 'income' | 'transfer' = 'expense', preferredAccountId?: string) => {
      const preferred = preferredAccountId ? profile.accounts.find((a) => a.id === preferredAccountId && !a.archived) : undefined;
      const defAcc = preferred || profile.accounts.find((a) => a.isDefault && !a.archived) || profile.accounts.find((a) => !a.archived) || profile.accounts[0];
      const secondAcc = profile.accounts.find((a) => !a.archived && a.id !== defAcc.id) || defAcc;
      const draft: AddTxDraft = {
        type,
        name: '',
        amount: '',
        description: '',
        date: todayISO(),
        time: nowTime(),
        accountId: defAcc.id,
        toAccountId: secondAcc.id,
        category: type === 'income' ? 'Salary' : 'Food',
        attachmentName: '',
        labels: [],
      };
      updateRoot((prev) => {
        if (prev.currentScreen !== 'add-tx' && prev.currentScreen !== 'onboarding') {
          navHistoryRef.current.push(prev.currentScreen);
          if (navHistoryRef.current.length > 30) navHistoryRef.current.shift();
          setHistoryLen(navHistoryRef.current.length);
        }
        return { ...prev, editingTxId: null, addTxDraft: draft, currentScreen: 'add-tx' };
      });
    },
    [profile.accounts, updateRoot]
  );

  const openEditTx = useCallback(
    (tx: Transaction) => {
      const secondAcc = profile.accounts.find((a) => a.id !== tx.accountId) || profile.accounts[0];
      updateRoot((prev) => {
        if (prev.currentScreen !== 'add-tx' && prev.currentScreen !== 'onboarding') {
          navHistoryRef.current.push(prev.currentScreen);
          if (navHistoryRef.current.length > 30) navHistoryRef.current.shift();
          setHistoryLen(navHistoryRef.current.length);
        }
        return {
        ...prev,
        editingTxId: tx.id,
        addTxDraft: {
          type: tx.type,
          name: tx.title,
          amount: String(tx.amount),
          description: tx.description || '',
          date: tx.date || todayISO(),
          time: tx.time || '12:45',
          accountId: tx.accountId,
          toAccountId: tx.toAccountId || secondAcc.id,
          category: tx.category,
          attachmentName: tx.attachmentName || '',
          labels: [...(tx.labels || [])],
        },
        currentScreen: 'add-tx',
      };
      });
    },
    [profile.accounts, updateRoot]
  );

  // Keeps a copy of the current data. Untouched sample data never replaces an earlier copy.
  const saveRecovery = useCallback(async () => {
    const empty = root.profiles.every(
      (p) => !p.transactions.length && !p.goals.length && !p.assets.length && !p.loans.length && !p.lendBorrow.length && p.accounts.every((a) => !a.initialBalance)
    );
    // sample dates move every day, so they are ignored when checking for untouched sample data
    const fingerprint = (profiles: ProfileData[]) => JSON.stringify(profiles, (key, value) => (key === 'date' ? undefined : value));
    if (empty || fingerprint(root.profiles) === fingerprint(createDefaultRoot().profiles)) return;
    await AsyncStorage.setItem(RECOVERY_KEY, JSON.stringify(root));
  }, [root]);

  // Validates, saves a recovery copy, then replaces. Any failure leaves the current data alone.
  const replaceWith = useCallback(
    async (jsonStr: string) => {
      try {
        const clean = validateBackup<RootState>(JSON.parse(jsonStr), createDefaultRoot());
        const next: RootState = {
          ...clean,
          phase2: mergePhase2(clean.phase2),
          currentScreen: 'home',
          selectedMonth: currentMonthId(),
        };
        await saveRecovery();
        setRoot(next);
        persist(next);
        return true;
      } catch {
        return false;
      }
    },
    [persist, saveRecovery]
  );

  const restoreRecovery = useCallback(async () => {
    const raw = await AsyncStorage.getItem(RECOVERY_KEY).catch(() => null);
    return raw ? replaceWith(raw) : false;
  }, [replaceWith]);

  const clearAllData = useCallback(async () => {
    try {
      await saveRecovery();
    } catch {
      return false;
    }
    const fresh = createDefaultRoot();
    setRoot(fresh);
    persist(fresh);
    return true;
  }, [persist, saveRecovery]);

  const importBackupJson = replaceWith;

  const downloadLiveExchangeRates = useCallback(async (): Promise<boolean> => {
    const base = profile.currencyCode || 'INR';
    const res = await fetchLiveExchangeRates(base);
    if (!res.ok || res.items.length === 0) {
      showToast(res.error || 'Could not download live rates');
      return false;
    }
    updatePhase2((p2) => {
      const downloadedKeys = new Set(res.items.map((x) => `${x.from}-${x.to}`));
      const keptCustom = (p2.exchangeRates || []).filter(
        (x) => !downloadedKeys.has(`${x.from}-${x.to}`)
      );
      return { ...p2, exchangeRates: [...res.items, ...keptCustom] };
    });
    showToast(`Downloaded ${res.items.length} live ${base} rates`);
    return true;
  }, [profile.currencyCode, showToast, updatePhase2]);

  const triggerAutoBackupNow = useCallback(async (): Promise<boolean> => {
    const bs = root.backupSettings;
    if (!bs.autoFolderUri) return false;
    const payload = JSON.stringify(
      { ...root, exportedAt: new Date().toISOString() },
      null,
      2
    );
    const res = await writeAutoBackupFile(bs.autoFolderUri, bs.autoFileUri, payload);
    if (res.ok) {
      lastAutoHashRef.current = JSON.stringify(root.profiles);
      updateRoot((prev) => ({
        ...prev,
        backupSettings: {
          ...prev.backupSettings,
          autoFileUri: res.fileUri || prev.backupSettings.autoFileUri,
          lastAutoBackupAt: res.savedAt,
        },
      }));
      return true;
    }
    return false;
  }, [root, updateRoot]);

  // Automatic live backup to user-approved "My Files" folder whenever records change
  useEffect(() => {
    if (loadState !== 'ready') return;
    const bs = root.backupSettings;
    if (!bs.autoBackupEnabled || !bs.autoFolderUri) return;
    const currentHash = JSON.stringify(root.profiles);
    if (currentHash === lastAutoHashRef.current) return;
    const timer = setTimeout(() => {
      const payload = JSON.stringify(
        { ...root, exportedAt: new Date().toISOString() },
        null,
        2
      );
      writeAutoBackupFile(bs.autoFolderUri!, bs.autoFileUri, payload).then((res) => {
        if (res.ok) {
          lastAutoHashRef.current = currentHash;
          updateRoot((prev) => ({
            ...prev,
            backupSettings: {
              ...prev.backupSettings,
              autoFileUri: res.fileUri || prev.backupSettings.autoFileUri,
              lastAutoBackupAt: res.savedAt,
            },
          }));
        }
      });
    }, 1800);
    return () => clearTimeout(timer);
  }, [loadState, root.profiles, root.backupSettings.autoBackupEnabled, root.backupSettings.autoFolderUri, root.backupSettings.autoFileUri, root, updateRoot]);



  // Push live balance, primary account, and recent transactions to Android Home Screen Widgets
  useEffect(() => {
    if (loadState !== 'ready' || !FinoraNative.available) return;
    const hide = root.hideBalance || phase2.labs.hideWidgetAmounts;
    const totals = getTotals();
    const defAcc =
      profile.accounts.find((a) => a.isDefault && !a.archived) ||
      profile.accounts.find((a) => !a.archived) ||
      profile.accounts[0];
    const defStats = defAcc ? getAccountStats(defAcc) : { balance: 0 };
    const recent = [...profile.transactions].sort(byNewest).slice(0, 2);
    const fmtTx = (t?: Transaction) => {
      if (!t) return '';
      if (hide) return '••••';
      const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';
      return `${sign}${fmtMoney(t.amount, curOf(t.accountId))}`;
    };
    FinoraNative.updateWidgets(
      JSON.stringify({
        balanceLabel: `${profile.name} · Balance`,
        balance: hide ? '••••••' : fmtMoney(totals.totalBalance),
        r1Title: recent[0] ? recent[0].title || recent[0].category : 'No transactions yet',
        r1Amt: fmtTx(recent[0]),
        r2Title: recent[1] ? recent[1].title || recent[1].category : '',
        r2Amt: fmtTx(recent[1]),
        accountName: defAcc ? defAcc.name : 'Main Account',
        accountBalance: hide ? '••••••' : fmtMoney(defStats.balance, defAcc ? curOf(defAcc.id) : profile.currencyCode),
      })
    );
  }, [loadState, root.hideBalance, phase2.labs.hideWidgetAmounts, profile, getTotals, getAccountStats, fmtMoney, curOf]);

  const restoreFromError = () =>
    Alert.alert('Restore recovery copy?', 'It replaces the data that could not be loaded. A copy of that data is kept on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restore',
        onPress: async () => {
          try {
            // read again so nothing is overwritten without being copied first
            const current = await AsyncStorage.getItem(STORAGE_KEY);
            if (current !== null) await AsyncStorage.setItem(DAMAGED_KEY, current);
            const copy = await AsyncStorage.getItem(RECOVERY_KEY);
            const clean = validateBackup<RootState>(JSON.parse(copy ?? ''), createDefaultRoot());
            const next: RootState = {
              ...clean,
              phase2: mergePhase2(clean.phase2),
              currentScreen: 'home',
              selectedMonth: currentMonthId(),
            };
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            setRoot(next);
            setLoadState('ready');
          } catch {
            Alert.alert('Could not restore', 'Your data was left as it was.');
          }
        },
      },
    ]);

  if (loadState !== 'ready') {
    const button = (label: string, onPress: () => void) => (
      <Pressable onPress={onPress} style={{ padding: 14 }}>
        <Text style={{ color: theme.brand, fontWeight: '700' }}>{label}</Text>
      </Pressable>
    );
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: theme.bg }}>
        <Text style={{ color: theme.textPrimary, textAlign: 'center' }}>
          {loadState === 'loading' ? 'Loading…' : "Your saved data couldn't be loaded. Nothing has been overwritten."}
        </Text>
        {loadState === 'error' && button('Try again', load)}
        {loadState === 'error' && hasRecovery && button('Restore Recovery', restoreFromError)}
        {loadState === 'error' && damagedRaw !== null && button('Export saved data', () => { Share.share({ message: damagedRaw }); })}
        {loadState === 'error' && damagedRaw !== null && button('Start fresh', startFresh)}
      </View>
    );
  }

  return (
    <FinoraContext.Provider
      value={{
        root,
        profile,
        currency,
        phase2,
        toastMsg,
        showToast,
        navigate,
        goBack,
        canGoBack: historyLen > 0,
        openNewAccount,
        downloadLiveExchangeRates,
        triggerAutoBackupNow,
        updateRoot,
        updateProfile,
        updatePhase2,
        refreshLiveWeather,
        fmtMoney,
        fmtShort,
        getAllExpenseCats,
        getAllIncomeCats,
        getCatMeta,
        getAccountColor,
        getAccountById,
        curOf,
        toMain,
        setCurrency,
        logSaved,
        getAccountStats,
        getFilteredTx,
        getTotals,
        getCategoryBreakdown,
        openEditTx,
        openNewTx,
        restoreRecovery,
        clearAllData,
        importBackupJson,
      }}
    >
      {children}
    </FinoraContext.Provider>
  );
};

export const useFinora = () => {
  const ctx = useContext(FinoraContext);
  if (!ctx) throw new Error('useFinora must be used inside FinoraProvider');
  return ctx;
};
