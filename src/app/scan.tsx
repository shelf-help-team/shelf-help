import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../components';
import { colors, spacing } from '../theme';

// TEMPORARY: placeholder until the Camera screen is built. The design's
// Camera screen has a green back arrow on cream instead of a green header.
export default function Scan() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={styles.bar}>
        <BackButton color={colors.primary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  bar: {
    height: 64,
    justifyContent: 'center',
    paddingLeft: spacing.xl,
  },
});
