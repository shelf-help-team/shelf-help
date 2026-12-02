/**
 * Selectable pill for picking from a set of options, e.g. the
 * category, unit and allergen choices on the pantry item form and
 * the Pantry filters. Lay several out in a wrapping row.
 */

import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, pressOpacity, radius, typography } from '../theme';

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function ChoiceChip({ label, selected, onPress }: ChoiceChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        { opacity: pressOpacity(pressed) },
      ]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  label: {
    ...typography.chip,
    color: colors.text,
  },
  selectedLabel: {
    color: colors.onPrimary,
  },
});
