import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image as ImageIcon, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Button, SegmentedControl } from '../components';
import { errorMessage, scanDish, scanIngredients } from '../services/api';
import { scanSession } from '../state/scanSession';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';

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

// Most photos one pantry scan can send at once.
const MAX_PHOTOS = 4;

// Photos are compressed so uploads stay fast.
const PHOTO_QUALITY = 0.5;

export default function Scan() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<ScanMode>('pantry');
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function changeMode(next: ScanMode) {
    if (busy) return;

    setPhotos([]);
    setError(null);
    setMode(next);
  }

  async function scanDishPhoto(uri: string) {
    setBusy('Working out the recipe...');

    try {
      const dish = await scanDish(uri);

      scanSession.setDish(dish, uri);
      router.push('/dish');
    } catch (scanError) {
      setError(errorMessage(scanError));
    } finally {
      setBusy(null);
    }
  }

  async function handlePicked(uris: string[]) {
    if (uris.length === 0) return;

    if (mode === 'dish') {
      await scanDishPhoto(uris[0]);
      return;
    }

    const room = MAX_PHOTOS - photos.length;

    if (room <= 0) {
      setError(`That's the most photos at once (${MAX_PHOTOS}). Tap Scan to continue.`);
      return;
    }

    setPhotos((current) => [...current, ...uris.slice(0, room)]);
  }

  async function takePhoto() {
    if (busy || !permission?.granted) return;

    setError(null);

    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: PHOTO_QUALITY });

      if (photo) await handlePicked([photo.uri]);
    } catch {
      setError("Couldn't take that photo. Try again.");
    }
  }

  async function pickFromGallery() {
    if (busy) return;

    setError(null);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: PHOTO_QUALITY,
        allowsMultipleSelection: mode === 'pantry',
        selectionLimit: mode === 'pantry' ? Math.max(1, MAX_PHOTOS - photos.length) : 1,
      });

      if (!result.canceled) await handlePicked(result.assets.map((asset) => asset.uri));
    } catch {
      setError("Couldn't open your photos. Check photo access in Settings.");
    }
  }

  async function scanPantry() {
    if (busy || photos.length === 0) return;

    setError(null);
    setBusy('Reading your shelf...');

    try {
      const result = await scanIngredients(photos);

      scanSession.setDetected(result.items);
      setPhotos([]);
      router.push('/scan-confirm');
    } catch (scanError) {
      // Photos stay so the user can tap Scan again.
      setError(errorMessage(scanError));
    } finally {
      setBusy(null);
    }
  }

  function addByHand() {
    scanSession.setDetected([]);
    router.push('/scan-confirm');
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 53 }]}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <BackButton color={colors.primary} />
        <View style={styles.modes}>
          <SegmentedControl options={MODES} value={mode} onChange={changeMode} />
        </View>
      </View>

      <View style={styles.viewfinder}>
        {permission?.granted ? (
          <>
            <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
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

      {(photos.length > 0 || error !== null) && (
        <View style={styles.extras}>
          {photos.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbs}
            >
              {photos.map((uri) => (
                <Pressable
                  key={uri}
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  onPress={() => setPhotos((current) => current.filter((item) => item !== uri))}
                >
                  <Image source={{ uri }} style={styles.thumb} />
                  <View style={styles.thumbRemove}>
                    <X size={14} color={colors.onPrimary} />
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {error !== null && <Text style={styles.error}>{error}</Text>}
          {mode === 'pantry' && photos.length > 0 && (
            <Button
              variant="accent"
              label={photos.length === 1 ? 'Scan 1 photo' : `Scan ${photos.length} photos`}
              onPress={scanPantry}
            />
          )}
        </View>
      )}

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose from gallery"
          onPress={pickFromGallery}
          style={({ pressed }) => [styles.gallery, { opacity: pressOpacity(pressed) }]}
        >
          <ImageIcon size={26} color={colors.primary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          onPress={takePhoto}
          style={({ pressed }) => [styles.shutter, { opacity: pressOpacity(pressed) }]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        {mode === 'pantry' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add ingredients by hand"
            onPress={addByHand}
            style={({ pressed }) => [styles.manual, { opacity: pressOpacity(pressed) }]}
          >
            <Text style={styles.manualText}>Add by hand</Text>
          </Pressable>
        )}
      </View>

      {busy !== null && (
        <View style={styles.busy}>
          <ActivityIndicator size="large" color={colors.onPrimary} />
          <Text style={styles.busyText}>{busy}</Text>
        </View>
      )}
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
  extras: {
    gap: spacing.md,
    marginTop: spacing.md,
    marginHorizontal: spacing.gutter,
  },
  thumbs: {
    gap: spacing.md,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
  },
  thumbRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.viewfinderOverlay,
  },
  error: {
    ...typography.body,
    color: colors.secondary,
    textAlign: 'center',
  },
  manual: {
    position: 'absolute',
    right: '20%',
    marginRight: -40,
    width: 80,
    alignItems: 'center',
  },
  manualText: {
    ...typography.chip,
    fontFamily: fonts.bold,
    color: colors.primary,
    textAlign: 'center',
  },
  busy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    backgroundColor: colors.viewfinderOverlay,
  },
  busyText: {
    ...typography.body,
    fontFamily: fonts.bold,
    color: colors.onPrimary,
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
