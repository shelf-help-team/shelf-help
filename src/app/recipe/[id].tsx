import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button } from '../../components';
import { errorMessage, getRecipe } from '../../services/api';
import { getExpirationStatus } from '../../services/expiration';
import { namesMatch } from '../../services/ingredientNames';
import { pantryItemsUsedBy } from '../../services/scanImport';
import { pantryStore, usePantry } from '../../state/pantry';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../../theme';
import type { RemoteRecipeDetail } from '../../types/scan';

// Keeps the screen awake while cooking.
const KEEP_AWAKE_TAG = 'cook-mode';

// The answer to one load attempt, tagged with the attempt it belongs to.
type Loaded =
  | { key: string; status: 'error'; message: string }
  | { key: string; status: 'ok'; recipe: RemoteRecipeDetail };

export default function Recipe() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const pantry = usePantry();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [cooking, setCooking] = useState(false);
  const [step, setStep] = useState(0);

  const validId = Number.isInteger(id) && id > 0;
  const key = `${id}:${attempt}`;

  useEffect(() => {
    if (!validId) return;

    let cancelled = false;

    getRecipe(id)
      .then((recipe) => {
        if (!cancelled) setLoaded({ key, status: 'ok', recipe });
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setLoaded({ key, status: 'error', message: errorMessage(loadError) });
      });

    return () => {
      cancelled = true;
    };
  }, [id, key, validId]);

  // Only an answer to the current attempt counts; otherwise we are still loading.
  const load: Loaded | null = !validId
    ? { key, status: 'error', message: 'Recipe not found.' }
    : loaded?.key === key
      ? loaded
      : null;

  // The screen may sleep again as soon as cooking stops or the page goes away.
  useEffect(() => {
    if (!cooking) return;

    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});

    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [cooking]);

  const usable = pantry.filter((item) => getExpirationStatus(item.expirationDate) !== 'expired');

  function finishCooking(recipe: RemoteRecipeDetail) {
    setCooking(false);

    const used = pantryItemsUsedBy(
      recipe.ingredients.map((line) => line.name),
      usable,
    );

    if (used.length === 0) return;

    Alert.alert('Nice work!', 'Remove the ingredients you used from your pantry?', [
      { text: 'Keep them', style: 'cancel' },
      {
        text: 'Yes, remove them',
        onPress: () => {
          used.forEach((item) => pantryStore.removeItem(item.id));
          Alert.alert(
            'Pantry updated',
            used.length === 1 ? 'Removed 1 item.' : `Removed ${used.length} items.`,
          );
        },
      },
    ]);
  }

  const topBar = (
    <View style={styles.topBar}>
      <BackButton color={colors.primary} />
    </View>
  );

  if (load?.status !== 'ok') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        {topBar}
        <View style={styles.center}>
          {load === null ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <>
              <Text style={styles.centerText}>{load.status === 'error' ? load.message : ''}</Text>
              {validId && (
                <Button
                  variant="accent"
                  label="Try again"
                  onPress={() => setAttempt((n) => n + 1)}
                />
              )}
            </>
          )}
        </View>
      </View>
    );
  }

  const { recipe } = load;

  // ---- Cook mode: big text, big buttons at the bottom, screen stays awake ----
  if (cooking) {
    const last = step >= recipe.steps.length - 1;

    return (
      <View
        style={[
          styles.cookScreen,
          { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <StatusBar style="light" />

        <View style={styles.cookTop}>
          <Text style={styles.cookProgress}>
            Step {step + 1} of {recipe.steps.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCooking(false)}
            style={({ pressed }) => [styles.exit, { opacity: pressOpacity(pressed) }]}
          >
            <Text style={styles.exitText}>Exit</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.cookBody}>
          <Text style={styles.cookText}>{recipe.steps[step]}</Text>
        </ScrollView>

        <View style={styles.cookButtons}>
          <Pressable
            accessibilityRole="button"
            disabled={step === 0}
            onPress={() => setStep((current) => Math.max(0, current - 1))}
            style={({ pressed }) => [
              styles.cookButton,
              styles.cookBack,
              { opacity: step === 0 ? 0.4 : pressOpacity(pressed) },
            ]}
          >
            <Text style={styles.cookBackText}>Back</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => (last ? finishCooking(recipe) : setStep((current) => current + 1))}
            style={({ pressed }) => [
              styles.cookButton,
              styles.cookNext,
              { opacity: pressOpacity(pressed) },
            ]}
          >
            <Text style={styles.cookNextText}>{last ? 'Done' : 'Next'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const meta = [
    recipe.readyInMinutes ? `${recipe.readyInMinutes} min` : null,
    recipe.servings ? (recipe.servings === 1 ? '1 serving' : `${recipe.servings} servings`) : null,
  ]
    .filter(Boolean)
    .join('  |  ');
  const sourceUrl = recipe.sourceUrl;

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <StatusBar style="dark" />
      {topBar}

      <ScrollView contentContainerStyle={styles.content}>
        {recipe.imageUrl ? <Image source={{ uri: recipe.imageUrl }} style={styles.photo} /> : null}

        <Text style={styles.title}>{recipe.title}</Text>
        <Text style={styles.muted}>Difficulty: {recipe.difficulty}</Text>
        {meta ? <Text style={styles.muted}>{meta}</Text> : null}

        <Text style={styles.heading}>Ingredients</Text>
        {recipe.ingredients.map((line) => {
          const have = usable.some((item) => namesMatch(item.name, line.name));

          return (
            <View key={line.original} style={styles.ingredient}>
              <Text style={styles.ingredientText}>{line.original}</Text>
              <Text style={[styles.status, { color: have ? colors.primary : colors.textMuted }]}>
                {have ? 'In pantry' : 'Need'}
              </Text>
            </View>
          );
        })}

        <Text style={styles.heading}>Steps</Text>
        {recipe.steps.length === 0 ? (
          <Text style={styles.muted}>
            This recipe has no written steps. Open the original for instructions.
          </Text>
        ) : (
          recipe.steps.map((text, index) => (
            <Text key={text} style={styles.line}>
              {index + 1}. {text}
            </Text>
          ))
        )}

        {sourceUrl ? (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(sourceUrl)}>
            <Text style={styles.link}>View original recipe</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {recipe.steps.length > 0 && (
        <View style={styles.footer}>
          <Button
            variant="accent"
            label="Start cooking"
            onPress={() => {
              setStep(0);
              setCooking(true);
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    height: 64,
    justifyContent: 'center',
    paddingLeft: spacing.xl,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    padding: spacing.gutter,
  },
  centerText: {
    ...typography.body,
    color: colors.text,
    textAlign: 'center',
  },
  content: {
    padding: spacing.gutter,
    gap: spacing.md,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  title: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.text,
  },
  muted: {
    ...typography.body,
    color: colors.textMuted,
  },
  heading: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
    marginTop: spacing.md,
  },
  ingredient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ingredientText: {
    ...typography.body,
    flex: 1,
    color: colors.text,
  },
  status: {
    ...typography.chip,
    fontFamily: fonts.bold,
  },
  line: {
    ...typography.body,
    lineHeight: 24,
    color: colors.text,
  },
  link: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  footer: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },

  cookScreen: {
    flex: 1,
    backgroundColor: colors.viewfinder,
  },
  cookTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  cookProgress: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.secondary,
  },
  exit: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.viewfinderOverlay,
  },
  exitText: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.onPrimary,
  },
  cookBody: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.gutter,
  },
  cookText: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 40,
    color: colors.onPrimary,
  },
  cookButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  cookButton: {
    height: 76,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cookBack: {
    flex: 1,
    backgroundColor: colors.viewfinderOverlay,
  },
  cookBackText: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.onPrimary,
  },
  cookNext: {
    flex: 2,
    backgroundColor: colors.secondary,
  },
  cookNextText: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.onPrimary,
  },
});
