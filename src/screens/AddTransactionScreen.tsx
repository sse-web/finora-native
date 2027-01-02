import React, { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { nowTime, parseAmount, todayISO } from '../utils/finance';
import { CURRENCIES } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { CalculatorModal } from '../components/CalculatorModal';
import { BottomSheetModal } from '../components/BottomSheetModal';
import type { Transaction, TxType } from '../types';

function parseIsoDate(iso: string): Date {
  const parts = (iso || '').split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date();
}

function parseTimeStr(hm: string): Date {
  const d = new Date();
  const parts = (hm || '').split(':').map(Number);
  if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    d.setHours(parts[0], parts[1], 0, 0);
  }
  return d;
}

function formatDateNice(iso: string): string {
  const d = parseIsoDate(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function formatTime12h(hm: string): string {
  const [hRaw, mRaw] = (hm || '12:00').split(':').map(Number);
  const h = Number.isNaN(hRaw) ? 12 : hRaw;
  const m = Number.isNaN(mRaw) ? 0 : mRaw;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr12 = h % 12 || 12;
  return `${hr12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export const AddTransactionScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    currency,
    phase2,
    updateRoot,
    updateProfile,
    navigate,
    getAllExpenseCats,
    getAllIncomeCats,
    getAccountById,
    fmtMoney,
    fmtShort,
    showToast,
    curOf,
  } = useFinora();

  const d = root.addTxDraft;
  const formats = phase2.formats;
  const autofill = formats.autofill;

  const original = profile.transactions.find((t) => t.id === root.editingTxId);
  const chipsFor = (selected?: string | null, saved?: string | null) =>
    profile.accounts.filter((a) => !a.archived || (!!original && (a.id === selected || a.id === saved)));
  const cats = d.type === 'income' ? getAllIncomeCats() : getAllExpenseCats();

  const activeCurrencyCode = curOf(d.accountId);
  const activeCurrencySymbol =
    CURRENCIES.find((c) => c.code === activeCurrencyCode)?.symbol || currency.symbol || '₹';

  const [accOpen, setAccOpen] = useState(true);
  const [catOpen, setCatOpen] = useState(true);
  const [labelOpen, setLabelOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [addLabelOpen, setAddLabelOpen] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);
  const [titleFocused, setTitleFocused] = useState(false);

  const setDraft = (patch: Partial<typeof d>) =>
    updateRoot((prev) => ({ ...prev, addTxDraft: { ...prev.addTxDraft, ...patch } }));

  // Live Autofill Suggestions driven by phase2.formats.autofill
  const autofillSuggestions = useMemo(() => {
    if (!autofill.enabled || !autofill.names) return [];
    const q = d.name.trim().toLowerCase();
    if (!q && !titleFocused) return [];
    const seen = new Set<string>();
    const hits: Transaction[] = [];
    for (const tx of profile.transactions) {
      const key = tx.title.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      if (q && !key.includes(q)) continue;
      if (q && key === q) continue;
      seen.add(key);
      hits.push(tx);
      if (hits.length >= 5) break;
    }
    return hits;
  }, [autofill.enabled, autofill.names, d.name, titleFocused, profile.transactions]);

  const applyAutofillSuggestion = (tx: Transaction) => {
    const patch: Partial<typeof d> = { name: tx.title };
    if (autofill.amount) patch.amount = String(tx.amount);
    if (autofill.txType) patch.type = tx.type;
    if (autofill.account && profile.accounts.some((a) => a.id === tx.accountId && !a.archived)) {
      patch.accountId = tx.accountId;
      if (tx.type === 'transfer' && tx.toAccountId) patch.toAccountId = tx.toAccountId;
    }
    if (autofill.category && tx.type !== 'transfer') patch.category = tx.category;
    if (autofill.description && tx.description) patch.description = tx.description;
    if (autofill.labels && tx.labels?.length) patch.labels = [...tx.labels];
    setDraft(patch);
    showToast(`Autofilled from "${tx.title}"`);
  };

  // Dynamic Pill Style driven by phase2.formats.outlinedPills & phase2.formats.largePills
  const pillStyle = (selected: boolean) => {
    const padH = formats.largePills ? 15 : 12;
    const padV = formats.largePills ? 11 : 8;
    if (formats.outlinedPills) {
      return {
        paddingHorizontal: padH,
        paddingVertical: padV,
        borderRadius: formats.largePills ? 14 : 12,
        borderWidth: 1.5,
        borderColor: selected ? theme.brand : theme.border,
        backgroundColor: selected ? theme.brandSoft : 'transparent',
      };
    }
    return {
      paddingHorizontal: padH,
      paddingVertical: padV,
      borderRadius: formats.largePills ? 14 : 12,
      borderWidth: 1,
      borderColor: selected ? theme.brand : 'transparent',
      backgroundColor: selected ? theme.brand : theme.surfaceMuted,
    };
  };

  const pillTextColor = (selected: boolean) => {
    if (formats.outlinedPills) return selected ? theme.brand : theme.textPrimary;
    return selected ? '#FFFFFF' : theme.textPrimary;
  };

  const pillIconColor = (selected: boolean) => {
    if (formats.outlinedPills) return selected ? theme.brand : theme.textSecondary;
    return selected ? '#FFFFFF' : theme.textSecondary;
  };

  const pillFontSize = formats.largePills ? 13.5 : 12;
  const pillIconSize = formats.largePills ? 16 : 14;

  const handleBack = () => {
    const hasUnsaved = Boolean(d.name.trim() || d.amount.trim() || d.description.trim());
    if (!hasUnsaved) {
      navigate('home');
      return;
    }
    Alert.alert('Discard changes?', 'Your unsaved transaction details will be cleared.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          updateRoot((prev) => ({
            ...prev,
            editingTxId: null,
            addTxDraft: { ...prev.addTxDraft, name: '', amount: '', description: '', labels: [] },
            currentScreen: 'home',
          }));
        },
      },
    ]);
  };

  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setPickerMode(null);
    }
    if (event.type === 'dismissed' || !selected) return;
    if (pickerMode === 'date') {
      const y = selected.getFullYear();
      const m = String(selected.getMonth() + 1).padStart(2, '0');
      const day = String(selected.getDate()).padStart(2, '0');
      setDraft({ date: `${y}-${m}-${day}` });
    } else if (pickerMode === 'time') {
      const hh = String(selected.getHours()).padStart(2, '0');
      const mm = String(selected.getMinutes()).padStart(2, '0');
      setDraft({ time: `${hh}:${mm}` });
    }
  };

  const commitTx = (mode: 'default' | 'another' | 'template' | 'recurring') => {
    const amt = parseAmount(d.amount);
    if (!amt || amt <= 0) {
      showToast('Enter a valid amount');
      return;
    }
    if (d.type === 'transfer' && d.accountId === d.toAccountId) {
      showToast('Pick two different accounts');
      return;
    }
    const rec: Transaction = {
      id: root.editingTxId || 'tx-' + Date.now(),
      title: d.name.trim() || (d.type === 'transfer' ? 'Transfer' : d.category),
      category: d.type === 'transfer' ? 'Transfer' : d.category,
      type: d.type,
      amount: amt,
      accountId: d.accountId,
      toAccountId: d.type === 'transfer' ? d.toAccountId : null,
      description: d.description.trim(),
      date: d.date || todayISO(),
      time: d.time || nowTime(),
      attachmentName: d.attachmentName || '',
      labels: [...(d.labels || [])],
    };

    updateProfile((p) => {
      const exists = root.editingTxId && p.transactions.some((x) => x.id === root.editingTxId);
      const nextTxs = exists
        ? p.transactions.map((x) => (x.id === root.editingTxId ? rec : x))
        : [rec, ...p.transactions];
      const nextTemplates =
        mode === 'template'
          ? [
              ...p.templates,
              {
                id: 'tpl-' + Date.now(),
                title: rec.title,
                amount: amt,
                category: rec.category,
                accountId: rec.accountId,
                type: rec.type,
                toAccountId: rec.toAccountId,
              },
            ]
          : p.templates;
      const nextRec =
        mode === 'recurring'
          ? [
              {
                id: 'rec-' + Date.now(),
                title: rec.title,
                amount: amt,
                category: rec.category,
                accountId: rec.accountId,
                cycle: 'Monthly',
                type: rec.type,
                toAccountId: rec.toAccountId,
              },
              ...p.recurring,
            ]
          : p.recurring;
      return { ...p, transactions: nextTxs, templates: nextTemplates, recurring: nextRec };
    });

    updateRoot((prev) => ({
      ...prev,
      editingTxId: null,
      addTxDraft: { ...prev.addTxDraft, name: '', amount: '', description: '', attachmentName: '', labels: [] },
      currentScreen: mode === 'another' ? 'add-tx' : 'home',
    }));

    showToast(
      mode === 'another'
        ? 'Saved! Add next record'
        : mode === 'template'
        ? 'Saved & pinned to Templates'
        : mode === 'recurring'
        ? 'Saved & added to Recurring'
        : `Saved ${d.type}: ${fmtMoney(amt, curOf(d.accountId))}`
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 48, gap: 14 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
        </Pressable>
        <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary }}>
          {root.editingTxId ? 'Edit Transaction' : 'Transaction'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* 2. 3-Segment Type Switcher in Muted Rounded-2xl Container */}
      <View style={[styles.segContainer, { backgroundColor: theme.surfaceMuted }]}>
        {(['expense', 'income', 'transfer'] as TxType[]).map((t) => {
          const active = d.type === t;
          const activeBg = t === 'expense' ? theme.danger : t === 'income' ? theme.brand : '#2563EB';
          return (
            <Pressable
              key={t}
              onPress={() => setDraft({ type: t, category: t === 'income' ? 'Salary' : 'Food' })}
              style={[styles.segBtn, active && { backgroundColor: activeBg }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '700',
                  textTransform: 'capitalize',
                  color: active ? '#FFFFFF' : theme.textSecondary,
                }}
              >
                {t}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 3. Amount Input with Currency Prefix Pill + Calculator Button */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Amount</Text>
        <View
          style={[
            styles.amountBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={[styles.currencyPill, { backgroundColor: theme.brandSoft }]}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.brand }}>
              {activeCurrencySymbol}
            </Text>
          </View>
          <TextInput
            value={d.amount}
            onChangeText={(v) => setDraft({ amount: v })}
            keyboardType={formats.allowDecimals ? 'decimal-pad' : 'number-pad'}
            autoFocus={!formats.hideKeyboard && !root.editingTxId}
            placeholder={formats.allowDecimals ? '0.00' : '0'}
            placeholderTextColor={theme.textMuted}
            style={{
              flex: 1,
              color: theme.textPrimary,
              fontWeight: '800',
              fontSize: 21,
              paddingVertical: 6,
            }}
          />
          <Pressable
            onPress={() => setCalcOpen(true)}
            style={[styles.calcBtn, { backgroundColor: theme.brandSoft }]}
          >
            <Ionicons name="calculator-outline" size={20} color={theme.brand} />
          </Pressable>
        </View>
      </View>

      {/* 4. Title Input + Live Autofill Suggestions */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          {d.type === 'income' ? 'Income title' : d.type === 'transfer' ? 'Transfer title' : 'Expense title'}
        </Text>
        <TextInput
          value={d.name}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => setTimeout(() => setTitleFocused(false), 180)}
          onChangeText={(v) => setDraft({ name: v })}
          placeholder="e.g. Lunch, Uber ride, Salary"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary },
          ]}
        />
        {autofillSuggestions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            contentContainerStyle={{ gap: 8, marginTop: 8 }}
          >
            {autofillSuggestions.map((tx) => (
              <Pressable
                key={tx.id}
                onPress={() => applyAutofillSuggestion(tx)}
                style={[
                  styles.suggestChip,
                  { backgroundColor: theme.brandSoft, borderColor: theme.border },
                ]}
              >
                <Ionicons name="sparkles" size={12} color={theme.brand} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                  {tx.title}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>
                  · {fmtShort(tx.amount, curOf(tx.accountId))}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      {/* 5. Description (optional) */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Description (optional)</Text>
        <TextInput
          value={d.description}
          onChangeText={(v) => setDraft({ description: v })}
          placeholder="Add a short note..."
          placeholderTextColor={theme.textMuted}
          multiline
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
              minHeight: 54,
              textAlignVertical: 'center',
            },
          ]}
        />
      </View>

      {/* 6. 2-Column Native Date & Time Triggers */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          onPress={() => setPickerMode('date')}
          style={[styles.dateBox, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>Date</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginTop: 3 }}>
              {formatDateNice(d.date)}
            </Text>
          </View>
          <Ionicons name="calendar-outline" size={19} color={theme.brand} />
        </Pressable>

        <Pressable
          onPress={() => setPickerMode('time')}
          style={[styles.dateBox, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>Time</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginTop: 3 }}>
              {formatTime12h(d.time)}
            </Text>
          </View>
          <Ionicons name="time-outline" size={19} color={theme.brand} />
        </Pressable>
      </View>

      {pickerMode !== null && (
        <View>
          <DateTimePicker
            value={pickerMode === 'date' ? parseIsoDate(d.date) : parseTimeStr(d.time)}
            mode={pickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onPickerChange}
          />
          {Platform.OS === 'ios' && (
            <Pressable
              onPress={() => setPickerMode(null)}
              style={[styles.saveBtn, { backgroundColor: theme.brand, marginTop: 8 }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Done</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* 7. Account Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <Pressable onPress={() => setAccOpen(!accOpen)} style={styles.cardHeader}>
          <View>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
              {d.type === 'transfer' ? 'Transfer account from' : 'Account'}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>
              {getAccountById(d.accountId).name} · {activeCurrencyCode}
            </Text>
          </View>
          <Ionicons name={accOpen ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} />
        </Pressable>
        {accOpen && (
          <View style={styles.chipWrap}>
            {chipsFor(d.accountId, original?.accountId).map((a) => {
              const sel = d.accountId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setDraft({ accountId: a.id })}
                  style={[styles.chipBase, pillStyle(sel)]}
                >
                  <Ionicons
                    name={a.icon as keyof typeof Ionicons.glyphMap}
                    size={pillIconSize}
                    color={pillIconColor(sel)}
                  />
                  <Text style={{ fontSize: pillFontSize, fontWeight: '600', color: pillTextColor(sel) }}>
                    {a.name}
                    {a.archived ? ' (Archived)' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* 8. Transfer To OR Category Card */}
      {d.type === 'transfer' ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
          ]}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary, marginBottom: 4 }}>
            Transfer account to
          </Text>
          <View style={styles.chipWrap}>
            {chipsFor(d.toAccountId, original?.toAccountId).map((a) => {
              const sel = d.toAccountId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setDraft({ toAccountId: a.id })}
                  style={[styles.chipBase, pillStyle(sel)]}
                >
                  <Ionicons
                    name={a.icon as keyof typeof Ionicons.glyphMap}
                    size={pillIconSize}
                    color={pillIconColor(sel)}
                  />
                  <Text style={{ fontSize: pillFontSize, fontWeight: '600', color: pillTextColor(sel) }}>
                    {a.name}
                    {a.archived ? ' (Archived)' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
          ]}
        >
          <Pressable onPress={() => setCatOpen(!catOpen)} style={styles.cardHeader}>
            <View>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Category</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>{d.category}</Text>
            </View>
            <Ionicons name={catOpen ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} />
          </Pressable>
          {catOpen && (
            <View style={styles.chipWrap}>
              {cats.map((c) => {
                const sel = d.category === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setDraft({ category: c.id })}
                    style={[styles.chipBase, pillStyle(sel)]}
                  >
                    <Ionicons
                      name={c.icon as keyof typeof Ionicons.glyphMap}
                      size={pillIconSize}
                      color={pillIconColor(sel)}
                    />
                    <Text style={{ fontSize: pillFontSize, fontWeight: '600', color: pillTextColor(sel) }}>
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setAddCatOpen(true)}
                style={[
                  styles.chipBase,
                  {
                    paddingHorizontal: formats.largePills ? 15 : 12,
                    paddingVertical: formats.largePills ? 11 : 8,
                    borderRadius: formats.largePills ? 14 : 12,
                    backgroundColor: theme.brandSoft,
                  },
                ]}
              >
                <Text style={{ fontSize: pillFontSize, fontWeight: '700', color: theme.brand }}>+ New</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* 9. Labels Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <Pressable onPress={() => setLabelOpen(!labelOpen)} style={styles.cardHeader}>
          <View>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Labels</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>
              {d.labels.length ? d.labels.map((l) => `#${l}`).join(', ') : 'Optional tags'}
            </Text>
          </View>
          <Ionicons name={labelOpen ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} />
        </Pressable>
        {labelOpen && (
          <View style={styles.chipWrap}>
            {profile.labels.map((lb) => {
              const sel = d.labels.includes(lb);
              return (
                <Pressable
                  key={lb}
                  onPress={() =>
                    setDraft({ labels: sel ? d.labels.filter((x) => x !== lb) : [...d.labels, lb] })
                  }
                  style={[styles.chipBase, pillStyle(sel)]}
                >
                  <Text style={{ fontSize: pillFontSize, fontWeight: '600', color: pillTextColor(sel) }}>
                    #{lb}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => setAddLabelOpen(true)}
              style={[
                styles.chipBase,
                {
                  paddingHorizontal: formats.largePills ? 15 : 12,
                  paddingVertical: formats.largePills ? 11 : 8,
                  borderRadius: formats.largePills ? 14 : 12,
                  backgroundColor: theme.brandSoft,
                },
              ]}
            >
              <Text style={{ fontSize: pillFontSize, fontWeight: '700', color: theme.brand }}>+ New</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* 10. Split Save Action Bar */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
        <Pressable onPress={() => commitTx('default')} style={[styles.saveBtn, { backgroundColor: theme.brand }]}>
          <Ionicons name="checkmark-circle-outline" size={19} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>
            {root.editingTxId ? 'Update transaction' : 'Add transaction'}
          </Text>
        </Pressable>
        <Pressable onPress={() => setMoreOpen(true)} style={[styles.moreBtn, { backgroundColor: theme.brand }]}>
          <Ionicons name="chevron-down" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <CalculatorModal
        visible={calcOpen}
        initialValue={d.amount || '0'}
        onClose={() => setCalcOpen(false)}
        onConfirm={(val) => setDraft({ amount: val })}
      />

      <BottomSheetModal visible={moreOpen} title="More Save Options" onClose={() => setMoreOpen(false)}>
        {[
          { mode: 'another' as const, title: 'Save & add another', sub: 'Stay here to log the next record' },
          { mode: 'template' as const, title: 'Save & add as template', sub: 'Pin to 1-tap Home templates' },
          { mode: 'recurring' as const, title: 'Save & set as recurring', sub: 'Add to monthly Recurring & Bills' },
        ].map((o) => (
          <Pressable
            key={o.mode}
            onPress={() => {
              setMoreOpen(false);
              commitTx(o.mode);
            }}
            style={[styles.sheetOpt, { backgroundColor: theme.surfaceMuted }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{o.title}</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2 }}>{o.sub}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={addCatOpen} title="New Category" onClose={() => setAddCatOpen(false)}>
        <TextInput
          value={newCatName}
          onChangeText={setNewCatName}
          placeholder="Category name"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary },
          ]}
        />
        <Pressable
          onPress={() => {
            const n = newCatName.trim();
            if (!n) return;
            const obj = { id: n, name: n, icon: 'pricetag-outline', bg: '#D1FAE5', text: '#047857', hex: '#059669' };
            updateProfile((p) =>
              d.type === 'income'
                ? { ...p, customIncomeCats: [...p.customIncomeCats, obj] }
                : { ...p, customExpenseCats: [...p.customExpenseCats, obj] }
            );
            setDraft({ category: n });
            setNewCatName('');
            setAddCatOpen(false);
          }}
          style={[styles.saveBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save Category</Text>
        </Pressable>
      </BottomSheetModal>

      <BottomSheetModal visible={addLabelOpen} title="New Label" onClose={() => setAddLabelOpen(false)}>
        <TextInput
          value={newLabelName}
          onChangeText={setNewLabelName}
          placeholder="e.g. Taxes"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary },
          ]}
        />
        <Pressable
          onPress={() => {
            const n = newLabelName.trim().replace(/^#/, '');
            if (!n) return;
            updateProfile((p) => ({ ...p, labels: p.labels.includes(n) ? p.labels : [...p.labels, n] }));
            setDraft({ labels: d.labels.includes(n) ? d.labels : [...d.labels, n] });
            setNewLabelName('');
            setAddLabelOpen(false);
          }}
          style={[styles.saveBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save Label</Text>
        </Pressable>
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segContainer: { flexDirection: 'row', padding: 4, borderRadius: 16, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    minHeight: 58,
  },
  currencyPill: {
    minWidth: 38,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  input: {
    borderRadius: 15,
    borderWidth: 1.5,
    paddingHorizontal: 15,
    paddingVertical: 13,
    minHeight: 50,
    fontSize: 15,
  },
  suggestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  dateBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 56,
  },
  card: { borderWidth: 1, padding: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chipBase: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 999,
  },
  moreBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sheetOpt: { padding: 14, borderRadius: 16, marginBottom: 8 },
});
