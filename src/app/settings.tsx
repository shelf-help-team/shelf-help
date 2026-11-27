import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import {
  Bell,
  CircleQuestionMark,
  CreditCard,
  Lock,
  LogOut,
  Mail,
  Shield,
  Trash,
} from 'lucide-react-native';

import { Button, Header, ListGroup, ListRow } from '../components';
import { colors, spacing, typography } from '../theme';

// "1.0.0" -> "1.0", as in the design's "ShelfHelp v1.0"
const VERSION = (Constants.expoConfig?.version ?? '1.0').split('.').slice(0, 2).join('.');

// TODO: Delete must remove all of the user's data once accounts exist.
function confirmDeleteAccount() {
  Alert.alert(
    'Delete account?',
    'This permanently deletes your account and all of your data. This can’t be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive' },
    ],
  );
}

// TODO: these rows open screens and flows that aren't designed yet, so
// they have no onPress for now.
export default function Settings() {
  return (
    <View style={styles.screen}>
      <Header title="Settings" />

      <ScrollView contentContainerStyle={styles.content}>
        <ListGroup>
          <ListRow title="Change Email" leading={{ icon: Mail }} chevron />
          <ListRow title="Reset Password" leading={{ icon: Lock }} chevron />
          <ListRow title="Notifications" leading={{ icon: Bell }} chevron />
          <ListRow
            title="Manage Subscription"
            leading={{ icon: CreditCard }}
            value="Free"
            chevron
          />
        </ListGroup>

        <ListGroup>
          <ListRow title="Help / Contact" leading={{ icon: CircleQuestionMark }} chevron />
          <ListRow title="Privacy & Terms" leading={{ icon: Shield }} chevron />
          <ListRow title="Sign Out" leading={{ icon: LogOut }} chevron />
        </ListGroup>

        <Button
          label="Delete Account"
          variant="danger"
          icon={Trash}
          onPress={confirmDeleteAccount}
        />

        <Text style={styles.version}>ShelfHelp v{VERSION}</Text>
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
    padding: spacing.gutter,
    paddingTop: spacing.xxl,
    gap: spacing.xxl,
  },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: -4,
  },
});
