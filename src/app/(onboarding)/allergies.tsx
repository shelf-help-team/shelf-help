import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Ban,
  Bean,
  Egg,
  Fish,
  Milk,
  Nut,
  Shrimp,
  Sprout,
  TreeDeciduous,
  TriangleAlert,
  Wheat,
  type LucideIcon,
} from 'lucide-react-native';

import { OnboardingScreen, Tile, TileGrid } from '../../components';
import { useOptionSelection } from '../../hooks/useOptionSelection';
import { preferencesStore } from '../../state/preferences';
import { colors, fonts, pressOpacity, spacing, typography } from '../../theme';
import type { Allergen } from '../../types/pantry';

// Icons are stand-ins until the design's illustrations are exported.
const OPTIONS: { value: Allergen; label: string; icon: LucideIcon; tint: string }[] = [
  { value: 'peanuts', label: 'Peanuts', icon: Nut, tint: colors.tintTan },
  { value: 'tree-nuts', label: 'Tree Nuts', icon: TreeDeciduous, tint: colors.tintOrange },
  { value: 'milk', label: 'Milk', icon: Milk, tint: colors.tintBlue },
  { value: 'eggs', label: 'Eggs', icon: Egg, tint: colors.primarySoft },
  { value: 'fish', label: 'Fish', icon: Fish, tint: colors.tintBlue },
  { value: 'shellfish', label: 'Shellfish', icon: Shrimp, tint: colors.tintPink },
  { value: 'wheat', label: 'Wheat', icon: Wheat, tint: colors.tintOrange },
  { value: 'soy', label: 'Soy', icon: Bean, tint: colors.primarySoft },
  { value: 'sesame', label: 'Sesame', icon: Sprout, tint: colors.tintTan },
];

/**
 * Leaves onboarding for Main, clearing the onboarding screens from
 * history so Main has no back arrow and Android back exits the app.
 */
function finishOnboarding() {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/main');
}

export default function Allergies() {
  // mode=edit when opened from Profile > Preferences / Allergies
  const editing = useLocalSearchParams<{ mode?: string }>().mode === 'edit';
  const selection = useOptionSelection(preferencesStore.getPreferences().allergies);
  // Editing returns to Profile; onboarding continues to Main.
  const finish = editing ? () => router.dismissTo('/profile') : finishOnboarding;

  return (
    <OnboardingScreen
      step={2}
      editing={editing}
      title="Do you have any food allergies?"
      subtitle="Select all that apply. We'll avoid these ingredients in your recipe suggestions."
      onSkip={finish}
      onContinue={() => {
        preferencesStore.setAllergies(selection.selected);
        finish();
      }}
    >
      <TileGrid>
        {OPTIONS.map((option) => (
          <Tile
            key={option.value}
            size="xs"
            label={option.label}
            icon={option.icon}
            iconBackground={option.tint}
            selected={selection.isSelected(option.value)}
            onPress={() => selection.toggle(option.value)}
          />
        ))}
      </TileGrid>

      <Pressable
        onPress={selection.toggleNone}
        accessibilityRole="button"
        accessibilityState={{ selected: selection.none }}
        style={({ pressed }) => [
          styles.noAllergies,
          selection.none && styles.noAllergiesSelected,
          { opacity: pressOpacity(pressed) },
        ]}
      >
        <Ban size={18} color={colors.text} />
        <Text style={styles.noAllergiesLabel}>No food allergies</Text>
      </Pressable>

      <View style={styles.disclaimer}>
        <TriangleAlert size={20} color={colors.danger} />
        <Text style={styles.disclaimerText}>
          <Text style={styles.disclaimerLead}>Important: </Text>
          Shelf Help uses AI to spot ingredients and allergens, but it can&apos;t guarantee 100%
          accuracy. Always double-check ingredients before cooking.
        </Text>
      </View>
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  noAllergies: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  // Not shown in the design; matches the selected tiles above it
  noAllergiesSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.selectedSurface,
  },
  noAllergiesLabel: {
    ...typography.chip,
    color: colors.text,
  },
  disclaimer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    marginTop: 2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  disclaimerLead: {
    fontFamily: fonts.extraBold,
    color: colors.danger,
  },
});
