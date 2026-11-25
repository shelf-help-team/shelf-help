/**
 * Segmented pill control: Camera's "Pantry | Dish" and the Milestones
 * filters ("All / Earned / In Progress / Locked"). This is the app's toggle.
 *
 * Segments share the width equally, so size it from the parent
 * (e.g. a fixed width on Camera, full width on Milestones).
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, pressOpacity, radius, typography } from '../theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={({ pressed }) => [
              styles.segment,
              selected && styles.selected,
              { opacity: pressOpacity(pressed && !selected) },
            ]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 44,
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: radius.pill,
  },
  selected: {
    backgroundColor: colors.secondary,
  },
  label: {
    ...typography.segment,
    color: colors.textMuted,
  },
  selectedLabel: {
    color: colors.onSecondary,
  },
});
