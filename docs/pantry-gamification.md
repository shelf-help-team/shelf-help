# Pantry Management, Gamification, and Food Rescue

## Overview

This document describes the pantry management, expiration tracking,
allergen checking, gamification, skill progression, and Food Rescue
functionality implemented for Shelf Help.

The implementation separates data structures, business logic, and
shared application state to make frontend and database integration
easier.

No additional dependencies are required.

## Architecture

### Data structures

| File                        | Responsibility                                                 |
| --------------------------- | -------------------------------------------------------------- |
| `src/types/pantry.ts`       | Pantry ingredients, categories, units, filters, and summaries  |
| `src/types/gamification.ts` | Cooking sessions, achievements, XP, levels, and statistics     |
| `src/types/foodRescue.ts`   | Challenge eligibility, statuses, configuration, and completion |

### Services

| File                                   | Responsibility                                 |
| -------------------------------------- | ---------------------------------------------- |
| `src/services/pantry.ts`               | Pantry operations and validation               |
| `src/services/expiration.ts`           | Expiration calculations and classification     |
| `src/services/allergens.ts`            | Allergen matching and warnings                 |
| `src/services/gamification.ts`         | Cooking rewards, achievements, and progression |
| `src/services/foodRescue.ts`           | Challenge eligibility and lifecycle            |
| `src/services/foodRescueCompletion.ts` | Completion validation and reward calculation   |

### Shared state

| File                        | Responsibility                                   |
| --------------------------- | ------------------------------------------------ |
| `src/state/pantry.ts`       | Shared pantry inventory                          |
| `src/state/gamification.ts` | Shared cooking progress                          |
| `src/state/foodRescue.ts`   | Shared challenge history and reward coordination |

Services contain the underlying business logic. Shared stores provide
access to that logic and maintain application state.

Frontend screens should use the shared stores and their corresponding
React hooks rather than maintain separate copies of the same data.

## 1. Pantry Management

### Adding an ingredient

```typescript
import { pantryStore } from '../state/pantry';

pantryStore.addItem({
  name: 'Spinach',
  category: 'produce',
  quantity: 1,
  unit: 'package',
  storageLocation: 'refrigerator',
  expirationDate: '2026-11-25',
  expirationSource: 'package',
  allergens: [],
  allergenInformation: 'known',
  source: 'manual',
});
```

The store generates the ingredient ID and timestamps automatically.

The example expiration date is illustrative. Actual ingredients should
use their recorded expiration dates.

Supported ingredient sources are `manual` and `scan`.

The scanning functionality must convert its results into the
`NewPantryItem` structure before adding ingredients to the pantry.

### Unknown ingredient information

Unknown expiration or allergen information must be represented
explicitly rather than assumed.

```typescript
pantryStore.addItem({
  name: 'Homemade Sauce',
  category: 'other',
  quantity: 1,
  unit: 'cup',
  storageLocation: 'refrigerator',
  expirationDate: null,
  expirationSource: 'unknown',
  allergens: [],
  allergenInformation: 'unknown',
  source: 'manual',
});
```

An empty allergen array does not necessarily mean an ingredient
contains no allergens.

### Available pantry operations

| Method                    | Purpose                            |
| ------------------------- | ---------------------------------- |
| `getItems()`              | Retrieve the current inventory     |
| `getItem(id)`             | Retrieve a specific ingredient     |
| `addItem(input)`          | Add an ingredient                  |
| `updateItem(id, updates)` | Update ingredient information      |
| `removeItem(id)`          | Remove an ingredient               |
| `filterItems(filters)`    | Filter the inventory               |
| `getSummary()`            | Retrieve inventory statistics      |
| `replaceItems(items)`     | Restore previously saved inventory |
| `clearItems()`            | Clear the inventory                |

### Updating and removing ingredients

```typescript
const items = pantryStore.getItems();

if (items.length > 0) {
  const ingredientId = items[0].id;

  pantryStore.updateItem(ingredientId, {
    quantity: 2,
  });

  // Remove only when requested by the user.
  // pantryStore.removeItem(ingredientId);
}
```

Duplicate ingredient names are allowed because users may purchase
the same ingredient on different dates.

Ingredients are identified by their IDs rather than their names.

### Filtering ingredients

```typescript
const vegetables = pantryStore.filterItems({
  category: 'produce',
});

const refrigerated = pantryStore.filterItems({
  storageLocation: 'refrigerator',
});

const expiringSoon = pantryStore.filterItems({
  expirationStatus: 'expiring-soon',
});

const allergyFiltered = pantryStore.filterItems({
  excludeAllergens: ['milk', 'peanuts'],
});
```

Multiple filters can be combined.

When allergy filters are active, ingredients with conflicting or
unknown allergen information are excluded.

### Inventory statistics

```typescript
const summary = pantryStore.getSummary();

console.log(summary.totalItems);
console.log(summary.freshItems);
console.log(summary.expiringSoonItems);
console.log(summary.expiredItems);
console.log(summary.unknownExpirationItems);
```

Statistics count pantry entries, not individual ingredient quantities.

## 2. Expiration Tracking

Expiration dates use the `YYYY-MM-DD` format.

The expiration service compares calendar dates rather than elapsed
24-hour periods.

### Expiration classifications

| Status          | Meaning                                                |
| --------------- | ------------------------------------------------------ |
| `fresh`         | Recorded expiration date is more than three days away  |
| `expiring-soon` | Recorded expiration date is today or within three days |
| `expired`       | Recorded expiration date has passed                    |
| `unknown`       | No valid expiration date is available                  |

The three-day threshold is defined by `EXPIRING_SOON_DAYS`.

### Usage

```typescript
import {
  getExpirationStatus,
  getExpirationLabel,
  getDaysUntilExpiration,
  getExpiringSoonItems,
  getExpiredItems,
} from '../services/expiration';

const status = getExpirationStatus('2026-11-25');
const label = getExpirationLabel('2026-11-25');
const days = getDaysUntilExpiration('2026-11-25');

const expiringItems = getExpiringSoonItems(pantryStore.getItems());

const expiredItems = getExpiredItems(pantryStore.getItems());
```

Expiration labels can be displayed directly in the frontend.

Examples include:

- Expires today
- Expires tomorrow
- Expires in 3 days
- Expired 2 days ago
- Expiration unknown

Invalid dates are handled without crashing the expiration service.

### Safety limitation

Expiration status is based on recorded dates.

The `fresh` status does not establish actual freshness or guarantee
that an ingredient is safe to consume.

## 3. Allergen Checking

The allergen service supports the following nine major allergens:

- Milk
- Eggs
- Fish
- Shellfish
- Tree nuts
- Peanuts
- Wheat
- Soy
- Sesame

### Checking an ingredient

```typescript
import { checkIngredientAllergens, ALLERGEN_DISCLAIMER } from '../services/allergens';

import type { Allergen } from '../types/pantry';

const userAllergies: Allergen[] = ['milk', 'peanuts'];
const ingredient = pantryStore.getItems()[0];

if (ingredient) {
  const result = checkIngredientAllergens(ingredient, userAllergies);

  console.log(result.status);
  console.log(result.matchedAllergens);
  console.log(result.message);
}

console.log(ALLERGEN_DISCLAIMER);
```

### Allergen statuses

| Status     | Meaning                                           |
| ---------- | ------------------------------------------------- |
| `detected` | A recorded allergen conflicts with a user allergy |
| `unknown`  | Ingredient allergen information is incomplete     |
| `no-match` | No conflict was found in the recorded information |

The service deliberately uses `no-match` rather than `safe`.

### Additional operations

| Function                         | Purpose                                                |
| -------------------------------- | ------------------------------------------------------ |
| `getMatchingAllergens()`         | Identify matching allergens                            |
| `getAllergenConflicts()`         | Retrieve ingredients with recorded conflicts           |
| `getUnknownAllergenItems()`      | Retrieve ingredients with unknown allergen information |
| `filterIngredientsByAllergies()` | Filter ingredients using allergy preferences           |

The allergen service does not independently identify allergens from
photographs, ingredient names, or recipe descriptions.

The frontend should communicate uncertainty and display the provided
disclaimer where appropriate.

## 4. Gamification

Gamification tracks cooking activity, achievements, XP, cooking
techniques, spice exploration, and Food Rescue participation.

### XP rewards

| Activity                           |  XP |
| ---------------------------------- | --: |
| Cook a new recipe                  |  20 |
| Cook a previously completed recipe |   5 |
| Practice a new cooking technique   |  10 |
| Complete a Food Rescue Challenge   |  25 |

Achievement bonuses are awarded separately.

These are proposed initial reward values and may be adjusted by
the team.

### Cooking levels

| Level | Title            | Required total XP |
| ----- | ---------------- | ----------------: |
| 1     | Kitchen Beginner |                 0 |
| 2     | Home Cook        |               100 |
| 3     | Confident Cook   |               250 |
| 4     | Kitchen Expert   |               500 |
| 5     | Master Chef      |              1000 |

### Achievements

| Achievement      | Requirement                          | Bonus XP |
| ---------------- | ------------------------------------ | -------: |
| First Plate      | Complete 1 cooking session           |       10 |
| Recipe Explorer  | Cook 10 unique recipes               |       50 |
| Waste Warrior    | Complete 5 Food Rescue Challenges    |       50 |
| Pantry Pro       | Cook 5 pantry-only meals             |       40 |
| Skill Builder    | Practice 5 unique cooking techniques |       50 |
| Spice Explorer   | Use 20 unique spices                 |       75 |
| Food Rescue Hero | Rescue 20 pantry ingredients         |      100 |

Achievement statuses are `locked`, `in-progress`, and `earned`.

Achievement bonuses cannot be awarded more than once.

### Recording a completed cooking session

```typescript
import { gamificationStore } from '../state/gamification';

const rewards = gamificationStore.completeCookingSession({
  id: 'session-001',
  recipeId: 'recipe-001',
  recipeName: 'Vegetable Soup',
  completedAt: new Date().toISOString(),
  ingredientsUsed: [],
  techniquesUsed: ['chopping', 'boiling'],
  spicesUsed: ['paprika', 'black pepper'],
  pantryOnly: false,
});

console.log(rewards.xpEarned);
console.log(rewards.newlyEarnedAchievements);
console.log(rewards.leveledUp);
console.log(rewards.currentLevel);
```

Session and recipe IDs in this example are illustrative.

Actual cooking sessions must have unique session IDs. Recipe IDs
should remain consistent when the same recipe is cooked again.

The `ingredientsUsed` array should contain the IDs of the pantry
entries used in the meal.

Invalid completion dates, future completion dates, and duplicate
session IDs are rejected.

### Skill progression

```typescript
const progress = gamificationStore.getSkillProgress();

console.log(progress.currentLevel);
console.log(progress.nextLevel);
console.log(progress.totalXP);
console.log(progress.currentLevelXP);
console.log(progress.xpToNextLevel);
console.log(progress.progressPercentage);
```

The progress percentage can be used to display a cooking level
progress bar.

Negative and non-finite XP values are rejected by the level and
progression calculations.

### Available gamification operations

| Method                            | Purpose                             |
| --------------------------------- | ----------------------------------- |
| `getState()`                      | Retrieve overall gamification state |
| `getStats()`                      | Retrieve cooking statistics         |
| `getAchievements()`               | Retrieve all achievement progress   |
| `getEarnedAchievements()`         | Retrieve earned achievements        |
| `getCookingHistory()`             | Retrieve completed cooking sessions |
| `getTotalXP()`                    | Retrieve accumulated XP             |
| `getSkillProgress()`              | Retrieve level progression          |
| `completeCookingSession(session)` | Record cooking activity and rewards |
| `replaceState(state)`             | Restore previously saved progress   |
| `reset()`                         | Reset gamification progress         |

Cooking activity is currently self-reported. Progress represents
recorded activity rather than independently verified cooking skill.

## 5. Food Rescue Challenges

Food Rescue encourages users to use ingredients approaching their
recorded expiration dates.

### Default configuration

| Setting             | Default             |
| ------------------- | ------------------- |
| Expiration window   | 3 days              |
| Minimum ingredients | 2                   |
| Challenge reward    | 25 XP               |
| Challenge deadline  | Next local midnight |
| Active challenges   | Maximum of 1        |

The underlying challenge service supports configurable ingredient
requirements, expiration windows, and XP rewards.

The shared store currently uses the default configuration.

### Ingredient eligibility

An ingredient must:

- Have a valid recorded expiration date.
- Not have passed its recorded expiration date.
- Fall within the configured expiration window.
- Have known allergen information.
- Not conflict with recorded user allergies.
- Not have previously received a rescue reward.

Eligible ingredients are sorted by their earliest expiration dates.

Unknown allergen information is excluded even when the user has
no recorded allergies.

### Challenge lifecycle

```text
available --> in-progress --> completed
    |              |
    +--------------+-------> cancelled
    |              |
    +--------------+-------> expired
```

Only an available challenge can be started.

Only an in-progress challenge can be completed.

Available and in-progress challenges can be cancelled or expire.

Completed and cancelled challenges retain their terminal statuses.

### Checking eligibility

```typescript
import { foodRescueStore } from '../state/foodRescue';

const eligibility = foodRescueStore.getEligibility(userAllergies);

console.log(eligibility.eligibleIngredients);
console.log(eligibility.excludedIngredients);
console.log(eligibility.canCreateChallenge);
console.log(eligibility.minimumIngredients);
```

The `userAllergies` variable should contain the current user's
recorded allergy preferences.

The frontend can use `canCreateChallenge` to determine whether
enough eligible ingredients are available.

### Ingredient exclusion reasons

| Reason               | Meaning                                 |
| -------------------- | --------------------------------------- |
| `expired`            | Recorded expiration date has passed     |
| `unknown-expiration` | No valid expiration date is recorded    |
| `not-expiring-soon`  | Outside the challenge expiration window |
| `allergen-conflict`  | Conflicts with a recorded allergy       |
| `unknown-allergens`  | Allergen information is unknown         |

The `FOOD_RESCUE_EXCLUSION_MESSAGES` constant provides readable
messages for these reasons.

### Creating and starting a challenge

```typescript
const eligibility = foodRescueStore.getEligibility(userAllergies);

if (eligibility.canCreateChallenge) {
  const challenge = foodRescueStore.createChallenge(userAllergies);

  console.log(challenge.id);
  console.log(challenge.eligibleIngredients);
  console.log(challenge.expiresAt);

  // Call when the user accepts the challenge.
  foodRescueStore.startChallenge(challenge.id);
}
```

The store prevents multiple active challenges.

### Recording a Food Rescue cooking session

The cooking session must be associated with the challenge ID.

```typescript
const challenge = foodRescueStore.getActiveChallenge();

if (challenge && challenge.status === 'in-progress') {
  // Example selection only.
  // Use the IDs of ingredients actually used by the user.
  const usedIngredientIds = challenge.eligibleIngredients
    .slice(0, challenge.minimumIngredients)
    .map((item) => item.pantryItemId);

  gamificationStore.completeCookingSession({
    id: 'rescue-session-001',
    recipeId: 'recipe-002',
    recipeName: 'Food Rescue Vegetable Soup',
    completedAt: new Date().toISOString(),
    ingredientsUsed: usedIngredientIds,
    techniquesUsed: ['boiling'],
    spicesUsed: ['black pepper'],
    pantryOnly: false,
    foodRescueChallengeId: challenge.id,
  });
}
```

Only record a cooking session after the user has completed the meal.

Recording the cooking session alone does not award Food Rescue XP.

### Completing a challenge

Challenge completion requires:

1. An active, in-progress challenge.
2. An associated completed cooking session.
3. Enough unique eligible ingredients used in that session.
4. Confirmation that the user checked freshness.
5. Confirmation that the user checked storage conditions.
6. Confirmation that the user checked allergen information.

The frontend must collect these confirmations from the user.

Do not automatically set safety confirmations to true.

```typescript
import type { FoodRescueCompletion, FoodRescueSafetyConfirmation } from '../types/foodRescue';

import type { Allergen } from '../types/pantry';

function submitRescueCompletion(
  challengeId: string,
  cookingSessionId: string,
  rescuedIngredientIds: string[],
  safetyConfirmation: FoodRescueSafetyConfirmation,
  currentUserAllergies: Allergen[],
) {
  const completion: FoodRescueCompletion = {
    challengeId,
    cookingSessionId,
    rescuedIngredientIds,
    safetyConfirmation,
  };

  return foodRescueStore.completeChallenge(completion, currentUserAllergies);
}
```

The frontend should call this function using the user's actual
ingredient selections and safety confirmation values.

The completion service rechecks ingredient eligibility using the
current pantry inventory and current allergy preferences.

Successful completion automatically updates:

- Challenge status and completion date.
- Completed challenge history.
- Previously rescued ingredient IDs.
- Total XP.
- Food Rescue statistics.
- Achievement progress.
- Cooking level information.

Do not award additional Food Rescue XP separately in the frontend.

### Available Food Rescue operations

| Method                                     | Purpose                                     |
| ------------------------------------------ | ------------------------------------------- |
| `getChallenges()`                          | Retrieve challenge history                  |
| `getChallenge(id)`                         | Retrieve a specific challenge               |
| `getActiveChallenge()`                     | Retrieve the current active challenge       |
| `getCompletedChallenges()`                 | Retrieve completed challenges               |
| `getRescuedIngredientIds()`                | Retrieve previously rewarded ingredient IDs |
| `getEligibility(allergies)`                | Evaluate current pantry eligibility         |
| `createChallenge(allergies)`               | Create a challenge                          |
| `startChallenge(id)`                       | Start an available challenge                |
| `cancelChallenge(id)`                      | Cancel an unfinished challenge              |
| `completeChallenge(completion, allergies)` | Validate completion and award rewards       |
| `refreshChallenges()`                      | Update expired challenge statuses           |
| `replaceChallenges(challenges)`            | Restore saved challenge history             |
| `reset()`                                  | Clear challenge history                     |

Challenge expiration is evaluated during relevant operations.
The frontend should refresh challenge statuses when appropriate.

### Food safety

Food Rescue eligibility does not establish that food is safe to eat.

Use the `FOOD_RESCUE_DISCLAIMER` constant when displaying challenge
requirements or collecting safety confirmations.

Users should never consume questionable ingredients solely to
complete a challenge or earn rewards.

## 6. Frontend Integration

The shared stores provide React hooks for subscribing to application
state.

```typescript
import { usePantry } from '../state/pantry';

import { useGamification, useSkillProgress } from '../state/gamification';

import { useFoodRescue } from '../state/foodRescue';

export function useShelfHelpData() {
  const pantryItems = usePantry();
  const gamification = useGamification();
  const skillProgress = useSkillProgress();
  const challenges = useFoodRescue();

  return {
    pantryItems,
    gamification,
    skillProgress,
    challenges,
  };
}
```

React hooks must be called inside React components or custom hooks.

Store methods can be called from event handlers and other application
logic without directly calling the React hooks.

The relative import paths in these examples assume the importing
file is one directory below `src`. Adjust paths as needed.

### Integration recommendations

- Use hooks to read reactive state.
- Use store methods to perform updates.
- Treat returned state as read-only.
- Do not directly mutate store arrays or objects.
- Catch validation errors and display appropriate user feedback.
- Use current user allergy preferences when evaluating ingredients.
- Do not duplicate reward calculations in frontend screens.
- Do not record cooking sessions before the meal is completed.
- Complete Food Rescue validation before removing rescued pantry
  entries that are required for completion.

## 7. Database Integration

The current implementation stores data in memory.

State is not automatically persisted when the application closes.

The following methods are available to support future restoration
of validated database records:

```typescript
pantryStore.replaceItems(savedPantryItems);

gamificationStore.replaceState(savedGamificationState);

foodRescueStore.replaceChallenges(savedChallenges);
```

The saved values in this example represent data retrieved and
validated by the future persistence layer.

External records must be validated before loading them into the
stores.

All three stores should be restored consistently for the same user.

Complete Food Rescue history must be preserved to prevent previously
rewarded pantry entries from earning additional rescue rewards.

### Account sign-out

The following operations clear the current in-memory state:

```typescript
pantryStore.clearItems();
gamificationStore.reset();
foodRescueStore.reset();
```

These operations are not automatically connected to authentication.

The authentication implementation must coordinate state clearing
and restoration when users sign out or switch accounts.

## 8. Automated Testing

Tests use Node.js's built-in testing framework.

No additional testing dependencies are required.

### Running the tests

From the project root:

```bash
npm test
```

For Windows PowerShell environments with script execution restrictions:

```powershell
npm.cmd test
```

The test command automatically:

1. Removes previously generated test build files.
2. Compiles the TypeScript stores and their imported services.
3. Executes all automated test files.

Generated files are placed in `.test-build/`, which is excluded
from Git.

### Test coverage

| Test file                     | Passing tests |
| ----------------------------- | ------------: |
| `tests/expiration.test.cjs`   |            20 |
| `tests/pantry.test.cjs`       |            41 |
| `tests/allergens.test.cjs`    |            27 |
| `tests/gamification.test.cjs` |            56 |
| `tests/foodRescue.test.cjs`   |            65 |
| `tests/integration.test.cjs`  |            50 |
| Total                         |           259 |

At the time of implementation, all 259 tests passed with no
failures or skipped tests.

The integration tests verify the shared pantry, gamification, and
Food Rescue workflow, including reward coordination, duplicate
prevention, failed operations, and state restoration.

### Additional quality checks

```bash
npx tsc --noEmit
npm run lint
```

Both checks completed without reporting errors at the time of
implementation.

The automated tests do not establish frontend correctness,
database persistence, actual food safety, or complete application
security.

## 9. Known Limitations and Future Work

- Pantry, gamification, and Food Rescue data are stored in memory.
- Frontend screens have not yet been connected to the stores.
- Database persistence and account-specific isolation are pending.
- External API and database records require runtime validation.
- Pantry IDs are temporary local identifiers.
- Scanning results must be integrated with pantry ingredient creation.
- Allergen checking depends on recorded ingredient information.
- Cooking activity and safety confirmations are self-reported.
- Cooking date validation relies on the device clock.
- Achievement timestamps use the system clock.
- Pantry quantities are not automatically deducted after cooking.
- Food Rescue completion requires relevant pantry entries to remain
  available until validation finishes.
- Updates across the Food Rescue and gamification stores are not
  atomic.
- State replacement methods do not provide complete validation of
  externally supplied records.
- Duplicate reward prevention is not a complete anti-cheating system.
- React component rendering and database integration have not been
  tested by the current automated test suites.
- Pantry allergen filtering could be refactored to reuse the
  dedicated allergen service.

## 10. Proposed Design Decisions

The following decisions are initial proposals and may be adjusted
based on team feedback:

- Ingredient categories and measurement units.
- Pantry data structures.
- Three-day expiration warning threshold.
- Three-day Food Rescue eligibility window.
- Two-ingredient Food Rescue minimum.
- Daily challenges expiring at local midnight.
- One active Food Rescue Challenge at a time.
- XP rewards and achievement requirements.
- Five cooking levels and their XP thresholds.

Changes to these configurations should be accompanied by updates
to the relevant automated tests.
