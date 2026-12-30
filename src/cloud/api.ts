import { getFunctions, httpsCallable } from 'firebase/functions';
import { requireFirebaseApp } from './firebase';

const functions = () => getFunctions(requireFirebaseApp(), 'asia-south1');

export async function createWalletTopUpIntent() {
  const createIntent = httpsCallable<
    void,
    {
      paymentIntentClientSecret: string;
      amountPaise: number;
      currency: string;
    }
  >(functions(), 'createWalletTopUpIntent');
  const result = await createIntent();
  return result.data;
}

export async function createRideRequest(
  destination: string,
  rideType: string,
) {
  const createRide = httpsCallable<
    { destination: string; rideType: string },
    { rideId: string; status: string }
  >(functions(), 'createRideRequest');
  const result = await createRide({ destination, rideType });
  return result.data;
}

export async function registerPushToken(
  token: string,
  platform: 'ios' | 'android',
) {
  const register = httpsCallable<
    { token: string; platform: 'ios' | 'android' },
    { registered: boolean }
  >(functions(), 'registerPushToken');
  await register({ token, platform });
}

export async function removePushToken(token: string) {
  const unregister = httpsCallable<
    { token: string },
    { removed: boolean }
  >(functions(), 'removePushToken');
  await unregister({ token });
}
