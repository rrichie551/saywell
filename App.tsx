import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
// Deep imports so only the four font files we use ship in the app.
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import { AppProvider, useApp, type DemoSetup } from './src/state/AppContext';
import Welcome from './src/screens/Welcome';
import Talk from './src/screens/Talk';
import Notes from './src/screens/Notes';
import NoteScreen from './src/screens/Note';
import Settings from './src/screens/Settings';
import Language from './src/screens/Language';
import Privacy from './src/screens/Privacy';
import Paywall from './src/screens/Paywall';
import { Toast } from './src/ui/kit';
import { LINEN } from './src/ui/theme';
import { loadDemo } from './src/demo';

function Router() {
  const { ready, route, colors } = useApp();
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  switch (route.name) {
    case 'welcome': return <Welcome />;
    case 'talk': return <Talk />;
    case 'notes': return <Notes />;
    case 'note': return <NoteScreen key={route.id} id={route.id} />;
    case 'settings': return <Settings />;
    case 'language': return <Language />;
    case 'privacy': return <Privacy />;
    case 'paywall': return <Paywall source={route.source} />;
  }
}

function Shell() {
  const { colors } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="dark" />
      <Router />
      <Toast />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Fraunces_600SemiBold, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [demo, setDemo] = useState<DemoSetup | null | undefined>(Platform.OS === 'web' ? undefined : null);
  useEffect(() => {
    if (Platform.OS === 'web') loadDemo().then(setDemo).catch(() => setDemo(null));
  }, []);
  if (!fontsLoaded || demo === undefined) return <View style={st.splash} />;
  return (
    <SafeAreaProvider>
      <AppProvider initial={demo ?? undefined}>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({ splash: { flex: 1, backgroundColor: LINEN.bg } });
