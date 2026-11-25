/**
 * Bottom bar on the Main hub: Pantry, Scan (center) and Cookbook.
 *
 * Only Main shows this bar. Pantry, Camera and Cookbook open on the
 * stack with a back arrow, so this is a plain component, not a tab bar.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, Notebook, Rows3, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, pressOpacity, radius, typography } from '../theme';

const ICON_SIZE = 30;
const SCAN_SIZE = 66;
const SCAN_RING = 5;
// How far the Scan ring rises above the green bar
const SCAN_RISE = 24;

interface BottomNavProps {
  onPantryPress: () => void;
  onScanPress: () => void;
  onCookbookPress: () => void;
}

export function BottomNav({ onPantryPress, onScanPress, onCookbookPress }: BottomNavProps) {
  const insets = useSafeAreaInsets();

  return (
    // The container reaches SCAN_RISE above the green bar so the raised part
    // of the Scan button is inside its parent's bounds. Android only delivers
    // touches within a parent's bounds. The container overlaps the content
    // above by the same amount, and box-none lets touches in its empty area
    // pass through to that content.
    <View style={styles.container}>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 18, 14) }]}>
        <NavItem icon={Rows3} label="Pantry" onPress={onPantryPress} />
        <View style={styles.scanSlot} />
        <NavItem icon={Notebook} label="Cookbook" onPress={onCookbookPress} />
      </View>

      <Pressable
        onPress={onScanPress}
        accessibilityRole="button"
        accessibilityLabel="Scan"
        style={({ pressed }) => [styles.scanItem, { opacity: pressOpacity(pressed) }]}
      >
        <View style={styles.scanRing}>
          <View style={styles.scanButton}>
            <Camera size={32} color={colors.onSecondary} />
          </View>
        </View>
        <Text style={styles.label}>Scan</Text>
      </Pressable>
    </View>
  );
}

function NavItem({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.item, { opacity: pressOpacity(pressed) }]}
    >
      <Icon size={ICON_SIZE} color={colors.onPrimary} />
      <Text style={[styles.label, styles.itemLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: -SCAN_RISE,
    paddingTop: SCAN_RISE,
    pointerEvents: 'box-none',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderTopLeftRadius: radius.nav,
    borderTopRightRadius: radius.nav,
    paddingTop: 24,
  },
  // Side items sit at 1/5 and 4/5 of the width, as in the design
  item: {
    flex: 2,
    alignItems: 'center',
  },
  itemLabel: {
    marginTop: 15,
  },
  // Keeps the middle fifth of the bar free for the Scan button
  scanSlot: {
    flex: 1,
  },
  // Placed over the middle fifth, starting at the top of the container
  scanItem: {
    position: 'absolute',
    top: 0,
    left: '40%',
    width: '20%',
    alignItems: 'center',
  },
  scanRing: {
    padding: SCAN_RING,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  scanButton: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.navLabel,
    color: colors.onPrimary,
    marginTop: 3,
  },
});
