import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { getIconShapeRadius } from '../services/weatherAmbient';
import type { Transaction } from '../types';

interface TxRowProps {
  tx: Transaction;
  onPress: () => void;
}

export const TxRow: React.FC<TxRowProps> = ({ tx, onPress }) => {
  const { theme } = useTheme();
  const { root, phase2, getCatMeta, getAccountById, fmtMoney, curOf } = useFinora();
  const meta = getCatMeta(tx.type === 'transfer' ? 'Transfer' : tx.category);
  const acc = getAccountById(tx.accountId);
  const toAcc = tx.toAccountId ? getAccountById(tx.toAccountId) : null;
  const isInc = tx.type === 'income';
  const isTr = tx.type === 'transfer';

  const layout = phase2.txRowLayout;
  const iconSize = layout.compactRows ? 36 : 42;
  const iconRadius = getIconShapeRadius(phase2.iconStyle.shape, iconSize);

  const subParts: string[] = [];
  if (isTr && toAcc) {
    if (layout.showAccount) subParts.push(`${acc.name} → ${toAcc.name}`);
  } else {
    subParts.push(tx.category);
    if (layout.showAccount) subParts.push(acc.name);
  }
  if (layout.showDate && tx.date) subParts.push(tx.date);
  if (layout.showTime && tx.time) subParts.push(tx.time);
  const sub = subParts.join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.row,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          paddingVertical: layout.compactRows ? 9 : 13,
          paddingHorizontal: layout.compactRows ? 11 : 13,
        },
      ]}
    >
      <View style={styles.left}>
        <View
          style={[
            styles.iconBox,
            {
              width: iconSize,
              height: iconSize,
              borderRadius: iconRadius,
              backgroundColor: phase2.iconStyle.filled ? meta.hex : meta.bg,
            },
          ]}
        >
          <Ionicons
            name={meta.icon as keyof typeof Ionicons.glyphMap}
            size={layout.compactRows ? 17 : 20}
            color={phase2.iconStyle.filled ? '#FFFFFF' : meta.text}
          />
        </View>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
              {tx.title}
            </Text>
            {layout.showImageIndicator && tx.attachmentName ? (
              <Ionicons name="attach" size={14} color={theme.brand} />
            ) : null}
            {layout.showExcludedIndicator && acc.excluded ? (
              <Ionicons name="eye-off-outline" size={12} color={theme.textMuted} />
            ) : null}
          </View>
          {sub ? (
            <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
              {sub}
            </Text>
          ) : null}
          {layout.showLabels && tx.labels && tx.labels.length > 0 && !layout.compactRows ? (
            <View style={styles.labelRow}>
              {tx.labels.slice(0, 3).map((lb) => (
                <View key={lb} style={[styles.labelPill, { backgroundColor: theme.brandSoft }]}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: theme.brand }}>#{lb}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
      <Text
        style={[
          styles.amount,
          { color: isInc ? theme.success : isTr ? theme.brand : theme.textPrimary },
        ]}
      >
        {root.hideBalance
          ? '••••'
          : `${isInc ? '+' : isTr ? '⇄ ' : '-'}${fmtMoney(tx.amount, curOf(tx.accountId))}`}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 8,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 11,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
  sub: {
    fontSize: 11,
    marginTop: 2,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 5,
  },
  labelPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
});
