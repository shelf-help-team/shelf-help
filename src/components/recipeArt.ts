/**
 * Stand-in recipe pictures until recipe images exist.
 * Tints for the design's four recipes follow the Cookbook design.
 */

import { Beef, CookingPot, EggFried, Sandwich, Soup, type LucideIcon } from 'lucide-react-native';

import { colors } from '../theme';

export interface RecipeArt {
  icon: LucideIcon;
  tint: string;
}

const ART: Record<string, RecipeArt> = {
  'bacon-egg-scramble': { icon: EggFried, tint: colors.tintTan },
  'french-toast': { icon: Sandwich, tint: colors.primarySoft },
  'creamy-tomato-pasta': { icon: Soup, tint: colors.tintPink },
  'beef-wellington': { icon: Beef, tint: colors.tintOrange },
};

const DEFAULT_ART: RecipeArt = { icon: CookingPot, tint: colors.primarySoft };

export function getRecipeArt(recipeId: string): RecipeArt {
  return ART[recipeId] ?? DEFAULT_ART;
}
