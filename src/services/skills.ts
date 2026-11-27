/**
 * Shelf Help - Cooking Skills Service
 *
 * Groups the gamification store's cooking techniques into the skill
 * categories shown on the Cooking Skills screen, and maps XP levels
 * to the Beginner / Intermediate / Advanced labels used on Profile.
 *
 * Techniques count as practiced once they appear in a recorded
 * cooking session. Lessons are not implemented yet.
 */

import type { CookingTechnique } from '../types/gamification';

export type SkillCategoryId =
  'kitchen-basics' | 'cooking-techniques' | 'sauces-flavor' | 'baking-essentials';

export type SkillLabel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface TechniqueInfo {
  technique: CookingTechnique;
  name: string;
  description: string;
  category: SkillCategoryId;
}

export interface SkillCategoryProgress {
  id: SkillCategoryId;
  name: string;
  completed: number;
  total: number;
}

export const SKILL_CATEGORIES: { id: SkillCategoryId; name: string }[] = [
  { id: 'kitchen-basics', name: 'Kitchen Basics' },
  { id: 'cooking-techniques', name: 'Cooking Techniques' },
  { id: 'sauces-flavor', name: 'Sauces & Flavor' },
  { id: 'baking-essentials', name: 'Baking Essentials' },
];

// Every technique in the gamification store, in suggested learning order.
// Descriptions are placeholder copy until lesson content exists.
export const TECHNIQUES: TechniqueInfo[] = [
  {
    technique: 'chopping',
    name: 'Chopping',
    description: 'Learn safe knife grips and even cuts.',
    category: 'kitchen-basics',
  },
  {
    technique: 'boiling',
    name: 'Boiling',
    description: 'Cook pasta, grains and vegetables in boiling water.',
    category: 'kitchen-basics',
  },
  {
    technique: 'steaming',
    name: 'Steaming',
    description: 'Cook gently with steam to keep color and texture.',
    category: 'kitchen-basics',
  },
  {
    technique: 'sauteing',
    name: 'Sautéing',
    description: 'Learn the basics of sautéing for better flavor and texture.',
    category: 'cooking-techniques',
  },
  {
    technique: 'roasting',
    name: 'Roasting',
    description: 'Use high oven heat for browned, caramelized results.',
    category: 'cooking-techniques',
  },
  {
    technique: 'grilling',
    name: 'Grilling',
    description: 'Cook over direct heat for a charred finish.',
    category: 'cooking-techniques',
  },
  {
    technique: 'seasoning',
    name: 'Seasoning',
    description: 'Balance salt, acid and spice as you cook.',
    category: 'sauces-flavor',
  },
  {
    technique: 'sauce-making',
    name: 'Sauce Making',
    description: 'Build a simple pan or tomato sauce from scratch.',
    category: 'sauces-flavor',
  },
  {
    technique: 'deglazing',
    name: 'Deglazing',
    description: 'Lift browned bits from the pan to add flavor.',
    category: 'sauces-flavor',
  },
  {
    technique: 'baking',
    name: 'Baking',
    description: 'Measure carefully and bake with steady oven heat.',
    category: 'baking-essentials',
  },
];

/**
 * Practiced and total techniques for each skill category.
 */
export function getCategoryProgress(practiced: CookingTechnique[]): SkillCategoryProgress[] {
  return SKILL_CATEGORIES.map(({ id, name }) => {
    const techniques = TECHNIQUES.filter((info) => info.category === id);

    return {
      id,
      name,
      completed: techniques.filter((info) => practiced.includes(info.technique)).length,
      total: techniques.length,
    };
  });
}

/**
 * The first technique, in learning order, that hasn't been practiced.
 * Returns null once every technique has been practiced.
 */
export function getNextTechnique(practiced: CookingTechnique[]): TechniqueInfo | null {
  return TECHNIQUES.find((info) => !practiced.includes(info.technique)) ?? null;
}

/**
 * Beginner for levels 1-2, Intermediate for 3-4, Advanced for 5 and up.
 */
export function getSkillLabel(level: number): SkillLabel {
  if (level >= 5) return 'Advanced';
  if (level >= 3) return 'Intermediate';
  return 'Beginner';
}
