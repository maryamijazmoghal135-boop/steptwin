import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

/** Full-length photos are cropped to a 3:5 portrait frame. */
export const PHOTO_ASPECT: [number, number] = [3, 5];

export async function pickPhoto(source: 'camera' | 'library'): Promise<string | null> {
  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: PHOTO_ASPECT,
    quality: 0.8,
  };
  try {
    if (source === 'camera' && Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in Settings to take your full-length photo, or choose one from your library.');
        return null;
      }
      const res = await ImagePicker.launchCameraAsync({ ...opts, cameraType: ImagePicker.CameraType.back });
      return res.canceled ? null : res.assets[0].uri;
    }
    const res = await ImagePicker.launchImageLibraryAsync(opts);
    return res.canceled ? null : res.assets[0].uri;
  } catch (e) {
    console.warn('pickPhoto failed', e);
    return null;
  }
}
