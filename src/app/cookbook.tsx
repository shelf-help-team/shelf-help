import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ChevronRight, Funnel, X } from 'lucide-react-native';

import { Header, ProPlanBadge, RecipeCard, getRecipeArt } from '../components';
import { errorMessage, isApiConfigured, searchRecipes } from '../services/api';
import { ALLERGEN_FREE_LABELS, getRecipeRecommendations, getUsesLabel } from '../services/recipes';
import { toSearchPantry } from '../services/scanImport';
import { usePantry } from '../state/pantry';
import { usePreferences } from '../state/preferences';
import { getRecipes } from '../state/sampleRecipes';
import { scanSession } from '../state/scanSession';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';
import type { RecipeSearchRequest, RemoteRecipeCard } from '../types/scan';

// How many recipes to ask the server for.
const RECIPE_COUNT = 10;

// The answer to one search, tagged with the request it belongs to.
type Remote =
  | { key: string; status: 'error'; message: string }
  | { key: string; status: 'ok'; cards: RemoteRecipeCard[]; notice: string | null };

/** "Uses your eggs + bacon": up to two expiring pantry items. */
function remoteUsesLabel(card: RemoteRecipeCard): string | null {
  return card.usesExpiring.length > 0
    ? `Uses your ${card.usesExpiring.slice(0, 2).join(' + ')}`
    : null;
}

export default function Cookbook() {
  const pantry = usePantry();
  const { allergies } = usePreferences();
  const [query, setQuery] = useState<string | null>(null);
  const [result, setResult] = useState<Remote | null>(null);

  // "Find similar recipes" on the dish screen sends its dish name here.
  useFocusEffect(
    useCallback(() => {
      const similar = scanSession.takeSimilarTo();

      if (similar !== null) setQuery(similar);
    }, []),
  );

  // Recipes from the server. The key changes only when the pantry, allergies or query change.
  const searchPantry = toSearchPantry(pantry);
  const canSearch = isApiConfigured && (searchPantry.length > 0 || query !== null);
  const requestKey = JSON.stringify({
    pantry: searchPantry,
    allergies,
    diets: [],
    equipment: [],
    query,
    number: RECIPE_COUNT,
  } satisfies RecipeSearchRequest);

  useEffect(() => {
    if (!canSearch) return;

    const request = JSON.parse(requestKey) as RecipeSearchRequest;
    let cancelled = false;

    searchRecipes(request)
      .then((response) => {
        if (!cancelled) {
          setResult({
            key: requestKey,
            status: 'ok',
            cards: response.recipes,
            notice: response.notice ?? null,
          });
        }
      })
      .catch((searchError: unknown) => {
        if (!cancelled) {
          setResult({ key: requestKey, status: 'error', message: errorMessage(searchError) });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [canSearch, requestKey]);

  // Only an answer to the current request counts; otherwise we are still loading.
  const remote = canSearch && result?.key === requestKey ? result : null;
  const loading = canSearch && remote === null;

  // Sample recipes stay as the fallback when the server isn't set up or can't be reached.
  const recommendations = getRecipeRecommendations(getRecipes(), pantry, allergies);
  // Equipment isn't stored yet, so only allergy exclusions are listed.
  const filters = allergies.map((allergen) => ALLERGEN_FREE_LABELS[allergen]);
  const remoteCards = remote?.status === 'ok' ? remote.cards : [];
  const showRemote = remoteCards.length > 0;

  return (
    <View style={styles.screen}>
      {/* TODO: Pro Plan, the filter bar and recipe cards have no designed screens yet. */}
      <Header title="Cookbook" right={<ProPlanBadge />} />

      <ScrollView contentContainerStyle={styles.content}>
        {filters.length > 0 && (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.filterBar, { opacity: pressOpacity(pressed) }]}
          >
            <Funnel size={20} color={colors.primary} />
            <Text style={styles.filterText} numberOfLines={1}>
              Filtered for: <Text style={styles.filterValues}>{filters.join(', ')}</Text>
            </Text>
            <ChevronRight size={20} color={colors.primary} />
          </Pressable>
        )}

        {query !== null && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear similar recipes search"
            onPress={() => setQuery(null)}
            style={({ pressed }) => [styles.queryBar, { opacity: pressOpacity(pressed) }]}
          >
            <Text style={styles.queryText} numberOfLines={1}>
              Recipes like: <Text style={styles.filterValues}>{query}</Text>
            </Text>
            <X size={20} color={colors.primary} />
          </Pressable>
        )}

        {loading && <Text style={styles.note}>Finding recipes...</Text>}
        {remote?.status === 'error' && (
          <Text style={styles.note}>{remote.message} Showing sample recipes.</Text>
        )}
        {remote?.status === 'ok' && remote.notice !== null && (
          <Text style={styles.note}>{remote.notice}</Text>
        )}
        {remote?.status === 'ok' && remoteCards.length === 0 && (
          <Text style={styles.note}>No recipes matched. Showing sample recipes.</Text>
        )}

        {showRemote
          ? remoteCards.map((card) => {
              const art = getRecipeArt(String(card.id));

              return (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/recipe/${card.id}`)}
                >
                  <RecipeCard
                    title={card.title}
                    difficulty={card.difficulty}
                    image={card.imageUrl}
                    icon={art.icon}
                    tint={art.tint}
                    tag={remoteUsesLabel(card)}
                  />
                </Pressable>
              );
            })
          : recommendations.map((recommendation) => {
              const { recipe } = recommendation;
              const art = getRecipeArt(recipe.id);

              return (
                <RecipeCard
                  key={recipe.id}
                  title={recipe.title}
                  difficulty={recipe.difficulty}
                  image={recipe.image}
                  icon={art.icon}
                  tint={art.tint}
                  tag={getUsesLabel(recommendation)}
                />
              );
            })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.gutter,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 48,
    paddingHorizontal: spacing.lg,
    marginBottom: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterText: {
    ...typography.body,
    flex: 1,
    color: colors.textMuted,
  },
  filterValues: {
    fontFamily: fonts.bold,
    color: colors.text,
  },
  queryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.secondary,
    backgroundColor: colors.surface,
  },
  queryText: {
    ...typography.body,
    flex: 1,
    color: colors.textMuted,
  },
  note: {
    ...typography.body,
    color: colors.textMuted,
  },
});
