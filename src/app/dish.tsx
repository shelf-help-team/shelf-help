import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button } from '../components';
import { scanSession, useScanSession } from '../state/scanSession';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';

// Confidence at or above these values is labelled High or Medium.
const HIGH_CONFIDENCE = 0.75;
const MEDIUM_CONFIDENCE = 0.5;

export default function Dish() {
  const insets = useSafeAreaInsets();
  const { dish, dishPhotoUri } = useScanSession();

  const isUnknown = !dish || dish.dishName.toLowerCase() === 'unknown' || dish.steps.length === 0;
  const confidence = dish?.confidence ?? 0;
  const level =
    confidence >= HIGH_CONFIDENCE ? 'High' : confidence >= MEDIUM_CONFIDENCE ? 'Medium' : 'Low';
  const percent = Math.round(confidence * 100);

  function findSimilar() {
    if (!dish) return;

    scanSession.setSimilarTo(dish.dishName);
    router.replace('/cookbook');
  }

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <BackButton color={colors.primary} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {dishPhotoUri !== null && <Image source={{ uri: dishPhotoUri }} style={styles.photo} />}

        <Text style={styles.title}>
          {isUnknown || !dish ? "We couldn't tell what this is" : dish.dishName}
        </Text>
        <Text style={styles.muted}>
          {isUnknown || !dish
            ? 'Try a closer, brighter photo of the plated dish.'
            : dish.cuisine?.trim()
              ? `${dish.cuisine} - best-guess recipe`
              : 'Best-guess recipe'}
        </Text>

        {!isUnknown && dish && (
          <>
            <Text style={styles.label}>
              Confidence: {level} ({percent}%)
            </Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${percent}%`,
                    backgroundColor:
                      confidence >= MEDIUM_CONFIDENCE ? colors.primary : colors.secondary,
                  },
                ]}
              />
            </View>
            {dish.note?.trim() ? <Text style={styles.muted}>{dish.note}</Text> : null}
            <Text style={styles.muted}>
              This is a best guess from the photo, not the original recipe. Taste and adjust as you
              cook.
            </Text>

            <Text style={styles.heading}>Ingredients</Text>
            {dish.ingredients.map((ingredient) => (
              <Text key={`${ingredient.amount ?? ''}-${ingredient.name}`} style={styles.line}>
                •{' '}
                {ingredient.amount?.trim()
                  ? `${ingredient.amount} ${ingredient.name}`
                  : ingredient.name}
              </Text>
            ))}

            <Text style={styles.heading}>Steps</Text>
            {dish.steps.map((step, index) => (
              <Text key={step} style={styles.line}>
                {index + 1}. {step}
              </Text>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {!isUnknown && (
          <Button variant="accent" label="Find similar recipes" onPress={findSimilar} />
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.again, { opacity: pressOpacity(pressed) }]}
        >
          <Text style={styles.againText}>Scan again</Text>
        </Pressable>
      </View>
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
  label: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.text,
  },
  barTrack: {
    height: 10,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  barFill: {
    height: 10,
    borderRadius: radius.pill,
  },
  heading: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
    marginTop: spacing.md,
  },
  line: {
    ...typography.body,
    lineHeight: 24,
    color: colors.text,
  },
  footer: {
    gap: spacing.md,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },
  again: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  againText: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.primary,
  },
});
