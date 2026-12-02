import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  CircleAlert,
  Clock,
  Ellipsis,
  Funnel,
  Minus,
  Plus,
  TriangleAlert,
} from 'lucide-react-native';

import { ActionBar, Button, Header, ListRow, StatusChip } from '../components';
import { getMatchingAllergens } from '../services/allergens';
import { formatMonthDay, getExpirationStatus } from '../services/expiration';
import { getPantrySummary, sortPantryByExpiration } from '../services/pantry';
import { pantryStore, usePantry } from '../state/pantry';
import { usePreferences } from '../state/preferences';
import { colors, spacing } from '../theme';
import type { Allergen, PantryItem } from '../types/pantry';

// TODO: Remove item, Edit item and Filter have no designed flows yet.
const ACTIONS = [
  { label: 'Add item', icon: Plus, onPress: () => router.push('/pantry-item') },
  { label: 'Remove item', icon: Minus },
  { label: 'Edit item', icon: Ellipsis },
  { label: 'Filter', icon: Funnel },
];

function confirmRemove(item: PantryItem) {
  Alert.alert(`Remove ${item.name}?`, 'It will be removed from your pantry.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => pantryStore.removeItem(item.id) },
  ]);
}

export default function Pantry() {
  const items = usePantry();
  const { allergies } = usePreferences();
  const today = new Date();
  const summary = getPantrySummary(items, today);
  const sorted = sortPantryByExpiration(items, today);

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

        <View style={styles.list}>
          {sorted.map((item) => (
            <PantryRow key={item.id} item={item} allergies={allergies} today={today} />
          ))}
        </View>
      </ScrollView>

      <ActionBar actions={ACTIONS} />
    </View>
  );
}

function PantryRow({
  item,
  allergies,
  today,
}: {
  item: PantryItem;
  allergies: Allergen[];
  today: Date;
}) {
  const remove = <Button label="Remove?" variant="remove" onPress={() => confirmRemove(item)} />;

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
        status === 'fresh' ? (
          <StatusChip label="Fresh" tone="fresh" />
        ) : status === 'expiring-soon' ? (
          <StatusChip label="Expiring soon!" tone="warning" />
        ) : null
      }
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
  list: {
    gap: spacing.sm,
  },
});
