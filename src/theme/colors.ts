import type { AccountTypeId, CategoryMeta, CurrencyMeta } from '../types';

export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandDark: string;
  brandDeep: string;
  brandSoft: string;
  success: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  navBg: string;
  navBorder: string;
  navInactive: string;
  inputBg: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F8FAF9',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F4',
  border: '#E5ECE9',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  brand: '#0F7653',
  brandDark: '#0D5E43',
  brandDeep: '#094330',
  brandSoft: '#ECFDF5',
  success: '#10B981',
  danger: '#E11D48',
  dangerSoft: '#FFF1F2',
  warning: '#D97706',
  navBg: '#FFFFFF',
  navBorder: '#EBF1EE',
  navInactive: '#94A3B8',
  inputBg: '#F4F8F6',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#0D1714',
  surface: '#142420',
  surfaceMuted: '#1A2E29',
  border: '#203831',
  textPrimary: '#F0FDF9',
  textSecondary: '#A7F3D0',
  textMuted: '#6E9185',
  brand: '#10B981',
  brandDark: '#059669',
  brandDeep: '#064E3B',
  brandSoft: '#123128',
  success: '#34D399',
  danger: '#FB7185',
  dangerSoft: '#2E131B',
  warning: '#FBBF24',
  navBg: '#101D19',
  navBorder: '#1E332C',
  navInactive: '#6E9185',
  inputBg: '#1A2E29',
};

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', rateToINR: 1 },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', rateToINR: 84.5 },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE', rateToINR: 91.2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', rateToINR: 107.4 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'en-AE', rateToINR: 23.0 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA', rateToINR: 61.2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', rateToINR: 55.4 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG', rateToINR: 63.1 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', rateToINR: 0.56 },
];

export const ACCOUNT_TYPES: { id: AccountTypeId; label: string; sub: string; icon: string; bg: string; text: string }[] = [
  { id: 'Bank', label: 'Bank', sub: 'Checking or debit account', icon: 'business-outline', bg: '#E0F2FE', text: '#0369A1' },
  { id: 'Cash', label: 'Cash', sub: 'Physical wallet & bills', icon: 'cash-outline', bg: '#D1FAE5', text: '#047857' },
  { id: 'Credit card', label: 'Credit card', sub: 'Credit line, bills & EMIs', icon: 'card-outline', bg: '#EDE9FE', text: '#6D28D9' },
  { id: 'Savings', label: 'Savings', sub: 'Emergency or reserve vault', icon: 'wallet-outline', bg: '#FEF3C7', text: '#B45309' },
];

export const ACCOUNT_COLORS = [
  { id: 'emerald', hex: '#0F7653', hex2: '#169B6A' },
  { id: 'ocean', hex: '#1D4ED8', hex2: '#2563EB' },
  { id: 'violet', hex: '#6D28D9', hex2: '#7C3AED' },
  { id: 'teal', hex: '#0F766E', hex2: '#14B8A6' },
  { id: 'amber', hex: '#B45309', hex2: '#D97706' },
  { id: 'rose', hex: '#BE123C', hex2: '#E11D48' },
  { id: 'slate', hex: '#334155', hex2: '#475569' },
];

export const DEFAULT_EXPENSE_CATS: CategoryMeta[] = [
  { id: 'Food', name: 'Food', icon: 'restaurant-outline', bg: '#FFEDD5', text: '#C2410C', hex: '#EA580C' },
  { id: 'Groceries', name: 'Groceries', icon: 'cart-outline', bg: '#FFE4E6', text: '#BE123C', hex: '#E11D48' },
  { id: 'Transport', name: 'Transport', icon: 'car-outline', bg: '#E0E7FF', text: '#4338CA', hex: '#4F46E5' },
  { id: 'Shopping', name: 'Shopping', icon: 'bag-handle-outline', bg: '#FEF3C7', text: '#B45309', hex: '#D97706' },
  { id: 'Bills', name: 'Bills', icon: 'receipt-outline', bg: '#E0F2FE', text: '#0369A1', hex: '#0284C7' },
  { id: 'Entertainment', name: 'Entertainment', icon: 'game-controller-outline', bg: '#EDE9FE', text: '#6D28D9', hex: '#7C3AED' },
  { id: 'Health', name: 'Health', icon: 'medkit-outline', bg: '#FCE7F3', text: '#BE185D', hex: '#DB2777' },
  { id: 'Utilities', name: 'Utilities', icon: 'flash-outline', bg: '#FEF9C3', text: '#A16207', hex: '#CA8A04' },
  { id: 'Travel', name: 'Travel', icon: 'airplane-outline', bg: '#CCFBF1', text: '#0F766E', hex: '#0D9488' },
  { id: 'Education', name: 'Education', icon: 'school-outline', bg: '#DBEAFE', text: '#1D4ED8', hex: '#2563EB' },
  { id: 'Rent', name: 'Rent', icon: 'home-outline', bg: '#F3E8FF', text: '#7E22CE', hex: '#9333EA' },
  { id: 'Others', name: 'Others', icon: 'ellipsis-horizontal-circle-outline', bg: '#F1F5F9', text: '#475569', hex: '#64748B' },
];

export const DEFAULT_INCOME_CATS: CategoryMeta[] = [
  { id: 'Salary', name: 'Salary', icon: 'briefcase-outline', bg: '#D1FAE5', text: '#047857', hex: '#059669' },
  { id: 'Business', name: 'Business', icon: 'storefront-outline', bg: '#CCFBF1', text: '#0F766E', hex: '#0D9488' },
  { id: 'Investments', name: 'Investments', icon: 'trending-up-outline', bg: '#E0F2FE', text: '#0369A1', hex: '#0284C7' },
  { id: 'Gifts', name: 'Gifts', icon: 'gift-outline', bg: '#EDE9FE', text: '#6D28D9', hex: '#7C3AED' },
  { id: 'Savings', name: 'Savings', icon: 'wallet-outline', bg: '#FEF3C7', text: '#B45309', hex: '#D97706' },
];

export const MONTH_OPTIONS = [
  { id: 'December 2026', prefix: '2026-12', label: 'December 2026', short: 'December' },
  { id: 'November 2026', prefix: '2026-11', label: 'November 2026', short: 'November' },
  { id: 'October 2026', prefix: '2026-10', label: 'October 2026', short: 'October' },
  { id: 'All Time', prefix: '', label: 'All Time', short: 'All Time' },
];

export const PAYDAY_OPTIONS = [
  { id: '1st', label: 'On the 1st', sub: 'Calendar months' },
  { id: 'set', label: 'On a set date', sub: 'Pick the day, 2nd to 28th' },
  { id: 'last', label: 'On the last working day', sub: 'End of month cycle' },
  { id: 'varies', label: 'It varies', sub: 'Freelance, business, no fixed day' },
];

export const SUGGESTED_GOALS = [
  { id: 'sug-1', name: 'Rainy Day Buffer', target: 15000, icon: 'umbrella-outline', bg: '#E0F2FE', text: '#0369A1' },
  { id: 'sug-2', name: 'Fitness & Wellness', target: 12000, icon: 'barbell-outline', bg: '#FFE4E6', text: '#BE123C' },
  { id: 'sug-3', name: 'Tech Upgrade', target: 25000, icon: 'phone-portrait-outline', bg: '#E0E7FF', text: '#4338CA' },
  { id: 'sug-4', name: 'Weekend Getaway', target: 18000, icon: 'compass-outline', bg: '#FEF3C7', text: '#B45309' },
];
