/**
 * @format
 */

jest.mock('react-native/Libraries/TurboModule/TurboModuleRegistry', () => ({
  get: jest.fn(() => null),
  getEnforcing: jest.fn(name => {
    throw new Error(`Native module ${name} is not registered`);
  }),
}));

jest.mock('@react-native-firebase/app', () => {
  throw new Error('Firebase app package loaded without its native module');
});

jest.mock('@react-native-firebase/messaging', () => {
  throw new Error('Firebase messaging package loaded without its native module');
});

jest.mock('../src/cloud/api', () => ({
  registerPushToken: jest.fn(),
  removePushToken: jest.fn(),
}));

import {
  startPushRegistration,
  subscribeToForegroundNotifications,
} from '../src/cloud/notifications';

test('reports missing native Firebase modules without crashing app startup', async () => {
  const onError = jest.fn();
  const registration = startPushRegistration(onError);

  await expect(registration.unregister()).resolves.toBeUndefined();

  expect(onError).toHaveBeenCalledWith(
    expect.objectContaining({
      message: expect.stringContaining(
        'Rebuild and reinstall the app to enable them.',
      ),
    }),
  );
  expect(subscribeToForegroundNotifications()).toEqual(expect.any(Function));
});
