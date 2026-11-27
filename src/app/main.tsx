import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BookOpen, CircleUserRound, Settings, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomNav, Button, ListGroup, ListRow, StatusChip } from '../components';
import {
  formatMonthDay,
  getDaysUntilExpiration,
  getExpiringSoonItems,
} from '../services/expiration';
import { usePantry } from '../state/pantry';
import { colors, pressOpacity, spacing, typography } from '../theme';

/**
 * "exp: 2 days (10-11)", as in the design, or "exp: today (10-09)".
 */
function expiryLabel(expirationDate: string, today: Date): string {
  const days = getDaysUntilExpiration(expirationDate, today) ?? 0;
  const remaining = days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'}`;

  return `exp: ${remaining} (${formatMonthDay(expirationDate)})`;
}

export default function Main() {
  const insets = useSafeAreaInsets();
  const items = usePantry();
  const today = new Date();
  const useSoon = getExpiringSoonItems(items, today);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}>
        <View style={styles.topBar}>
          <CornerLink icon={CircleUserRound} label="Profile" href="/profile" />
          <CornerLink icon={Settings} label="Settings" href="/settings" />
        </View>

        <Text style={styles.headline} accessibilityRole="header">
          What&apos;s cooking,{'\n'}good looking!
        </Text>

        {useSoon.length > 0 && (
          <>
            <Text style={styles.intro}>
              These ingredients are about to expire soon!{'\n'}Better use them quick.
            </Text>

            <Text style={styles.sectionLabel}>USE SOON</Text>
            <ListGroup>
              {useSoon.map((item) => (
                <ListRow
                  key={item.id}
                  title={item.name}
                  leading={{ letter: item.name.charAt(0).toUpperCase() }}
                  trailing={
                    item.expirationDate && (
                      <StatusChip label={expiryLabel(item.expirationDate, today)} tone="warning" />
                    )
                  }
                  onPress={() => router.push('/food-rescue')}
                />
              ))}
            </ListGroup>

            <View style={styles.findRecipes}>
              <Button
                label="Find recipes with these"
                icon={BookOpen}
                onPress={() => router.push('/cookbook')}
              />
            </View>
          </>
        )}
      </ScrollView>

      <BottomNav
        onPantryPress={() => router.push('/pantry')}
        onScanPress={() => router.push('/scan')}
        onCookbookPress={() => router.push('/cookbook')}
      />
    </View>
  );
}

function CornerLink({
  icon: Icon,
  label,
  href,
}: {
  icon: LucideIcon;
  label: string;
  href: '/profile' | '/settings';
}) {
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({ opacity: pressOpacity(pressed) })}
    >
      <Icon size={30} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headline: {
    ...typography.headline,
    color: colors.primary,
    textAlign: 'center',
    marginTop: 24,
  },
  intro: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textMuted,
    marginTop: 28,
    marginBottom: spacing.sm,
    paddingLeft: spacing.xxs,
  },
  findRecipes: {
    marginTop: spacing.xxl,
  },
});
