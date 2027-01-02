import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  { id: 'carousel', label: 'Carousel', desc: 'Active card + live account transactions', icon: 'albums-outline' },
  { id: 'grid', label: 'Grid', desc: 'Full gradient cards with sparklines', icon: 'grid-outline' },
  { id: 'compact', label: 'Compact', desc: 'Clean divided list with In / Out', icon: 'list-outline' },
  { id: 'grouped', label: 'Grouped', desc: 'Collapsible sections by account type', icon: 'git-network-outline' },
  { id: 'stacked', label: 'Stacked', desc: 'Overlapping wallet card deck', icon: 'layers-outline' },
];

export const AccountsScreen: React.FC<{ onSelectTx: (tx: Transaction) => void }> = ({ onSelectTx }) => {
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    updateRoot,
    updateProfile,
    getAccountStats,
    getAccountColor,
    getTotals,
    fmtMoney,
    showToast,
    curOf,
  } = useFinora();

  const [viewModal, setViewModal] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [groupedOpen, setGroupedOpen] = useState<Record<string, boolean>>({});

  const masked = (s: string) => (root.hideBalance ? '••••••' : s);

  const openEditor = (acc: Account | null) => {
    updateRoot((p) => ({
      ...p,
      editingAccountId: acc ? acc.id : null,
      currentScreen: 'edit-account',
    }));
  };

  const openDetail = (id: string) => {
    updateRoot((p) => ({ ...p, selectedAccountId: id, currentScreen: 'account-detail' }));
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
    return <AccountDetailView key={acc.id} account={acc} onEdit={openEditor} onSelectTx={onSelectTx} />;
  }

  const allVisible = profile.accounts.filter((a) => !a.archived);
  const topAccs = allVisible.filter((a) => !a.parentId);
  const archivedAccs = profile.accounts.filter((a) => a.archived);
  const totals = getTotals();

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

  const groupedByType = useMemo(() => {
    const map: Record<string, Account[]> = {};
    topAccs.forEach((a) => {
      (map[a.type] = map[a.type] || []).push(a);
    });
    return Object.entries(map);
  }, [topAccs]);

  const safeIdx = Math.min(carouselIdx, Math.max(0, topAccs.length - 1));
  const activeCarouselAcc = topAccs[safeIdx] || topAccs[0];
  const currentViewMeta = VIEW_MODES.find((v) => v.id === root.accountViewMode) || VIEW_MODES[0];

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
      contentContainerStyle={{ padding: 16, paddingBottom: 118, gap: 14 }}
    >
      {/* Top Header (exact HTML demo) */}
      <View style={styles.header}>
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

      {/* 1. CAROUSEL VIEW */}
      {root.accountViewMode === 'carousel' && activeCarouselAcc && (
        <View style={{ gap: 12 }}>
          {renderCardFor(activeCarouselAcc)}

          {/* Pill indicator dots */}
          {topAccs.length > 1 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingTop: 2 }}>
              {topAccs.map((a, idx) => (
                <Pressable
                  key={a.id}
                  onPress={() => setCarouselIdx(idx)}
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
              <View style={{ marginTop: 4 }}>
                <View style={[styles.header, { marginBottom: 8 }]}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Transactions</Text>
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
                  accTxs.slice(0, 12).map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)
                )}
              </View>
            );
          })()}
        </View>
      )}

      {/* 2. GRID VIEW */}
      {root.accountViewMode === 'grid' && (
        <View style={{ gap: 12 }}>{topAccs.map((acc) => renderCardFor(acc))}</View>
      )}

      {/* 3. COMPACT VIEW (grouped divided card) */}
      {root.accountViewMode === 'compact' && (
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
                <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '800',
                      color: signed < 0 ? theme.danger : theme.brand,
                    }}
                  >
                    {masked(fmtMoney(signed, code))}
                  </Text>
                  <View style={[styles.typeBadge, { backgroundColor: theme.brandSoft }]}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: theme.brand }}>{a.type}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* 4. GROUPED VIEW (collapsible by account type) */}
      {root.accountViewMode === 'grouped' && (
        <View style={{ gap: 12 }}>
          {groupedByType.map(([type, items]) => {
            const isOpen = groupedOpen[type] !== false;
            const sum = items.reduce((s, a) => {
              const st = getCombinedStats(a);
              return s + (a.isOwed ? -st.balance : st.balance);
            }, 0);
            return (
              <View
                key={type}
                style={[
                  styles.groupedCard,
                  { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
                ]}
              >
                <Pressable
                  onPress={() => setGroupedOpen((prev) => ({ ...prev, [type]: !isOpen }))}
                  style={styles.compactRow}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={[styles.groupIcon, { backgroundColor: theme.brandSoft }]}>
                      <Ionicons
                        name={items[0].icon as keyof typeof Ionicons.glyphMap}
                        size={17}
                        color={theme.brand}
                      />
                    </View>
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{type}</Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {items.length} {items.length === 1 ? 'account' : 'accounts'}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                      {masked(fmtMoney(sum))}
                    </Text>
                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textMuted} />
                  </View>
                </Pressable>

                {isOpen && (
                  <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
                    {items.map((a) => {
                      const st = getCombinedStats(a);
                      const col = getAccountColor(a.colorId);
                      const code = curOf(a.id);
                      const signed = a.isOwed ? -st.balance : st.balance;
                      return (
                        <Pressable
                          key={a.id}
                          onPress={() => openDetail(a.id)}
                          style={[styles.innerAccRow, { backgroundColor: theme.surfaceMuted }]}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.smallAccIcon, { backgroundColor: col.hex }]}>
                              <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={15} color="#FFFFFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                                {a.name}
                                {st.subCount > 0 ? ` (+${st.subCount} sub)` : ''}
                              </Text>
                              <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                                ↗ {masked(fmtMoney(st.inc, code))} · ↘ {masked(fmtMoney(st.exp, code))}
                              </Text>
                            </View>
                          </View>
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '800',
                              color: signed < 0 ? theme.danger : theme.textPrimary,
                            }}
                          >
                            {masked(fmtMoney(signed, code))}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* 5. STACKED VIEW (overlapping wallet card deck) */}
      {root.accountViewMode === 'stacked' && (
        <View style={{ paddingTop: 4 }}>
          {topAccs.map((acc, idx) =>
            renderCardFor(acc, {
              marginTop: idx === 0 ? 0 : -44,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.22)',
            })
          )}
        </View>
      )}

      {/* Archived Accounts */}
      {archivedAccs.length > 0 && (
        <View style={{ gap: 8, marginTop: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>ARCHIVED ACCOUNTS</Text>
          {archivedAccs.map((a) => (
            <View
              key={a.id}
              style={[
                styles.header,
                {
                  padding: 14,
                  borderRadius: cardRadius,
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={{ color: theme.textMuted, fontWeight: '600' }}>{a.name} · Archived</Text>
              <Pressable
                onPress={() => {
                  updateProfile((p) => ({
                    ...p,
                    accounts: p.accounts.map((x) => (x.id === a.id ? { ...x, archived: false } : x)),
                  }));
                  showToast('Account restored');
                }}
              >
                <Text style={{ fontWeight: '700', color: theme.brand }}>Restore</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* View Mode Bottom Sheet */}
      <BottomSheetModal visible={viewModal} title="Accounts View Mode" onClose={() => setViewModal(false)}>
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
                styles.sheetOpt,
                { backgroundColor: active ? theme.brandSoft : theme.surfaceMuted },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ionicons name={m.icon} size={20} color={active ? theme.brand : theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: theme.textPrimary }}>{m.label}</Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{m.desc}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={20} color={theme.brand} />}
              </View>
            </Pressable>
          );
        })}
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { padding: 24, borderWidth: 1, alignItems: 'center' },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  compactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  compactIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  groupIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  innerAccRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14 },
  smallAccIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
});
