import {
  Timestamp,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { requireFirebaseAuth, requireFirestore } from './firebase';

export type RideStatus =
  | 'requested'
  | 'accepted'
  | 'driver_arriving'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type RideRecord = {
  rideId: string;
  customerId: string;
  pickup?: string;
  destination: string;
  rideType: 'bike' | 'comfort' | 'xl';
  farePaise: number;
  status: RideStatus;
  createdAt: Timestamp;
  driverId?: string;
  driverName?: string;
};

export type DriverProfile = {
  userId: string;
  displayName: string;
  currentRideId: string | null;
};

const CUSTOMER_ACTIVE_STATUSES = [
  'requested',
  'accepted',
  'driver_arriving',
  'in_progress',
] as const;
const DRIVER_NEXT_STATUS: Partial<Record<RideStatus, RideStatus>> = {
  accepted: 'driver_arriving',
  driver_arriving: 'in_progress',
  in_progress: 'completed',
};

function isRideStatus(value: unknown): value is RideStatus {
  return (
    value === 'requested' ||
    value === 'accepted' ||
    value === 'driver_arriving' ||
    value === 'in_progress' ||
    value === 'completed' ||
    value === 'cancelled'
  );
}

function parseRide(
  rideId: string,
  data: Record<string, unknown>,
): RideRecord {
  if (
    typeof data.customerId !== 'string' ||
    typeof data.destination !== 'string' ||
    (data.rideType !== 'bike' &&
      data.rideType !== 'comfort' &&
      data.rideType !== 'xl') ||
    typeof data.farePaise !== 'number' ||
    !Number.isSafeInteger(data.farePaise) ||
    !isRideStatus(data.status) ||
    !(data.createdAt instanceof Timestamp)
  ) {
    throw new Error('A ride request has an invalid format.');
  }

  if (
    data.driverId !== undefined &&
    typeof data.driverId !== 'string'
  ) {
    throw new Error('A ride assignment has an invalid format.');
  }
  if (
    data.driverName !== undefined &&
    typeof data.driverName !== 'string'
  ) {
    throw new Error('A driver name has an invalid format.');
  }

  return {
    rideId,
    customerId: data.customerId,
    ...(typeof data.pickup === 'string' && { pickup: data.pickup }),
    destination: data.destination,
    rideType: data.rideType,
    farePaise: data.farePaise,
    status: data.status,
    createdAt: data.createdAt,
    ...(typeof data.driverId === 'string' && { driverId: data.driverId }),
    ...(typeof data.driverName === 'string' && {
      driverName: data.driverName,
    }),
  };
}

function toError(error: unknown) {
  return error instanceof Error
    ? error
    : new Error('Unable to load ride dispatch data.');
}

function getDriverId() {
  const user = requireFirebaseAuth().currentUser;
  if (!user) {
    throw new Error('Sign in with a driver account to continue.');
  }
  return user.uid;
}

export function subscribeToDriverProfile(
  userId: string,
  onProfile: (profile: DriverProfile | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(requireFirestore(), 'drivers', userId),
    snapshot => {
      if (!snapshot.exists()) {
        onProfile(null);
        return;
      }

      const data = snapshot.data();
      if (data.active === false) {
        onProfile(null);
        return;
      }
      if (
        data.active !== true ||
        typeof data.displayName !== 'string' ||
        !data.displayName.trim() ||
        (data.currentRideId !== null &&
          typeof data.currentRideId !== 'string')
      ) {
        onError(new Error('The saved driver profile has an invalid format.'));
        return;
      }

      onProfile({
        userId,
        displayName: data.displayName,
        currentRideId: data.currentRideId,
      });
    },
    error => onError(toError(error)),
  );
}

export function subscribeToCustomerActiveRide(
  customerId: string,
  onRide: (ride: RideRecord | null) => void,
  onError: (error: Error) => void,
) {
  const rides = query(
    collection(requireFirestore(), 'rides'),
    where('customerId', '==', customerId),
    where('status', 'in', CUSTOMER_ACTIVE_STATUSES),
    orderBy('createdAt', 'desc'),
    limit(1),
  );

  return onSnapshot(
    rides,
    snapshot => {
      try {
        const ride = snapshot.docs[0];
        onRide(ride ? parseRide(ride.id, ride.data()) : null);
      } catch (error) {
        onError(toError(error));
      }
    },
    error => onError(toError(error)),
  );
}

export function subscribeToDriverQueue(
  onRides: (rides: RideRecord[]) => void,
  onError: (error: Error) => void,
) {
  const pendingRides = query(
    collection(requireFirestore(), 'rides'),
    where('status', '==', 'requested'),
    limit(25),
  );

  return onSnapshot(
    pendingRides,
    snapshot => {
      try {
        onRides(
          snapshot.docs
            .map(ride => parseRide(ride.id, ride.data()))
            .sort(
              (first, second) =>
                first.createdAt.toMillis() - second.createdAt.toMillis(),
            ),
        );
      } catch (error) {
        onError(toError(error));
      }
    },
    error => onError(toError(error)),
  );
}

export function subscribeToRide(
  rideId: string,
  onRide: (ride: RideRecord | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(requireFirestore(), 'rides', rideId),
    snapshot => {
      if (!snapshot.exists()) {
        onRide(null);
        return;
      }
      try {
        onRide(parseRide(snapshot.id, snapshot.data()));
      } catch (error) {
        onError(toError(error));
      }
    },
    error => onError(toError(error)),
  );
}

export async function acceptRide(
  rideId: string,
  driver: DriverProfile,
) {
  const driverId = getDriverId();
  if (driver.userId !== driverId) {
    throw new Error('Sign in with this driver account to accept the ride.');
  }

  const firestore = requireFirestore();
  const rideRef = doc(firestore, 'rides', rideId);
  const driverRef = doc(firestore, 'drivers', driverId);

  await runTransaction(firestore, async transaction => {
    const [rideSnapshot, driverSnapshot] = await Promise.all([
      transaction.get(rideRef),
      transaction.get(driverRef),
    ]);
    if (!rideSnapshot.exists()) {
      throw new Error('This ride request is no longer available.');
    }
    if (!driverSnapshot.exists()) {
      throw new Error('This driver account is no longer active.');
    }

    const driverData = driverSnapshot.data();
    if (driverData.active !== true || driverData.currentRideId !== null) {
      throw new Error('Finish your current ride before accepting another.');
    }
    if (rideSnapshot.data().status !== 'requested') {
      throw new Error('Another driver has already accepted this ride.');
    }

    transaction.update(driverRef, {
      currentRideId: rideId,
      updatedAt: serverTimestamp(),
    });
    transaction.update(rideRef, {
      status: 'accepted',
      driverId,
      driverName: driver.displayName,
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function advanceAssignedRide(rideId: string) {
  const driverId = getDriverId();
  const firestore = requireFirestore();
  const rideRef = doc(firestore, 'rides', rideId);
  const driverRef = doc(firestore, 'drivers', driverId);

  await runTransaction(firestore, async transaction => {
    const [rideSnapshot, driverSnapshot] = await Promise.all([
      transaction.get(rideRef),
      transaction.get(driverRef),
    ]);
    if (!rideSnapshot.exists() || !driverSnapshot.exists()) {
      throw new Error('This ride assignment is no longer available.');
    }

    const rideData = rideSnapshot.data();
    if (!isRideStatus(rideData.status)) {
      throw new Error('This ride has an invalid status.');
    }

    const nextStatus = DRIVER_NEXT_STATUS[rideData.status];
    if (
      rideData.driverId !== driverId ||
      driverSnapshot.data().active !== true ||
      driverSnapshot.data().currentRideId !== rideId ||
      !nextStatus
    ) {
      throw new Error('This ride cannot be advanced by this driver.');
    }

    transaction.update(rideRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (nextStatus === 'completed') {
      transaction.update(driverRef, {
        currentRideId: null,
        updatedAt: serverTimestamp(),
      });
    }
  });
}
