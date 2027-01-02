import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import {
  cancelDownload,
  checkForUpdate,
  closeUpdateModal,
  downloadUpdate,
  fmtBytes,
  installUpdate,
  openUpdateModal,
  releaseType,
  setAutoUpdateEnabled,
  useUpdater,
} from '../services/updater';

export const UpdateModal: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { theme, cardRadius } = useTheme();
  const u = useUpdater();

  if (!u.modalOpen) return null;

  const pct = u.total > 0 ? Math.min(100, Math.round((u.done / u.total) * 100)) : 0;
  const stageLabel =
    u.stage === 'patch'
      ? 'Downloading differential patch...'
      : u.stage === 'apply'
        ? 'Applying patch & rebuilding APK...'
        : u.stage === 'check'
          ? 'Verifying APK signature...'
          : 'Downloading update APK...';

  const latest = u.latest;
  const fullSize = latest ? fmtBytes(latest.apk.size) : '';
  const patchSize = u.patch ? fmtBytes(u.patch.size) : '';

  const ActionBtn: React.FC<{
    label: string;
    onPress: () => void;
    primary?: boolean;
    icon?: keyof typeof Ionicons.glyphMap;
  }> = ({ label, onPress, primary, icon }) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.btn,
        { backgroundColor: primary ? theme.brand : theme.brandSoft },
      ]}
    >
      {icon ? <Ionicons name={icon} size={19} color={primary ? '#FFFFFF' : theme.brand} /> : null}
      <Text style={{ color: primary ? '#FFFFFF' : theme.brand, fontWeight: '800', fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Modal visible={u.modalOpen} animationType="slide" onRequestClose={closeUpdateModal} statusBarTranslucent>
      <View style={[styles.container, { backgroundColor: theme.bg, paddingTop: Math.max(insets.top, 16) }]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={closeUpdateModal}
            style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="close" size={20} color={theme.textPrimary} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>App Updates</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom + 24, 36), gap: 14 }}
        >
          {/* Main Status Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8 }}>
              INSTALLED VERSION · v{u.installed?.versionName || '1.0.0'}
            </Text>

            {u.status === 'checking' && (
              <Text style={[styles.bigTitle, { color: theme.textPrimary }]}>Checking for updates…</Text>
            )}

            {(u.status === 'uptodate' || u.status === 'idle') && (
              <Text style={[styles.bigTitle, { color: theme.textPrimary }]}>Finora is up to date</Text>
            )}

            {latest && (u.status === 'available' || u.status === 'downloading') && (
              <>
                <Text style={{ color: theme.brand, fontWeight: '800', fontSize: 12.5, marginTop: 10 }}>
                  {releaseType(u.installed?.versionName || latest.version, latest.version)}
                </Text>
                <Text style={[styles.bigTitle, { color: theme.textPrimary }]}>
                  Finora v{latest.version} available
                </Text>
                <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 13, marginTop: 6 }}>
                  {u.patch
                    ? `Small patch: ${patchSize} instead of ${fullSize}`
                    : fullSize
                      ? `Full APK download: ${fullSize}`
                      : 'Ready to download'}
                </Text>
                {u.patchNote === 'mismatch' && (
                  <Text style={{ color: theme.textMuted, marginTop: 6, fontSize: 12.5, lineHeight: 18 }}>
                    No differential patch matched your installed APK, so the full APK will be downloaded safely.
                  </Text>
                )}
                {u.patchNote === 'none' && (
                  <Text style={{ color: theme.textMuted, marginTop: 6, fontSize: 12.5, lineHeight: 18 }}>
                    Downloading the full release APK for this version.
                  </Text>
                )}
              </>
            )}

            {latest && (u.status === 'ready' || u.status === 'installing') && (
              <>
                <Text style={[styles.bigTitle, { color: theme.textPrimary }]}>
                  v{latest.version} is ready to install
                </Text>
                {u.downloaded > 0 && (
                  <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 6 }}>
                    {u.usedPatch
                      ? `Saved ${fmtBytes(Math.max(0, latest.apk.size - u.downloaded))} using differential patch (${fmtBytes(u.downloaded)} downloaded).`
                      : `Downloaded ${fmtBytes(u.downloaded)}.`}
                  </Text>
                )}
              </>
            )}

            {u.status === 'downloading' && (
              <View style={{ marginTop: 14 }}>
                <View style={[styles.track, { backgroundColor: theme.brandSoft }]}>
                  <View
                    style={{
                      width: `${Math.max(4, pct)}%`,
                      height: '100%',
                      backgroundColor: theme.brand,
                      borderRadius: 5,
                    }}
                  />
                </View>
                <View style={styles.between}>
                  <Text style={{ color: theme.textSecondary, fontSize: 12.5 }}>{stageLabel}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 12.5, fontWeight: '700' }}>
                    {u.total > 0 ? `${fmtBytes(u.done)} / ${fmtBytes(u.total)}` : `${pct}%`}
                  </Text>
                </View>
              </View>
            )}

            {u.message && (
              <Text
                style={{
                  color: u.status === 'error' ? theme.danger : theme.textSecondary,
                  marginTop: 12,
                  fontSize: 13,
                  lineHeight: 19,
                }}
              >
                {u.message}
              </Text>
            )}

            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 12, lineHeight: 17 }}>
              Updates install in place via Android PackageInstaller — all your accounts, transactions, and settings stay intact.
            </Text>
          </View>

          {/* Unknown Sources Permission Callout */}
          {u.needsPermission && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.brand, borderRadius: cardRadius },
              ]}
            >
              <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 15 }}>
                Allow installing Finora updates
              </Text>
              <Text style={{ color: theme.textSecondary, marginTop: 6, fontSize: 13, lineHeight: 19 }}>
                Enable "Allow from this source" in Android Settings, then come back and tap Install.
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={{ gap: 10 }}>
            {u.status === 'available' && (
              <ActionBtn
                primary
                icon="download-outline"
                label="Download update"
                onPress={() => {
                  void downloadUpdate();
                }}
              />
            )}
            {u.status === 'downloading' && (
              <ActionBtn label="Cancel download" onPress={cancelDownload} />
            )}
            {u.status === 'ready' && (
              <ActionBtn
                primary
                icon="arrow-up-circle-outline"
                label={u.needsPermission ? 'Open install permission' : 'Install update'}
                onPress={() => {
                  void installUpdate();
                }}
              />
            )}
            {u.status === 'installing' && (
              <ActionBtn label="Installing…" onPress={() => {}} />
            )}
            {(u.status === 'idle' || u.status === 'uptodate' || u.status === 'error') && (
              <ActionBtn
                icon="refresh-outline"
                label="Check for updates"
                onPress={() => {
                  void checkForUpdate({ manual: true });
                }}
              />
            )}
          </View>

          {/* Release Notes */}
          {latest?.notes && u.status !== 'uptodate' && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
              ]}
            >
              <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, marginBottom: 6 }}>
                WHAT'S NEW
              </Text>
              <Text style={{ color: theme.textPrimary, fontSize: 13.5, lineHeight: 21 }}>
                {latest.notes}
              </Text>
            </View>
          )}

          {/* Auto-download toggle */}
          <View
            style={[
              styles.rowCard,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>
                Auto-download on Wi-Fi
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
                Prepares differential patches in the background on unmetered networks
              </Text>
            </View>
            <Switch
              value={u.autoUpdate}
              onValueChange={setAutoUpdateEnabled}
              trackColor={{ true: theme.brand }}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

export const UpdateBanner: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const u = useUpdater();
  if (!['available', 'downloading', 'ready', 'installing'].includes(u.status) || !u.latest) {
    return null;
  }
  const pct = u.total > 0 ? Math.round((u.done / u.total) * 100) : 0;
  const title =
    u.status === 'ready' || u.status === 'installing'
      ? `Update ready · v${u.latest.version}`
      : u.status === 'downloading'
        ? `Downloading v${u.latest.version}`
        : `Update available · v${u.latest.version}`;
  const sub =
    u.status === 'downloading'
      ? `${pct}% complete`
      : u.patch
        ? `${fmtBytes(u.patch.size)} patch (full ${fmtBytes(u.latest.apk.size)})`
        : fmtBytes(u.latest.apk.size);

  return (
    <Pressable
      onPress={() => openUpdateModal(false)}
      style={[
        styles.banner,
        { backgroundColor: theme.brandSoft, borderColor: theme.brand, borderRadius: cardRadius },
      ]}
    >
      <Ionicons
        name={u.status === 'ready' ? 'arrow-up-circle' : 'cloud-download-outline'}
        size={24}
        color={theme.brand}
      />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 13.5 }}>{title}</Text>
        <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 1 }}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.brand} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  card: { borderWidth: 1, padding: 18 },
  bigTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3, marginTop: 6 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  btn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rowCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 15 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 13,
    marginBottom: 12,
  },
});
