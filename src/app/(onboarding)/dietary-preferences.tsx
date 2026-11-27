import { router, useLocalSearchParams } from 'expo-router';
import {
  Ban,
  Carrot,
  Egg,
  Fish,
  Milk,
  Nut,
  Shrimp,
  Sprout,
  Wheat,
  type LucideIcon,
} from 'lucide-react-native';

import { OnboardingScreen, Tile, TileGrid } from '../../components';
import { useOptionSelection } from '../../hooks/useOptionSelection';
import { preferencesStore } from '../../state/preferences';
import { colors } from '../../theme';
import type { DietaryPreference } from '../../types/preferences';

// Icons are stand-ins until the design's illustrations are exported.
const OPTIONS: { value: DietaryPreference; label: string; icon: LucideIcon; tint: string }[] = [
  { value: 'vegetarian', label: 'Vegetarian', icon: Carrot, tint: colors.tintOrange },
  { value: 'vegan', label: 'Vegan', icon: Sprout, tint: colors.primarySoft },
  { value: 'pescatarian', label: 'Pescatarian', icon: Fish, tint: colors.tintBlue },
  { value: 'gluten-free', label: 'Gluten-Free', icon: Wheat, tint: colors.tintOrange },
  { value: 'dairy-free', label: 'Dairy-Free', icon: Milk, tint: colors.tintBlue },
  { value: 'nut-free', label: 'Nut-Free', icon: Nut, tint: colors.tintTan },
  { value: 'egg-free', label: 'Egg-Free', icon: Egg, tint: colors.primarySoft },
  { value: 'shellfish-free', label: 'Shellfish-Free', icon: Shrimp, tint: colors.tintPink },
];

export default function DietaryPreferences() {
  // mode=edit when opened from Profile > Preferences / Allergies
  const editing = useLocalSearchParams<{ mode?: string }>().mode === 'edit';
  const selection = useOptionSelection(preferencesStore.getPreferences().dietary);

  const goToAllergies = () =>
    router.push(editing ? { pathname: '/allergies', params: { mode: 'edit' } } : '/allergies');

  return (
    <OnboardingScreen
      step={1}
      editing={editing}
      title="What are your dietary preferences?"
      subtitle="Select all that apply. This helps us suggest recipes that work for you."
      onSkip={goToAllergies}
      onContinue={() => {
        preferencesStore.setDietary(selection.selected);
        goToAllergies();
      }}
    >
      <TileGrid>
        {OPTIONS.map((option) => (
          <Tile
            key={option.value}
            size="sm"
            label={option.label}
            icon={option.icon}
            iconBackground={option.tint}
            selected={selection.isSelected(option.value)}
            onPress={() => selection.toggle(option.value)}
          />
        ))}
        <Tile
          size="sm"
          label="No Preferences"
          icon={Ban}
          iconBackground={colors.tintTan}
          selected={selection.none}
          onPress={selection.toggleNone}
        />
      </TileGrid>
    </OnboardingScreen>
  );
}
