import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  hasRealSource,
  hasUsableSteps,
  looksEnglish,
  normalizeUnits,
  preferSourced,
} from '../src/quality.js';

const goodSteps = [
  'Preheat the oven to 350 degrees F and grease a baking dish with butter.',
  'Whisk the eggs with the milk, salt and pepper in a large bowl.',
  'Pour the mixture into the dish and bake for 25 minutes until golden.',
];

describe('hasUsableSteps', () => {
  it('keeps normal English instructions', () => {
    assert.equal(hasUsableSteps(goodSteps), true);
  });

  it('keeps short but real two-step recipes', () => {
    assert.equal(
      hasUsableSteps([
        'Toast the bread until it is golden brown on both sides.',
        'Spread with butter and serve warm.',
      ]),
      true,
    );
  });

  it("keeps terse steps that are mostly the recipe's own ingredients", () => {
    assert.equal(
      hasUsableSteps(
        [
          'Rinse quinoa thoroughly.',
          'Cook quinoa according to package directions; fluff with fork.',
          'Toss with cucumber, tomato, feta, olives, parsley, lemon juice.',
        ],
        [
          'quinoa',
          'cucumber',
          'tomato',
          'feta cheese',
          'kalamata olives',
          'parsley',
          'lemon juice',
        ],
      ),
      true,
    );
    assert.equal(
      hasUsableSteps(
        [
          'Marinate paneer cubes with yogurt, garam masala, turmeric, chili powder.',
          'Grill on skewers with onions, capsicum.',
        ],
        ['paneer', 'yogurt', 'garam masala', 'turmeric', 'chili powder', 'onion', 'capsicum'],
      ),
      true,
    );
  });

  it('drops recipes with no steps', () => {
    assert.equal(hasUsableSteps([]), false);
    assert.equal(hasUsableSteps(['', '   ']), false);
  });

  // Real Spoonacular recipes (ids 659581 and 643972) stored as one long paragraph.
  it('keeps a single long step that reads as English', () => {
    assert.equal(
      hasUsableSteps(
        [
          'Divide sausage into 8 portions. On a lightly crumb sprinkled surface, pat out each portion to about 1/8 inch thickness. Wrap 1 sausage portion completely around 1 hard boiled egg, pressing edges together to seal. Repeat with remaining sausage and hard boiled eggs.Dip sausage-covered eggs in 1 beaten egg and then roll in breadcrumbs.Deep fry or place on baking sheet and bake in a 375 degree oven for 20 minutes until lightly browned.',
        ],
        ['bulk sausage', 'corn meal', 'eggs'],
      ),
      true,
    );
  });

  it('keeps a single step of exactly 40 words', () => {
    assert.equal(
      hasUsableSteps(
        [
          'Mix all ingredients thoroughly in medium bowl. Fry in large frying pan (greased). Batter should be 6 to 8 inches in diameter. Cook on medium heat until golden brown. Flip then add fruit. Apple, cherry, blueberries, etc. Topping Cool Whip.',
        ],
        ['bisquick', 'cinnamon', 'eggs', 'milk', 'sugar'],
      ),
      true,
    );
  });

  it('drops a single step under 40 words, even when it is English', () => {
    // Real Spoonacular recipe 624304 ("set dosa recipe").
    assert.equal(
      hasUsableSteps(
        ['Check set dosa recipe instructions'],
        ['fenugreek seeds/ menthulu/methi', 'oil', 'ponni rice', 'non iodised salt'],
      ),
      false,
    );
    assert.equal(hasUsableSteps([goodSteps[0] + ' ' + goodSteps[1]]), false);
  });

  it('drops steps that are too short to follow', () => {
    assert.equal(hasUsableSteps(['Mix.', 'Bake.']), false);
    // Real Spoonacular recipe 658277 ("Rice Pilaf"): two steps, only 10 words.
    assert.equal(
      hasUsableSteps(['Mix all ingredients.', 'Bake at 350 degrees for 45 minutes.']),
      false,
    );
  });

  it('drops the real "Bread Omlette" joke step even though it is over 40 words', () => {
    // Real Spoonacular recipe 635964: one 50-word step in romanized Hindi.
    assert.equal(
      hasUsableSteps(
        [
          'Pahile, pan garma garam kijiye....phir ek murga ka anda laiye....use sohlaiye.....phir chamach layiye....phir ande se sorry kahiye.....phir usko phod dijiye ..phir brad laiye .....use katiye aur uspar fevikol lagaiye aur ande se chipka dijiye .....phir palat dijiye ............phir bina plate mein rakhe..apne jaha man kare waha dal dijiye.........aur message kijiy.e',
        ],
        ['bread crumbs', 'eggs', 'milk', 'pch salt'],
      ),
      false,
    );
  });

  it('drops multi-step instructions in romanized Hindi', () => {
    assert.equal(
      hasUsableSteps(
        [
          'Pehle bread lo aur usko achhe se tod do, bhai.',
          'Anda phodo aur bread pe daal do, mummy ko mat batana.',
          'Fir tawa garam karo aur mazze se khao yaar.',
        ],
        ['bread', 'eggs', 'salt', 'onion'],
      ),
      false,
    );
  });

  it('drops steps written in Devanagari', () => {
    assert.equal(
      hasUsableSteps([
        'सबसे पहले ब्रेड को छोटे टुकड़ों में काट लें।',
        'अंडे को फेंटें और ब्रेड पर डालें।',
        'तवा गरम करें और दोनों तरफ से सेकें।',
      ]),
      false,
    );
  });
});

describe('looksEnglish', () => {
  it('accepts English with numbers and accented ingredient names', () => {
    assert.equal(
      looksEnglish('Add the jalapeño and crème fraîche, then simmer for 5 minutes.'),
      true,
    );
  });

  it('rejects text with no letters', () => {
    assert.equal(looksEnglish('1 2 3 !!!'), false);
  });
});

describe('hasRealSource', () => {
  it('accepts external recipe websites', () => {
    assert.equal(hasRealSource('https://www.foodista.com/recipe/ABC/omelette'), true);
    assert.equal(hasRealSource('http://example.com/eggs'), true);
  });

  it('treats missing, invalid or spoonacular.com sources as user-submitted', () => {
    assert.equal(hasRealSource(null), false);
    assert.equal(hasRealSource(''), false);
    assert.equal(hasRealSource('not a url'), false);
    assert.equal(hasRealSource('https://spoonacular.com/bread-omlette-123'), false);
    assert.equal(hasRealSource('https://www.spoonacular.com/recipes/x'), false);
    assert.equal(hasRealSource('javascript:alert(1)'), false);
  });
});

describe('preferSourced', () => {
  const recipes = [
    { id: 1, sourceUrl: null },
    { id: 2, sourceUrl: 'https://a.com/1' },
    { id: 3, sourceUrl: 'https://spoonacular.com/3' },
    { id: 4, sourceUrl: 'https://b.com/4' },
  ];
  const ids = (list: { id: number }[]) => list.map((r) => r.id);

  it('drops user-submitted recipes when enough sourced ones exist', () => {
    assert.deepEqual(ids(preferSourced(recipes, (r) => r.sourceUrl, 2)), [2, 4]);
  });

  it('fills with user-submitted recipes, in order, when sourced ones run out', () => {
    assert.deepEqual(ids(preferSourced(recipes, (r) => r.sourceUrl, 3)), [2, 4, 1]);
    assert.deepEqual(ids(preferSourced(recipes, (r) => r.sourceUrl, 10)), [2, 4, 1, 3]);
  });
});

describe('normalizeUnits', () => {
  it('expands "pch" to "pinch"', () => {
    assert.equal(normalizeUnits('1 pch Salt'), '1 pinch Salt');
    assert.equal(normalizeUnits('1pch salt'), '1 pinch salt');
    assert.equal(normalizeUnits('1 PCH. salt'), '1 pinch salt');
  });

  it('uses plural forms for quantities above one', () => {
    assert.equal(normalizeUnits('2 pch salt'), '2 pinches salt');
    assert.equal(normalizeUnits('3 dsh hot sauce'), '3 dashes hot sauce');
  });

  it('keeps singular for fractions', () => {
    assert.equal(normalizeUnits('1/2 pch nutmeg'), '1/2 pinch nutmeg');
    assert.equal(normalizeUnits('½ dsh vanilla'), '½ dash vanilla');
  });

  it('leaves normal lines alone', () => {
    for (const line of ['2 tbsp butter', '1 cup milk', '3 eggs', 'Salt to taste', 'pch']) {
      assert.equal(normalizeUnits(line), line);
    }
  });
});
