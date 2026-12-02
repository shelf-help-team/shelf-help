import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  CircleAlert,
  Clock,
  Ellipsis,
  Funnel,
  Minus,
  Plus,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react-native';

import { ActionBar, Button, Header, ListRow, StatusChip, type BarAction } from '../components';
import { getMatchingAllergens } from '../services/allergens';
import { formatMonthDay, getExpirationStatus } from '../services/expiration';
import { getPantrySummary, sortPantryByExpiration } from '../services/pantry';
import { pantryStore, usePantry } from '../state/pantry';
import { usePreferences } from '../state/preferences';
import { colors, spacing, typography } from '../theme';
import type { Allergen, PantryItem } from '../types/pantry';

// The action bar flows have no designs yet; they follow the existing screens.
// browse: the normal list. remove: pick items to remove. edit: tap one to edit.
type Mode = 'browse' | 'remove' | 'edit';

function confirmRemove(item: PantryItem) {
  Alert.alert(`Remove ${item.name}?`, 'It will be removed from your pantry.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => pantryStore.removeItem(item.id) },
  ]);
}

export default function Pantry() {
  const items = usePantry();
  const { allergies } = usePreferences();
  const [mode, setMode] = useState<Mode>('browse');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const today = new Date();
  const summary = getPantrySummary(items, today);
  const sorted = sortPantryByExpiration(items, today);

  // Only items still in the list count, in case one was removed meanwhile.
  const selected = sorted.filter((item) => selectedIds.includes(item.id));

  function enterMode(next: Mode) {
    setSelectedIds([]);
    setMode(next);
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function editItem(id: string) {
    enterMode('browse');
    router.push({ pathname: '/pantry-item', params: { id } });
  }

  function confirmRemoveSelected() {
    const count = selected.length;
    const title = count === 1 ? `Remove ${selected[0].name}?` : `Remove ${count} items?`;
    const message =
      count === 1
        ? 'It will be removed from your pantry.'
        : 'They will be removed from your pantry.';

    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          selected.forEach((item) => pantryStore.removeItem(item.id));
          enterMode('browse');
        },
      },
    ]);
  }

  const cancel: BarAction = { label: 'Cancel', icon: X, onPress: () => enterMode('browse') };

  const actions: BarAction[] =
    mode === 'edit'
      ? [cancel]
      : mode === 'remove'
        ? [
            cancel,
            {
              label: selected.length > 0 ? `Remove (${selected.length})` : 'Remove',
              icon: Trash2,
              onPress: confirmRemoveSelected,
              disabled: selected.length === 0,
            },
          ]
        : [
            { label: 'Add item', icon: Plus, onPress: () => router.push('/pantry-item') },
            {
              label: 'Remove item',
              icon: Minus,
              onPress: () => enterMode('remove'),
              disabled: items.length === 0,
            },
            {
              label: 'Edit item',
              icon: Ellipsis,
              onPress: () => enterMode('edit'),
              disabled: items.length === 0,
            },
            { label: 'Filter', icon: Funnel },
          ];

  // Summary pills, hidden when their count is 0.
  const pills = [];
  if (summary.expiredItems > 0) {
    pills.push(
      <View key="expired" style={styles.pill}>
        <StatusChip
          size="lg"
          tone="danger"
          icon={CircleAlert}
          label={`${summary.expiredItems} expired item${summary.expiredItems === 1 ? '' : 's'}`}
        />
      </View>,
    );
  }
  if (summary.expiringSoonItems > 0) {
    pills.push(
      <View key="expiring" style={styles.pill}>
        <StatusChip
          size="lg"
          tone="warning"
          icon={Clock}
          label={`${summary.expiringSoonItems} expiring soon`}
        />
      </View>,
    );
  }

  return (
    <View style={styles.screen}>
      <Header title="Pantry" />

      <ScrollView contentContainerStyle={styles.content}>
        {pills.length > 0 && (
          <View style={styles.summary}>
            {pills}
            {/* Keeps a lone pill at the design's half width */}
            {pills.length === 1 && <View style={styles.pill} />}
          </View>
        )}

        {mode === 'remove' && <Text style={styles.hint}>Select the items to remove.</Text>}
        {mode === 'edit' && <Text style={styles.hint}>Tap an item to edit it.</Text>}

        {items.length === 0 && (
          <Text style={styles.empty}>
            Your pantry is empty. Tap Add item, or scan your groceries.
          </Text>
        )}

        <View style={styles.list}>
          {sorted.map((item) => (
            <PantryRow
              key={item.id}
              item={item}
              allergies={allergies}
              today={today}
              selected={mode === 'remove' ? selectedIds.includes(item.id) : undefined}
              editing={mode === 'edit'}
              onPress={
                mode === 'remove'
                  ? () => toggleSelected(item.id)
                  : mode === 'edit'
                    ? () => editItem(item.id)
                    : undefined
              }
            />
          ))}
        </View>
      </ScrollView>

      <ActionBar actions={actions} />
    </View>
  );
}

function PantryRow({
  item,
  allergies,
  today,
  selected,
  editing,
  onPress,
}: {
  item: PantryItem;
  allergies: Allergen[];
  today: Date;
  /** Set while picking items: shows a checkbox and hides "Remove?". */
  selected?: boolean;
  /** Set while picking an item to edit: shows a chevron instead of chips and buttons. */
  editing?: boolean;
  onPress?: () => void;
}) {
  const picking = selected !== undefined || editing;
  const remove = picking ? null : (
    <Button label="Remove?" variant="remove" onPress={() => confirmRemove(item)} />
  );

  // An allergy takes priority over expiry.
  if (getMatchingAllergens(item.allergens, allergies).length > 0) {
    return (
      <ListRow
        variant="card"
        tone="danger"
        title={item.name}
        subtitle="Allergy detected!"
        subtitleIcon={TriangleAlert}
        trailing={remove}
        selected={selected}
        chevron={editing}
        onPress={onPress}
      />
    );
  }

  const status = getExpirationStatus(item.expirationDate, today);

  if (status === 'expired') {
    return (
      <ListRow
        variant="card"
        tone="danger"
        title={item.name}
        subtitle="Expired!"
        trailing={remove}
        selected={selected}
        chevron={editing}
        onPress={onPress}
      />
    );
  }

  const date = item.expirationDate ? formatMonthDay(item.expirationDate) : 'unknown';

  return (
    <ListRow
      variant="card"
      title={item.name}
      subtitle={`exp: ${date}`}
      trailing={
        editing ? null : status === 'fresh' ? (
          <StatusChip label="Fresh" tone="fresh" />
        ) : status === 'expiring-soon' ? (
          <StatusChip label="Expiring soon!" tone="warning" />
        ) : null
      }
      selected={selected}
      chevron={editing}
      onPress={onPress}
    />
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
  },
  summary: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  pill: {
    flex: 1,
  },
  hint: {
    ...typography.rowTitle,
    color: colors.primary,
    marginBottom: spacing.md,
    paddingLeft: spacing.xxs,
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  list: {
    gap: spacing.sm,
  },
});
