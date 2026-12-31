import { nowTime, todayISO } from '../utils/finance';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFinora, createDefaultRoot } from '../context/FinoraContext';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { CURRENCIES, PAYDAY_OPTIONS } from '../theme/colors';

export const OnboardingScreen: React.FC = () => {
  const { theme } = useTheme();
  const { profile, currency, updateProfile, updateRoot, navigate, showToast, fmtShort, getAccountColor, curOf, setCurrency } = useFinora();
  const [step, setStep] = useState(0);
  const [nameInput, setNameInput] = useState(profile.name);
  const [numpad, setNumpad] = useState('0');
  const [paidFromId, setPaidFromId] = useState(profile.accounts[0]?.id || 'acc-bank');
  const [cat, setCat] = useState('Food');
  const [curModal, setCurModal] = useState(false);
  const [curQuery, setCurQuery] = useState('');
  const [paidSheet, setPaidSheet] = useState(false);
  const [paydaySheet, setPaydaySheet] = useState(false);

  const activeAccs = profile.accounts.filter((a) => !a.archived);
  const paidAcc = activeAccs.find((a) => a.id === paidFromId) || activeAccs[0];

  const handleKey = (k: string) => {
    if (k === 'del') {
      setNumpad((p) => (p.length > 1 ? p.slice(0, -1) : '0'));
      return;
    }
    if (k === '.' && numpad.includes('.')) return;
    setNumpad((p) => (p === '0' && k !== '.' ? k : p + k));
  };

  if (step === 0) {
    return (
      <LinearGradient colors={['#E8F5EF', '#F7FBF9', '#FDF3E7']} style={styles.welcomeWrap}>
        <View>
          <View style={styles.brandRow}>
            <View style={[styles.brandBadge, { backgroundColor: theme.brand }]}>
              <Ionicons name="leaf" size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.brandText}>Finora</Text>
          </View>
          <Text style={styles.welcomeTitle}>Know what's{'\n'}left today.</Text>
          <Text style={styles.welcomeSub}>
            Set a budget. Log a purchase. See how much you have left for the day.
          </Text>
          <View style={styles.privacyPill}>
            <Ionicons name="lock-closed" size={13} color="#0D5E43" />
            <Text style={styles.privacyText}>No sign-up. No bank login.</Text>
          </View>
        </View>

        <View style={styles.heroBox}>
          <Image source={require('../../assets/onboarding-hero.png')} style={styles.heroImg} resizeMode="cover" />
        </View>

        <View style={{ gap: 12 }}>
          <Pressable onPress={() => setStep(1)} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
            <Text style={styles.primaryBtnText}>Get started</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </Pressable>
          <View style={styles.welcomeLinks}>
            <Pressable onPress={() => navigate('backup')}>
              <Text style={styles.linkText}>Restore my data</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                updateRoot(() => createDefaultRoot());
                showToast('Loaded sample data');
              }}
            >
              <Text style={styles.linkText}>Try sample data</Text>
            </Pressable>
          </View>
        </View>
      </LinearGradient>
    );
  }

  return (
    <ScrollView style={[styles.stepWrap, { backgroundColor: theme.bg }]} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={styles.stepHeader}>
        <Pressable onPress={() => setStep(Math.max(0, step - 1))} style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
        </Pressable>
        <Text style={[styles.stepCount, { color: theme.textSecondary }]}>Step {step} of 4</Text>
        <Pressable onPress={() => navigate('home')}>
          <Text style={[styles.skipText, { color: theme.brand }]}>Skip</Text>
        </Pressable>
      </View>

      {step === 1 && (
        <View style={{ gap: 14 }}>
          <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>What should we call you?</Text>
          <TextInput
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Your name"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary }]}
          />
          <Pressable
            onPress={() => setCurModal(true)}
            style={[styles.pickerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.curBadge, { backgroundColor: theme.brandSoft }]}>
                <Text style={{ color: theme.brand, fontWeight: '800' }}>{currency.symbol}</Text>
              </View>
              <View>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>Currency</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{currency.name} ({currency.code})</Text>
              </View>
            </View>
            <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
          </Pressable>
          <Pressable
            onPress={() => {
              if (nameInput.trim()) updateProfile((p) => ({ ...p, name: nameInput.trim() }));
              setStep(2);
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
          >
            <Text style={styles.primaryBtnText}>Continue</Text>
          </Pressable>
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: 12 }}>
          <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>Your accounts</Text>
          <Text style={{ fontSize: 13, color: theme.textSecondary }}>Track Bank, Cash, and Credit Cards independently.</Text>
          {activeAccs.map((a) => (
            <View key={a.id} style={[styles.pickerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[styles.curBadge, { backgroundColor: getAccountColor(a.colorId).hex }]}>
                  <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={18} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{a.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{a.type}</Text>
                </View>
              </View>
              <Ionicons name="checkmark-circle" size={22} color={theme.brand} />
            </View>
          ))}
          <Pressable onPress={() => setStep(3)} style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}>
            <Text style={styles.primaryBtnText}>Continue</Text>
          </Pressable>
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: 14 }}>
          <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>Monthly spending limit</Text>
          <Pressable onPress={() => setPaydaySheet(true)} style={[styles.pickerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>Payday cycle</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{profile.paydayMode}</Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
          </Pressable>
          <View style={styles.presetRow}>
            {[15000, 30000, 50000, 80000].map((val) => {
              const sel = profile.monthlyBudget === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => updateProfile((p) => ({ ...p, monthlyBudget: val }))}
                  style={[styles.presetBtn, { backgroundColor: sel ? theme.brand : theme.surface, borderColor: theme.border }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: sel ? '#FFFFFF' : theme.textPrimary }}>{fmtShort(val)}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.safeCard, { backgroundColor: theme.brandSoft }]}>
            <Text style={{ fontSize: 12, color: theme.brandDark, fontWeight: '600' }}>Estimated Safe / Day</Text>
            <Text style={{ fontSize: 26, fontWeight: '800', color: theme.brand, marginTop: 4 }}>{fmtShort(profile.monthlyBudget / 30)}</Text>
          </View>
          <Pressable onPress={() => setStep(4)} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
            <Text style={styles.primaryBtnText}>Continue</Text>
          </Pressable>
        </View>
      )}

      {step === 4 && (
        <View style={{ gap: 14 }}>
          <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>Log your first expense</Text>
          <Text style={[styles.bigAmount, { color: theme.brand }]}>{CURRENCIES.find((c) => c.code === curOf(paidAcc.id))?.symbol}{numpad}</Text>

          <Pressable onPress={() => setPaidSheet(true)} style={[styles.pickerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.curBadge, { backgroundColor: getAccountColor(paidAcc.colorId).hex }]}>
                <Ionicons name={paidAcc.icon as keyof typeof Ionicons.glyphMap} size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>Paid from</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{paidAcc.name}</Text>
              </View>
            </View>
            <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
          </Pressable>

          <View style={styles.presetRow}>
            {['Food', 'Transport', 'Groceries', 'Shopping'].map((c) => (
              <Pressable
                key={c}
                onPress={() => setCat(c)}
                style={[styles.presetBtn, { backgroundColor: cat === c ? theme.brand : theme.surface, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: cat === c ? '#FFFFFF' : theme.textPrimary }}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.numGrid}>
            {['1','2','3','4','5','6','7','8','9','.','0','del'].map((k) => (
              <Pressable
                key={k}
                onPress={() => handleKey(k)}
                style={[styles.numKey, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                {k === 'del' ? (
                  <Ionicons name="backspace-outline" size={20} color={theme.textPrimary} />
                ) : (
                  <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{k}</Text>
                )}
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => {
              const amt = parseFloat(numpad);
              if (amt > 0) {
                updateProfile((p) => ({
                  ...p,
                  transactions: [
                    {
                      id: 'tx-' + Date.now(),
                      title: cat,
                      category: cat,
                      type: 'expense',
                      amount: amt,
                      accountId: paidAcc.id,
                      description: 'First expense',
                      date: todayISO(),
                      time: nowTime(),
                      attachmentName: '',
                      labels: [],
                    },
                    ...p.transactions,
                  ],
                }));
              }
              navigate('home');
              showToast('Welcome to Finora!');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save & Start</Text>
          </Pressable>
        </View>
      )}

      <BottomSheetModal visible={curModal} title="Select Currency" onClose={() => setCurModal(false)}>
        <TextInput
          value={curQuery}
          onChangeText={setCurQuery}
          placeholder="Search currency..."
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary, marginBottom: 10 }]}
        />
        {CURRENCIES.filter((c) => c.name.toLowerCase().includes(curQuery.toLowerCase()) || c.code.toLowerCase().includes(curQuery.toLowerCase())).map((c) => (
          <Pressable
            key={c.code}
            onPress={() => {
              setCurrency(c.code);
              setCurModal(false);
            }}
            style={[styles.sheetOption, { backgroundColor: c.code === currency.code ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{c.symbol}  {c.name} ({c.code})</Text>
            {c.code === currency.code && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
          </Pressable>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={paidSheet} title="Paid from" onClose={() => setPaidSheet(false)}>
        {activeAccs.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => { setPaidFromId(a.id); setPaidSheet(false); }}
            style={[styles.sheetOption, { backgroundColor: paidAcc.id === a.id ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{a.name} ({a.type})</Text>
            {paidAcc.id === a.id && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
          </Pressable>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={paydaySheet} title="Payday Cycle" onClose={() => setPaydaySheet(false)}>
        {PAYDAY_OPTIONS.map((o) => (
          <Pressable
            key={o.id}
            onPress={() => { updateProfile((p) => ({ ...p, paydayMode: o.id })); setPaydaySheet(false); }}
            style={[styles.sheetOption, { backgroundColor: profile.paydayMode === o.id ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <View>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{o.label}</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>{o.sub}</Text>
            </View>
            {profile.paydayMode === o.id && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
          </Pressable>
        ))}
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  welcomeWrap: { flex: 1, justifyContent: 'space-between', padding: 24, paddingTop: 52, paddingBottom: 34 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  brandBadge: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  welcomeTitle: { fontSize: 32, fontWeight: '800', color: '#0F172A', lineHeight: 38 },
  welcomeSub: { fontSize: 14, color: '#475569', marginTop: 10, lineHeight: 20 },
  privacyPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#D1FAE5', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, marginTop: 14 },
  privacyText: { fontSize: 12, fontWeight: '600', color: '#0D5E43' },
  heroBox: { borderRadius: 24, overflow: 'hidden', borderWidth: 4, borderColor: '#FFFFFF', height: 220, marginVertical: 14 },
  heroImg: { width: '100%', height: '100%' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 999 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  welcomeLinks: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  linkText: { fontSize: 13, fontWeight: '700', color: '#0D5E43' },
  stepWrap: { flex: 1 },
  stepHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepCount: { fontSize: 13, fontWeight: '600' },
  skipText: { fontSize: 13, fontWeight: '700' },
  stepTitle: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  input: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 13, fontSize: 15, fontWeight: '600' },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 18, borderWidth: 1 },
  curBadge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1 },
  safeCard: { padding: 18, borderRadius: 20, alignItems: 'center' },
  bigAmount: { fontSize: 38, fontWeight: '800', textAlign: 'center', marginVertical: 4 },
  numGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  numKey: { width: '31%', height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheetOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, marginBottom: 8 },
});
