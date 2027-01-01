import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildThemePalette, LIGHT_THEME, type ThemePalette } from '../theme/colors';
import { switchNativeAppIcon } from '../services/appIcon';
import type { ColorStyleId, ThemeMode } from '../types';

const THEME_KEY = '@finora_theme_v1';
const CUSTOM_KEY = '@finora_theme_custom_v2';

export type CornerStep = 0 | 1 | 2 | 3;

const CORNER_RADII: Record<CornerStep, number> = {
  0: 10,
  1: 16,
  2: 20,
  3: 26,
};

interface ThemeCustomState {
  mode: ThemeMode;
  amoledBlack: boolean;
  colorStyle: ColorStyleId;
  cornerStep: CornerStep;
  roundFab: boolean;
  appIconId: string;
}

const DEFAULT_CUSTOM: ThemeCustomState = {
  mode: 'light',
  amoledBlack: false,
  colorStyle: 'emerald',
  cornerStep: 2,
  roundFab: false,
  appIconId: 'classic',
};

interface ThemeContextValue {
  mode: ThemeMode;
  theme: ThemePalette;
  isDark: boolean;
  amoledBlack: boolean;
  colorStyle: ColorStyleId;
  cornerStep: CornerStep;
  cardRadius: number;
  roundFab: boolean;
  appIconId: string;
  setMode: (mode: ThemeMode) => void;
  setAmoledBlack: (v: boolean) => void;
  setColorStyle: (style: ColorStyleId) => void;
  setCornerStep: (step: CornerStep) => void;
  setRoundFab: (v: boolean) => void;
  setAppIconId: (id: string) => Promise<boolean>;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  theme: LIGHT_THEME,
  isDark: false,
  amoledBlack: false,
  colorStyle: 'emerald',
  cornerStep: 2,
  cardRadius: 20,
  roundFab: false,
  appIconId: 'classic',
  setMode: () => {},
  setAmoledBlack: () => {},
  setColorStyle: () => {},
  setCornerStep: () => {},
  setRoundFab: () => {},
  setAppIconId: async () => false,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [state, setState] = useState<ThemeCustomState>(DEFAULT_CUSTOM);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(CUSTOM_KEY).catch(() => null),
      AsyncStorage.getItem(THEME_KEY).catch(() => null),
    ]).then(([customRaw, legacyMode]) => {
      if (customRaw) {
        try {
          const parsed = JSON.parse(customRaw) as Partial<ThemeCustomState>;
          setState((prev) => ({ ...prev, ...parsed }));
          return;
        } catch {}
      }
      if (legacyMode === 'light' || legacyMode === 'dark' || legacyMode === 'system') {
        setState((prev) => ({ ...prev, mode: legacyMode }));
      }
    });
  }, []);

  const persist = (next: ThemeCustomState) => {
    AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(next)).catch(() => {});
    AsyncStorage.setItem(THEME_KEY, next.mode).catch(() => {});
  };

  const update = (patch: Partial<ThemeCustomState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });
  };

  const setAppIconId = async (id: string) => {
    update({ appIconId: id });
    return switchNativeAppIcon(id);
  };

  const isDark = state.mode === 'dark' || (state.mode === 'system' && systemScheme === 'dark');
  const theme = useMemo(
    () => buildThemePalette(isDark, state.colorStyle, state.amoledBlack),
    [isDark, state.colorStyle, state.amoledBlack]
  );
  const cardRadius = CORNER_RADII[state.cornerStep] ?? 20;

  return (
    <ThemeContext.Provider
      value={{
        mode: state.mode,
        theme,
        isDark,
        amoledBlack: state.amoledBlack,
        colorStyle: state.colorStyle,
        cornerStep: state.cornerStep,
        cardRadius,
        roundFab: state.roundFab,
        appIconId: state.appIconId,
        setMode: (mode) => update({ mode }),
        setAmoledBlack: (amoledBlack) => update({ amoledBlack }),
        setColorStyle: (colorStyle) => update({ colorStyle }),
        setCornerStep: (cornerStep) => update({ cornerStep }),
        setRoundFab: (roundFab) => update({ roundFab }),
        setAppIconId,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
