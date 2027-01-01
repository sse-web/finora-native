import { byNewest, convert, parseAmount, todayISO } from '../utils/finance';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { SparklineSvg } from '../components/SvgCharts';
import { TxRow } from '../components/TxRow';
import { ACCOUNT_COLORS, ACCOUNT_TYPES, CURRENCIES } from '../theme/colors';
import type { Account, AccountTypeId, AccountViewMode, Transaction } from '../types';

export const AccountsScreen: React.FC<{ onSelectTx: (tx: Transaction) => void }> = ({ onSelectTx }) => {
  const { theme } = useTheme();
  const {
    root, profile, updateRoot, updateProfile, navigate,
    getAccountStats, getAccountColor, fmtMoney, showToast, curOf,
  } = useFinora();

  const [viewModal, setViewModal] = useState(false);
  const [emiModal, setEmiModal] = useState(false);
  const [emiTitle, setEmiTitle] = useState('');
  const [emiTotal, setEmiTotal] = useState('');
  const [emiMonths, setEmiMonths] = useState('6');

  // Edit account local draft state
  const [editTypeSheet, setEditTypeSheet] = useState(false);
  const [editCurSheet, setEditCurSheet] = useState(false);
  const [editParentSheet, setEditParentSheet] = useState(false);
  const editingAcc = root.editingAccountId ? profile.accounts.find((a) => a.id === root.editingAccountId) || null : null;

  const [formName, setFormName] = useState(editingAcc?.name || '');
  const [formType, setFormType] = useState<AccountTypeId>(editingAcc?.type || 'Bank');
  const [formCur, setFormCur] = useState(editingAcc?.currencyCode || profile.currencyCode);
  const [formParent, setFormParent] = useState(editingAcc?.parentId || '');
  const [formHolder, setFormHolder] = useState(editingAcc?.holder || profile.name);
  const [formNum, setFormNum] = useState(editingAcc?.number || '');
  const [formBal, setFormBal] = useState(String(editingAcc?.initialBalance ?? 0));
  const [formOwed, setFormOwed] = useState(editingAcc?.isOwed ?? false);
  const [formDef, setFormDef] = useState(editingAcc?.isDefault ?? false);
  const [formCount, setFormCount] = useState(editingAcc?.countInTotal ?? true);
  const [formExcl, setFormExcl] = useState(editingAcc?.excluded ?? false);
  const [formColor, setFormColor] = useState(editingAcc?.colorId || 'emerald');

  const openEditor = (acc: Account | null) => {
    setFormName(acc?.name || '');
    setFormType(acc?.type || 'Bank');
    setFormCur(acc?.currencyCode || profile.currencyCode);
    setFormParent(acc?.parentId || '');
    setFormHolder(acc?.holder || profile.name);
    setFormNum(acc?.number || '');
    setFormBal(String(acc?.initialBalance ?? 0));
    setFormOwed(acc?.isOwed ?? false);
    setFormDef(acc?.isDefault ?? false);
    setFormCount(acc?.countInTotal ?? true);
    setFormExcl(acc?.excluded ?? false);
    setFormColor(acc?.colorId || 'emerald');
    updateRoot((p) => ({ ...p, editingAccountId: acc ? acc.id : null, currentScreen: 'edit-account' }));
  };

  if (root.currentScreen === 'edit-account') {
    const typeObj = ACCOUNT_TYPES.find((t) => t.id === formType) || ACCOUNT_TYPES[0];
    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 12 }}>
        <View style={styles.header}>
          <Pressable onPress={() => navigate('accounts')} style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
          </Pressable>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
            {root.editingAccountId ? 'Edit Account' : 'Add Account'}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <TextInput value={formName} onChangeText={setFormName} placeholder="Account name (e.g. HDFC Bank)" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary }]} />

        <Pressable onPress={() => setEditTypeSheet(true)} style={[styles.pickerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Account type</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{typeObj.label}</Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => setEditCurSheet(true)} style={[styles.pickerRow, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View>
              <Text style={{ fontSize: 10, color: theme.textMuted }}>Currency</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{formCur}</Text>
            </View>
            <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
          </Pressable>
          <Pressable onPress={() => setEditParentSheet(true)} style={[styles.pickerRow, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 10, color: theme.textMuted }}>Parent Account</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                {formParent ? profile.accounts.find((x) => x.id === formParent)?.name || 'None' : 'None'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TextInput value={formHolder} onChangeText={setFormHolder} placeholder="Holder" placeholderTextColor={theme.textMuted} style={[styles.input, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary }]} />
          <TextInput value={formNum} onChangeText={setFormNum} placeholder="Number" placeholderTextColor={theme.textMuted} style={[styles.input, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary }]} />
        </View>

        <TextInput value={formBal} onChangeText={setFormBal} keyboardType="decimal-pad" placeholder="Initial balance" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary, fontWeight: '700' }]} />

        <View style={[styles.segBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable onPress={() => setFormOwed(false)} style={[styles.segBtn, !formOwed && { backgroundColor: theme.brand }]}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: !formOwed ? '#FFFFFF' : theme.textSecondary }}>I have</Text>
          </Pressable>
          <Pressable onPress={() => setFormOwed(true)} style={[styles.segBtn, formOwed && { backgroundColor: theme.danger }]}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: formOwed ? '#FFFFFF' : theme.textSecondary }}>I owe</Text>
          </Pressable>
        </View>

        <View style={[styles.toggleCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.toggleRow}><Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>Set default account</Text><Switch value={formDef} onValueChange={setFormDef} trackColor={{ true: theme.brand }} /></View>
          <View style={styles.toggleRow}><Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>Count in Total balance</Text><Switch value={formCount} onValueChange={setFormCount} trackColor={{ true: theme.brand }} /></View>
          <View style={styles.toggleRow}><Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>Exclude account</Text><Switch value={formExcl} onValueChange={setFormExcl} trackColor={{ true: theme.brand }} /></View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {ACCOUNT_COLORS.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setFormColor(c.id)}
              style={[styles.colorDot, { backgroundColor: c.hex, borderWidth: formColor === c.id ? 3 : 0, borderColor: theme.textPrimary }]}
            />
          ))}
        </View>

        <Pressable
          onPress={() => {
            if (!formName.trim()) { showToast('Enter account name'); return; }
            const openingBal = formBal.trim() ? parseAmount(formBal) : 0;
            if (Number.isNaN(openingBal)) { showToast('Enter a valid balance'); return; }
            const payload: Account = {
              id: root.editingAccountId || 'acc-' + Date.now(),
              name: formName.trim(),
              type: formType,
              currencyCode: formCur,
              parentId: formParent,
              holder: formHolder.trim() || profile.name,
              number: formNum.trim() || '0000',
              initialBalance: openingBal,
              isOwed: formOwed,
              isDefault: formDef,
              countInTotal: formCount,
              excluded: formExcl,
              colorId: formColor,
              shapeId: 'squircle',
              icon: typeObj.icon,
              archived: false,
              instalments: editingAcc?.instalments || [],
            };
            // mode 'convert' changes this account's amounts; 'relabel' keeps the numbers
            const save = (mode: 'relabel' | 'convert') => {
              const rate = (code: string) => (CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]).rateToINR;
              const id = payload.id;
              const from = curOf(id);
              const cv = (n: number) => (mode === 'convert' ? convert(n, rate(from), rate(formCur)) : n);
              updateProfile((p) => {
                const base = formDef ? p.accounts.map((a) => ({ ...a, isDefault: false })) : p.accounts;
                // a balance retyped in this edit is taken as already being in the new currency
                const next: Account = {
                  ...payload,
                  initialBalance: editingAcc && openingBal === editingAcc.initialBalance ? cv(openingBal) : openingBal,
                  instalments: payload.instalments.map((i) => ({ ...i, total: cv(i.total) })),
                };
                const own = <X extends { accountId: string; amount: number }>(x: X): X => (x.accountId === id ? { ...x, amount: cv(x.amount) } : x);
                return {
                  ...p,
                  accounts: root.editingAccountId ? base.map((a) => (a.id === id ? next : a)) : [...base, next],
                  transactions: p.transactions.map(own),
                  templates: p.templates.map(own),
                  recurring: p.recurring.map(own),
                };
              });
              navigate('accounts');
              showToast(root.editingAccountId ? 'Account updated' : 'Account created');
            };

            const id = root.editingAccountId;
            const hasHistory = !!id && profile.transactions.some((t) => t.accountId === id || t.toAccountId === id);
            if (!id || !hasHistory || curOf(id) === formCur) return save('relabel');
            Alert.alert(
              'Change account currency?',
              `This account has transactions in ${curOf(id)}. Relabel keeps the same numbers as ${formCur}. Convert changes them using the app's fixed rates.`,
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Relabel', onPress: () => save('relabel') },
                { text: 'Convert', onPress: () => save('convert') },
              ]
            );
          }}
          style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{root.editingAccountId ? 'Update account' : 'Create account'}</Text>
        </Pressable>

        <BottomSheetModal visible={editTypeSheet} title="Select Account Type" onClose={() => setEditTypeSheet(false)}>
          {ACCOUNT_TYPES.map((t) => (
            <Pressable key={t.id} onPress={() => { setFormType(t.id); setEditTypeSheet(false); }} style={[styles.sheetOpt, { backgroundColor: formType === t.id ? theme.brandSoft : theme.surfaceMuted }]}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{t.label}</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>{t.sub}</Text>
            </Pressable>
          ))}
        </BottomSheetModal>

        <BottomSheetModal visible={editCurSheet} title="Account Currency" onClose={() => setEditCurSheet(false)}>
          {CURRENCIES.map((c) => (
            <Pressable key={c.code} onPress={() => { setFormCur(c.code); setEditCurSheet(false); }} style={[styles.sheetOpt, { backgroundColor: formCur === c.code ? theme.brandSoft : theme.surfaceMuted }]}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{c.symbol}  {c.name} ({c.code})</Text>
            </Pressable>
          ))}
        </BottomSheetModal>

        <BottomSheetModal visible={editParentSheet} title="Parent Account" onClose={() => setEditParentSheet(false)}>
          <Pressable onPress={() => { setFormParent(''); setEditParentSheet(false); }} style={[styles.sheetOpt, { backgroundColor: !formParent ? theme.brandSoft : theme.surfaceMuted }]}>
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>None (Top-level)</Text>
          </Pressable>
          {profile.accounts.filter((a) => !a.archived && a.id !== root.editingAccountId).map((a) => (
            <Pressable key={a.id} onPress={() => { setFormParent(a.id); setEditParentSheet(false); }} style={[styles.sheetOpt, { backgroundColor: formParent === a.id ? theme.brandSoft : theme.surfaceMuted }]}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{a.name} ({a.type})</Text>
            </Pressable>
          ))}
        </BottomSheetModal>
      </ScrollView>
    );
  }

  if (root.currentScreen === 'account-detail') {
    const acc = profile.accounts.find((a) => a.id === root.selectedAccountId) || profile.accounts[0];
    const st = getAccountStats(acc);
    const col = getAccountColor(acc.colorId);
    const txs = profile.transactions.filter((t) => t.accountId === acc.id || t.toAccountId === acc.id).sort(byNewest);
    const isLastActive = !acc.archived && profile.accounts.filter((a) => !a.archived).length <= 1;

    const archive = () => {
      if (isLastActive) return showToast('Keep at least 1 account');
      updateProfile((p) => ({ ...p, accounts: p.accounts.map((a) => (a.id === acc.id ? { ...a, archived: true } : a)) }));
      navigate('accounts');
      showToast('Account archived');
    };

    const remove = () => {
      if (isLastActive) return showToast('Keep at least 1 account');
      if (txs.length) {
        return Alert.alert('Account has transactions', `${acc.name} has ${txs.length}. Archive it to keep your history, or delete those transactions first.`, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Archive', onPress: archive },
        ]);
      }
      Alert.alert('Delete account?', `${acc.name} and its saved templates and recurring bills will be removed.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const uses = (x: { accountId: string; toAccountId?: string | null }) => x.accountId === acc.id || x.toAccountId === acc.id;
            updateProfile((p) => ({
              ...p,
              accounts: p.accounts.filter((a) => a.id !== acc.id),
              templates: p.templates.filter((x) => !uses(x)),
              recurring: p.recurring.filter((x) => !uses(x)),
            }));
            navigate('accounts');
            showToast('Account deleted');
          },
        },
      ]);
    };

    return (
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 14 }}>
        <View style={styles.header}>
          <Pressable onPress={() => navigate('accounts')} style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
          </Pressable>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>{acc.name}</Text>
          <Pressable onPress={() => openEditor(acc)} style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="create-outline" size={18} color={theme.brand} />
          </Pressable>
        </View>

        <LinearGradient colors={[col.hex, col.hex2]} style={styles.accCard}>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>{acc.type} · •••• {acc.number}</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 6 }}>{fmtMoney(acc.isOwed ? Math.abs(st.balance) : st.balance, curOf(acc.id))}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 4 }}>{acc.isOwed ? (st.balance < 0 ? 'In credit' : 'Owed') : 'Available'}</Text>
        </LinearGradient>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Income</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.brand, marginTop: 4 }}>{fmtMoney(st.inc, curOf(acc.id))}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Expense</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.danger, marginTop: 4 }}>{fmtMoney(st.exp, curOf(acc.id))}</Text>
          </View>
        </View>

        {acc.type === 'Credit card' && (
          <View style={[styles.toggleCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.header}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Instalment / EMI Plans</Text>
              <Pressable onPress={() => setEmiModal(true)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add EMI</Text>
              </Pressable>
            </View>
            {(acc.instalments || []).map((emi) => (
              <View key={emi.id} style={[styles.sheetOpt, { backgroundColor: theme.surfaceMuted, marginTop: 8 }]}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{emi.title}</Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  {fmtMoney(emi.total / emi.months, curOf(acc.id))}/mo · {emi.paidMonths}/{emi.months} paid
                </Text>
              </View>
            ))}
          </View>
        )}

        <View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 8 }}>Account Transactions</Text>
          {txs.map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)}
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable
            onPress={archive}
            style={[styles.secondaryBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Archive</Text>
          </Pressable>
          <Pressable
            onPress={remove}
            style={[styles.secondaryBtn, { backgroundColor: theme.dangerSoft }]}
          >
            <Text style={{ fontWeight: '700', color: theme.danger }}>Delete</Text>
          </Pressable>
        </View>

        <BottomSheetModal visible={emiModal} title="Add Instalment Plan" onClose={() => setEmiModal(false)}>
          <TextInput value={emiTitle} onChangeText={setEmiTitle} placeholder="Purchase name" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]} />
          <TextInput value={emiTotal} onChangeText={setEmiTotal} keyboardType="numeric" placeholder="Total amount" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary, marginTop: 10 }]} />
          <TextInput value={emiMonths} onChangeText={setEmiMonths} keyboardType="numeric" placeholder="Months" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary, marginTop: 10 }]} />
          <Pressable
            onPress={() => {
              const tot = parseAmount(emiTotal) || 0;
              const mo = parseInt(emiMonths, 10) || 6;
              if (!emiTitle.trim() || tot <= 0) return;
              updateProfile((p) => ({
                ...p,
                accounts: p.accounts.map((a) =>
                  a.id === acc.id
                    ? { ...a, instalments: [{ id: 'emi-' + Date.now(), title: emiTitle.trim(), total: tot, months: mo, paidMonths: 0 }, ...(a.instalments || [])] }
                    : a
                ),
              }));
              setEmiTitle(''); setEmiTotal(''); setEmiModal(false); showToast('Instalment added');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save EMI</Text>
          </Pressable>
        </BottomSheetModal>
      </ScrollView>
    );
  }

  const activeAccs = profile.accounts.filter((a) => !a.archived);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 14 }}>
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: theme.textPrimary }}>Accounts</Text>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>{activeAccs.length} accounts · {root.accountViewMode} view</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => setViewModal(true)} style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="albums-outline" size={18} color={theme.brand} />
          </Pressable>
          <Pressable onPress={() => openEditor(null)} style={[styles.iconBtn, { backgroundColor: theme.brand }]}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {activeAccs.map((acc) => {
        const st = getAccountStats(acc);
        const col = getAccountColor(acc.colorId);
        // balance at the end of each of the last six weeks
        const pts = [5, 4, 3, 2, 1, 0].map((w) => getAccountStats(acc, w ? todayISO(new Date(Date.now() - w * 7 * 86400000)) : undefined).balance);
        return (
          <Pressable
            key={acc.id}
            onPress={() => updateRoot((p) => ({ ...p, selectedAccountId: acc.id, currentScreen: 'account-detail' }))}
          >
            <LinearGradient colors={[col.hex, col.hex2]} style={styles.accCard}>
              <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name={acc.icon as keyof typeof Ionicons.glyphMap} size={20} color="#FFFFFF" />
                  <View>
                    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>{acc.name}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>{acc.holder} · •••• {acc.number}</Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{fmtMoney(acc.isOwed ? Math.abs(st.balance) : st.balance, curOf(acc.id))}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 10 }}>{acc.isOwed ? (st.balance < 0 ? 'In credit' : 'Owed') : 'Available'}</Text>
                </View>
              </View>
              {root.accountViewMode !== 'compact' && (
                <View style={{ marginTop: 10 }}>
                  <SparklineSvg points={pts} width={280} height={42} />
                </View>
              )}
            </LinearGradient>
          </Pressable>
        );
      })}

      {profile.accounts.filter((a) => a.archived).map((a) => (
        <View key={a.id} style={[styles.header, styles.statBox, { flex: 0, backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.textMuted }}>{a.name} · Archived</Text>
          <Pressable
            onPress={() => {
              updateProfile((p) => ({ ...p, accounts: p.accounts.map((x) => (x.id === a.id ? { ...x, archived: false } : x)) }));
              showToast('Account restored');
            }}
          >
            <Text style={{ fontWeight: '700', color: theme.brand }}>Restore</Text>
          </Pressable>
        </View>
      ))}

      <BottomSheetModal visible={viewModal} title="Accounts View Mode" onClose={() => setViewModal(false)}>
        {(['carousel', 'grid', 'compact', 'grouped', 'stacked'] as AccountViewMode[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => { updateRoot((p) => ({ ...p, accountViewMode: m })); setViewModal(false); }}
            style={[styles.sheetOpt, { backgroundColor: root.accountViewMode === m ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', textTransform: 'capitalize', color: theme.textPrimary }}>{m}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  accCard: { borderRadius: 22, padding: 18 },
  statBox: { flex: 1, padding: 14, borderRadius: 16, borderWidth: 1 },
  input: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, borderWidth: 1 },
  segBar: { flexDirection: 'row', padding: 4, borderRadius: 16, borderWidth: 1 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  toggleCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  primaryBtn: { paddingVertical: 14, borderRadius: 999, alignItems: 'center' },
  secondaryBtn: { flex: 1, paddingVertical: 12, borderRadius: 999, alignItems: 'center' },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
});
