import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { decryptBackup, encryptBackup, isEncryptedBackup, MIN_PASSPHRASE } from '../../services/backupCrypto';
import { confirmDevice } from '../../services/deviceAuth';
import { readCsv } from '../../services/csv';
import { CURRENCIES } from '../../theme/colors';
import { convert, todayISO } from '../../utils/finance';
import type { Transaction } from '../../types';
import { pickAutoBackupFolder } from '../../services/autoBackup';

export const BackupScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    goBack,
    updateRoot,
    updateProfile,
    showToast,
    curOf,
    restoreRecovery,
    clearAllData,
    importBackupJson,
    triggerAutoBackupNow,
  } = useFinora();

  const [restoreJsonModal, setRestoreJsonModal] = useState(false);
  const [restoreJsonText, setRestoreJsonText] = useState('');
  const [csvImportModal, setCsvImportModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [passModal, setPassModal] = useState(false);
  const [pass, setPass] = useState('');
  const [passAgain, setPassAgain] = useState('');
  const [restorePass, setRestorePass] = useState('');
  const [busy, setBusy] = useState(false);

  const bs = root.backupSettings;

  const enableAutoFolder = async () => {
    const pick = await pickAutoBackupFolder();
    if (pick.unsupported) {
      showToast('Folder auto-backup is supported on Android devices');
      return;
    }
    if (!pick.granted || !pick.directoryUri) {
      showToast('Folder access was not granted');
      return;
    }
    updateRoot((prev) => ({
      ...prev,
      backupSettings: {
        ...prev.backupSettings,
        autoBackupEnabled: true,
        autoFolderUri: pick.directoryUri,
        autoFileUri: null,
        autoFolderLabel: pick.folderLabel,
      },
    }));
    showToast(`Auto-backup linked to ${pick.folderLabel}`);
  };

  const handleManualAutoSync = async () => {
    setBusy(true);
    const ok = await triggerAutoBackupNow();
    setBusy(false);
    showToast(ok ? 'Saved latest backup to My Files' : 'Could not write to folder — try re-selecting it');
  };

  const shareTextFile = async (filename: string, body: string) => {
    const uri = `${FileSystem.cacheDirectory || ''}${filename}`;
    await FileSystem.writeAsStringAsync(uri, body);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export Finora Backup' });
    }
  };

  const exportPlain = async () => {
    try {
      await shareTextFile('finora_backup.json', JSON.stringify(root, null, 2));
      showToast('Backup JSON exported');
    } catch {
      showToast('Could not export backup');
    }
  };

  const exportEncrypted = async () => {
    if (pass.length < MIN_PASSPHRASE) return showToast(`Passphrase must be at least ${MIN_PASSPHRASE} chars`);
    if (pass !== passAgain) return showToast('Passphrases do not match');
    setBusy(true);
    try {
      const enc = await encryptBackup(JSON.stringify(root), pass);
      setPassModal(false);
      setPass('');
      setPassAgain('');
      await shareTextFile('finora_encrypted_backup.json', enc);
      showToast('Encrypted backup ready');
    } catch {
      showToast('Could not encrypt backup');
    } finally {
      setBusy(false);
    }
  };

  const restoreJson = async () => {
    const raw = restoreJsonText.trim();
    if (!raw) return showToast('Paste backup JSON first');
    if (bs.deviceAuth && !(await confirmDevice('Restore Finora backup'))) return;
    setBusy(true);
    try {
      let jsonStr = raw;
      if (isEncryptedBackup(raw)) {
        if (!restorePass) {
          setBusy(false);
          return showToast('Enter backup passphrase');
        }
        jsonStr = await decryptBackup(raw, restorePass);
      }
      const ok = await importBackupJson(jsonStr);
      if (ok) {
        setRestoreJsonModal(false);
        setRestoreJsonText('');
        setRestorePass('');
        showToast('Backup restored successfully');
      } else {
        showToast('Invalid Finora backup JSON');
      }
    } catch {
      showToast('Wrong passphrase or corrupted backup');
    } finally {
      setBusy(false);
    }
  };

  const handleImportCsv = () => {
    const { items, skipped } = readCsv(csvText, todayISO());
    const fallback = profile.accounts.find((a) => !a.archived) || profile.accounts[0];
    const byName = (name: string) =>
      profile.accounts.find((a) => !a.archived && a.name.toLowerCase() === name.toLowerCase());
    const rate = (code: string) => CURRENCIES.find((c) => c.code === code)?.rateToINR;
    const added: Transaction[] = [];
    let missed = skipped;
    items.forEach((row, idx) => {
      const from = byName(row.account);
      const to = byName(row.toAccount);
      if (row.type === 'transfer' && (!from || !to || from.id === to.id)) {
        missed++;
        return;
      }
      const acc = from || fallback;
      const source = rate(row.currency);
      const target = rate(curOf(acc.id));
      added.push({
        id: `tx_csv_${Date.now()}_${idx}`,
        title: row.title,
        category: row.category,
        type: row.type,
        amount: source && target ? convert(row.amount, source, target) : row.amount,
        accountId: acc.id,
        toAccountId: row.type === 'transfer' ? to!.id : null,
        description: row.description,
        date: row.date,
        time: row.time,
        attachmentName: '',
        labels: row.labels,
      });
    });
    if (added.length === 0) return showToast('No valid rows found (Title,Amount,Category,Date)');
    updateProfile((p) => ({ ...p, transactions: [...added, ...p.transactions] }));
    setCsvImportModal(false);
    setCsvText('');
    showToast(`Imported ${added.length} transactions${missed ? `, skipped ${missed}` : ''}`);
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
            Data & Backup
          </Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Live Automatic Local Folder Backup ("My Files") */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.brand, borderRadius: cardRadius }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <View style={[styles.iconBox, { backgroundColor: theme.brandSoft }]}>
              <Ionicons name="folder-open-outline" size={21} color={theme.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>
                Auto-Backup to My Files
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2 }}>
                Automatically saves finora_auto_backup.json to your chosen phone folder whenever your data changes.
              </Text>
            </View>
          </View>

          {bs.autoBackupEnabled && bs.autoFolderUri ? (
            <View style={{ gap: 10 }}>
              <View style={[styles.statusPill, { backgroundColor: theme.brandSoft }]}>
                <Ionicons name="checkmark-circle" size={16} color={theme.brand} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand, flex: 1 }} numberOfLines={1}>
                  {bs.autoFolderLabel || 'Selected Folder'}
                  {bs.lastAutoBackupAt ? ` · Saved at ${bs.lastAutoBackupAt}` : ' · Active'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={handleManualAutoSync}
                  disabled={busy}
                  style={[styles.smallActionBtn, { flex: 1, backgroundColor: theme.brand }]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>
                    {busy ? 'Saving...' : 'Save Now'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={enableAutoFolder}
                  style={[styles.smallActionBtn, { flex: 1, backgroundColor: theme.surfaceMuted }]}
                >
                  <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 12.5 }}>Change Folder</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    updateRoot((p) => ({
                      ...p,
                      backupSettings: { ...p.backupSettings, autoBackupEnabled: false },
                    }));
                    showToast('Auto-backup paused');
                  }}
                  style={[styles.smallActionBtn, { backgroundColor: theme.dangerSoft, paddingHorizontal: 14 }]}
                >
                  <Text style={{ color: theme.danger, fontWeight: '700', fontSize: 12.5 }}>Off</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable onPress={enableAutoFolder} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
              <Ionicons name="folder-outline" size={18} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 }}>
                Choose My Files Folder & Enable
              </Text>
            </Pressable>
          )}
        </View>

        {/* Manual Export / Restore / CSV */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginBottom: 6 }}>
            Manual Export & Import
          </Text>
          <TouchableOpacity
            onPress={() => (bs.encrypt ? setPassModal(true) : exportPlain())}
            style={[styles.actionRow, { borderBottomColor: theme.border }]}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={theme.brand} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Export Backup JSON</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>
                {bs.encrypt ? 'Password-encrypted JSON snapshot' : 'Plain JSON snapshot'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setRestoreJsonModal(true)}
            style={[styles.actionRow, { borderBottomColor: theme.border }]}
          >
            <Ionicons name="cloud-download-outline" size={20} color={theme.brand} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Restore JSON Backup</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Paste plain or encrypted Finora JSON</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              const ok = await restoreRecovery();
              showToast(ok ? 'Restored automatic recovery copy' : 'No recovery snapshot found yet');
            }}
            style={[styles.actionRow, { borderBottomColor: theme.border }]}
          >
            <Ionicons name="refresh-outline" size={20} color={theme.brand} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Restore Automatic Recovery</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Roll back to last local recovery snapshot</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setCsvImportModal(true)} style={[styles.actionRow, { borderBottomWidth: 0 }]}>
            <Ionicons name="document-text-outline" size={20} color={theme.brand} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Import CSV Rows</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Format: Title,Amount,Category,YYYY-MM-DD</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Backup Security */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginBottom: 4 }}>
            Backup Security
          </Text>
          <View style={[styles.switchRow, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Encrypt Manual Exports</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Protect exported JSON snapshots with passphrase</Text>
            </View>
            <Switch
              value={bs.encrypt}
              onValueChange={(v) => updateRoot((r) => ({ ...r, backupSettings: { ...r.backupSettings, encrypt: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
          <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Require Device Auth</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Ask biometrics before restoring</Text>
            </View>
            <Switch
              value={bs.deviceAuth}
              onValueChange={async (v) => {
                if (!v && !(await confirmDevice('Turn off restore protection'))) return;
                updateRoot((r) => ({ ...r, backupSettings: { ...r.backupSettings, deviceAuth: v } }));
              }}
              trackColor={{ true: theme.brand }}
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={() =>
            Alert.alert('Clear all data?', 'This will reset all local Finora profiles and transactions.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: async () => {
                  const ok = await clearAllData();
                  showToast(ok ? 'Data reset to defaults' : 'Could not save a recovery copy, so nothing was cleared');
                },
              },
            ])
          }
          style={[styles.dangerBtn, { backgroundColor: theme.dangerSoft }]}
        >
          <Ionicons name="trash-outline" size={18} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: '700' }}>Clear All Local Data</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomSheetModal visible={passModal} title="Encrypt Backup" onClose={() => { setPassModal(false); setPass(''); setPassAgain(''); }}>
        <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>
          You need this passphrase to restore. It can't be recovered if you forget it.
        </Text>
        <TextInput value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" placeholder="Passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
        <TextInput value={passAgain} onChangeText={setPassAgain} secureTextEntry autoCapitalize="none" placeholder="Repeat passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
        <TouchableOpacity onPress={exportEncrypted} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{busy ? 'Encrypting…' : 'Encrypt & Export'}</Text>
        </TouchableOpacity>
      </BottomSheetModal>

      <BottomSheetModal visible={restoreJsonModal} title="Restore JSON Backup" onClose={() => { setRestoreJsonModal(false); setRestorePass(''); }}>
        <TextInput
          value={restoreJsonText}
          onChangeText={setRestoreJsonText}
          multiline
          numberOfLines={6}
          placeholder="Paste Finora backup JSON here..."
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { height: 120, textAlignVertical: 'top', backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
        />
        {isEncryptedBackup(restoreJsonText) && (
          <TextInput value={restorePass} onChangeText={setRestorePass} secureTextEntry autoCapitalize="none" placeholder="Backup passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
        )}
        <TouchableOpacity onPress={restoreJson} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{busy ? 'Working…' : 'Restore Now'}</Text>
        </TouchableOpacity>
      </BottomSheetModal>

      <BottomSheetModal visible={csvImportModal} title="Import CSV" onClose={() => setCsvImportModal(false)}>
        <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>
          Paste a Finora CSV export, or lines of Title,Amount,Category,YYYY-MM-DD
        </Text>
        <TextInput
          value={csvText}
          onChangeText={setCsvText}
          multiline
          numberOfLines={6}
          placeholder="Coffee,180,Food,2026-12-31"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { height: 120, textAlignVertical: 'top', backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
        />
        <TouchableOpacity onPress={handleImportCsv} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Import Rows</Text>
        </TouchableOpacity>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 15, borderWidth: 1 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  smallActionBtn: { paddingVertical: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 14 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 16 },
  input: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, minHeight: 46, fontSize: 14, marginBottom: 10 },
});
