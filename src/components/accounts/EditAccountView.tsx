import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';
import { convert, parseAmount } from '../../utils/finance';
import { ACCOUNT_COLORS, ACCOUNT_TYPES, CURRENCIES } from '../../theme/colors';
import { BottomSheetModal } from '../BottomSheetModal';
import type { Account, AccountTypeId } from '../../types';

interface EditAccountViewProps {
  editingAcc: Account | null;
}

type IconGroup = 'All' | 'Finance' | 'Cards' | 'Savings' | 'Lifestyle' | 'Work';

const ACCOUNT_ICON_CATALOG: { name: keyof typeof Ionicons.glyphMap; label: string; group: Exclude<IconGroup, 'All'> }[] = [
  { name: 'business-outline', label: 'Bank', group: 'Finance' },
  { name: 'wallet-outline', label: 'Wallet', group: 'Finance' },
  { name: 'cash-outline', label: 'Cash', group: 'Finance' },
  { name: 'stats-chart-outline', label: 'Invest', group: 'Finance' },
  { name: 'trending-up-outline', label: 'Growth', group: 'Finance' },
  { name: 'pie-chart-outline', label: 'Portfolio', group: 'Finance' },
  { name: 'receipt-outline', label: 'Bills', group: 'Finance' },
  { name: 'calculator-outline', label: 'Budget', group: 'Finance' },
  { name: 'card-outline', label: 'Card', group: 'Cards' },
  { name: 'card', label: 'Credit', group: 'Cards' },
  { name: 'pricetag-outline', label: 'Rewards', group: 'Cards' },
  { name: 'qr-code-outline', label: 'UPI / QR', group: 'Cards' },
  { name: 'phone-portrait-outline', label: 'Mobile Pay', group: 'Cards' },
  { name: 'flash-outline', label: 'Instant', group: 'Cards' },
  { name: 'shield-checkmark-outline', label: 'Vault', group: 'Savings' },
  { name: 'lock-closed-outline', label: 'Fixed Deposit', group: 'Savings' },
  { name: 'diamond-outline', label: 'Gold / Gems', group: 'Savings' },
  { name: 'star-outline', label: 'Goal', group: 'Savings' },
  { name: 'leaf-outline', label: 'Emergency', group: 'Savings' },
  { name: 'ribbon-outline', label: 'Bonus', group: 'Savings' },
  { name: 'home-outline', label: 'Home', group: 'Lifestyle' },
  { name: 'car-outline', label: 'Auto', group: 'Lifestyle' },
  { name: 'airplane-outline', label: 'Travel', group: 'Lifestyle' },
  { name: 'cart-outline', label: 'Shopping', group: 'Lifestyle' },
  { name: 'restaurant-outline', label: 'Dining', group: 'Lifestyle' },
  { name: 'cafe-outline', label: 'Coffee', group: 'Lifestyle' },
  { name: 'gift-outline', label: 'Gifts', group: 'Lifestyle' },
  { name: 'heart-outline', label: 'Family', group: 'Lifestyle' },
  { name: 'medkit-outline', label: 'Health', group: 'Lifestyle' },
  { name: 'briefcase-outline', label: 'Business', group: 'Work' },
  { name: 'laptop-outline', label: 'Freelance', group: 'Work' },
  { name: 'school-outline', label: 'Education', group: 'Work' },
  { name: 'globe-outline', label: 'Forex', group: 'Work' },
  { name: 'key-outline', label: 'Rent', group: 'Work' },
];

const ICON_GROUPS: IconGroup[] = ['All', 'Finance', 'Cards', 'Savings', 'Lifestyle', 'Work'];

export const EditAccountView: React.FC<EditAccountViewProps> = ({ editingAcc }) => {
  const insets = useSafeAreaInsets();
  const { theme, cardRadius } = useTheme();
  const { root, profile, updateProfile, navigate, curOf, showToast } = useFinora();

  const [formName, setFormName] = useState(editingAcc?.name || '');
  const [formType, setFormType] = useState<AccountTypeId>(editingAcc?.type || 'Bank');
  const [formIcon, setFormIcon] = useState<string>(
    editingAcc?.icon || (ACCOUNT_TYPES.find((t) => t.id === (editingAcc?.type || 'Bank'))?.icon ?? 'business-outline')
  );
  const [formCur, setFormCur] = useState(editingAcc?.currencyCode || profile.currencyCode);
  const [formParent, setFormParent] = useState(editingAcc?.parentId || '');
  const [parentOpen, setParentOpen] = useState(false);
  const [formHolder, setFormHolder] = useState(editingAcc?.holder || profile.name);
  const [formNum, setFormNum] = useState(editingAcc?.number || '');
  const [formBal, setFormBal] = useState(String(editingAcc?.initialBalance ?? 0));
  const [formOwed, setFormOwed] = useState(editingAcc?.isOwed ?? false);
  const [formDef, setFormDef] = useState(editingAcc?.isDefault ?? false);
  const [formCount, setFormCount] = useState(editingAcc?.countInTotal ?? true);
  const [formExcl, setFormExcl] = useState(editingAcc?.excluded ?? false);
  const [formColor, setFormColor] = useState(editingAcc?.colorId || 'emerald');

  const [editTypeSheet, setEditTypeSheet] = useState(false);
  const [editCurSheet, setEditCurSheet] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconSearch, setIconSearch] = useState('');
  const [iconGroup, setIconGroup] = useState<IconGroup>('All');

  const typeObj = ACCOUNT_TYPES.find((t) => t.id === formType) || ACCOUNT_TYPES[0];
  const colorObj = ACCOUNT_COLORS.find((c) => c.id === formColor) || ACCOUNT_COLORS[0];
  const curObj = CURRENCIES.find((c) => c.code === formCur) || CURRENCIES[0];
  const otherAccounts = profile.accounts.filter(
    (a) => !a.archived && a.id !== root.editingAccountId && !a.parentId
  );
  const parentAcc = formParent ? profile.accounts.find((a) => a.id === formParent) || null : null;

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    return ACCOUNT_ICON_CATALOG.filter((ic) => {
      if (iconGroup !== 'All' && ic.group !== iconGroup) return false;
      if (!q) return true;
      return ic.label.toLowerCase().includes(q) || ic.name.toLowerCase().includes(q) || ic.group.toLowerCase().includes(q);
    });
  }, [iconSearch, iconGroup]);

  const handleSave = () => {
    if (!formName.trim()) {
      showToast('Enter account name');
      return;
    }
    const openingBal = formBal.trim() ? parseAmount(formBal) : 0;
    if (Number.isNaN(openingBal)) {
      showToast('Enter a valid balance');
      return;
    }
    const payload: Account = {
      id: root.editingAccountId || 'acc-' + Date.now(),
      name: formName.trim(),
      type: formType,
      currencyCode: formCur,
      parentId: formParent || undefined,
      holder: formHolder.trim() || profile.name,
      number: formNum.trim() || '0000',
      initialBalance: openingBal,
      isOwed: formOwed,
      isDefault: formDef,
      countInTotal: formCount,
      excluded: formExcl,
      colorId: formColor,
      shapeId: 'squircle',
      icon: formIcon || typeObj.icon,
      archived: false,
      instalments: editingAcc?.instalments || [],
    };

    const save = (mode: 'relabel' | 'convert') => {
      const rate = (code: string) => (CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]).rateToINR;
      const id = payload.id;
      const from = curOf(id);
      const cv = (n: number) => (mode === 'convert' ? convert(n, rate(from), rate(formCur)) : n);
      updateProfile((p) => {
        const base = formDef ? p.accounts.map((a) => ({ ...a, isDefault: false })) : p.accounts;
        const next: Account = {
          ...payload,
          initialBalance: editingAcc && openingBal === editingAcc.initialBalance ? cv(openingBal) : openingBal,
          instalments: payload.instalments.map((i) => ({ ...i, total: cv(i.total) })),
        };
        const own = <X extends { accountId: string; amount: number }>(x: X): X =>
          x.accountId === id ? { ...x, amount: cv(x.amount) } : x;
        return {
          ...p,
          accounts: root.editingAccountId ? base.map((a) => (a.id === id ? next : a)) : [...base, next],
          transactions: p.transactions.map(own),
          templates: p.templates.map(own),
          recurring: p.recurring.map(own),
        };
      });
      navigate(root.editingAccountId ? 'account-detail' : 'accounts');
      showToast(root.editingAccountId ? 'Account updated' : 'Account created');
    };

    const id = root.editingAccountId;
    const hasHistory = !!id && profile.transactions.some((t) => t.accountId === id || t.toAccountId === id);
    if (!id || !hasHistory || curOf(id) === formCur) return save('relabel');

    Alert.alert(
      'Change account currency?',
      `This account has transactions in ${curOf(id)}. Relabel keeps the same numbers as ${formCur}. Convert changes them using fixed rates.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Relabel', onPress: () => save('relabel') },
        { text: 'Convert', onPress: () => save('convert') },
      ]
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            onPress={() => navigate(root.editingAccountId ? 'account-detail' : 'accounts')}
            style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
          </Pressable>
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary }}>
            {root.editingAccountId ? 'Edit Account' : 'Add account'}
          </Text>
        </View>
      </View>

      {/* Account name & tappable icon picker */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Account name & icon (tap icon to change)</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            onPress={() => setIconPickerOpen(true)}
            style={[styles.accIconPreview, { backgroundColor: colorObj.hex }]}
          >
            <Ionicons name={formIcon as keyof typeof Ionicons.glyphMap} size={22} color="#FFFFFF" />
            <View style={[styles.iconEditBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="pencil" size={9} color={theme.textPrimary} />
            </View>
          </Pressable>
          <TextInput
            value={formName}
            onChangeText={setFormName}
            placeholder="e.g. Bank, HDFC, Wallet"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />
        </View>
      </View>

      {/* Account type row */}
      <Pressable
        onPress={() => setEditTypeSheet(true)}
        style={[styles.cardRow, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.rowIcon, { backgroundColor: theme.brandSoft }]}>
            <Ionicons name={typeObj.icon as keyof typeof Ionicons.glyphMap} size={18} color={theme.brand} />
          </View>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>Account type</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{typeObj.label}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>

      {/* Account holder name */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Account holder name</Text>
        <TextInput
          value={formHolder}
          onChangeText={setFormHolder}
          placeholder="e.g. Ayesha Khan"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
        />
      </View>

      {/* Initial balance (with currency pill prefix) + Account number */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Initial balance</Text>
          <View style={[styles.prefixWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <View style={[styles.prefixPill, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brand }}>{curObj.symbol}</Text>
            </View>
            <TextInput
              value={formBal}
              onChangeText={setFormBal}
              keyboardType="decimal-pad"
              placeholder="0.0"
              placeholderTextColor={theme.textMuted}
              style={{ flex: 1, fontSize: 14, fontWeight: '700', color: theme.textPrimary, paddingVertical: 10 }}
            />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Account number</Text>
          <TextInput
            value={formNum}
            onChangeText={setFormNum}
            placeholder="Last 4 digits"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />
        </View>
      </View>

      {/* I have / I owe segmented bar */}
      <View style={[styles.segBar, { backgroundColor: theme.surfaceMuted }]}>
        <Pressable onPress={() => setFormOwed(false)} style={[styles.segBtn, !formOwed && { backgroundColor: theme.brand }]}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: !formOwed ? '#FFFFFF' : theme.textMuted }}>I have</Text>
        </Pressable>
        <Pressable onPress={() => setFormOwed(true)} style={[styles.segBtn, formOwed && { backgroundColor: theme.brand }]}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: formOwed ? '#FFFFFF' : theme.textMuted }}>I owe</Text>
        </Pressable>
      </View>

      {/* Grouped Divided Settings Card */}
      <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        {/* Account currency */}
        <Pressable
          onPress={() => setEditCurSheet(true)}
          style={[styles.groupRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="cash-outline" size={18} color={theme.brand} />
            <View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Account currency</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                {curObj.code} ({curObj.symbol})
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
        </Pressable>

        {/* Collapsible Parent Account */}
        <View style={{ borderBottomWidth: 1, borderBottomColor: theme.border }}>
          <Pressable onPress={() => setParentOpen((v) => !v)} style={styles.groupRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="git-branch-outline" size={18} color={theme.brand} />
              <View>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Parent Account</Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  {parentAcc ? parentAcc.name : 'Select account'}
                </Text>
              </View>
            </View>
            <Ionicons name={parentOpen ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textMuted} />
          </Pressable>
          {parentOpen && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 14 }}>
              <Pressable
                onPress={() => setFormParent('')}
                style={[styles.parentChip, { backgroundColor: !formParent ? theme.brand : theme.surfaceMuted }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: !formParent ? '#FFF' : theme.textPrimary }}>None</Text>
              </Pressable>
              {otherAccounts.map((oa) => (
                <Pressable
                  key={oa.id}
                  onPress={() => setFormParent(oa.id)}
                  style={[styles.parentChip, { backgroundColor: formParent === oa.id ? theme.brand : theme.surfaceMuted }]}
                >
                  <Ionicons
                    name={oa.icon as keyof typeof Ionicons.glyphMap}
                    size={13}
                    color={formParent === oa.id ? '#FFF' : theme.brand}
                  />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: formParent === oa.id ? '#FFF' : theme.textPrimary }}>
                    {oa.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Set default account */}
        <View style={[styles.groupRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Set default account</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Selected automatically when adding transactions</Text>
          </View>
          <Switch value={formDef} onValueChange={setFormDef} trackColor={{ true: theme.brand }} />
        </View>

        {/* Count in Total balance */}
        <View style={[styles.groupRow, { borderBottomWidth: 1, borderBottomColor: theme.border, opacity: parentAcc ? 0.6 : 1 }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Count in Total balance</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
              {parentAcc ? `Follows ${parentAcc.name}` : 'Only Home Total balance. Reports still count it.'}
            </Text>
          </View>
          <Switch
            value={formCount}
            onValueChange={(v) => {
              if (!parentAcc) setFormCount(v);
            }}
            disabled={!!parentAcc}
            trackColor={{ true: theme.brand }}
          />
        </View>

        {/* Exclude account */}
        <View style={styles.groupRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Exclude account</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Left out of spending, reports & budgets</Text>
          </View>
          <Switch value={formExcl} onValueChange={setFormExcl} trackColor={{ true: theme.brand }} />
        </View>
      </View>

      {/* Colors */}
      <View>
        <Text style={[styles.fieldLabel, { color: theme.textPrimary }]}>Colors</Text>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {ACCOUNT_COLORS.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setFormColor(c.id)}
              style={[
                styles.colorDot,
                {
                  backgroundColor: c.hex,
                  borderWidth: formColor === c.id ? 3 : 0,
                  borderColor: theme.textPrimary,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
          {root.editingAccountId ? 'Update account' : 'Create account'}
        </Text>
      </Pressable>

      {/* Choose Icon Full Modal (matching reference video) */}
      <Modal
        visible={iconPickerOpen}
        animationType="slide"
        onRequestClose={() => setIconPickerOpen(false)}
        statusBarTranslucent
      >
        <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: Math.max(insets.top, 16) }}>
          <View style={[styles.header, { paddingHorizontal: 16, paddingBottom: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable
                onPress={() => setIconPickerOpen(false)}
                style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Ionicons name="close" size={18} color={theme.textPrimary} />
              </Pressable>
              <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary }}>Choose Icon</Text>
            </View>
            <Pressable
              onPress={() => {
                setIconPickerOpen(false);
                navigate('icon-style');
              }}
              style={[styles.iconStyleBtn, { backgroundColor: theme.brandSoft }]}
            >
              <Ionicons name="shapes-outline" size={14} color={theme.brand} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brand }}>Icon Style</Text>
            </Pressable>
          </View>

          <View style={{ paddingHorizontal: 16, marginBottom: 10 }}>
            <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="search-outline" size={18} color={theme.textMuted} />
              <TextInput
                value={iconSearch}
                onChangeText={setIconSearch}
                placeholder="Search icons"
                placeholderTextColor={theme.textMuted}
                style={{ flex: 1, color: theme.textPrimary, fontSize: 14, paddingVertical: 10 }}
              />
              {!!iconSearch && (
                <Pressable onPress={() => setIconSearch('')}>
                  <Ionicons name="close-circle" size={18} color={theme.textMuted} />
                </Pressable>
              )}
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 10 }}
            style={{ flexGrow: 0 }}
          >
            {ICON_GROUPS.map((g) => {
              const active = iconGroup === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => setIconGroup(g)}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: active ? theme.brand : theme.surface,
                      borderColor: active ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : theme.textSecondary }}>
                    {g}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: 16,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 10,
              paddingBottom: 24,
            }}
          >
            {filteredIcons.map((ic) => {
              const sel = formIcon === ic.name;
              return (
                <Pressable
                  key={ic.name}
                  onPress={() => setFormIcon(ic.name)}
                  style={[
                    styles.iconTile,
                    {
                      backgroundColor: sel ? colorObj.hex : theme.surface,
                      borderColor: sel ? colorObj.hex : theme.border,
                    },
                  ]}
                >
                  <Ionicons name={ic.name} size={22} color={sel ? '#FFFFFF' : theme.textPrimary} />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: sel ? '#FFFFFF' : theme.textMuted,
                      marginTop: 5,
                    }}
                    numberOfLines={1}
                  >
                    {ic.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: Math.max(insets.bottom + 14, 20),
              borderTopWidth: 1,
              borderTopColor: theme.border,
              backgroundColor: theme.bg,
            }}
          >
            <Pressable
              onPress={() => setIconPickerOpen(false)}
              style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 0 }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Account Type Sheet */}
      <BottomSheetModal visible={editTypeSheet} title="Select Account Type" onClose={() => setEditTypeSheet(false)}>
        {ACCOUNT_TYPES.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => {
              setFormType(t.id);
              if (!editingAcc) setFormIcon(t.icon);
              setEditTypeSheet(false);
            }}
            style={[styles.sheetOpt, { backgroundColor: formType === t.id ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{t.label}</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{t.sub}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>

      {/* Account Currency Sheet */}
      <BottomSheetModal visible={editCurSheet} title="Account Currency" onClose={() => setEditCurSheet(false)}>
        {CURRENCIES.map((c) => (
          <Pressable
            key={c.code}
            onPress={() => {
              setFormCur(c.code);
              setEditCurSheet(false);
            }}
            style={[styles.sheetOpt, { backgroundColor: formCur === c.code ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
              {c.symbol}  {c.name} ({c.code})
            </Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  accIconPreview: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  iconEditBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconStyleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  iconTile: {
    width: '22.5%',
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 46,
    fontSize: 14,
  },
  prefixWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingLeft: 8,
    paddingRight: 12,
    minHeight: 46,
    gap: 8,
  },
  prefixPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderWidth: 1 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segBar: { flexDirection: 'row', padding: 4, borderRadius: 16, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  groupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  parentChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12 },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
  primaryBtn: { paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 4 },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
});
