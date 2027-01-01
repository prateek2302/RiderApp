import {
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  requireFirebaseApp,
  requireFirebaseAuth,
  requireFirestore,
} from './firebase';

const functions = () => getFunctions(requireFirebaseApp(), 'asia-south1');
const rideFaresPaise = {
  bike: 12000,
  comfort: 25000,
  xl: 40000,
} as const;
type RideType = keyof typeof rideFaresPaise;

function isRideType(value: string): value is RideType {
  return Object.prototype.hasOwnProperty.call(rideFaresPaise, value);
}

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
  pickup?: string,
) {
  const customer = requireFirebaseAuth().currentUser;
  if (!customer) {
    throw new Error('Sign in to request a ride.');
  }
  if (
    typeof destination !== 'string' ||
    destination.trim().length === 0 ||
    destination.trim().length > 200 ||
    (pickup !== undefined &&
      (typeof pickup !== 'string' ||
        pickup.trim().length === 0 ||
        pickup.trim().length > 200)) ||
    !isRideType(rideType)
  ) {
    throw new Error('Invalid ride request.');
  }

  const ride = await addDoc(collection(requireFirestore(), 'rides'), {
    customerId: customer.uid,
    ...(typeof pickup === 'string' &&
      pickup.trim() && { pickup: pickup.trim() }),
    destination: destination.trim(),
    rideType,
    farePaise: rideFaresPaise[rideType],
    currency: 'inr',
    status: 'requested',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { rideId: ride.id, status: 'requested' };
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
