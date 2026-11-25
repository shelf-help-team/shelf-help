/**
 * TEMPORARY stand-in for screens that aren't built yet, so navigation
 * from Main can be tested. Shows only the design's green Header.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';
import { Header } from './Header';

export function PlaceholderScreen({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.screen}>
      <Header title={title} right={right} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
