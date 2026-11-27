/**
 * Buttons from the designs:
 * - primary: "Find recipes with these", "Get Started", "Continue"
 * - accent:  orange, for actions on dark-green backgrounds ("Allow camera")
 * - outline: "Continue as Guest"
 * - danger:  "Delete Account"
 * - remove:  the small "Remove?" pill on Pantry rows
 * - link:    "Sign In" under the Welcome buttons
 */

import { Pressable, StyleSheet, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { colors, pressOpacity, radius, typography } from '../theme';

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'danger' | 'remove' | 'link';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  disabled?: boolean;
}

const TEXT_COLOR: Record<ButtonVariant, string> = {
  primary: colors.onPrimary,
  accent: colors.onSecondary,
  outline: colors.primary,
  danger: colors.danger,
  remove: colors.danger,
  link: colors.primary,
};

export function Button({ label, onPress, variant = 'primary', icon: Icon, disabled }: ButtonProps) {
  const color = TEXT_COLOR[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        { opacity: pressOpacity(pressed, disabled) },
      ]}
    >
      {Icon && <Icon size={22} color={color} />}
      <Text style={[TEXT_STYLE[variant], { color }]}>{label}</Text>
    </Pressable>
  );
}

const TEXT_STYLE = {
  primary: typography.button,
  accent: typography.button,
  outline: typography.button,
  danger: { ...typography.button, fontSize: 17 },
  remove: typography.chip,
  link: typography.chip,
} as const;

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primary: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  accent: {
    height: 52,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
  },
  outline: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  danger: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  remove: {
    alignSelf: 'flex-start',
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  link: {
    alignSelf: 'center',
  },
});
