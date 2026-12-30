import {
  Alert,
  PermissionsAndroid,
  Platform,
  TurboModuleRegistry,
} from 'react-native';
import { registerPushToken, removePushToken } from './api';

type FirebaseAppSdk = typeof import('@react-native-firebase/app');
type FirebaseMessagingSdk = typeof import('@react-native-firebase/messaging');

function getNativeFirebaseModules(): {
  app: FirebaseAppSdk;
  messaging: FirebaseMessagingSdk;
} | null {
  if (
    !TurboModuleRegistry.get('NativeRNFBTurboApp') ||
    !TurboModuleRegistry.get('NativeRNFBTurboMessaging')
  ) {
    return null;
  }

  return {
    app: require('@react-native-firebase/app'),
    messaging: require('@react-native-firebase/messaging'),
  };
}

export type PushRegistration = {
  stop: () => void;
  unregister: () => Promise<void>;
};

async function requestNotificationPermission(
  appSdk: FirebaseAppSdk,
  messagingSdk: FirebaseMessagingSdk,
) {
  if (appSdk.getApps().length === 0) {
    throw new Error(
      'Register the Android and iOS Firebase apps and add their native config files to enable push notifications.',
    );
  }

  if (Platform.OS === 'ios') {
    const status = await messagingSdk.requestPermission(
      messagingSdk.getMessaging(),
    );
    return (
      status === messagingSdk.AuthorizationStatus.AUTHORIZED ||
      status === messagingSdk.AuthorizationStatus.PROVISIONAL
    );
  }

  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    const status = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return status === PermissionsAndroid.RESULTS.GRANTED;
  }

  return false;
}

export function startPushRegistration(
  onError: (error: Error) => void,
): PushRegistration {
  let active = true;
  let currentToken: string | null = null;
  let stopTokenRefresh = () => {};
  const stop = () => {
    active = false;
    stopTokenRefresh();
  };

  const saveToken = async (token: string) => {
    if (!active) {
      return;
    }

    const previousToken = currentToken;
    await registerPushToken(
      token,
      Platform.OS === 'ios' ? 'ios' : 'android',
    );
    currentToken = token;
    if (previousToken && previousToken !== token) {
      await removePushToken(previousToken);
    }
  };

  const initialize = async () => {
    const nativeModules = getNativeFirebaseModules();
    if (!nativeModules) {
      throw new Error(
        'Push notifications need a native app build with React Native Firebase App and Messaging linked. Rebuild and reinstall the app to enable them.',
      );
    }

    if (
      !(await requestNotificationPermission(
        nativeModules.app,
        nativeModules.messaging,
      ))
    ) {
      return;
    }

    const messaging = nativeModules.messaging.getMessaging();
    await saveToken(await nativeModules.messaging.getToken(messaging));
    stopTokenRefresh = nativeModules.messaging.onTokenRefresh(
      messaging,
      token => {
        saveToken(token).catch(onError);
      },
    );
  };

  const initialization = initialize().catch(onError);

  return {
    stop,
    unregister: async () => {
      stop();
      await initialization;
      if (currentToken) {
        const token = currentToken;
        currentToken = null;
        await removePushToken(token);
      }
    },
  };
}

export function subscribeToForegroundNotifications() {
  const nativeModules = getNativeFirebaseModules();
  if (!nativeModules || nativeModules.app.getApps().length === 0) {
    return () => {};
  }

  return nativeModules.messaging.onMessage(
    nativeModules.messaging.getMessaging(),
    async message => {
      const title = message.notification?.title ?? 'RiderApp';
      const body = message.notification?.body ?? 'You have a new update.';
      Alert.alert(title, body);
    },
  );
}
