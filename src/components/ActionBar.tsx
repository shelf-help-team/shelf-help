/**
 * Green bottom bar of evenly spaced actions, e.g. Pantry's
 * Add item / Remove item / Edit item / Filter.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, pressOpacity, radius, spacing, typography } from '../theme';

export interface BarAction {
  label: string;
  icon: LucideIcon;
  onPress?: () => void;
}

export function ActionBar({ actions }: { actions: BarAction[] }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 14, spacing.lg) }]}>
      {actions.map(({ label, icon: Icon, onPress }) => (
        <Pressable
          key={label}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [styles.action, { opacity: pressOpacity(pressed) }]}
        >
          <Icon size={28} color={colors.onPrimary} />
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 22,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.primary,
    borderTopLeftRadius: radius.nav,
    borderTopRightRadius: radius.nav,
  },
  action: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    ...typography.navLabel,
    color: colors.onPrimary,
    marginTop: 11,
  },
});
