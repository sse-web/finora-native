import { nowTime, parseAmount, todayISO } from '../utils/finance';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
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
    root, profile, updateRoot, updateProfile, navigate,
    getAllExpenseCats, getAllIncomeCats, getAccountById, fmtMoney, showToast, curOf,
  } = useFinora();

  const d = root.addTxDraft;
  const original = profile.transactions.find((t) => t.id === root.editingTxId);
  const chipsFor = (selected?: string | null, saved?: string | null) =>
    profile.accounts.filter((a) => !a.archived || (!!original && (a.id === selected || a.id === saved)));
  const cats = d.type === 'income' ? getAllIncomeCats() : getAllExpenseCats();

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

  const setDraft = (patch: Partial<typeof d>) =>
    updateRoot((prev) => ({ ...prev, addTxDraft: { ...prev.addTxDraft, ...patch } }));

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
          ? [...p.templates, { id: 'tpl-' + Date.now(), title: rec.title, amount: amt, category: rec.category, accountId: rec.accountId, type: rec.type, toAccountId: rec.toAccountId }]
          : p.templates;
      const nextRec =
        mode === 'recurring'
          ? [{ id: 'rec-' + Date.now(), title: rec.title, amount: amt, category: rec.category, accountId: rec.accountId, cycle: 'Monthly', type: rec.type, toAccountId: rec.toAccountId }, ...p.recurring]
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
      contentContainerStyle={{ padding: 18, paddingBottom: 44, gap: 14 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
        </Pressable>
        <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary }}>
          {root.editingTxId ? 'Edit Transaction' : 'Transaction'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Type Switcher */}
      <View style={[styles.segBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {(['expense', 'income', 'transfer'] as TxType[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setDraft({ type: t, category: t === 'income' ? 'Salary' : 'Food' })}
            style={[styles.segBtn, d.type === t && { backgroundColor: theme.brand }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', textTransform: 'capitalize', color: d.type === t ? '#FFFFFF' : theme.textSecondary }}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>

      <View>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          {d.type === 'income' ? 'Income title' : d.type === 'transfer' ? 'Transfer title' : 'Expense title'}
        </Text>
        <TextInput
          value={d.name}
          onChangeText={(v) => setDraft({ name: v })}
          placeholder="e.g. Lunch, Uber ride"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary }]}
        />
      </View>

      <View>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Amount</Text>
        <View style={{ position: 'relative', justifyContent: 'center' }}>
          <TextInput
            value={d.amount}
            onChangeText={(v) => setDraft({ amount: v })}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.textPrimary,
                fontWeight: '800',
                fontSize: 17,
                paddingRight: 58,
              },
            ]}
          />
          <Pressable onPress={() => setCalcOpen(true)} style={[styles.calcBtn, { backgroundColor: theme.brandSoft }]}>
            <Ionicons name="calculator-outline" size={20} color={theme.brand} />
          </Pressable>
        </View>
      </View>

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

      {/* Native Date Picker & Time Picker Triggers */}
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

      {/* Collapsible Account Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Pressable onPress={() => setAccOpen(!accOpen)} style={styles.cardHeader}>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
              {d.type === 'transfer' ? 'Transfer account from' : 'Account'}
            </Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{getAccountById(d.accountId).name} · {curOf(d.accountId)}</Text>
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
                  style={[styles.chip, { backgroundColor: sel ? theme.brand : theme.surfaceMuted }]}
                >
                  <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={14} color={sel ? '#FFFFFF' : theme.textSecondary} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: sel ? '#FFFFFF' : theme.textPrimary }}>{a.name}{a.archived ? ' (Archived)' : ''}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {d.type === 'transfer' ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary, marginBottom: 10 }}>Transfer account to</Text>
          <View style={styles.chipWrap}>
            {chipsFor(d.toAccountId, original?.toAccountId).map((a) => {
              const sel = d.toAccountId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setDraft({ toAccountId: a.id })}
                  style={[styles.chip, { backgroundColor: sel ? theme.brand : theme.surfaceMuted }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: sel ? '#FFFFFF' : theme.textPrimary }}>{a.name}{a.archived ? ' (Archived)' : ''}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Pressable onPress={() => setCatOpen(!catOpen)} style={styles.cardHeader}>
            <View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Category</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>{d.category}</Text>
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
                    style={[styles.chip, { backgroundColor: sel ? theme.brand : theme.surfaceMuted }]}
                  >
                    <Ionicons name={c.icon as keyof typeof Ionicons.glyphMap} size={14} color={sel ? '#FFFFFF' : theme.textSecondary} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: sel ? '#FFFFFF' : theme.textPrimary }}>{c.name}</Text>
                  </Pressable>
                );
              })}
              <Pressable onPress={() => setAddCatOpen(true)} style={[styles.chip, { backgroundColor: theme.brandSoft }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Collapsible Labels Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Pressable onPress={() => setLabelOpen(!labelOpen)} style={styles.cardHeader}>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Labels</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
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
                  style={[styles.chip, { backgroundColor: sel ? theme.brand : theme.surfaceMuted }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: sel ? '#FFFFFF' : theme.textPrimary }}>#{lb}</Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => setAddLabelOpen(true)} style={[styles.chip, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Split Save Button */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
        <Pressable onPress={() => commitTx('default')} style={[styles.saveBtn, { backgroundColor: theme.brand }]}>
          <Ionicons name="save-outline" size={18} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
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
            onPress={() => { setMoreOpen(false); commitTx(o.mode); }}
            style={[styles.sheetOpt, { backgroundColor: theme.surfaceMuted }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{o.title}</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{o.sub}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={addCatOpen} title="New Category" onClose={() => setAddCatOpen(false)}>
        <TextInput
          value={newCatName}
          onChangeText={setNewCatName}
          placeholder="Category name"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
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
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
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
  segBar: { flexDirection: 'row', padding: 4, borderRadius: 999, borderWidth: 1 },
  segBtn: { flex: 1, paddingVertical: 11, borderRadius: 999, alignItems: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  input: {
    borderRadius: 15,
    borderWidth: 1.5,
    paddingHorizontal: 15,
    paddingVertical: 13,
    minHeight: 50,
    fontSize: 15,
  },
  calcBtn: { position: 'absolute', right: 8, width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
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
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  saveBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 999 },
  moreBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sheetOpt: { padding: 14, borderRadius: 16, marginBottom: 8 },
});
