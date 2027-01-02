import React, { useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { byNewest, todayISO } from '../utils/finance';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { TxRow } from '../components/TxRow';
import { AccountCardFull } from '../components/accounts/AccountCardFull';
import { AccountDetailView } from '../components/accounts/AccountDetailView';
import { EditAccountView } from '../components/accounts/EditAccountView';
import type { Account, AccountViewMode, Transaction } from '../types';

const VIEW_MODES: { id: AccountViewMode; label: string; desc: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'carousel', label: 'Carousel', desc: 'Swipeable cards + live account transactions', icon: 'albums-outline' },
  { id: 'grid', label: 'Grid', desc: 'Full gradient cards with sparklines', icon: 'grid-outline' },
  { id: 'compact', label: 'Compact', desc: 'Clean divided list with In / Out', icon: 'list-outline' },
  { id: 'grouped', label: 'Grouped', desc: 'Collapsible sections by account type', icon: 'git-network-outline' },
  { id: 'stacked', label: 'Stacked', desc: 'Overlapping wallet card deck', icon: 'layers-outline' },
];

export const AccountsScreen: React.FC<{ onSelectTx: (tx: Transaction) => void }> = ({ onSelectTx }) => {
  const { theme, cardRadius } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const {
    root,
    profile,
    updateRoot,
    updateProfile,
    navigate,
    openNewAccount,
    getAccountStats,
    getAccountColor,
    getTotals,
    fmtMoney,
    showToast,
    curOf,
  } = useFinora();

  // ALL hooks MUST run unconditionally before any early returns!
  const [viewModal, setViewModal] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [groupedOpen, setGroupedOpen] = useState<Record<string, boolean>>({});
  const carouselRef = useRef<ScrollView>(null);

  const allVisible = useMemo(() => profile.accounts.filter((a) => !a.archived), [profile.accounts]);
  const topAccs = useMemo(() => allVisible.filter((a) => !a.parentId), [allVisible]);
  const archivedAccs = useMemo(() => profile.accounts.filter((a) => a.archived), [profile.accounts]);

  const groupedByType = useMemo(() => {
    const map: Record<string, Account[]> = {};
    topAccs.forEach((a) => {
      (map[a.type] = map[a.type] || []).push(a);
    });
    return Object.entries(map);
  }, [topAccs]);

  const masked = (s: string) => (root.hideBalance ? '••••••' : s);

  const openEditor = (acc: Account | null) => {
    if (!acc) {
      openNewAccount();
      return;
    }
    updateRoot((p) => ({ ...p, editingAccountId: acc.id }));
    navigate('edit-account');
  };

  const openDetail = (id: string) => {
    updateRoot((p) => ({ ...p, selectedAccountId: id }));
    navigate('account-detail');
  };

  // Delegate to Edit Account screen
  if (root.currentScreen === 'edit-account') {
    const editingAcc = root.editingAccountId
      ? profile.accounts.find((a) => a.id === root.editingAccountId) || null
      : null;
    return <EditAccountView key={editingAcc?.id || 'new'} editingAcc={editingAcc} />;
  }

  // Delegate to Account Detail screen
  if (root.currentScreen === 'account-detail') {
    const acc = profile.accounts.find((a) => a.id === root.selectedAccountId) || profile.accounts[0];
    if (acc) {
      return <AccountDetailView key={acc.id} account={acc} onEdit={openEditor} onSelectTx={onSelectTx} />;
    }
  }

  const totals = getTotals();
  const cardWidth = Math.max(260, screenWidth - 32);
  const snapStep = cardWidth + 12;

  const getCombinedStats = (acc: Account) => {
    const subs = allVisible.filter((s) => s.parentId === acc.id);
    const ids = [acc.id, ...subs.map((s) => s.id)];
    if (subs.length === 0) {
      const s = getAccountStats(acc);
      return { ...s, subCount: 0, ids };
    }
    let inc = 0;
    let exp = 0;
    let bal = 0;
    for (const a of [acc, ...subs]) {
      const st = getAccountStats(a);
      inc += st.inc;
      exp += st.exp;
      bal += a.isOwed ? -st.balance : st.balance;
    }
    return { inc, exp, balance: acc.isOwed ? -bal : bal, subCount: subs.length, ids };
  };

  const getPoints = (acc: Account) =>
    [5, 4, 3, 2, 1, 0].map(
      (w) => getAccountStats(acc, w ? todayISO(new Date(Date.now() - w * 7 * 86400000)) : undefined).balance
    );

  const safeIdx = Math.min(carouselIdx, Math.max(0, topAccs.length - 1));
  const activeCarouselAcc = topAccs[safeIdx] || topAccs[0];
  const currentViewMeta = VIEW_MODES.find((v) => v.id === root.accountViewMode) || VIEW_MODES[0];

  const onCarouselScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / snapStep);
    const clamped = Math.max(0, Math.min(topAccs.length - 1, idx));
    if (clamped !== carouselIdx) setCarouselIdx(clamped);
  };

  const scrollToCard = (idx: number) => {
    setCarouselIdx(idx);
    carouselRef.current?.scrollTo({ x: idx * snapStep, animated: true });
  };

  const renderCardFor = (acc: Account, extraStyle?: object) => {
    const st = getCombinedStats(acc);
    const col = getAccountColor(acc.colorId);
    const code = curOf(acc.id);
    return (
      <AccountCardFull
        key={acc.id}
        account={acc}
        holderFallback={profile.name}
        colorHex={col.hex}
        colorHex2={col.hex2}
        balanceStr={masked(fmtMoney(acc.isOwed ? Math.abs(st.balance) : st.balance, code))}
        inStr={masked(fmtMoney(st.inc, code))}
        outStr={masked(fmtMoney(st.exp, code))}
        statusLabel={acc.isOwed ? (st.balance < 0 ? 'In credit' : 'Owed') : 'Available'}
        subCount={st.subCount}
        points={getPoints(acc)}
        onPress={() => openDetail(acc.id)}
        style={extraStyle}
      />
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingVertical: 16, paddingBottom: 118, gap: 14 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header */}
      <View style={[styles.header, { paddingHorizontal: 16 }]}>
        <View>
          <Text style={{ fontSize: 22, fontWeight: '900', color: theme.textPrimary, letterSpacing: -0.3 }}>
            Accounts
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 1 }}>
            Total {masked(fmtMoney(totals.totalBalance))} · {allVisible.length}{' '}
            {allVisible.length === 1 ? 'account' : 'accounts'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => setViewModal(true)}
            style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name={currentViewMeta.icon} size={18} color={theme.brand} />
          </Pressable>
          <Pressable
            onPress={() => openEditor(null)}
            style={[styles.iconBtn, { backgroundColor: theme.brand, borderColor: theme.brand }]}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* 1. CAROUSEL VIEW (Real Horizontal Swipeable Carousel) */}
      {root.accountViewMode === 'carousel' && activeCarouselAcc && (
        <View style={{ gap: 12 }}>
          <ScrollView
            ref={carouselRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={snapStep}
            snapToAlignment="start"
            disableIntervalMomentum
            onMomentumScrollEnd={onCarouselScrollEnd}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          >
            {topAccs.map((acc) => (
              <View key={acc.id} style={{ width: cardWidth }}>
                {renderCardFor(acc)}
              </View>
            ))}
          </ScrollView>

          {/* Pill indicator dots */}
          {topAccs.length > 1 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingTop: 2 }}>
              {topAccs.map((a, idx) => (
                <Pressable
                  key={a.id}
                  onPress={() => scrollToCard(idx)}
                  hitSlop={8}
                  style={{
                    height: 8,
                    width: idx === safeIdx ? 24 : 8,
                    borderRadius: 999,
                    backgroundColor: idx === safeIdx ? theme.brand : theme.border,
                  }}
                />
              ))}
            </View>
          )}

          {/* Active carousel account transactions */}
          {(() => {
            const comb = getCombinedStats(activeCarouselAcc);
            const accTxs = profile.transactions
              .filter((t) => comb.ids.includes(t.accountId) || (t.toAccountId && comb.ids.includes(t.toAccountId)))
              .sort(byNewest);
            return (
              <View style={{ marginTop: 4, paddingHorizontal: 16 }}>
                <View style={[styles.header, { marginBottom: 8 }]}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                    {activeCarouselAcc.name} Transactions
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>{accTxs.length}</Text>
                </View>
                {accTxs.length === 0 ? (
                  <View
                    style={[
                      styles.emptyBox,
                      { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
                    ]}
                  >
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>
                      No transactions in {activeCarouselAcc.name} yet.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    {accTxs.slice(0, 12).map((tx) => (
                      <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />
                    ))}
                  </View>
                )}
              </View>
            );
          })()}
        </View>
      )}

      {/* 2. GRID VIEW */}
      {root.accountViewMode === 'grid' && (
        <View style={{ gap: 12, paddingHorizontal: 16 }}>{topAccs.map((acc) => renderCardFor(acc))}</View>
      )}

      {/* 3. COMPACT VIEW */}
      {root.accountViewMode === 'compact' && (
        <View style={{ paddingHorizontal: 16 }}>
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            {allVisible.map((a, idx) => {
              const st = getAccountStats(a);
              const col = getAccountColor(a.colorId);
              const code = curOf(a.id);
              const signed = a.isOwed ? -st.balance : st.balance;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => openDetail(a.id)}
                  style={[
                    styles.compactRow,
                    idx < allVisible.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <View style={[styles.compactIcon, { backgroundColor: col.hex }]}>
                      <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={19} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                        {a.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                        {a.holder || profile.name}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>
                          ↓ {masked(fmtMoney(st.inc, code))}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: theme.danger }}>
                          ↑ {masked(fmtMoney(st.exp, code))}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: signed < 0 ? theme.danger : theme.textPrimary,
                      }}
                    >
                      {masked(fmtMoney(signed, code))}
                    </Text>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>{a.type}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* 4. GROUPED VIEW */}
      {root.accountViewMode === 'grouped' && (
        <View style={{ gap: 10, paddingHorizontal: 16 }}>
          {groupedByType.map(([typeLabel, list]) => {
            const isOpen = groupedOpen[typeLabel] !== false;
            const groupTotal = list.reduce((sum, a) => {
              const s = getCombinedStats(a);
              return sum + (a.isOwed ? -s.balance : s.balance);
            }, 0);
            return (
              <View
                key={typeLabel}
                style={[
                  styles.groupedCard,
                  { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
                ]}
              >
                <Pressable
                  onPress={() => setGroupedOpen((p) => ({ ...p, [typeLabel]: !isOpen }))}
                  style={[styles.header, { padding: 14 }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name={isOpen ? 'chevron-down' : 'chevron-forward'} size={16} color={theme.textMuted} />
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                      {typeLabel} ({list.length})
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.brand }}>
                    {masked(fmtMoney(groupTotal))}
                  </Text>
                </Pressable>
                {isOpen && (
                  <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 10 }}>
                    {list.map((acc) => renderCardFor(acc))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* 5. STACKED VIEW */}
      {root.accountViewMode === 'stacked' && (
        <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          {topAccs.map((acc, idx) => (
            <View key={acc.id} style={{ marginTop: idx === 0 ? 0 : -52, zIndex: idx + 1 }}>
              {renderCardFor(acc)}
            </View>
          ))}
        </View>
      )}

      {/* Archived Accounts Section */}
      {archivedAccs.length > 0 && (
        <View style={{ paddingHorizontal: 16, marginTop: 4 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textMuted, marginBottom: 8 }}>
            Archived ({archivedAccs.length})
          </Text>
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            {archivedAccs.map((a, idx) => (
              <View
                key={a.id}
                style={[
                  styles.compactRow,
                  idx < archivedAccs.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>{a.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{a.type}</Text>
                </View>
                <Pressable
                  onPress={() => {
                    updateProfile((p) => ({
                      ...p,
                      accounts: p.accounts.map((x) => (x.id === a.id ? { ...x, archived: false } : x)),
                    }));
                    showToast(`${a.name} restored`);
                  }}
                  style={[styles.restorePill, { backgroundColor: theme.brandSoft }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>Restore</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* View Mode Picker Sheet */}
      <BottomSheetModal visible={viewModal} title="Accounts Layout" onClose={() => setViewModal(false)}>
        <View style={{ gap: 8 }}>
          {VIEW_MODES.map((m) => {
            const active = root.accountViewMode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  updateRoot((p) => ({ ...p, accountViewMode: m.id }));
                  setViewModal(false);
                }}
                style={[
                  styles.modeRow,
                  {
                    backgroundColor: active ? theme.brandSoft : theme.surfaceMuted,
                    borderColor: active ? theme.brand : 'transparent',
                  },
                ]}
              >
                <Ionicons name={m.icon} size={20} color={active ? theme.brand : theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{m.label}</Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{m.desc}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={20} color={theme.brand} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 38, height: 38, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { padding: 20, alignItems: 'center', borderWidth: 1 },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  compactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, gap: 12 },
  compactIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  restorePill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5 },
});
