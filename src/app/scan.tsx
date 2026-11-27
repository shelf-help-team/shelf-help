import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { Image as ImageIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button, SegmentedControl } from '../components';
import { colors, pressOpacity, radius, spacing, typography } from '../theme';

type ScanMode = 'pantry' | 'dish';

const MODES = [
  { value: 'pantry', label: 'Pantry' },
  { value: 'dish', label: 'Dish' },
] as const;

const HINTS: Record<ScanMode, string> = {
  pantry: 'Fit your shelf inside the frame',
  dish: 'Fit your dish inside the frame',
};

const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const;

export default function Scan() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<ScanMode>('pantry');
  const [permission, requestPermission] = useCameraPermissions();

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 53 }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <BackButton color={colors.primary} />
        <View style={styles.modes}>
          <SegmentedControl options={MODES} value={mode} onChange={setMode} />
        </View>
      </View>

      <View style={styles.viewfinder}>
        {permission?.granted ? (
          <>
            <CameraView style={StyleSheet.absoluteFill} facing="back" />
            <View style={styles.hintRow}>
              <Text style={styles.hint}>{HINTS[mode]}</Text>
            </View>
          </>
        ) : (
          permission && (
            <View style={styles.permission}>
              <Text style={styles.permissionText}>
                {permission.canAskAgain
                  ? 'Shelf Help needs your camera to scan.'
                  : 'Camera access is off. Turn it on in Settings to scan.'}
              </Text>
              <Button
                variant="accent"
                label={permission.canAskAgain ? 'Allow camera' : 'Open Settings'}
                onPress={permission.canAskAgain ? requestPermission : Linking.openSettings}
              />
            </View>
          )
        )}
        {CORNERS.map((corner) => (
          <View key={corner} style={[styles.corner, styles[corner]]} />
        ))}
      </View>

      {/* TODO: capture and gallery upload wait on the scan AI and confirm screen. */}
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose from gallery"
          style={({ pressed }) => [styles.gallery, { opacity: pressOpacity(pressed) }]}
        >
          <ImageIcon size={26} color={colors.primary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          style={({ pressed }) => [styles.shutter, { opacity: pressOpacity(pressed) }]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
      </View>
    </View>
  );
}

const CORNER_SIZE = 42;
const CORNER_INSET = 19;
const CORNER_STROKE = 6;
const CORNER_RADIUS = 14;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.xl,
    paddingRight: spacing.lg,
  },
  modes: {
    width: 174,
  },
  viewfinder: {
    flex: 1,
    marginTop: spacing.xs,
    marginHorizontal: spacing.gutter,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: colors.viewfinder,
  },
  corner: {
    position: 'absolute',
    pointerEvents: 'none',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: colors.secondary,
  },
  topLeft: {
    top: CORNER_INSET,
    left: CORNER_INSET,
    borderTopWidth: CORNER_STROKE,
    borderLeftWidth: CORNER_STROKE,
    borderTopLeftRadius: CORNER_RADIUS,
  },
  topRight: {
    top: CORNER_INSET,
    right: CORNER_INSET,
    borderTopWidth: CORNER_STROKE,
    borderRightWidth: CORNER_STROKE,
    borderTopRightRadius: CORNER_RADIUS,
  },
  bottomLeft: {
    bottom: CORNER_INSET,
    left: CORNER_INSET,
    borderBottomWidth: CORNER_STROKE,
    borderLeftWidth: CORNER_STROKE,
    borderBottomLeftRadius: CORNER_RADIUS,
  },
  bottomRight: {
    bottom: CORNER_INSET,
    right: CORNER_INSET,
    borderBottomWidth: CORNER_STROKE,
    borderRightWidth: CORNER_STROKE,
    borderBottomRightRadius: CORNER_RADIUS,
  },
  hintRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 27,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  hint: {
    ...typography.chip,
    fontFamily: typography.navLabel.fontFamily,
    color: colors.onPrimary,
    height: 36,
    lineHeight: 36,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.viewfinderOverlay,
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    padding: spacing.gutter,
  },
  permissionText: {
    ...typography.body,
    color: colors.onPrimary,
    textAlign: 'center',
  },
  controls: {
    height: 84,
    marginTop: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Centered at 1/5 of the screen width, as in the design
  gallery: {
    position: 'absolute',
    left: '20%',
    marginLeft: -26,
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    width: 84,
    height: 84,
    padding: 5,
    borderRadius: radius.pill,
    borderWidth: 5,
    borderColor: colors.secondary,
  },
  shutterInner: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
  },
});
