import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ProgressIndicator } from '../../components';
import { sessionStore } from '../../state/session';
import { colors, radius, spacing, typography } from '../../theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();

  const startOnboarding = (guest: boolean) => {
    sessionStore.setGuest(guest);
    router.push('/dietary-preferences');
  };

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <StatusBar style="dark" />

      <View style={styles.hero}>
        <View style={styles.logoCircle}>
          <Image
            source={require('../../../assets/images/logo.png')}
            style={styles.logo}
            accessibilityLabel="Shelf Help logo"
          />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Shelf Help
        </Text>
        <Text style={styles.tagline}>Turn what you have{'\n'}into something delicious.</Text>
        <View style={styles.progress}>
          <ProgressIndicator variant="dots" total={3} current={1} />
        </View>
      </View>

      <View style={styles.actions}>
        <Button label="Get Started" onPress={() => startOnboarding(false)} />
        <Button label="Continue as Guest" variant="outline" onPress={() => startOnboarding(true)} />
        <View style={styles.signIn}>
          <Text style={styles.signInPrompt}>Already have an account?</Text>
          {/* TODO: Sign In has no design yet. */}
          <Button label="Sign In" variant="link" onPress={() => {}} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.gutter,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircle: {
    width: 208,
    height: 208,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The image has a transparent margin; the visible icon is ~137pt
  logo: {
    width: 154,
    height: 154,
  },
  title: {
    ...typography.display,
    color: colors.primary,
    marginTop: 36,
  },
  tagline: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  progress: {
    marginTop: 30,
  },
  actions: {
    gap: spacing.lg,
  },
  signIn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  signInPrompt: {
    ...typography.subtitle,
    color: colors.textMuted,
  },
});
