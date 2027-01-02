import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';

export const ExchangeRatesScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const { profile, phase2, updatePhase2, goBack, showToast, downloadLiveExchangeRates } = useFinora();

  const [downloading, setDownloading] = useState(false);
  const [fromCode, setFromCode] = useState(profile.currencyCode || 'INR');
  const [toCode, setToCode] = useState(profile.currencyCode === 'USD' ? 'INR' : 'USD');
  const [rateVal, setRateVal] = useState('');

  const handleDownload = async () => {
    setDownloading(true);
    await downloadLiveExchangeRates();
    setDownloading(false);
  };

  const addCustomPair = () => {
    const f = fromCode.trim().toUpperCase();
    const t = toCode.trim().toUpperCase();
    const r = parseFloat(rateVal);
    if (!f || !t || f === t || !Number.isFinite(r) || r <= 0) {
      showToast('Enter two different currencies and a valid rate');
      return;
    }
    updatePhase2((p2) => ({
      ...p2,
      exchangeRates: [
        { id: `custom-${Date.now()}`, from: f, to: t, rate: r, updated: 'Custom' },
        ...(p2.exchangeRates || []).filter((x) => !(x.from === f && x.to === t)),
      ],
    }));
    setRateVal('');
    showToast(`Saved ${f} → ${t}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={19} color={theme.textPrimary} />
        </Pressable>
        <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary, flex: 1, textAlign: 'center' }}>
          Exchange Rates
        </Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Live Download Card */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <View style={[styles.iconBox, { backgroundColor: theme.brandSoft }]}>
            <Ionicons name="cloud-download-outline" size={21} color={theme.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
              Download Live Currency Rates
            </Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
              Fetch current rates from {profile.currencyCode || 'INR'} to all other supported currencies.
            </Text>
          </View>
        </View>
        <Pressable
          onPress={handleDownload}
          disabled={downloading}
          style={[styles.primaryBtn, { backgroundColor: theme.brand, opacity: downloading ? 0.75 : 1 }]}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="download-outline" size={17} color="#FFFFFF" />
          )}
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 }}>
            {downloading ? 'Downloading latest rates...' : `Download ${profile.currencyCode || 'INR'} → All Rates`}
          </Text>
        </Pressable>
      </View>

      {/* Add Custom Pair */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary, marginBottom: 10 }}>
          Add Custom Rate
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={fromCode}
            onChangeText={setFromCode}
            placeholder="FROM"
            autoCapitalize="characters"
            maxLength={4}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />
          <TextInput
            value={toCode}
            onChangeText={setToCode}
            placeholder="TO"
            autoCapitalize="characters"
            maxLength={4}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />
          <TextInput
            value={rateVal}
            onChangeText={setRateVal}
            placeholder="Rate"
            keyboardType="decimal-pad"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1.3, backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
          />
        </View>
        <Pressable onPress={addCustomPair} style={[styles.softBtn, { backgroundColor: theme.brandSoft, marginTop: 10 }]}>
          <Text style={{ color: theme.brand, fontWeight: '800', fontSize: 13 }}>Save Pair</Text>
        </Pressable>
      </View>

      {/* Saved / Downloaded Rates List */}
      <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textMuted, marginLeft: 4 }}>
        Saved Rates ({phase2.exchangeRates.length})
      </Text>
      <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        {phase2.exchangeRates.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.rateRow,
              idx < phase2.exchangeRates.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                1 {item.from} = {item.rate} {item.to}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>{item.updated}</Text>
            </View>
            <Pressable
              onPress={() =>
                updatePhase2((p2) => ({
                  ...p2,
                  exchangeRates: p2.exchangeRates.filter((x) => x.id !== item.id),
                }))
              }
              hitSlop={8}
            >
              <Ionicons name="trash-outline" size={17} color={theme.danger} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 15, borderWidth: 1 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 14 },
  softBtn: { alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 12 },
  input: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, minHeight: 46, fontSize: 14, fontWeight: '700' },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
});
