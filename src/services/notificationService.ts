import Constants, { AppOwnership } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getSupabaseClient } from '@/services/supabaseClient';

export interface PushSupportResult {
  supported: boolean;
  reason?: string;
}

export type RegisterPushStatus =
  | 'granted'
  | 'denied'
  | 'blocked'
  | 'unsupported';

export interface RegisterPushResult {
  status: RegisterPushStatus;
  token?: string;
  reason?: string;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function getProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId;
}

export function isPushSupported(): PushSupportResult {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      reason: 'Push notification memerlukan aplikasi Android atau iOS.',
    };
  }
  if (!Device.isDevice) {
    return {
      supported: false,
      reason: 'Push notification harus diuji di perangkat fisik.',
    };
  }
  if (Constants.appOwnership === AppOwnership.Expo) {
    return {
      supported: false,
      reason:
        'Expo Go tidak mendukung push remote. Jalankan development build atau APK KampusMarket.',
    };
  }
  if (!getProjectId()) {
    return {
      supported: false,
      reason: 'EAS project ID belum dikonfigurasi untuk push notification.',
    };
  }
  return { supported: true };
}

export async function registerForPush(): Promise<RegisterPushResult> {
  const support = isPushSupported();
  if (!support.supported) {
    return { status: 'unsupported', reason: support.reason };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Pesan KampusMarket',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) {
    return {
      status: permission.canAskAgain ? 'denied' : 'blocked',
      reason: permission.canAskAgain
        ? 'Izin notifikasi belum diberikan.'
        : 'Izin notifikasi diblokir. Aktifkan melalui Pengaturan perangkat.',
    };
  }

  const pushToken = await Notifications.getExpoPushTokenAsync({
    projectId: getProjectId(),
  });
  return { status: 'granted', token: pushToken.data };
}

export async function saveTokenToServer(
  userId: string,
  token: string,
): Promise<void> {
  if (!userId || !token) {
    throw new Error('Akun dan token perangkat dibutuhkan untuk pendaftaran push.');
  }
  const { error } = await getSupabaseClient()
    .from('push_tokens')
    .upsert(
      {
        user_id: userId,
        token,
        platform: Platform.OS,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,token' },
    );
  if (error) throw new Error(error.message);
}
