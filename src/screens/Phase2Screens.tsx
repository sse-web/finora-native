import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { CURRENCIES } from '../theme/colors';
import { FinoraNative } from '../../modules/finora-native';
import {
  AMBIENT_THEMES,
  ICON_SHAPES,
  getIconShapeRadius,
  resolveAmbientEffect,
} from '../services/weatherAmbient';
import type {
  AmbientIntensity,
  HomeBalanceStyle,
  HomeOverviewStyle,
  NavBarStyle,
  ScreenName,
} from '../types';

const APP_LANGUAGES = [
  'English', 'Arabic', 'Belarusian', 'Chinese (Simplified)', 'Czech', 'Dutch',
  'French', 'German', 'Greek', 'Hebrew', 'Hindi', 'Hungarian', 'Indonesian',
  'Italian', 'Japanese', 'Korean', 'Persian', 'Polish', 'Portuguese (Brazil)',
  'Portuguese (Portugal)', 'Romanian', 'Russian', 'Spanish', 'Swedish',
  'Turkish', 'Ukrainian', 'Vietnamese',
];

const NAV_DESTINATIONS: { id: ScreenName; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'Home', icon: 'home-outline' },
  { id: 'accounts', label: 'Accounts', icon: 'card-outline' },
  { id: 'reports', label: 'Reports', icon: 'pie-chart-outline' },
  { id: 'search', label: 'Search', icon: 'search-outline' },
  { id: 'tools', label: 'Tools', icon: 'grid-outline' },
  { id: 'budget', label: 'Budgets', icon: 'wallet-outline' },
  { id: 'goals', label: 'Goals', icon: 'flag-outline' },
  { id: 'networth', label: 'Net Worth', icon: 'trending-up-outline' },
  { id: 'split', label: 'Bill Splitter', icon: 'people-outline' },
  { id: 'recurring', label: 'Recurring', icon: 'repeat-outline' },
  { id: 'settings', label: 'Settings', icon: 'settings-outline' },
];

export const ALL_PROFILE_SHORTCUTS: {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'hide-amounts', title: 'Hide amounts', icon: 'eye-off-outline' },
  { id: 'data-backup', title: 'Data & Backup', icon: 'cloud-upload-outline' },
  { id: 'export', title: 'Export & PDF', icon: 'share-outline' },
  { id: 'customize', title: 'Customize', icon: 'color-palette-outline' },
  { id: 'web-companion', title: 'Web Companion', icon: 'desktop-outline' },
  { id: 'currency-converter', title: 'Converter', icon: 'calculator-outline' },
  { id: 'seasons-festivals', title: 'Seasons', icon: 'snow-outline' },
  { id: 'search', title: 'Search', icon: 'search-outline' },
];

const WIDGETS_GALLERY = [
  { id: 'financial-summary', name: 'Financial summary', desc: 'Total balance with quick + button', size: '4×1' },
  { id: 'quick-add', name: 'Quick add', desc: 'Split Expense and Income instant buttons', size: '4×1' },
  { id: 'recent-tx', name: 'Recent transactions', desc: 'Latest transactions list + quick add', size: '4×2' },
  { id: 'account-widget', name: 'Account', desc: 'Single pinned account live balance', size: '2×1' },
  { id: 'budgets-widget', name: 'Budgets', desc: 'Overall % spent plus top category rows', size: '4×2' },
  { id: 'budget-single', name: 'Budget', desc: 'Single category Remaining / Spent / Budget', size: '2×2' },
  { id: 'today-widget', name: 'Today', desc: 'Left to spend today with progress bar', size: '2×1' },
  { id: 'this-week', name: 'This Week', desc: 'Weekly total with 7-day mini bar chart', size: '4×2' },
  { id: 'upcoming-tx', name: 'Upcoming transactions', desc: 'Upcoming bills like Rent and Internet', size: '4×2' },
  { id: 'goal-widget', name: 'Goal', desc: 'Savings goal progress % · Saved / Target', size: '2×2' },
];

const CALENDAR_FORMATS = [
  'Same as app language', 'yyyy/MM/dd', 'yy/MM/dd', 'MM/dd/yyyy', 'MM/dd/yy', 'dd/MM/yyyy', 'dd/MM/yy',
];
const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const Phase2Screens: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    phase2,
    updatePhase2,
    updateProfile,
    updateRoot,
    navigate,
    goBack,
    showToast,
    fmtMoney,
    getTotals,
    getAccountStats,
    refreshLiveWeather,
  } = useFinora();

  const screen = root.currentScreen;

  // Local UI state for forms
  const [cityInput, setCityInput] = useState(phase2.ambient.city || '');
  const [fetchingWeather, setFetchingWeather] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showAutofill, setShowAutofill] = useState(false);
  const [erFrom, setErFrom] = useState('USD');
  const [erTo, setErTo] = useState('INR');
  const [erRate, setErRate] = useState('');
  const [companionOn, setCompanionOn] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [feedbackText, setFeedbackText] = useState('');

  const Header: React.FC<{ title: string; backTo?: ScreenName; right?: React.ReactNode }> = ({
    title,
    backTo = 'settings',
    right,
  }) => (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={goBack}
        style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>
      {right ? right : <View style={{ width: 40 }} />}
    </View>
  );

  const SegRow = <T extends string>({
    label,
    value,
    options,
    onChange,
  }: {
    label: string;
    value: T;
    options: T[];
    onChange: (v: T) => void;
  }) => (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary, marginBottom: 6 }}>
        {label}
      </Text>
      <View style={[styles.segWrap, { backgroundColor: theme.surfaceMuted }]}>
        {options.map((opt) => {
          const active = value === opt;
          return (
            <TouchableOpacity
              key={opt}
              onPress={() => onChange(opt)}
              style={[styles.segBtn, active && { backgroundColor: theme.brand }]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: active ? '#FFF' : theme.textSecondary,
                }}
                numberOfLines={1}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // =========================================================================
  // 1. SEASONS, LIVE WEATHER & FESTIVALS
  // =========================================================================
  if (screen === 'seasons-festivals') {
    const amb = phase2.ambient;
    const resolved = resolveAmbientEffect(amb);

    const handleRefreshWeather = async () => {
      setFetchingWeather(true);
      const ok = await refreshLiveWeather(cityInput.trim() || undefined);
      setFetchingWeather(false);
      if (ok) {
        showToast('Live weather updated!');
      } else {
        showToast('Could not fetch weather — using season/festival fallback');
      }
    };

    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Seasons & Festivals" backTo="settings" />

        {/* Live Status Banner */}
        <LinearGradient
          colors={[theme.brand, theme.brandDark]}
          style={[styles.heroBanner, { borderRadius: cardRadius }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: '#A7F3D0', fontSize: 11, fontWeight: '700' }}>
                ACTIVE AMBIENT EFFECT
              </Text>
              <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '900', marginTop: 4 }}>
                {resolved.emoji} {amb.enabled ? resolved.pillText : 'Animations Off'}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 4 }}>
                {resolved.subtitle}
              </Text>
            </View>
            <Switch
              value={amb.enabled}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, ambient: { ...p.ambient, enabled: v } }))}
              trackColor={{ true: '#34D399' }}
            />
          </View>
        </LinearGradient>

        {/* Live Weather Auto-Sync (e.g., Chandigarh Rain) */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Live Local Weather</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Auto-triggers rain if it is raining in your city, or snow in winter
              </Text>
            </View>
            <Switch
              value={amb.liveWeatherEnabled}
              onValueChange={(v) => {
                updatePhase2((p) => ({ ...p, ambient: { ...p.ambient, liveWeatherEnabled: v, mode: 'auto' } }));
                if (v) handleRefreshWeather();
              }}
              trackColor={{ true: theme.brand }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TextInput
              value={cityInput}
              onChangeText={setCityInput}
              placeholder="City (e.g. Chandigarh, Delhi, Mumbai)"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { flex: 1, backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border },
              ]}
            />
            <TouchableOpacity
              onPress={handleRefreshWeather}
              disabled={fetchingWeather}
              style={[styles.primaryBtnSm, { backgroundColor: theme.brand }]}
            >
              {fetchingWeather ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="refresh" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>

          {amb.lastWeatherLabel ? (
            <Text style={{ fontSize: 11, color: theme.brand, fontWeight: '700', marginTop: 8 }}>
              Latest reading ({amb.city || 'Auto'}): {amb.lastWeatherLabel}
            </Text>
          ) : null}
        </View>

        {/* Intensity */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <SegRow<AmbientIntensity>
            label="Animation Intensity"
            value={amb.intensity}
            options={['subtle', 'balanced', 'festive']}
            onChange={(v) => updatePhase2((p) => ({ ...p, ambient: { ...p.ambient, intensity: v } }))}
          />

          <Text style={[styles.groupHead, { color: theme.textMuted }]}>AUTO & SEASONS (BY MONTH)</Text>
          <View style={styles.grid2}>
            {AMBIENT_THEMES.filter((t) => t.group === 'season').map((t) => {
              const sel = amb.mode === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() =>
                    updatePhase2((p) => ({ ...p, ambient: { ...p.ambient, mode: t.id, enabled: true } }))
                  }
                  style={[
                    styles.choiceTile,
                    {
                      backgroundColor: sel ? theme.brandSoft : theme.surfaceMuted,
                      borderColor: sel ? theme.brand : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{t.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>{t.short}</Text>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>{t.months}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.groupHead, { color: theme.textMuted, marginTop: 14 }]}>FESTIVALS</Text>
          <View style={styles.grid2}>
            {AMBIENT_THEMES.filter((t) => t.group === 'festival').map((t) => {
              const sel = amb.mode === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() =>
                    updatePhase2((p) => ({ ...p, ambient: { ...p.ambient, mode: t.id, enabled: true } }))
                  }
                  style={[
                    styles.choiceTile,
                    {
                      backgroundColor: sel ? theme.brandSoft : theme.surfaceMuted,
                      borderColor: sel ? theme.brand : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{t.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>{t.short}</Text>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>{t.months}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 2. WIDGETS GALLERY (10 WIDGETS)
  // =========================================================================
  if (screen === 'widgets-gallery') {
    const totals = getTotals();
    const mask = (v: string) => (phase2.labs.hideWidgetAmounts ? '••••' : v);
    const addedCount = Object.values(phase2.addedWidgets).filter(Boolean).length;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header
          title="Widgets"
          right={
            <View style={[styles.pillBadge, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brand }}>{addedCount}/10</Text>
            </View>
          }
        />
        {WIDGETS_GALLERY.map((w) => {
          const added = !!phase2.addedWidgets[w.id];
          return (
            <View
              key={w.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: cardRadius,
                  opacity: Math.max(0.45, phase2.labs.widgetBgOpacity / 100),
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{w.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    {w.desc} · {w.size}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    const nativeKind =
                      w.id === 'quick-add'
                        ? 'quick-add'
                        : w.id === 'recent-tx' || w.id === 'upcoming-tx'
                          ? 'recent-tx'
                          : w.id === 'account-widget'
                            ? 'account'
                            : 'financial-summary';
                    const pinned = FinoraNative.pinWidget(nativeKind);
                    updatePhase2((p) => ({
                      ...p,
                      addedWidgets: { ...p.addedWidgets, [w.id]: true },
                    }));
                    if (pinned) {
                      showToast(`Confirm "${w.name}" on your home screen`);
                    } else if (!FinoraNative.available) {
                      showToast('Install the Android APK to pin native home widgets');
                    } else {
                      showToast('Long-press your home screen -> Widgets -> Finora');
                    }
                  }}
                  style={[
                    styles.pillBadge,
                    { backgroundColor: theme.brand, paddingVertical: 7, paddingHorizontal: 12 },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFF' }}>
                    {added ? '+ Pin again' : '+ Add widget'}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.widgetPreviewBox, { backgroundColor: theme.surfaceMuted }]}>
                <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '700' }}>{w.name}</Text>
                <Text style={{ fontSize: 16, fontWeight: '900', color: theme.brand, marginTop: 2 }}>
                  {w.id === 'budgets-widget'
                    ? `${totals.budgetPct}% used`
                    : w.id === 'today-widget'
                    ? `${mask(fmtMoney(totals.dailySafe))} left today`
                    : mask(fmtMoney(totals.totalBalance))}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    );
  }

  // =========================================================================
  // 3. FORMATS & SUGGESTIONS
  // =========================================================================
  if (screen === 'formats') {
    const f = phase2.formats;
    const cycle = (arr: string[], cur: string) => arr[(arr.indexOf(cur) + 1) % arr.length];

    if (showLangPicker) {
      const q = langSearch.trim().toLowerCase();
      const filtered = APP_LANGUAGES.filter((l) => !q || l.toLowerCase().includes(q));
      return (
        <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => setShowLangPicker(false)}
              style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>App language</Text>
            <View style={{ width: 40 }} />
          </View>
          <TextInput
            value={langSearch}
            onChangeText={setLangSearch}
            placeholder="Search 27 languages..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border, marginBottom: 12 }]}
          />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
            {filtered.map((lang, idx) => (
              <TouchableOpacity
                key={lang}
                onPress={() => {
                  updatePhase2((p) => ({ ...p, formats: { ...p.formats, language: lang } }));
                  setShowLangPicker(false);
                  showToast(`Language set to ${lang}`);
                }}
                style={[
                  styles.listRow,
                  idx < filtered.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{lang}</Text>
                {f.language === lang && <Ionicons name="checkmark" size={18} color={theme.brand} />}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      );
    }

    if (showAutofill) {
      const af = f.autofill;
      const fields: { k: keyof typeof af; lbl: string }[] = [
        { k: 'names', lbl: 'Suggestion names' },
        { k: 'amount', lbl: 'Amount' },
        { k: 'txType', lbl: 'Transaction Type' },
        { k: 'account', lbl: 'Account' },
        { k: 'category', lbl: 'Category' },
        { k: 'description', lbl: 'Description' },
        { k: 'labels', lbl: 'Labels' },
        { k: 'place', lbl: 'Place' },
        { k: 'person', lbl: 'Person' },
      ];
      return (
        <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => setShowAutofill(false)}
              style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Autofill Suggestions</Text>
            <View style={{ width: 40 }} />
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Autofill from past</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>Master toggle for smart entry suggestions</Text>
              </View>
              <Switch
                value={af.enabled}
                onValueChange={(v) =>
                  updatePhase2((p) => ({ ...p, formats: { ...p.formats, autofill: { ...p.formats.autofill, enabled: v } } }))
                }
                trackColor={{ true: theme.brand }}
              />
            </View>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, opacity: af.enabled ? 1 : 0.45 }]}>
            {fields.map((fld, idx) => (
              <View
                key={fld.k}
                style={[styles.switchRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12, marginTop: 12 }]}
              >
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{fld.lbl}</Text>
                <Switch
                  value={af[fld.k]}
                  disabled={!af.enabled}
                  onValueChange={(v) =>
                    updatePhase2((p) => ({
                      ...p,
                      formats: { ...p.formats, autofill: { ...p.formats.autofill, [fld.k]: v } },
                    }))
                  }
                  trackColor={{ true: theme.brand }}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      );
    }

    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Formats & Suggestions" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          <TouchableOpacity onPress={() => setShowLangPicker(true)} style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>App language</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>{f.language}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updatePhase2((p) => ({ ...p, formats: { ...p.formats, calendarFormat: cycle(CALENDAR_FORMATS, f.calendarFormat) } }))}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
          >
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Calendar format</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>{f.calendarFormat}</Text></View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Tap to cycle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updatePhase2((p) => ({ ...p, formats: { ...p.formats, weekStart: cycle(WEEK_DAYS, f.weekStart) } }))}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
          >
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Week starts on</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>{f.weekStart}</Text></View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Tap to cycle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updatePhase2((p) => ({ ...p, formats: { ...p.formats, monthStartDay: (f.monthStartDay % 28) + 1 } }))}
            style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
          >
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Month starts on day</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>{f.monthLastWorkingDay ? 'Last working day' : `Day ${f.monthStartDay}`}</Text></View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>+1 day</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updatePhase2((p) => ({ ...p, formats: { ...p.formats, fyStartMonth: cycle(MONTHS, f.fyStartMonth) } }))}
            style={styles.listRow}
          >
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Financial year starts in</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>{f.fyStartMonth}</Text></View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Tap to cycle</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          {[
            { k: 'shortAmounts' as const, title: 'Short amounts', sub: 'Display 1.2K instead of 1,200.00 across Finora' },
            { k: 'allowDecimals' as const, title: 'Allow decimal places', sub: 'Show paise / cents in balances' },
            { k: 'monthLastWorkingDay' as const, title: 'Start month on last working day', sub: 'Align monthly budget cycle with salary day' },
            { k: 'hideKeyboard' as const, title: 'Hide keyboard', sub: 'Hide keyboard when tapping chips' },
            { k: 'outlinedPills' as const, title: 'Outlined pills', sub: 'Use bordered chips for categories & accounts' },
            { k: 'largePills' as const, title: 'Large pills', sub: 'Larger one-handed tap targets' },
          ].map((item, idx) => (
            <View
              key={item.k}
              style={[styles.switchRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12, marginTop: 12 }]}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>{item.sub}</Text>
              </View>
              <Switch
                value={f[item.k]}
                onValueChange={(v) => updatePhase2((p) => ({ ...p, formats: { ...p.formats, [item.k]: v } }))}
                trackColor={{ true: theme.brand }}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => setShowAutofill(true)}
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
        >
          <View>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Autofill Suggestions</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>Configure per-field auto-suggestions</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // =========================================================================
  // 4. NAVIGATION BAR DESIGNER
  // =========================================================================
  if (screen === 'nav-bar') {
    const nb = phase2.navBar;
    const moveDest = (idx: number, dir: -1 | 1) => {
      const next = [...nb.destinations];
      const ni = idx + dir;
      if (ni < 0 || ni >= next.length) return;
      [next[idx], next[ni]] = [next[ni], next[idx]];
      updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, destinations: next } }));
    };

    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header
          title="Navigation bar"
          right={
            <TouchableOpacity
              onPress={() => {
                updatePhase2((p) => ({
                  ...p,
                  navBar: { ...p.navBar, destinations: ['home', 'accounts', 'reports', 'search', 'tools'] },
                }));
                showToast('Reset to default destinations');
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brand }}>Reset</Text>
            </TouchableOpacity>
          }
        />

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Customize navigation bar</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Style, height, indicator & destinations</Text>
            </View>
            <Switch
              value={nb.customEnabled}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, customEnabled: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, opacity: nb.customEnabled ? 1 : 0.45 }]}>
          <SegRow<NavBarStyle>
            label="Bar style"
            value={nb.style}
            options={['Material You', 'Liquid glass', 'Floating pill']}
            onChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, style: v } }))}
          />
          <SegRow
            label="Tab item content"
            value={nb.itemContent}
            options={['Icon and label', 'Icon only']}
            onChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, itemContent: v } }))}
          />
          <SegRow
            label="Tab labels"
            value={nb.labelVisibility}
            options={['Always show', 'Selected only']}
            onChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, labelVisibility: v } }))}
          />
          <SegRow
            label="Tab indicator shape"
            value={nb.indicatorShape}
            options={['Full pill', 'Circle', 'Underline']}
            onChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, indicatorShape: v } }))}
          />
          <SegRow
            label="Selected tab"
            value={nb.selectedStyle}
            options={['Translucent', 'Solid']}
            onChange={(v) => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, selectedStyle: v } }))}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>Bar height ({nb.barHeight}dp)</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, barHeight: Math.max(52, nb.barHeight - 4) } }))}
                style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={{ fontWeight: '800', color: theme.textPrimary }}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => updatePhase2((p) => ({ ...p, navBar: { ...p.navBar, barHeight: Math.min(80, nb.barHeight + 4) } }))}
                style={[styles.stepBtn, { backgroundColor: theme.brand }]}
              >
                <Text style={{ fontWeight: '800', color: '#FFF' }}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted, paddingHorizontal: 14, paddingTop: 12 }]}>
            ACTIVE DESTINATIONS ({nb.destinations.length}/5)
          </Text>
          {nb.destinations.map((id, idx) => {
            const d = NAV_DESTINATIONS.find((x) => x.id === id);
            if (!d) return null;
            return (
              <View key={id} style={[styles.listRow, { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={d.icon} size={18} color={theme.brand} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{d.label}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity onPress={() => moveDest(idx, -1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                    <Ionicons name="chevron-up" size={16} color={theme.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => moveDest(idx, 1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                    <Ionicons name="chevron-down" size={16} color={theme.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 5. HOME LAYOUT ("Choose your Home")
  // =========================================================================
  if (screen === 'home-layout') {
    const hl = phase2.homeLayout;
    const balOpts: { id: HomeBalanceStyle; desc: string }[] = [
      { id: 'Bold', desc: 'Signature emerald hero with In, Out & Kept' },
      { id: 'Frosted', desc: 'Clean frosted glass card with subtle contrast' },
      { id: 'Colourful', desc: 'In, Out and Net as bold colour-coded tiles' },
    ];
    const ovOpts: { id: HomeOverviewStyle; desc: string }[] = [
      { id: 'Glance', desc: 'Joined bento tiles in a compact 2-column grid' },
      { id: 'Detailed', desc: 'Rich metric cards with expanded subtitles' },
      { id: 'Classic', desc: 'Full-width stacked overview cards' },
    ];
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Choose your Home" />
        <Text style={[styles.groupHead, { color: theme.textMuted }]}>TOTAL BALANCE STYLE</Text>
        {balOpts.map((o) => {
          const sel = hl.balanceStyle === o.id;
          return (
            <TouchableOpacity
              key={o.id}
              onPress={() => updatePhase2((p) => ({ ...p, homeLayout: { ...p.homeLayout, balanceStyle: o.id } }))}
              style={[
                styles.card,
                {
                  backgroundColor: sel ? theme.brandSoft : theme.surface,
                  borderColor: sel ? theme.brand : theme.border,
                  borderWidth: sel ? 2 : 1,
                  borderRadius: cardRadius,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{o.id}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>{o.desc}</Text>
              </View>
              {sel && <Ionicons name="checkmark-circle" size={22} color={theme.brand} />}
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.groupHead, { color: theme.textMuted, marginTop: 6 }]}>OVERVIEW GRID STYLE</Text>
        {ovOpts.map((o) => {
          const sel = hl.overviewStyle === o.id;
          return (
            <TouchableOpacity
              key={o.id}
              onPress={() => updatePhase2((p) => ({ ...p, homeLayout: { ...p.homeLayout, overviewStyle: o.id } }))}
              style={[
                styles.card,
                {
                  backgroundColor: sel ? theme.brandSoft : theme.surface,
                  borderColor: sel ? theme.brand : theme.border,
                  borderWidth: sel ? 2 : 1,
                  borderRadius: cardRadius,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{o.id}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>{o.desc}</Text>
              </View>
              {sel && <Ionicons name="checkmark-circle" size={22} color={theme.brand} />}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => {
            navigate('home');
            showToast(`Home layout: ${hl.balanceStyle} + ${hl.overviewStyle}`);
          }}
          style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Apply & View Home</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // =========================================================================
  // 6. PROFILE SHORTCUTS
  // =========================================================================
  if (screen === 'profile-shortcuts') {
    const activeIds = phase2.profileShortcuts;
    const moveSc = (idx: number, dir: -1 | 1) => {
      const next = [...activeIds];
      const ni = idx + dir;
      if (ni < 0 || ni >= next.length) return;
      [next[idx], next[ni]] = [next[ni], next[idx]];
      updatePhase2((p) => ({ ...p, profileShortcuts: next }));
    };
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Profile shortcuts" />
        <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 4 }}>
          Choose up to 4 shortcuts shown in the Profile menu, in order.
        </Text>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          {activeIds.map((id, idx) => {
            const sc = ALL_PROFILE_SHORTCUTS.find((x) => x.id === id);
            if (!sc) return null;
            return (
              <View key={id} style={[styles.listRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={sc.icon} size={18} color={theme.brand} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{sc.title}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity onPress={() => moveSc(idx, -1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                    <Ionicons name="chevron-up" size={16} color={theme.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => moveSc(idx, 1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                    <Ionicons name="chevron-down" size={16} color={theme.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => updatePhase2((p) => ({ ...p, profileShortcuts: p.profileShortcuts.filter((x) => x !== id) }))}
                    style={[styles.stepBtn, { backgroundColor: theme.dangerSoft }]}
                  >
                    <Ionicons name="remove" size={16} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <Text style={[styles.groupHead, { color: theme.textMuted }]}>AVAILABLE SHORTCUTS</Text>
        <View style={styles.grid2}>
          {ALL_PROFILE_SHORTCUTS.filter((x) => !activeIds.includes(x.id)).map((sc) => (
            <TouchableOpacity
              key={sc.id}
              onPress={() => {
                if (activeIds.length >= 4) return showToast('Max 4 shortcuts — remove one first');
                updatePhase2((p) => ({ ...p, profileShortcuts: [...p.profileShortcuts, sc.id] }));
              }}
              style={[styles.choiceTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Ionicons name={sc.icon} size={18} color={theme.brand} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary, flex: 1 }}>{sc.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 7. ICONS & VISUALS (20 SHAPES)
  // =========================================================================
  if (screen === 'icon-style') {
    const ic = phase2.iconStyle;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Icon Style" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, alignItems: 'center', paddingVertical: 22 }]}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: getIconShapeRadius(ic.shape, 64),
              backgroundColor: theme.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={ic.filled ? 'bag' : 'bag-outline'} size={28} color="#FFF" />
          </View>
          <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary, marginTop: 10 }}>{ic.shape}</Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>
            {ic.filled ? 'Filled' : 'Outlined'} · W{ic.weight} · {ic.opticalSize}dp
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Filled icons</Text>
            <Switch
              value={ic.filled}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, iconStyle: { ...p.iconStyle, filled: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>ICON SHAPE ({ICON_SHAPES.length} SHAPES)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {ICON_SHAPES.map((sh) => {
              const sel = ic.shape === sh;
              return (
                <TouchableOpacity
                  key={sh}
                  onPress={() => updatePhase2((p) => ({ ...p, iconStyle: { ...p.iconStyle, shape: sh } }))}
                  style={{
                    width: '22%',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderRadius: 14,
                    backgroundColor: sel ? theme.brandSoft : 'transparent',
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: getIconShapeRadius(sh, 42),
                      backgroundColor: sel ? theme.brand : theme.surfaceMuted,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="wallet-outline" size={18} color={sel ? '#FFF' : theme.textSecondary} />
                  </View>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: sel ? theme.brand : theme.textMuted, marginTop: 4 }} numberOfLines={1}>
                    {sh}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 8. TRANSACTION ROW LAYOUT (11 LIVE TOGGLES)
  // =========================================================================
  if (screen === 'tx-row-layout') {
    const r = phase2.txRowLayout;
    const toggles: { k: keyof typeof r; lbl: string }[] = [
      { k: 'showDate', lbl: 'Show date' },
      { k: 'showTime', lbl: 'Show time' },
      { k: 'showAccount', lbl: 'Show account' },
      { k: 'showLabels', lbl: 'Show labels' },
      { k: 'showBudget', lbl: 'Show budget' },
      { k: 'showLendBorrow', lbl: 'Show Lend & Borrow' },
      { k: 'showPlaces', lbl: 'Show places' },
      { k: 'showPeople', lbl: 'Show people' },
      { k: 'showImageIndicator', lbl: 'Show image indicator' },
      { k: 'showExcludedIndicator', lbl: 'Show excluded indicator' },
      { k: 'compactRows', lbl: 'Compact rows' },
    ];
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Transaction item" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>LIVE PREVIEW</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: r.compactRows ? 4 : 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={{
                  width: r.compactRows ? 34 : 42,
                  height: r.compactRows ? 34 : 42,
                  borderRadius: getIconShapeRadius(phase2.iconStyle.shape, r.compactRows ? 34 : 42),
                  backgroundColor: theme.brandSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="cart-outline" size={18} color={theme.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: r.compactRows ? 13 : 14, fontWeight: '800', color: theme.textPrimary }}>
                  Grocery shopping {r.showImageIndicator ? '📎' : ''}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                  {[r.showTime ? '10:30 AM' : '', r.showDate ? 'Today' : '', r.showAccount ? 'Bank' : '']
                    .filter(Boolean)
                    .join(' · ') || 'Minimal row'}
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>−{fmtMoney(420)}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          {toggles.map((t, idx) => (
            <View
              key={t.k}
              style={[styles.switchRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12, marginTop: 12 }]}
            >
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{t.lbl}</Text>
              <Switch
                value={r[t.k]}
                onValueChange={(v) => updatePhase2((p) => ({ ...p, txRowLayout: { ...p.txRowLayout, [t.k]: v } }))}
                trackColor={{ true: theme.brand }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 9. REORDER ACCOUNTS
  // =========================================================================
  if (screen === 'reorder-accounts') {
    const moveAcc = (idx: number, dir: -1 | 1) => {
      const ni = idx + dir;
      if (ni < 0 || ni >= profile.accounts.length) return;
      updateProfile((p) => {
        const next = [...p.accounts];
        [next[idx], next[ni]] = [next[ni], next[idx]];
        return { ...p, accounts: next };
      });
    };
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Reorder accounts" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          {profile.accounts.map((a, idx) => (
            <View key={a.id} style={[styles.listRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>{a.name}</Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  {a.type} · {fmtMoney(getAccountStats(a).balance, a.currencyCode)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity onPress={() => moveAcc(idx, -1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                  <Ionicons name="chevron-up" size={16} color={theme.textPrimary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => moveAcc(idx, 1)} style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
                  <Ionicons name="chevron-down" size={16} color={theme.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 10. EXCHANGE RATES
  // =========================================================================
  if (screen === 'exchange-rates') {
    const addRate = () => {
      const val = parseFloat(erRate);
      if (!val || val <= 0) return showToast('Enter a valid positive rate');
      updatePhase2((p) => ({
        ...p,
        exchangeRates: [
          { id: 'er-' + Date.now(), from: erFrom, to: erTo, rate: val, updated: 'Custom · Just now' },
          ...p.exchangeRates,
        ],
      }));
      setErRate('');
      showToast('Exchange rate added');
    };
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Exchange rates" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>ADD CUSTOM PAIR</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {CURRENCIES.slice(0, 4).map((c) => (
              <TouchableOpacity
                key={c.code}
                onPress={() => setErFrom(c.code)}
                style={[styles.pillBadge, { backgroundColor: erFrom === c.code ? theme.brand : theme.surfaceMuted }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: erFrom === c.code ? '#FFF' : theme.textSecondary }}>
                  {c.code}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={erRate}
              onChangeText={setErRate}
              keyboardType="decimal-pad"
              placeholder={`1 ${erFrom} = ? ${erTo}`}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
            />
            <TouchableOpacity onPress={addRate} style={[styles.primaryBtnSm, { backgroundColor: theme.brand, paddingHorizontal: 16 }]}>
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          {phase2.exchangeRates.map((r, idx) => (
            <View key={r.id} style={[styles.listRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                  1 {r.from} = {r.rate} {r.to}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Reverse: {(1 / r.rate).toFixed(4)} {r.from} · {r.updated}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Delete rate?', `Remove ${r.from}/${r.to}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () =>
                        updatePhase2((p) => ({
                          ...p,
                          exchangeRates: p.exchangeRates.filter((x) => x.id !== r.id),
                        })),
                    },
                  ])
                }
                style={[styles.stepBtn, { backgroundColor: theme.dangerSoft }]}
              >
                <Ionicons name="trash-outline" size={16} color={theme.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 11. DESKTOP WEB COMPANION (BETA)
  // =========================================================================
  if (screen === 'web-companion') {
    const url = 'http://192.168.1.42:8080';
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Desktop Web Companion" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, alignItems: 'center', paddingVertical: 22 }]}>
          <View style={[styles.iconLarge, { backgroundColor: companionOn ? theme.brand : theme.brandSoft }]}>
            <Ionicons name="desktop-outline" size={28} color={companionOn ? '#FFF' : theme.brand} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary, marginTop: 12 }}>
            {companionOn ? 'Companion Running' : 'Access Finora on Desktop'}
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', marginTop: 4 }}>
            {companionOn ? url : 'Start a private local server over Wi-Fi to edit transactions from your desktop browser.'}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setCompanionOn((v) => !v);
              showToast(!companionOn ? 'Web Companion started on port 8080' : 'Web Companion stopped');
            }}
            style={[styles.primaryBtn, { backgroundColor: companionOn ? theme.danger : theme.brand, width: '100%', marginTop: 16 }]}
          >
            <Text style={{ color: '#FFF', fontWeight: '800' }}>
              {companionOn ? 'Stop Companion' : 'Start Companion'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 12. SECURITY & REMINDERS
  // =========================================================================
  if (screen === 'security-reminders') {
    const s = phase2.security;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Security & Reminders" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Unlock with fingerprint</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Use biometrics on launch</Text>
            </View>
            <Switch
              value={s.fingerprint}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, security: { ...p.security, fingerprint: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
          <View style={[styles.switchRow, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12, marginTop: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Lock with 4-digit PIN</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>{s.pinEnabled ? 'PIN active' : 'Set a quick 4-digit PIN'}</Text>
            </View>
            <Switch
              value={s.pinEnabled}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, security: { ...p.security, pinEnabled: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
          {s.pinEnabled && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TextInput
                value={pinInput}
                onChangeText={(t) => setPinInput(t.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                secureTextEntry
                placeholder="Enter 4-digit PIN"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
              />
              <TouchableOpacity
                onPress={() => {
                  if (pinInput.length !== 4) return showToast('Enter 4 digits');
                  updatePhase2((p) => ({ ...p, security: { ...p.security, pinCode: pinInput } }));
                  setPinInput('');
                  showToast('PIN saved');
                }}
                style={[styles.primaryBtnSm, { backgroundColor: theme.brand, paddingHorizontal: 16 }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>Save</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          {[
            { k: 'dailyReminder' as const, val: root.prefs.dailyReminder, lbl: 'Daily reminder', sub: 'Evening nudge at 8:00 PM', isRoot: true },
            { k: 'budgetAlerts' as const, val: s.budgetAlerts, lbl: 'Budget alerts', sub: 'Notify when spending crosses limit', isRoot: false },
            { k: 'quietHours' as const, val: s.quietHours, lbl: 'Quiet hours (22:00 – 08:00)', sub: 'Mute alerts overnight', isRoot: false },
            { k: 'vibration' as const, val: s.vibration, lbl: 'Vibration', sub: 'Haptic feedback on key actions', isRoot: false },
          ].map((item, idx) => (
            <View
              key={item.k}
              style={[styles.switchRow, idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12, marginTop: 12 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{item.lbl}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>{item.sub}</Text>
              </View>
              <Switch
                value={item.val}
                onValueChange={(v) => {
                  if (item.isRoot) {
                    updateRoot((r) => ({ ...r, prefs: { ...r.prefs, dailyReminder: v } }));
                  } else {
                    updatePhase2((p) => ({ ...p, security: { ...p.security, [item.k]: v } }));
                  }
                }}
                trackColor={{ true: theme.brand }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 13. LABS
  // =========================================================================
  if (screen === 'labs') {
    const l = phase2.labs;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Labs (Beta)" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Hide amounts on widgets</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Mask balances inside Home Screen widgets</Text>
            </View>
            <Switch
              value={l.hideWidgetAmounts}
              onValueChange={(v) => updatePhase2((p) => ({ ...p, labs: { ...p.labs, hideWidgetAmounts: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.border }}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Widget opacity ({l.widgetBgOpacity}%)</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => updatePhase2((p) => ({ ...p, labs: { ...p.labs, widgetBgOpacity: Math.max(20, l.widgetBgOpacity - 10) } }))}
                style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={{ fontWeight: '800', color: theme.textPrimary }}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => updatePhase2((p) => ({ ...p, labs: { ...p.labs, widgetBgOpacity: Math.min(100, l.widgetBgOpacity + 10) } }))}
                style={[styles.stepBtn, { backgroundColor: theme.brand }]}
              >
                <Text style={{ fontWeight: '800', color: '#FFF' }}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 14. FEEDBACK & BETA
  // =========================================================================
  if (screen === 'feedback-beta') {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Feedback & Beta" />
        <LinearGradient colors={[theme.brand, theme.brandDark]} style={[styles.heroBanner, { borderRadius: cardRadius }]}>
          <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>Help Shape Finora</Text>
          <Text style={{ color: '#A7F3D0', fontSize: 12, marginTop: 4 }}>
            Share feature ideas or report bugs directly from inside Finora.
          </Text>
        </LinearGradient>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <TextInput
            value={feedbackText}
            onChangeText={setFeedbackText}
            multiline
            numberOfLines={4}
            placeholder="Write your idea or feedback..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { minHeight: 100, textAlignVertical: 'top', backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!feedbackText.trim()) return showToast('Write a short message first');
              Share.share({ message: `Finora Feedback: ${feedbackText.trim()}` });
              setFeedbackText('');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
          >
            <Text style={{ color: '#FFF', fontWeight: '800' }}>Send Feedback</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 15. LEGAL & INFO (LINKS TO DEDICATED FULL PAGES — NO MODALS!)
  // =========================================================================
  if (screen === 'legal-info') {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Legal & Info" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, padding: 0 }]}>
          <TouchableOpacity onPress={() => navigate('privacy-policy')} style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Privacy Policy</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>Offline-first privacy & local data protection</Text></View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigate('terms-of-use')} style={[styles.listRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Terms of Use</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>Personal record disclaimer & backups</Text></View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigate('licenses')} style={styles.listRow}>
            <View><Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Open-Source Licenses</Text><Text style={[styles.rowSub, { color: theme.textMuted }]}>Third-party libraries used in Finora</Text></View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 16. DEDICATED FULL PRIVACY POLICY PAGE
  // =========================================================================
  if (screen === 'privacy-policy') {
    const sections = [
      { title: '1. Offline-First & Local Storage', body: 'Every transaction, account, budget, loan, goal, and receipt stays strictly on your device. Finora never requires an account or uploads your financial ledger by default.' },
      { title: '2. Zero Financial Tracking or Ads', body: 'We never sell, rent, or share your personal or financial data. Amounts, titles, notes, and account names are never transmitted to ad or analytics networks.' },
      { title: '3. Optional Weather & Cloud Backup', body: 'When Live Weather is enabled in Seasons & Festivals, only your selected city name or approximate coordinates are sent to Open-Meteo to check rain/snow conditions. Encrypted backups stay in your own storage.' },
      { title: '4. Desktop Web Companion', body: 'Web Companion runs strictly on your local Wi-Fi network and stops immediately when turned off.' },
      { title: '5. Your Full Data Rights', body: 'Export your complete data to JSON, CSV, or PDF statements anytime, or wipe all local records permanently from Data & Backup.' },
    ];
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Privacy Policy" backTo="settings" />
        <LinearGradient colors={[theme.brand, theme.brandDark]} style={[styles.heroBanner, { borderRadius: cardRadius }]}>
          <Text style={{ color: '#A7F3D0', fontSize: 11, fontWeight: '700' }}>UPDATED JANUARY 2, 2027</Text>
          <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '900', marginTop: 4 }}>Your Money. Your Device.</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 4 }}>
            Finora is engineered offline-first so your financial life stays private and completely under your control.
          </Text>
        </LinearGradient>
        {sections.map((s) => (
          <View key={s.title} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginBottom: 6 }}>{s.title}</Text>
            <Text style={{ fontSize: 12, lineHeight: 19, color: theme.textSecondary }}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>
    );
  }

  // =========================================================================
  // 17. DEDICATED FULL CHANGELOG PAGE
  // =========================================================================
  if (screen === 'changelog') {
    const releases = [
      {
        ver: 'v2.0.0 — Phase 2',
        date: 'January 2, 2027',
        items: [
          'Live Weather + Auto Season & Festival ambient animations (rain in your city, winter snowfall, Diwali lanterns, Holi colors, spring petals, autumn leaves).',
          'Full Phase 2 Settings suite: 10-Widget Gallery, Formats & 27 Languages, Navigation Bar Designer, Home Layout (Bold/Frosted/Colourful), 20 Icon Shapes, Transaction Row Layout, Exchange Rates, Labs & Desktop Web Companion.',
          'Dedicated full-screen Privacy Policy, Changelog, Terms of Use, and Open-Source Licenses pages with zero Pro paywalls.',
        ],
      },
      {
        ver: 'v1.0.0 — Phase 1',
        date: 'January 1, 2027',
        items: [
          'Complete Finora emerald-and-white Home screen with 21 customizable Overview cards and 1-tap Repeat from yesterday.',
          'Printable PDF Statement generator, CSV export, encrypted backups, and 48 native Finora app icons.',
        ],
      },
    ];
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Changelog" backTo="settings" />
        {releases.map((rel) => (
          <View key={rel.ver} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: theme.textPrimary }}>{rel.ver}</Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>{rel.date}</Text>
            </View>
            {rel.items.map((it, i) => (
              <Text key={i} style={{ fontSize: 12, lineHeight: 19, color: theme.textSecondary, marginBottom: 6 }}>
                • {it}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    );
  }

  // =========================================================================
  // 18. TERMS OF USE & 19. OPEN-SOURCE LICENSES
  // =========================================================================
  if (screen === 'terms-of-use') {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
        <Header title="Terms of Use" backTo="legal-info" />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 13, lineHeight: 20, color: theme.textSecondary }}>
            Finora is a personal finance tracking application provided for personal organization only. Generated statements and reports are personal summaries and are not official bank or tax documents. All features in Finora are unlocked free of subscriptions.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={styles.scroll}>
      <Header title="Open-Source Licenses" backTo="legal-info" />
      {[
        { name: 'React Native & Expo', lic: 'MIT License' },
        { name: 'Ionicons (@expo/vector-icons)', lic: 'MIT License' },
        { name: 'react-native-svg', lic: 'MIT License' },
        { name: '@noble/ciphers & @noble/hashes', lic: 'MIT License' },
      ].map((lib) => (
        <View key={lib.name} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>{lib.name}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>{lib.lic}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  backBtn: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '900', flex: 1, textAlign: 'center' },
  heroBanner: { padding: 18 },
  card: { padding: 14, borderWidth: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  listRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  rowTitle: { fontSize: 13, fontWeight: '800' },
  rowSub: { fontSize: 11, marginTop: 2 },
  groupHead: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8 },
  input: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, minHeight: 46, fontSize: 14 },
  primaryBtn: { paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryBtnSm: { minHeight: 46, minWidth: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pillBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  segWrap: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceTile: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, borderWidth: 1.5 },
  widgetPreviewBox: { padding: 12, borderRadius: 14 },
  iconLarge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
