import React from 'react';
import { Appearance } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { FinoraProvider } from './src/context/FinoraContext';
import { AppGate } from './src/components/AppGate';
import { AppNavigator } from './src/navigation/AppNavigator';

const INITIAL_BG = Appearance.getColorScheme() === 'dark' ? '#0D1714' : '#F8FAF9';

export default function App() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: INITIAL_BG }}>
      <ThemeProvider>
        <FinoraProvider>
          <AppGate>
            <AppNavigator />
          </AppGate>
        </FinoraProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
