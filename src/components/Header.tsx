/**
 * Green screen header with a back arrow and centered title
 * (Profile, Pantry, Cookbook, Settings in the designs).
 */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, typography } from '../theme';
import { BackButton } from './BackButton';

const BAR_HEIGHT = 64;

interface HeaderProps {
  title: string;
  /** Defaults to going back one screen. */
  onBack?: () => void;
  /** Optional content on the right, e.g. the Cookbook "Pro Plan" crown. */
  right?: ReactNode;
  /** Pad for the status bar. Turn off when the header isn't at the top of the screen. */
  safeArea?: boolean;
}

export function Header({ title, onBack, right, safeArea = true }: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: safeArea ? insets.top : 0 }]}>
      {safeArea && <StatusBar style="light" />}
      <View style={styles.bar}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.back}>
          <BackButton color={colors.onPrimary} onPress={onBack} />
        </View>
        {right && <View style={styles.right}>{right}</View>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
  },
  bar: {
    height: BAR_HEIGHT,
    justifyContent: 'center',
  },
  title: {
    ...typography.headerTitle,
    color: colors.onPrimary,
    textAlign: 'center',
    marginHorizontal: 72,
  },
  back: {
    position: 'absolute',
    left: spacing.xl,
  },
  right: {
    position: 'absolute',
    right: spacing.xl,
  },
});
