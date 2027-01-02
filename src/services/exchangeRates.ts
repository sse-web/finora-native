import { CURRENCIES } from '../theme/colors';
import type { ExchangeRateItem } from '../types';

export interface LiveRatesResult {
  ok: boolean;
  base: string;
  items: ExchangeRateItem[];
  updatedLabel: string;
  error?: string;
}

function roundRate(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 1;
  if (n >= 100) return Math.round(n * 100) / 100;
  if (n >= 1) return Math.round(n * 10000) / 10000;
  return Math.round(n * 100000) / 100000;
}

export async function fetchLiveExchangeRates(baseCode: string): Promise<LiveRatesResult> {
  const base = (baseCode || 'INR').toUpperCase();
  const endpoints = [
    `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`,
    `https://api.exchangerate-api.com/v4/latest/${encodeURIComponent(base)}`,
  ];

  let ratesMap: Record<string, number> | null = null;
  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const map = data?.rates;
      if (map && typeof map === 'object') {
        ratesMap = map as Record<string, number>;
        break;
      }
    } catch {
      // Try next endpoint
    }
  }

  const now = new Date();
  const updatedLabel = `Live · ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  if (!ratesMap) {
    return {
      ok: false,
      base,
      items: [],
      updatedLabel,
      error: 'Could not reach exchange rate server. Check your internet connection.',
    };
  }

  const items: ExchangeRateItem[] = [];
  for (const c of CURRENCIES) {
    if (c.code === base) continue;
    const raw = ratesMap[c.code];
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      items.push({
        id: `live-${base}-${c.code}`,
        from: base,
        to: c.code,
        rate: roundRate(raw),
        updated: updatedLabel,
      });
    }
  }

  return {
    ok: items.length > 0,
    base,
    items,
    updatedLabel,
  };
}
