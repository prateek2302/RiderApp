import { serverTimestamp } from 'firebase/firestore';
import {
  acceptRide,
  advanceAssignedRide,
} from '../src/cloud/rideDispatch';

let mockCurrentUser: { uid: string } | null = { uid: 'driver-1' };
let mockRideData: Record<string, unknown>;
let mockDriverData: Record<string, unknown>;
const mockTransaction = {
  get: jest.fn(),
  update: jest.fn(),
};

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_database: unknown, collectionName: string, id: string) => ({
    collectionName,
    id,
  })),
  runTransaction: jest.fn(
    (_database: unknown, callback: (transaction: unknown) => unknown) =>
      callback(mockTransaction),
  ),
  serverTimestamp: jest.fn(() => 'server-time'),
}));

jest.mock('../src/cloud/firebase', () => ({
  requireFirebaseAuth: jest.fn(() => ({ currentUser: mockCurrentUser })),
  requireFirestore: jest.fn(() => 'firestore'),
}));

beforeEach(() => {
  mockCurrentUser = { uid: 'driver-1' };
  mockRideData = {
    customerId: 'customer-1',
    destination: 'MG Road',
    rideType: 'comfort',
    farePaise: 25000,
    status: 'requested',
  };
  mockDriverData = {
    active: true,
    displayName: 'Sam Driver',
    currentRideId: null,
  };
  mockTransaction.get.mockImplementation(
    async (reference: { collectionName: string }) => ({
      exists: () => true,
      data: () =>
        reference.collectionName === 'drivers'
          ? mockDriverData
          : mockRideData,
    }),
  );
  mockTransaction.update.mockReset();
  jest.clearAllMocks();
});

test('accepts a pending request and locks the driver to that ride', async () => {
  await acceptRide('ride-1', {
    userId: 'driver-1',
    displayName: 'Sam Driver',
    currentRideId: null,
  });

  expect(mockTransaction.update).toHaveBeenNthCalledWith(
    1,
    { collectionName: 'drivers', id: 'driver-1' },
    { currentRideId: 'ride-1', updatedAt: 'server-time' },
  );
  expect(mockTransaction.update).toHaveBeenNthCalledWith(
    2,
    { collectionName: 'rides', id: 'ride-1' },
    {
      status: 'accepted',
      driverId: 'driver-1',
      driverName: 'Sam Driver',
      acceptedAt: 'server-time',
      updatedAt: 'server-time',
    },
  );
  expect(serverTimestamp).toHaveBeenCalledTimes(3);
});

test('rejects a ride another driver has already accepted', async () => {
  mockRideData.status = 'accepted';

  await expect(
    acceptRide('ride-1', {
      userId: 'driver-1',
      displayName: 'Sam Driver',
      currentRideId: null,
    }),
  ).rejects.toThrow('Another driver has already accepted this ride.');
  expect(mockTransaction.update).not.toHaveBeenCalled();
});

test('releases the driver lock when completing the assigned ride', async () => {
  mockRideData = {
    ...mockRideData,
    status: 'in_progress',
    driverId: 'driver-1',
  };
  mockDriverData.currentRideId = 'ride-1';

  await advanceAssignedRide('ride-1');

  expect(mockTransaction.update).toHaveBeenNthCalledWith(
    1,
    { collectionName: 'rides', id: 'ride-1' },
    { status: 'completed', updatedAt: 'server-time' },
  );
  expect(mockTransaction.update).toHaveBeenNthCalledWith(
    2,
    { collectionName: 'drivers', id: 'driver-1' },
    { currentRideId: null, updatedAt: 'server-time' },
  );
});
