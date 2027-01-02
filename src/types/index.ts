export type ThemeMode = 'system' | 'light' | 'dark';
export type ColorStyleId =
  | 'emerald'
  | 'ocean'
  | 'indigo'
  | 'plum'
  | 'crimson'
  | 'amber'
  | 'teal'
  | 'slate'
  | 'forest';
export type TxType = 'expense' | 'income' | 'transfer';
export type AccountTypeId = 'Bank' | 'Cash' | 'Credit card' | 'Savings';
export type AccountViewMode = 'carousel' | 'grid' | 'compact' | 'grouped' | 'stacked';

export type AmbientMode =
  | 'auto'
  | 'winter'
  | 'spring'
  | 'summer'
  | 'monsoon'
  | 'autumn'
  | 'new-year'
  | 'holi'
  | 'diwali'
  | 'christmas'
  | 'eid'
  | 'tricolor';

export type AmbientIntensity = 'subtle' | 'balanced' | 'festive';
export type HomeBalanceStyle = 'Bold' | 'Frosted' | 'Colourful';
export type HomeOverviewStyle = 'Glance' | 'Detailed' | 'Classic';
export type NavBarStyle = 'Material You' | 'Liquid glass' | 'Floating pill';

export type ScreenName =
  | 'onboarding'
  | 'home'
  | 'add-tx'
  | 'accounts'
  | 'account-detail'
  | 'edit-account'
  | 'reports'
  | 'search'
  | 'tools'
  | 'budget'
  | 'goals'
  | 'networth'
  | 'split'
  | 'lendborrow'
  | 'recurring'
  | 'converter'
  | 'receipts'
  | 'backup'
  | 'settings'
  | 'customize'
  // Phase 2 screens & dedicated pages
  | 'seasons-festivals'
  | 'widgets-gallery'
  | 'formats'
  | 'nav-bar'
  | 'home-layout'
  | 'profile-shortcuts'
  | 'icon-style'
  | 'tx-row-layout'
  | 'reorder-accounts'
  | 'exchange-rates'
  | 'web-companion'
  | 'security-reminders'
  | 'labs'
  | 'feedback-beta'
  | 'legal-info'
  | 'privacy-policy'
  | 'changelog'
  | 'terms-of-use'
  | 'licenses'
  | 'more-apps'
  | 'edit-profile';

export interface CurrencyMeta {
  code: string;
  symbol: string;
  name: string;
  locale: string;
  rateToINR: number;
}

export interface CategoryMeta {
  id: string;
  name: string;
  icon: string;
  bg: string;
  text: string;
  hex: string;
}

export interface InstalmentPlan {
  id: string;
  title: string;
  total: number;
  months: number;
  paidMonths: number;
}

export interface Account {
  id: string;
  name: string;
  type: AccountTypeId;
  currencyCode?: string;
  parentId?: string;
  holder: string;
  number: string;
  initialBalance: number;
  isOwed: boolean;
  colorId: string;
  shapeId: string;
  icon: string;
  isDefault: boolean;
  countInTotal: boolean;
  excluded: boolean;
  archived: boolean;
  instalments: InstalmentPlan[];
}

export interface Transaction {
  id: string;
  title: string;
  category: string;
  type: TxType;
  amount: number;
  accountId: string;
  toAccountId?: string | null;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  attachmentName: string;
  labels: string[];
}

export interface GoalItem {
  id: string;
  name: string;
  saved: number;
  target: number;
  icon: string;
  bg: string;
  text: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  amount: number;
  category: string;
  accountId: string;
  cycle: string;
  type?: TxType;
  toAccountId?: string | null;
}

export interface QuickTemplate {
  id: string;
  title: string;
  amount: number;
  category: string;
  accountId: string;
  type: TxType;
  toAccountId?: string | null;
}

export interface LendBorrowEntry {
  id: string;
  person: string;
  amount: number;
  kind: 'lent' | 'borrowed';
  note: string;
  settled: boolean;
}

export interface AssetItem {
  id: string;
  name: string;
  value: number;
  category?: string;
}

export interface LoanItem {
  id: string;
  name: string;
  remaining: number;
  emi: number;
}

export interface ExchangeRateItem {
  id: string;
  from: string;
  to: string;
  rate: number;
  updated: string;
}

export interface Phase2Config {
  addedWidgets: Record<string, boolean>;
  formats: {
    language: string;
    calendarFormat: string;
    weekStart: string;
    monthStartDay: number;
    monthLastWorkingDay: boolean;
    fyStartMonth: string;
    shortAmounts: boolean;
    allowDecimals: boolean;
    hideKeyboard: boolean;
    pickerStyle: 'sheet' | 'inline';
    outlinedPills: boolean;
    largePills: boolean;
    autofill: {
      enabled: boolean;
      names: boolean;
      amount: boolean;
      txType: boolean;
      account: boolean;
      category: boolean;
      description: boolean;
      labels: boolean;
      place: boolean;
      person: boolean;
    };
  };
  navBar: {
    customEnabled: boolean;
    style: NavBarStyle;
    align: 'Center' | 'Left' | 'Right';
    fabPos: 'Default FAB' | 'Embedded' | 'Center docked';
    itemContent: 'Icon and label' | 'Icon only';
    labelVisibility: 'Always show' | 'Selected only';
    labelPos: 'Below' | 'Right';
    indicatorShape: 'Full pill' | 'Circle' | 'Underline';
    selectedStyle: 'Translucent' | 'Solid';
    barBg: 'Solid' | 'Translucent' | 'Blur';
    barOpacity: number;
    barHeight: number;
    destinations: ScreenName[];
  };
  homeLayout: {
    balanceStyle: HomeBalanceStyle;
    overviewStyle: HomeOverviewStyle;
  };
  profileShortcuts: string[];
  iconStyle: {
    filled: boolean;
    weight: number;
    opticalSize: number;
    grade: number;
    shape: string;
  };
  txRowLayout: {
    showDate: boolean;
    showTime: boolean;
    showAccount: boolean;
    showLabels: boolean;
    showBudget: boolean;
    showLendBorrow: boolean;
    showPlaces: boolean;
    showPeople: boolean;
    showImageIndicator: boolean;
    showExcludedIndicator: boolean;
    compactRows: boolean;
  };
  exchangeRates: ExchangeRateItem[];
  security: {
    fingerprint: boolean;
    pinEnabled: boolean;
    pinCode: string;
    reminderLead: string;
    budgetAlerts: boolean;
    quietHours: boolean;
    quietStart: string;
    quietEnd: string;
    vibration: boolean;
  };
  labs: {
    hideWidgetAmounts: boolean;
    widgetBgOpacity: number;
  };
  ambient: {
    enabled: boolean;
    mode: AmbientMode;
    intensity: AmbientIntensity;
    liveWeatherEnabled: boolean;
    city: string;
    lat: number | null;
    lon: number | null;
    lastWeatherCode: number | null;
    lastTempC: number | null;
    lastWeatherLabel: string;
    lastFetchedAt: number;
  };
}

export interface ProfileData {
  id: string;
  name: string;
  avatarShape?: string;
  currencyCode: string;
  paydayMode: string;
  monthlyBudget: number;
  accounts: Account[];
  transactions: Transaction[];
  goals: GoalItem[];
  recurring: RecurringBill[];
  templates: QuickTemplate[];
  lendBorrow: LendBorrowEntry[];
  assets: AssetItem[];
  loans: LoanItem[];
  labels: string[];
  customExpenseCats: CategoryMeta[];
  customIncomeCats: CategoryMeta[];
}

export interface HomeWidgetsConfig {
  safeDay: boolean;
  netWorth: boolean;
  calendar: boolean;
  lendBorrow: boolean;
  goals: boolean;
  labels: boolean;
  habits: boolean;
  templates: boolean;
  accountsCard?: boolean;
  reportsCard?: boolean;
  budgetsCard?: boolean;
  assetsCard?: boolean;
  billSplitter?: boolean;
  loansCard?: boolean;
  analyticsCard?: boolean;
  recurringCard?: boolean;
  categoriesCard?: boolean;
  weekVsLast?: boolean;
  last30Days?: boolean;
  placesCard?: boolean;
  peopleCard?: boolean;
  trendCard?: boolean;
}

export interface AddTxDraft {
  type: TxType;
  name: string;
  amount: string;
  description: string;
  date: string;
  time: string;
  accountId: string;
  toAccountId: string;
  category: string;
  attachmentName: string;
  labels: string[];
}

export interface RootState {
  currentScreen: ScreenName;
  theme: ThemeMode;
  hideBalance: boolean;
  activeProfileId: string;
  profiles: ProfileData[];
  selectedMonth: string;
  accountViewMode: AccountViewMode;
  selectedAccountId: string;
  editingAccountId: string | null;
  editingTxId: string | null;
  addTxDraft: AddTxDraft;
  homeWidgets: HomeWidgetsConfig;
  prefs: {
    dailyReminder: boolean;
    appLock: boolean;
    crashReports?: boolean;
    getStartedDismissed?: boolean;
    widgetPromoDismissed?: boolean;
  };
  backupSettings: {
    encrypt: boolean;
    deviceAuth: boolean;
    autoBackupEnabled?: boolean;
    autoFolderUri?: string | null;
    autoFileUri?: string | null;
    autoFolderLabel?: string;
    lastAutoBackupAt?: string | null;
  };
  phase2?: Phase2Config;
}
