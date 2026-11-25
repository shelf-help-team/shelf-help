/**
 * Green screen header with a back arrow and centered title
 * (Profile, Pantry, Cookbook, Settings in the designs).
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, pressOpacity, spacing, typography } from '../theme';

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

export function Header({
  title,
  onBack = () => router.back(),
  right,
  safeArea = true,
}: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: safeArea ? insets.top : 0 }]}>
      {safeArea && <StatusBar style="light" />}
      <View style={styles.bar}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, { opacity: pressOpacity(pressed) }]}
        >
          <ArrowLeft size={28} color={colors.onPrimary} strokeWidth={2.25} />
        </Pressable>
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
    padding: spacing.xxs,
  },
  right: {
    position: 'absolute',
    right: spacing.xl,
  },
});
