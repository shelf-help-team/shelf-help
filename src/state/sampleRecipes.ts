/**
 * Shelf Help - Sample Recipes (TEMPORARY)
 *
 * Stand-in recipe list until a recipe source is chosen. The first
 * four are the recipes shown in the Cookbook design.
 * Set USE_SAMPLE_RECIPES to false to turn it off.
 */

import type { Recipe } from '../types/recipe';

export const USE_SAMPLE_RECIPES = true;

const SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'bacon-egg-scramble',
    title: 'Bacon & Egg Scramble',
    image: null,
    difficulty: 'Beginner',
    timeMinutes: 15,
    ingredients: ['Eggs', 'Bacon', 'Butter', 'Salt', 'Black pepper'],
    steps: [
      'Cook the bacon in a pan until crisp, then chop it.',
      'Whisk the eggs with salt and pepper.',
      'Melt the butter, add the eggs and stir gently until just set.',
      'Fold in the bacon and serve.',
    ],
    equipment: ['Stovetop'],
    allergens: ['eggs', 'milk'],
  },
  {
    id: 'french-toast',
    title: 'French Toast',
    image: null,
    difficulty: 'Beginner',
    timeMinutes: 20,
    ingredients: ['Bread', 'Eggs', 'Milk', 'Cinnamon', 'Butter'],
    steps: [
      'Whisk the eggs, milk and cinnamon.',
      'Dip each slice of bread in the mixture.',
      'Cook in butter until golden on both sides.',
    ],
    equipment: ['Stovetop'],
    allergens: ['eggs', 'milk', 'wheat'],
  },
  {
    id: 'creamy-tomato-pasta',
    title: 'Creamy Tomato Pasta',
    image: null,
    difficulty: 'Intermediate',
    timeMinutes: 30,
    ingredients: ['Pasta', 'Canned tomatoes', 'Heavy cream', 'Garlic', 'Parmesan'],
    steps: [
      'Boil the pasta until al dente.',
      'Cook the garlic, add the tomatoes and simmer for 10 minutes.',
      'Stir in the cream and parmesan, then toss with the pasta.',
    ],
    equipment: ['Stovetop'],
    allergens: ['wheat', 'milk'],
  },
  {
    id: 'beef-wellington',
    title: 'Beef Wellington',
    image: null,
    difficulty: 'Advanced',
    timeMinutes: 120,
    ingredients: ['Beef tenderloin', 'Puff pastry', 'Mushrooms', 'Dijon mustard', 'Prosciutto'],
    steps: [
      'Sear the beef on all sides and brush with mustard.',
      'Cook the mushrooms down to a dry paste.',
      'Wrap the beef in prosciutto and the mushroom paste, then in pastry.',
      'Bake until the pastry is golden, then rest before slicing.',
    ],
    equipment: ['Oven', 'Stovetop'],
    allergens: ['wheat', 'milk'],
  },
  {
    id: 'egg-fried-rice',
    title: 'Egg Fried Rice',
    image: null,
    difficulty: 'Beginner',
    timeMinutes: 20,
    ingredients: ['Rice', 'Eggs', 'Soy sauce', 'Green onions', 'Frozen peas'],
    steps: [
      'Scramble the eggs in a hot pan and set aside.',
      'Fry the cooked rice with the peas until hot.',
      'Add the soy sauce, eggs and green onions.',
    ],
    equipment: ['Stovetop'],
    allergens: ['eggs', 'soy', 'wheat'],
  },
  {
    id: 'peanut-butter-banana-toast',
    title: 'Peanut Butter Banana Toast',
    image: null,
    difficulty: 'Beginner',
    timeMinutes: 5,
    ingredients: ['Bread', 'Peanut butter', 'Banana', 'Honey'],
    steps: ['Toast the bread.', 'Spread with peanut butter.', 'Top with banana and honey.'],
    equipment: ['Toaster'],
    allergens: ['peanuts', 'wheat'],
  },
];

/**
 * Recipes available to the Cookbook.
 */
export function getRecipes(): Recipe[] {
  return USE_SAMPLE_RECIPES ? SAMPLE_RECIPES : [];
}
