import { Alert, Platform } from 'react-native';
import { CHEERS } from '../lib/friends';

/** Ask which cheer to send (web just sends the first one). */
export function confirmCheer(name: string, send: (text: string) => void) {
  if (Platform.OS === 'web') {
    send(CHEERS[0]);
    return;
  }
  Alert.alert(`Cheer on ${name.split(' ')[0]}`, 'Pick a message', [
    ...CHEERS.slice(0, 4).map((t) => ({ text: t, onPress: () => send(t) })),
    { text: 'Cancel', style: 'cancel' as const },
  ]);
}
