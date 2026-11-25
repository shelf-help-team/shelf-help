import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';

import { loadSamplePantry } from '../state/sampleData';
import { colors } from '../theme';

// Keep the splash screen up until Nunito has loaded.
SplashScreen.preventAutoHideAsync();

// TEMPORARY: fill an empty pantry with sample items (see state/sampleData.ts).
loadSamplePantry();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{
        // Screens draw their own green Header
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
