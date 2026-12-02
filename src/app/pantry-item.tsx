/**
 * Add item / Edit item form for the Pantry. No design exists yet, so
 * it follows the scan confirmation screen's layout.
 *
 * Opens empty to add an item, or with ?id=… to edit that item.
 */

import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Camera, ChevronRight, Minus, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button, ChoiceChip } from '../components';
import { ALLERGEN_LABELS } from '../services/allergens';
import { formatLongDate } from '../services/expiration';
import {
  CATEGORY_LABELS,
  UNIT_LABELS,
  newPantryForm,
  pantryFormFromItem,
  pantryFormToItem,
  stepDays,
  toggleAllergen,
  withAllergensUnknown,
  withCategory,
  withNoAllergens,
  withUnknownDate,
  type PantryFormValues,
} from '../services/pantryForm';
import { shelfLifeToDate } from '../services/scanImport';
import { pantryStore } from '../state/pantry';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';
import type { Allergen, IngredientCategory, IngredientUnit } from '../types/pantry';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as IngredientCategory[];
const UNITS = Object.keys(UNIT_LABELS) as IngredientUnit[];
const ALLERGENS = Object.keys(ALLERGEN_LABELS) as Allergen[];

/** "Good for about 5 days", "Expires today", "Expired 2 days ago". */
function daysLabel(days: number): string {
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Good for about 1 day';
  if (days > 1) return `Good for about ${days} days`;
  return days === -1 ? 'Expired 1 day ago' : `Expired ${-days} days ago`;
}

export default function PantryItemForm() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const existing = params.id ? pantryStore.getItem(params.id) : undefined;
  const isNew = !params.id;

  const [values, setValues] = useState<PantryFormValues>(() =>
    existing ? pantryFormFromItem(existing) : newPantryForm(),
  );
  const [error, setError] = useState<string | null>(null);

  function update(changes: Partial<PantryFormValues>) {
    setValues((current) => ({ ...current, ...changes }));
  }

  function save() {
    setError(null);

    try {
      const item = pantryFormToItem(values);

      if (existing) {
        pantryStore.updateItem(existing.id, item);
      } else {
        pantryStore.addItem(item);
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this item.');
      return;
    }

    router.back();
  }

  const topBar = (
    <View style={styles.topBar}>
      <BackButton color={colors.primary} />
    </View>
  );

  // The item was removed while its edit link was open.
  if (!isNew && !existing) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        {topBar}
        <View style={styles.missing}>
          <Text style={styles.subtitle}>This item is no longer in your pantry.</Text>
          <Button variant="accent" label="Back to Pantry" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <StatusBar style="dark" />
      {topBar}

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{isNew ? 'Add item' : 'Edit item'}</Text>

        {isNew && (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.replace('/scan')}
            style={({ pressed }) => [styles.scanLink, { opacity: pressOpacity(pressed) }]}
          >
            <View style={styles.scanIcon}>
              <Camera size={20} color={colors.primary} />
            </View>
            <View style={styles.scanText}>
              <Text style={styles.scanTitle}>Scan instead</Text>
              <Text style={styles.scanSubtitle}>Faster for a whole bag of groceries</Text>
            </View>
            <ChevronRight size={22} color={colors.primary} />
          </Pressable>
        )}

        <Field label="NAME">
          <TextInput
            value={values.name}
            onChangeText={(name) => update({ name })}
            placeholder="e.g. Spinach"
            placeholderTextColor={colors.textMuted}
            autoFocus={isNew}
            returnKeyType="done"
            accessibilityLabel="Name"
            style={styles.input}
          />
        </Field>

        <Field label="QUANTITY">
          <TextInput
            value={values.quantity}
            onChangeText={(quantity) => update({ quantity })}
            keyboardType="decimal-pad"
            accessibilityLabel="Quantity"
            style={[styles.input, styles.quantityInput]}
          />
          <View style={styles.chips}>
            {UNITS.map((unit) => (
              <ChoiceChip
                key={unit}
                label={UNIT_LABELS[unit]}
                selected={values.unit === unit}
                onPress={() => update({ unit })}
              />
            ))}
          </View>
        </Field>

        <Field label="CATEGORY">
          <View style={styles.chips}>
            {CATEGORIES.map((category) => (
              <ChoiceChip
                key={category}
                label={CATEGORY_LABELS[category]}
                selected={values.category === category}
                onPress={() => setValues((current) => withCategory(current, category, isNew))}
              />
            ))}
          </View>
        </Field>

        <Field label="EXPIRES">
          <View style={styles.dateCard}>
            <View style={styles.dateText}>
              <Text style={styles.dateValue}>
                {values.days === null
                  ? 'Unknown'
                  : formatLongDate(shelfLifeToDate(values.days, new Date()))}
              </Text>
              <Text style={styles.dateHint}>
                {values.days === null
                  ? 'Tap + or − to set a date'
                  : `${daysLabel(values.days)}${values.expirationSource === 'estimated' ? ' (estimate)' : ''}`}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Earlier date"
                onPress={() => setValues((current) => stepDays(current, -1))}
                style={({ pressed }) => [styles.iconButton, { opacity: pressOpacity(pressed) }]}
              >
                <Minus size={18} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Later date"
                onPress={() => setValues((current) => stepDays(current, 1))}
                style={({ pressed }) => [styles.iconButton, { opacity: pressOpacity(pressed) }]}
              >
                <Plus size={18} color={colors.primary} />
              </Pressable>
            </View>
          </View>
          {values.days !== null && (
            <Button
              variant="link"
              label="I don't know the date"
              onPress={() => setValues(withUnknownDate)}
            />
          )}
        </Field>

        <Field label="CONTAINS">
          <View style={styles.chips}>
            <ChoiceChip
              label="Not sure"
              selected={values.allergenInformation === 'unknown'}
              onPress={() => setValues(withAllergensUnknown)}
            />
            <ChoiceChip
              label="None"
              selected={values.allergenInformation === 'known' && values.allergens.length === 0}
              onPress={() => setValues(withNoAllergens)}
            />
            {ALLERGENS.map((allergen) => (
              <ChoiceChip
                key={allergen}
                label={ALLERGEN_LABELS[allergen]}
                selected={values.allergens.includes(allergen)}
                onPress={() => setValues((current) => toggleAllergen(current, allergen))}
              />
            ))}
          </View>
        </Field>

        {error !== null && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <Button variant="accent" label={isNew ? 'Add to pantry' : 'Save changes'} onPress={save} />
      </View>
    </View>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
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
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    padding: spacing.gutter,
  },
  content: {
    padding: spacing.gutter,
    gap: spacing.xxl,
  },
  title: {
    ...typography.pageTitle,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  scanLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    paddingRight: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  scanIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanText: {
    flex: 1,
  },
  scanTitle: {
    ...typography.rowTitle,
    color: colors.text,
  },
  scanSubtitle: {
    ...typography.subtitle,
    color: colors.textMuted,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    ...typography.sectionLabel,
    color: colors.textMuted,
    paddingLeft: spacing.xxs,
  },
  input: {
    ...typography.body,
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  quantityInput: {
    width: 120,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dateText: {
    flex: 1,
  },
  dateValue: {
    ...typography.cardTitle,
    color: colors.text,
  },
  dateHint: {
    ...typography.subtitle,
    color: colors.textMuted,
  },
  stepper: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  error: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.danger,
  },
  footer: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },
});
