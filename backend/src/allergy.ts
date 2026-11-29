// Translates ShelfHelp's allergy and diet ids into Spoonacular parameters, and does a second,
// local keyword check on every recipe. The local check is deliberately cautious: it can hide a
// safe recipe, but it should not let an obvious allergen through. It is NOT a guarantee.

interface AllergyInfo {
  intolerances: string[];
  keywords: string[];
  exceptions: string[];
}

const ALLERGIES: Record<string, AllergyInfo> = {
  peanuts: { intolerances: ['peanut'], keywords: ['peanut'], exceptions: [] },
  'tree-nuts': {
    intolerances: ['tree nut'],
    keywords: [
      'almond',
      'walnut',
      'pecan',
      'cashew',
      'pistachio',
      'hazelnut',
      'macadamia',
      'brazil nut',
      'pine nut',
      'nut butter',
    ],
    exceptions: [],
  },
  milk: {
    intolerances: ['dairy'],
    keywords: ['milk', 'cream', 'butter', 'cheese', 'yogurt', 'yoghurt', 'whey', 'casein', 'ghee'],
    exceptions: [
      'coconut milk',
      'almond milk',
      'oat milk',
      'soy milk',
      'rice milk',
      'peanut butter',
      'almond butter',
      'cocoa butter',
      'nut butter',
      'shea butter',
      'coconut cream',
      'cream of tartar',
    ],
  },
  eggs: {
    intolerances: ['egg'],
    keywords: ['egg', 'mayonnaise', 'mayo'],
    exceptions: ['eggplant'],
  },
  // Spoonacular's closest intolerance for fish is "seafood", which also covers shellfish.
  fish: {
    intolerances: ['seafood'],
    keywords: [
      'fish',
      'salmon',
      'tuna',
      'cod',
      'tilapia',
      'anchovy',
      'anchovies',
      'sardine',
      'trout',
      'halibut',
      'mackerel',
    ],
    exceptions: ['fish sauce'],
  },
  shellfish: {
    intolerances: ['shellfish'],
    keywords: [
      'shrimp',
      'prawn',
      'crab',
      'lobster',
      'clam',
      'mussel',
      'oyster',
      'scallop',
      'crawfish',
      'crayfish',
    ],
    exceptions: [],
  },
  wheat: {
    intolerances: ['wheat'],
    keywords: [
      'wheat',
      'flour',
      'bread',
      'pasta',
      'noodle',
      'couscous',
      'bulgur',
      'semolina',
      'breadcrumb',
      'tortilla',
      'cracker',
    ],
    exceptions: [],
  },
  soy: {
    intolerances: ['soy'],
    keywords: ['soy', 'tofu', 'edamame', 'tempeh', 'miso'],
    exceptions: [],
  },
  sesame: { intolerances: ['sesame'], keywords: ['sesame', 'tahini'], exceptions: [] },
};

// Diets that Spoonacular supports directly.
const DIET_VALUES: Record<string, string> = {
  vegetarian: 'vegetarian',
  vegan: 'vegan',
  pescatarian: 'pescatarian',
  'gluten-free': 'gluten free',
};

// "-free" diets that are really allergy filters.
const DIET_IMPLIES_ALLERGIES: Record<string, string[]> = {
  'dairy-free': ['milk'],
  'nut-free': ['peanuts', 'tree-nuts'],
  'egg-free': ['eggs'],
  'shellfish-free': ['shellfish'],
  'gluten-free': ['wheat'],
};

/** All allergy ids that apply, including ones implied by diets like "nut-free". */
export function expand(allergies: string[] = [], diets: string[] = []): Set<string> {
  const set = new Set<string>();
  for (const a of allergies) if (a in ALLERGIES) set.add(a);
  for (const d of diets) for (const a of DIET_IMPLIES_ALLERGIES[d] ?? []) set.add(a);
  return set;
}

export function toSpoonacular(
  allergies: string[] = [],
  diets: string[] = [],
): { intolerances: string | null; diets: string | null } {
  const intolerances = [
    ...new Set([...expand(allergies, diets)].flatMap((a) => ALLERGIES[a].intolerances)),
  ].sort();
  const dietList = [
    ...new Set(diets.filter((d) => d in DIET_VALUES).map((d) => DIET_VALUES[d])),
  ].sort();
  return {
    intolerances: intolerances.length ? intolerances.join(',') : null,
    diets: dietList.length ? dietList.join(',') : null,
  };
}

/** Returns the first allergy id whose keywords appear in these ingredient names, or null. */
export function findAllergen(ingredientNames: string[], allergyIds: Set<string>): string | null {
  if (allergyIds.size === 0) return null;
  const names = ingredientNames.map((n) => n.toLowerCase());
  for (const id of allergyIds) {
    const info = ALLERGIES[id];
    for (const name of names) {
      let cleaned = name;
      for (const ex of info.exceptions) cleaned = cleaned.split(ex).join(' ');
      if (info.keywords.some((k) => cleaned.includes(k))) return id;
    }
  }
  return null;
}
