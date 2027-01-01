import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

const testEnvironment = await initializeTestEnvironment({
  projectId: 'demo-riderapp-rules',
  firestore: {
    rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8'),
  },
});

const seedDriver = async (userId, displayName) => {
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'drivers', userId), {
      active: true,
      displayName,
      currentRideId: null,
    });
  });
};

const acceptRideAsDriver = async (driverId, driverName) => {
  const driverDb = testEnvironment.authenticatedContext(driverId).firestore();
  const rideRef = doc(driverDb, 'rides', 'ride-1');
  const driverRef = doc(driverDb, 'drivers', driverId);

  await runTransaction(driverDb, async transaction => {
    const [ride, driver] = await Promise.all([
      transaction.get(rideRef),
      transaction.get(driverRef),
    ]);
    assert.equal(ride.exists(), true);
    assert.equal(driver.exists(), true);
    transaction.update(driverRef, {
      currentRideId: 'ride-1',
      updatedAt: serverTimestamp(),
    });
    transaction.update(rideRef, {
      status: 'accepted',
      driverId,
      driverName,
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
};

const progressRideAsDriver = async (driverId, status) => {
  const driverDb = testEnvironment.authenticatedContext(driverId).firestore();
  const rideRef = doc(driverDb, 'rides', 'ride-1');
  const driverRef = doc(driverDb, 'drivers', driverId);

  await runTransaction(driverDb, async transaction => {
    const [ride, driver] = await Promise.all([
      transaction.get(rideRef),
      transaction.get(driverRef),
    ]);
    assert.equal(ride.exists(), true);
    assert.equal(driver.exists(), true);
    transaction.update(rideRef, {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'completed') {
      transaction.update(driverRef, {
        currentRideId: null,
        updatedAt: serverTimestamp(),
      });
    }
  });
};

try {
  await testEnvironment.clearFirestore();
  await seedDriver('driver-1', 'Sam Driver');
  await seedDriver('driver-2', 'Taylor Driver');

  const customerDb = testEnvironment
    .authenticatedContext('customer-1')
    .firestore();
  const rideRef = doc(customerDb, 'rides', 'ride-1');
  await assertSucceeds(
    setDoc(rideRef, {
      customerId: 'customer-1',
      pickup: 'Koramangala, Bangalore',
      destination: 'MG Road',
      rideType: 'comfort',
      farePaise: 25000,
      currency: 'inr',
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(customerDb, 'rides', 'ride-2'), {
      customerId: 'customer-1',
      pickup: '',
      destination: 'MG Road',
      rideType: 'comfort',
      farePaise: 25000,
      currency: 'inr',
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );

  const activeCustomerRides = await assertSucceeds(
    getDocs(
      query(
        collection(customerDb, 'rides'),
        where('customerId', '==', 'customer-1'),
        where('status', 'in', [
          'requested',
          'accepted',
          'driver_arriving',
          'in_progress',
        ]),
        orderBy('createdAt', 'desc'),
        limit(1),
      ),
    ),
  );
  assert.equal(activeCustomerRides.size, 1);

  await assertFails(
    getDocs(
      query(
        collection(customerDb, 'rides'),
        where('customerId', '==', 'another-customer'),
      ),
    ),
  );

  const driverDb = testEnvironment.authenticatedContext('driver-1').firestore();
  await assertSucceeds(
    getDocs(
      query(
        collection(driverDb, 'rides'),
        where('status', '==', 'requested'),
      ),
    ),
  );
  const unregisteredDriverDb = testEnvironment
    .authenticatedContext('unregistered-driver')
    .firestore();
  await assertFails(
    getDocs(
      query(
        collection(unregisteredDriverDb, 'rides'),
        where('status', '==', 'requested'),
      ),
    ),
  );

  await assertSucceeds(acceptRideAsDriver('driver-1', 'Sam Driver'));
  await assertFails(acceptRideAsDriver('driver-2', 'Taylor Driver'));
  await assertFails(
    updateDoc(rideRef, {
      status: 'completed',
      updatedAt: serverTimestamp(),
    }),
  );

  await assertSucceeds(progressRideAsDriver('driver-1', 'driver_arriving'));
  await assertSucceeds(progressRideAsDriver('driver-1', 'in_progress'));
  await assertSucceeds(progressRideAsDriver('driver-1', 'completed'));

  const driverProfile = await getDoc(doc(driverDb, 'drivers', 'driver-1'));
  assert.equal(driverProfile.data()?.currentRideId, null);
  console.log('Firestore driver dispatch rules passed.');
} finally {
  await testEnvironment.cleanup();
}
