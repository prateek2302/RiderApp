import {
  addDoc,
  collection,
  serverTimestamp,
  type DocumentReference,
} from 'firebase/firestore';
import { createRideRequest } from '../src/cloud/api';

let mockCurrentUser: { uid: string } | null = { uid: 'customer-1' };

jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn(),
  collection: jest.fn(() => 'rides-collection'),
  serverTimestamp: jest.fn(() => 'server-time'),
}));

jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(),
  httpsCallable: jest.fn(),
}));

jest.mock('../src/cloud/firebase', () => ({
  requireFirebaseApp: jest.fn(),
  requireFirebaseAuth: jest.fn(() => ({ currentUser: mockCurrentUser })),
  requireFirestore: jest.fn(() => 'firestore'),
}));

beforeEach(() => {
  mockCurrentUser = { uid: 'customer-1' };
  jest.clearAllMocks();
  jest.mocked(addDoc).mockResolvedValue({ id: 'ride-123' } as DocumentReference);
});

test('creates an authenticated Firestore ride request with server timestamps', async () => {
  await expect(createRideRequest('  MG Road  ', 'comfort')).resolves.toEqual({
    rideId: 'ride-123',
    status: 'requested',
  });

  expect(collection).toHaveBeenCalledWith('firestore', 'rides');
  expect(addDoc).toHaveBeenCalledWith('rides-collection', {
    customerId: 'customer-1',
    destination: 'MG Road',
    rideType: 'comfort',
    farePaise: 25000,
    currency: 'inr',
    status: 'requested',
    createdAt: 'server-time',
    updatedAt: 'server-time',
  });
  expect(serverTimestamp).toHaveBeenCalledTimes(2);
});

test('does not create a ride request for a signed-out customer', async () => {
  mockCurrentUser = null;

  await expect(createRideRequest('MG Road', 'comfort')).rejects.toThrow(
    'Sign in to request a ride.',
  );
  expect(addDoc).not.toHaveBeenCalled();
});

test('rejects invalid ride types before writing to Firestore', async () => {
  await expect(createRideRequest('MG Road', 'toString')).rejects.toThrow(
    'Invalid ride request.',
  );
  expect(addDoc).not.toHaveBeenCalled();
});
