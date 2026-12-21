import { Linking, Platform } from 'react-native';
import * as MailComposer from 'expo-mail-composer';
import Constants from 'expo-constants';
import { SUPPORT_EMAIL } from '../config/links';

export async function emailUs(subject: string, body: string) {
  const version = Constants.expoConfig?.version ?? '';
  const full = `${body}\n\n—\nSaywell ${version} on ${Platform.OS} ${Platform.Version}`;
  try {
    if (Platform.OS !== 'web' && (await MailComposer.isAvailableAsync())) {
      await MailComposer.composeAsync({ recipients: [SUPPORT_EMAIL], subject, body: full });
      return;
    }
  } catch { /* fall back to mailto */ }
  await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(full)}`);
}

export const DISCOUNT_SUBJECT = 'Accessibility discount for Saywell';
export const DISCOUNT_BODY =
  "Hello, I'd like the 20% accessibility discount for Saywell Pro.\n\n(You don't need to share anything personal. A line about how Saywell helps you is plenty.)\n\n";
