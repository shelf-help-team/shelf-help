import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import {
  BookOpen,
  ChartColumn,
  Crown,
  Microwave,
  Smile,
  Trophy,
  User,
  UtensilsCrossed,
} from 'lucide-react-native';

import { Header, StatusChip, Tile } from '../../components';
import { getSkillLabel } from '../../services/skills';
import { useSkillProgress } from '../../state/gamification';
import { colors, fonts, radius, spacing } from '../../theme';

export default function Profile() {
  const { currentLevel } = useSkillProgress();

  const open = (href: Href) => () => router.push(href);

  return (
    <View style={styles.screen}>
      <Header title="Profile" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatar}>
          <User size={68} color={colors.primary} strokeWidth={1.5} />
        </View>
        {/* No user profile is stored yet, so everyone is "Guest" for now. */}
        <Text style={styles.name}>Guest</Text>
        <View style={styles.badge}>
          <StatusChip label={currentLevel.title} tone="warning" icon={Crown} />
        </View>

        <View style={styles.grid}>
          <View style={styles.row}>
            <Tile
              label="Cooking Stats"
              icon={ChartColumn}
              onPress={open('/profile/cooking-stats')}
            />
            <Tile label="Milestones" icon={Trophy} onPress={open('/profile/milestones')} />
          </View>
          <View style={styles.row}>
            <Tile
              label="Skill Level"
              subtitle={getSkillLabel(currentLevel.level)}
              icon={UtensilsCrossed}
              onPress={open('/profile/cooking-skills')}
            />
            <Tile label="Equipment" icon={Microwave} onPress={open('/profile/equipment')} />
          </View>
          <View style={styles.row}>
            <Tile label="Saved Recipes" icon={BookOpen} onPress={open('/profile/saved-recipes')} />
            <Tile
              label={'Preferences /\nAllergies'}
              icon={Smile}
              onPress={open({ pathname: '/dietary-preferences', params: { mode: 'edit' } })}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    alignItems: 'center',
    padding: spacing.gutter,
    paddingTop: 22,
  },
  avatar: {
    width: 128,
    height: 128,
    borderRadius: radius.pill,
    borderWidth: 4,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: fonts.extraBold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.text,
    marginTop: spacing.lg,
  },
  badge: {
    marginTop: spacing.sm,
  },
  grid: {
    alignSelf: 'stretch',
    gap: spacing.lg,
    marginTop: 24,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
});
