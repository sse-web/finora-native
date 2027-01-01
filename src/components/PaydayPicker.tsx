import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { PAYDAY_OPTIONS } from '../theme/colors';
import { paydayId } from '../utils/finance';

export const PaydayPicker: React.FC<{ value: string; onPick: (mode: string) => void }> = ({ value, onPick }) => {
  const { theme } = useTheme();
  const current = paydayId(value);
  const [pickingDay, setPickingDay] = useState(current.startsWith('day-'));
  const box = (on: boolean) => ({ padding: 12, borderRadius: 14, marginBottom: 8, backgroundColor: on ? theme.brandSoft : theme.surfaceMuted });
  return (
    <View>
      {PAYDAY_OPTIONS.map((o) => (
        <Pressable key={o.id} style={box(o.id === current || (o.id === 'set' && pickingDay))} onPress={() => (o.id === 'set' ? setPickingDay(true) : onPick(o.id))}>
          <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{o.label}</Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>{o.sub}</Text>
        </Pressable>
      ))}
      {pickingDay && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 27 }, (_, i) => i + 2).map((d) => (
            <Pressable key={d} style={[box(current === `day-${d}`), { width: 44, alignItems: 'center' }]} onPress={() => onPick(`day-${d}`)}>
              <Text style={{ color: theme.textPrimary }}>{d}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};
