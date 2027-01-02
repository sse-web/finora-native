import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CURRENCIES } from '../../theme/colors';
import { convert, parseAmount } from '../../utils/finance';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';
import { BottomSheetModal } from '../../components/BottomSheetModal';

export const CurrencyConverterScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const { profile, phase2, goBack, downloadLiveExchangeRates } = useFinora();

  const [convAmt, setConvAmt] = useState('1000');
  const [convFrom, setConvFrom] = useState(profile.currencyCode || 'INR');
  const [convTo, setConvTo] = useState(profile.currencyCode === 'USD' ? 'INR' : 'USD');
  const [pickerSide, setPickerSide] = useState<'from' | 'to' | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setConvFrom(profile.currencyCode || 'INR');
    setConvTo(profile.currencyCode === 'USD' ? 'INR' : 'USD');
  }, [profile.currencyCode]);

  const rateLookup = (from: string, to: string): number => {
    if (from === to) return 1;
    const direct = phase2.exchangeRates.find((r) => r.from === from && r.to === to);
    if (direct && direct.rate > 0) return direct.rate;
    const reverse = phase2.exchangeRates.find((r) => r.from === to && r.to === from);
    if (reverse && reverse.rate > 0) return 1 / reverse.rate;
    // Cross via base currency if available
    const base = profile.currencyCode || 'INR';
    const bFrom = from === base ? 1 : phase2.exchangeRates.find((r) => r.from === base && r.to === from)?.rate;
    const bTo = to === base ? 1 : phase2.exchangeRates.find((r) => r.from === base && r.to === to)?.rate;
    if (bFrom && bTo && bFrom > 0) return bTo / bFrom;
    const fromRate = (CURRENCIES.find((c) => c.code === from) || CURRENCIES[0]).rateToINR;
    const toRate = (CURRENCIES.find((c) => c.code === to) || CURRENCIES[0]).rateToINR;
    return convert(1, fromRate, toRate);
  };

  const amtNum = parseAmount(convAmt) || 0;
  const unitRate = rateLookup(convFrom, convTo);
  const converted = amtNum * unitRate;
  const toMeta = CURRENCIES.find((c) => c.code === convTo) || CURRENCIES[0];

  const handleDownload = async () => {
    setDownloading(true);
    await downloadLiveExchangeRates();
    setDownloading(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="arrow-back" size={19} color={theme.textPrimary} />
          </Pressable>
          <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary, flex: 1, textAlign: 'center' }}>
            Currency FX
          </Text>
          <Pressable
            onPress={handleDownload}
            disabled={downloading}
            style={[styles.dlPill, { backgroundColor: theme.brandSoft }]}
          >
            {downloading ? (
              <ActivityIndicator size="small" color={theme.brand} />
            ) : (
              <Ionicons name="download-outline" size={15} color={theme.brand} />
            )}
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brand }}>
              {downloading ? '...' : 'Download'}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary, marginBottom: 6 }}>Amount</Text>
          <TextInput
            value={convAmt}
            onChangeText={setConvAmt}
            keyboardType="decimal-pad"
            placeholder="1000"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <TouchableOpacity
              onPress={() => setPickerSide('from')}
              style={[styles.pickerBtn, { flex: 1, backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}
            >
              <Text style={{ fontWeight: '800', color: theme.textPrimary }}>{convFrom}</Text>
              <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setConvFrom(convTo);
                setConvTo(convFrom);
              }}
              style={[styles.swapBtn, { backgroundColor: theme.brandSoft }]}
            >
              <Ionicons name="swap-horizontal" size={20} color={theme.brand} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPickerSide('to')}
              style={[styles.pickerBtn, { flex: 1, backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}
            >
              <Text style={{ fontWeight: '800', color: theme.textPrimary }}>{convTo}</Text>
              <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.resultBox, { backgroundColor: theme.brandSoft }]}>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>
              1 {convFrom} = {unitRate.toFixed(4)} {convTo}
            </Text>
            <Text style={{ fontSize: 26, fontWeight: '900', color: theme.brand, marginTop: 4 }}>
              {toMeta.symbol}
              {converted.toLocaleString(undefined, { maximumFractionDigits: 2 })} {convTo}
            </Text>
          </View>
        </View>

        {/* All Rates from Current Currency */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
              {profile.currencyCode || 'INR'} to All Currencies
            </Text>
            <Pressable onPress={handleDownload} disabled={downloading}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>
                {downloading ? 'Fetching...' : 'Refresh live'}
              </Text>
            </Pressable>
          </View>
          {CURRENCIES.filter((c) => c.code !== (profile.currencyCode || 'INR')).map((c, idx, arr) => {
            const r = rateLookup(profile.currencyCode || 'INR', c.code);
            return (
              <View
                key={c.code}
                style={[
                  styles.rateRow,
                  idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
                ]}
              >
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
                  {c.symbol} {c.name} ({c.code})
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.brand }}>
                  {r >= 1 ? r.toFixed(3) : r.toFixed(5)}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <BottomSheetModal visible={pickerSide !== null} title="Select Currency" onClose={() => setPickerSide(null)}>
        {CURRENCIES.map((c) => (
          <TouchableOpacity
            key={c.code}
            onPress={() => {
              if (pickerSide === 'from') setConvFrom(c.code);
              else setConvTo(c.code);
              setPickerSide(null);
            }}
            style={[styles.sheetRow, { borderBottomColor: theme.border }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
              {c.symbol} {c.name} ({c.code})
            </Text>
            {((pickerSide === 'from' && convFrom === c.code) || (pickerSide === 'to' && convTo === c.code)) && (
              <Ionicons name="checkmark" size={20} color={theme.brand} />
            )}
          </TouchableOpacity>
        ))}
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dlPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 999 },
  card: { padding: 16, borderWidth: 1 },
  input: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, minHeight: 48, fontSize: 17, fontWeight: '800', marginBottom: 10 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, borderWidth: 1 },
  swapBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  resultBox: { padding: 16, borderRadius: 16, marginTop: 14 },
  rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1 },
});
