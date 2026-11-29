import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Minus, Plus, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button } from '../components';
import { getDaysUntilExpiration } from '../services/expiration';
import { namesMatch } from '../services/ingredientNames';
import { DEFAULT_SHELF_LIFE_DAYS, clampShelfLife, toNewPantryItem } from '../services/scanImport';
import { pantryStore } from '../state/pantry';
import { scanSession } from '../state/scanSession';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';

// Scan results below this confidence are tagged "Not sure".
const UNSURE_BELOW = 0.6;

interface Row {
  key: number;
  name: string;
  confidence: number;
  category: string | null;
  days: number;
  source: 'scan' | 'manual';
}

// Small steps for short shelf lives, weekly steps once past two weeks.
const stepUp = (days: number) => clampShelfLife(days + (days >= 14 ? 7 : 1));
const stepDown = (days: number) => clampShelfLife(days - (days > 14 ? 7 : 1));

export default function ScanConfirm() {
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<Row[]>(() =>
    scanSession.get().detected.map((item, index) => ({
      key: index,
      name: item.name,
      confidence: item.confidence,
      category: item.category ?? null,
      days: clampShelfLife(item.shelfLifeDays),
      source: 'scan',
    })),
  );
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  function updateRow(key: number, changes: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  }

  function addTyped() {
    const name = newName.trim().toLowerCase();

    if (!name) return;

    setRows((current) => [
      ...current,
      {
        key: current.reduce((highest, row) => Math.max(highest, row.key), -1) + 1,
        name,
        confidence: 1,
        category: null,
        days: DEFAULT_SHELF_LIFE_DAYS,
        source: 'manual',
      },
    ]);
    setNewName('');
  }

  function save() {
    setError(null);

    try {
      for (const row of rows) {
        if (!row.name.trim()) continue;

        const item = toNewPantryItem(
          { name: row.name, shelfLifeDays: row.days, category: row.category },
          row.source,
        );
        const existing = pantryStore
          .getItems()
          .find((current) => namesMatch(current.name, item.name));

        // Already in the pantry: keep the later date instead of adding a duplicate.
        if (!existing) {
          pantryStore.addItem(item);
        } else if (
          (getDaysUntilExpiration(item.expirationDate) ?? 0) >
          (getDaysUntilExpiration(existing.expirationDate) ?? -1)
        ) {
          pantryStore.updateItem(existing.id, {
            expirationDate: item.expirationDate,
            expirationSource: item.expirationSource,
          });
        }
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save these items.');
      return;
    }

    scanSession.setDetected([]);
    // Straight to recipes made from what's in the pantry now.
    router.replace('/cookbook');
  }

  const count = rows.filter((row) => row.name.trim().length > 0).length;

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <BackButton color={colors.primary} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{rows.length === 0 ? 'Nothing found' : 'Is this right?'}</Text>
        <Text style={styles.subtitle}>
          {rows.length === 0
            ? "We couldn't spot any food. Add items by hand, or go back and try a closer photo."
            : 'Fix any names, remove anything wrong, and adjust how long things will last.'}
        </Text>

        {rows.map((row) => (
          <View key={row.key} style={styles.card}>
            <View style={styles.cardTop}>
              <TextInput
                value={row.name}
                onChangeText={(name) => updateRow(row.key, { name })}
                autoCapitalize="none"
                accessibilityLabel="Ingredient name"
                style={styles.nameInput}
              />
              {row.confidence < UNSURE_BELOW && (
                <View style={styles.unsure}>
                  <Text style={styles.unsureText}>Not sure</Text>
                </View>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${row.name}`}
                onPress={() => setRows((current) => current.filter((item) => item.key !== row.key))}
                style={({ pressed }) => [styles.iconButton, { opacity: pressOpacity(pressed) }]}
              >
                <X size={18} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.expiry}>
                {row.days === 1 ? 'Good for about 1 day' : `Good for about ${row.days} days`}
              </Text>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Fewer days"
                  onPress={() => updateRow(row.key, { days: stepDown(row.days) })}
                  style={({ pressed }) => [styles.iconButton, { opacity: pressOpacity(pressed) }]}
                >
                  <Minus size={18} color={colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="More days"
                  onPress={() => updateRow(row.key, { days: stepUp(row.days) })}
                  style={({ pressed }) => [styles.iconButton, { opacity: pressOpacity(pressed) }]}
                >
                  <Plus size={18} color={colors.primary} />
                </Pressable>
              </View>
            </View>
          </View>
        ))}

        <View style={styles.addRow}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={addTyped}
            returnKeyType="done"
            autoCapitalize="none"
            placeholder="Add an ingredient"
            placeholderTextColor={colors.textMuted}
            style={styles.addInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add ingredient"
            onPress={addTyped}
            style={({ pressed }) => [styles.addButton, { opacity: pressOpacity(pressed) }]}
          >
            <Plus size={22} color={colors.onPrimary} />
          </Pressable>
        </View>

        {error !== null && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      {count > 0 && (
        <View style={styles.footer}>
          <Button
            variant="accent"
            label={count === 1 ? 'Add 1 item to pantry' : `Add ${count} items to pantry`}
            onPress={save}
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
  content: {
    padding: spacing.gutter,
    gap: spacing.md,
  },
  title: {
    ...typography.body,
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
  },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameInput: {
    ...typography.body,
    flex: 1,
    fontFamily: fonts.bold,
    color: colors.text,
    paddingVertical: spacing.xs,
  },
  unsure: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
  },
  unsureText: {
    ...typography.chip,
    fontFamily: fonts.bold,
    color: colors.onPrimary,
  },
  expiry: {
    ...typography.body,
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
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  addInput: {
    ...typography.body,
    flex: 1,
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  error: {
    ...typography.body,
    color: colors.secondary,
  },
  footer: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },
});
