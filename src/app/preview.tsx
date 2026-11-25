/**
 * TEMPORARY component preview for comparing against docs/uiux.pdf.
 * Open it at the /preview route. Delete this file once real screens exist.
 */

import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BookOpen,
  Carrot,
  ChartColumn,
  CircleAlert,
  Clock,
  CreditCard,
  Crown,
  Leaf,
  Mail,
  Microwave,
  Nut,
  Trash,
  TriangleAlert,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react-native';

import {
  BottomNav,
  Button,
  Header,
  ListGroup,
  ListRow,
  SegmentedControl,
  StatusChip,
  Tile,
} from '../components';
import { colors, spacing, typography } from '../theme';

const noop = () => {};

const SCAN_MODES = [
  { value: 'pantry', label: 'Pantry' },
  { value: 'dish', label: 'Dish' },
] as const;

const MILESTONE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'earned', label: 'Earned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'locked', label: 'Locked' },
] as const;

export default function Preview() {
  const [scanMode, setScanMode] = useState<'pantry' | 'dish'>('pantry');
  const [filter, setFilter] = useState<(typeof MILESTONE_FILTERS)[number]['value']>('all');
  const [nutFree, setNutFree] = useState(true);

  return (
    <View style={styles.screen}>
      <Header title="Components" />

      <ScrollView contentContainerStyle={styles.content}>
        <Section label="Header with right slot">
          <View style={styles.bleed}>
            <Header
              title="Cookbook"
              safeArea={false}
              onBack={noop}
              right={
                <View style={styles.proPlan}>
                  <Crown size={26} color={colors.secondary} />
                  <Text style={styles.proPlanLabel}>Pro Plan</Text>
                </View>
              }
            />
          </View>
        </Section>

        <Section label="Buttons">
          <Button label="Find recipes with these" icon={BookOpen} onPress={noop} />
          <Button label="Continue as Guest" variant="outline" onPress={noop} />
          <Button label="Sign In" variant="link" onPress={noop} />
          <Button label="Delete Account" variant="danger" icon={Trash} onPress={noop} />
          <Button label="Remove?" variant="remove" onPress={noop} />
          <Button label="Disabled" onPress={noop} disabled />
        </Section>

        <Section label="Status chips">
          <View style={styles.wrap}>
            <StatusChip label="Fresh" tone="fresh" />
            <StatusChip label="Expiring soon!" tone="warning" />
            <StatusChip label="exp: 2 days (10-11)" tone="warning" />
            <StatusChip label="Uses your eggs + bacon" tone="warning" />
            <StatusChip label="Master Chef" tone="warning" icon={Crown} />
          </View>
          <View style={styles.row}>
            <StatusChip label="2 expired items" tone="danger" size="lg" icon={CircleAlert} />
            <StatusChip label="1 expiring soon" tone="warning" size="lg" icon={Clock} />
          </View>
        </Section>

        <Section label="Use soon">
          <ListGroup>
            <ListRow
              title="Eggs"
              leading={{ letter: 'E' }}
              trailing={<StatusChip label="exp: 2 days (10-11)" tone="warning" />}
            />
            <ListRow
              title="Milk"
              leading={{ letter: 'M' }}
              trailing={<StatusChip label="exp: 1 day (10-10)" tone="warning" />}
            />
          </ListGroup>
        </Section>

        <Section label="Settings rows">
          <ListGroup>
            <ListRow title="Change Email" leading={{ icon: Mail }} chevron onPress={noop} />
            <ListRow
              title="Manage Subscription"
              leading={{ icon: CreditCard }}
              value="Free"
              chevron
              onPress={noop}
            />
          </ListGroup>
        </Section>

        <Section label="Pantry cards">
          <ListRow
            variant="card"
            title="Rice"
            subtitle="exp: 10-11"
            trailing={<StatusChip label="Fresh" tone="fresh" />}
          />
          <ListRow
            variant="card"
            tone="danger"
            title="Sour cream"
            subtitle="Expired!"
            trailing={<Button label="Remove?" variant="remove" onPress={noop} />}
          />
          <ListRow
            variant="card"
            tone="danger"
            title="Peanut butter"
            subtitle="Allergy detected!"
            subtitleIcon={TriangleAlert}
            trailing={<Button label="Remove?" variant="remove" onPress={noop} />}
          />
        </Section>

        <Section label="Profile tiles">
          <View style={styles.grid}>
            <Tile label="Cooking Stats" icon={ChartColumn} onPress={noop} />
            <Tile label="Milestones" icon={Trophy} onPress={noop} />
          </View>
          <View style={styles.grid}>
            <Tile label="Skill Level" subtitle="Advanced" icon={UtensilsCrossed} onPress={noop} />
            <Tile label="Equipment" icon={Microwave} onPress={noop} />
          </View>
        </Section>

        <Section label="Selection tiles (icons are stand-ins)">
          <View style={styles.smallGrid}>
            <Tile size="sm" label="Vegetarian" icon={Carrot} iconBackground={colors.tintOrange} />
            <Tile size="sm" label="Vegan" icon={Leaf} />
            <Tile
              size="sm"
              label="Nut-Free"
              icon={Nut}
              iconBackground={colors.tintTan}
              selected={nutFree}
              onPress={() => setNutFree((value) => !value)}
            />
          </View>
          <View style={styles.smallGrid}>
            <Tile
              size="sm"
              label="Spinach"
              icon={Leaf}
              footer={<StatusChip label="1 day" tone="warning" />}
            />
            <View style={styles.flex} />
            <View style={styles.flex} />
          </View>
        </Section>

        <Section label="Segmented control">
          <View style={styles.scanToggle}>
            <SegmentedControl options={SCAN_MODES} value={scanMode} onChange={setScanMode} />
          </View>
          <SegmentedControl options={MILESTONE_FILTERS} value={filter} onChange={setFilter} />
        </Section>
      </ScrollView>

      <BottomNav onPantryPress={noop} onScanPress={noop} onCookbookPress={noop} />
    </View>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label.toUpperCase()}</Text>
      {children}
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
    paddingBottom: 60,
    gap: 28,
  },
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textMuted,
  },
  bleed: {
    marginHorizontal: -spacing.gutter,
  },
  proPlan: {
    alignItems: 'center',
  },
  proPlanLabel: {
    ...typography.smallLabel,
    color: colors.onPrimary,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  smallGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  scanToggle: {
    width: 174,
    alignSelf: 'flex-end',
  },
});
