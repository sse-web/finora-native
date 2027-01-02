import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Polyline, Text as SvgText } from 'react-native-svg';
import type { Account } from '../../types';

interface AccountCardFullProps {
  account: Account;
  holderFallback: string;
  colorHex: string;
  colorHex2: string;
  balanceStr: string;
  inStr: string;
  outStr: string;
  statusLabel: string;
  subCount?: number;
  points?: number[];
  onPress?: () => void;
  style?: object;
}

export const AccountCardFull: React.FC<AccountCardFullProps> = ({
  account,
  holderFallback,
  colorHex,
  colorHex2,
  balanceStr,
  inStr,
  outStr,
  statusLabel,
  subCount = 0,
  points = [],
  onPress,
  style,
}) => {
  // Normalize sparkline points to viewBox 240x42
  const polyPoints = (() => {
    if (!points || points.length < 2) {
      return '4,32 50,32 100,28 150,26 200,18 236,12';
    }
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    return points
      .map((val, idx) => {
        const x = 4 + (idx / (points.length - 1)) * 232;
        const y = 32 - ((val - min) / range) * 20;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  const content = (
    <LinearGradient
      colors={[colorHex, colorHex2 || '#083D2C']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, style]}
    >
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name={account.icon as keyof typeof Ionicons.glyphMap}
              size={18}
              color="#FFFFFF"
            />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.name} numberOfLines={1}>
                {account.name}
              </Text>
              {subCount > 0 && (
                <View style={styles.subBadge}>
                  <Text style={styles.subBadgeText}>+{subCount}</Text>
                </View>
              )}
            </View>
            <Text style={styles.holder} numberOfLines={1}>
              {account.holder || holderFallback}
              {account.number ? ` · •••• ${account.number}` : ''}
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={styles.bal}>{balanceStr}</Text>
          <Text style={styles.status}>{statusLabel}</Text>
        </View>
      </View>

      <View style={{ marginTop: 10, height: 42 }}>
        <Svg width="100%" height={42} viewBox="0 0 240 42">
          <Line
            x1="0"
            y1="34"
            x2="240"
            y2="34"
            stroke="rgba(255,255,255,0.25)"
            strokeDasharray="2,4"
            strokeWidth="1"
          />
          <Polyline
            fill="none"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyPoints}
          />
          <SvgText x="4" y="10" fontSize="8" fill="rgba(255,255,255,0.6)">
            6w ago
          </SvgText>
          <SvgText x="214" y="10" fontSize="8" fill="rgba(255,255,255,0.6)">
            Now
          </SvgText>
        </Svg>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerVal}>↗ {inStr}</Text>
        <Text style={styles.footerVal}>↘ {outStr}</Text>
      </View>
    </LinearGradient>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.94 }]}>
        {content}
      </Pressable>
    );
  }
  return content;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  subBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  subBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  holder: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    marginTop: 1,
  },
  bal: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  status: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10,
    marginTop: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  footerVal: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12,
    fontWeight: '700',
  },
});
