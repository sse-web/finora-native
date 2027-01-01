import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useFinora } from '../context/FinoraContext';
import { useTheme } from '../context/ThemeContext';
import { confirmDevice, prompting } from '../services/deviceAuth';
import { syncReminder } from '../services/reminder';

/** App lock and daily reminder */
export const AppGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme } = useTheme();
  const { root, updateRoot, showToast } = useFinora();
  const [locked, setLocked] = useState(root.prefs.appLock); // saved data is already loaded here
  const wasAway = useRef(false);

  const unlock = useCallback(async () => {
    if (await confirmDevice('Unlock Finora')) setLocked(false);
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && !prompting) {
        wasAway.current = true;
        if (root.prefs.appLock) setLocked(true);
      }
      // ask once on returning; a cancelled prompt leaves the Unlock button
      if (state === 'active' && wasAway.current) {
        wasAway.current = false;
        if (locked) unlock();
      }
    });
    return () => sub.remove();
  }, [root.prefs.appLock, locked, unlock]);

  useEffect(() => {
    if (locked) unlock();
  }, []);

  useEffect(() => {
    syncReminder(root.prefs.dailyReminder)
      .then((ok) => {
        if (ok) return;
        updateRoot((r) => ({ ...r, prefs: { ...r.prefs, dailyReminder: false } }));
        showToast('Allow notifications to use reminders');
      })
      .catch(() => showToast('Could not set the reminder'));
  }, [root.prefs.dailyReminder]);

  if (!locked) return <>{children}</>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bg }}>
      <Text style={{ color: theme.textPrimary, fontSize: 18, fontWeight: '800' }}>Finora is locked</Text>
      <Pressable onPress={unlock} style={{ padding: 16 }}>
        <Text style={{ color: theme.brand, fontWeight: '700' }}>Unlock</Text>
      </Pressable>
    </View>
  );
};
