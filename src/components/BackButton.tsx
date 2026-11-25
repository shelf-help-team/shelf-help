/**
 * Back arrow used in the green Header (cream arrow) and on cream
 * screens like onboarding and Camera (green arrow).
 */

import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';

import { pressOpacity, spacing } from '../theme';

interface BackButtonProps {
  color: string;
  /** Defaults to going back one screen. */
  onPress?: () => void;
}

export function BackButton({ color, onPress = () => router.back() }: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={8}
      style={({ pressed }) => ({ padding: spacing.xxs, opacity: pressOpacity(pressed) })}
    >
      <ArrowLeft size={28} color={color} strokeWidth={2.25} />
    </Pressable>
  );
}
