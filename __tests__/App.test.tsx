/**
 * @format
 */

import React from 'react';
import { Animated, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { createWalletTopUpIntent } from '../src/cloud/api';
import { registerCustomer } from '../src/cloud/auth';
import { saveCustomerAppData } from '../src/cloud/customerData';
import { parseCustomerAppData } from '../src/customerData';

let mockAuthUser: { uid: string; email: string } | null = {
  uid: 'test-customer',
  email: 'alex@example.com',
};
let mockWalletBalanceCallback: ((balance: number) => void) | null = null;
let mockIsStripeConfigured = false;
let mockAnimateMapCamera: jest.Mock;
let mockDriverProfile: {
  userId: string;
  displayName: string;
  currentRideId: string | null;
} | null = null;

jest.mock('../src/cloud/firebase', () => ({
  isFirebaseConfigured: true,
}));

jest.mock('../src/cloud/auth', () => ({
  subscribeToAuthChanges: (onUser: (user: unknown) => void) => {
    onUser(mockAuthUser);
    return jest.fn();
  },
  registerCustomer: jest.fn().mockResolvedValue(undefined),
  signInCustomer: jest.fn().mockResolvedValue(undefined),
  signOutCustomer: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/cloud/customerData', () => ({
  loadCurrentCustomerAppData: jest.fn().mockResolvedValue({
    userId: 'test-customer',
    username: 'alex@example.com',
    appData: null,
  }),
  saveCustomerAppData: jest.fn().mockResolvedValue(undefined),
  subscribeToWalletBalance: (
    _userId: string,
    onBalance: (balance: number) => void,
  ) => {
    mockWalletBalanceCallback = onBalance;
    onBalance(0);
    return jest.fn();
  },
}));

jest.mock('../src/cloud/rideDispatch', () => ({
  subscribeToDriverProfile: (
    _userId: string,
    onProfile: (profile: unknown) => void,
  ) => {
    onProfile(mockDriverProfile);
    return jest.fn();
  },
  subscribeToCustomerActiveRide: (
    _userId: string,
    onRide: (ride: unknown) => void,
  ) => {
    onRide(null);
    return jest.fn();
  },
  subscribeToDriverQueue: (onRides: (rides: unknown[]) => void) => {
    onRides([]);
    return jest.fn();
  },
  subscribeToRide: jest.fn(() => jest.fn()),
  acceptRide: jest.fn().mockResolvedValue(undefined),
  advanceAssignedRide: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/cloud/api', () => ({
  createWalletTopUpIntent: jest.fn().mockResolvedValue({
    paymentIntentClientSecret: 'pi_test_secret',
    amountPaise: 184900,
    currency: 'inr',
  }),
  createRideRequest: jest.fn().mockResolvedValue({
    rideId: 'test-ride',
    status: 'requested',
  }),
}));

jest.mock('../src/cloud/paymentConfig', () => ({
  stripePublishableKey: 'pk_test_example',
  get isStripeConfigured() {
    return mockIsStripeConfigured;
  },
  walletTopUpAmountRupees: 1849,
}));

jest.mock('../src/cloud/notifications', () => ({
  startPushRegistration: jest.fn(() => ({
    stop: jest.fn(),
    unregister: jest.fn().mockResolvedValue(undefined),
  })),
  subscribeToForegroundNotifications: jest.fn(() => jest.fn()),
}));

jest.mock('@react-native-community/geolocation', () => ({
  requestAuthorization: (onSuccess: () => void) => onSuccess(),
  getCurrentPosition: (
    onSuccess: (position: {
      coords: { latitude: number; longitude: number };
    }) => void,
  ) =>
    onSuccess({
      coords: { latitude: 12.9716, longitude: 77.5946 },
    }),
}));

jest.mock('react-native-maps', () => {
  const MockReact = jest.requireActual<typeof import('react')>('react');
  const MockReactNative =
    jest.requireActual<typeof import('react-native')>('react-native');
  const MockMapView = MockReact.forwardRef(
    (
      {
        children,
        onMapReady,
      }: { children?: React.ReactNode; onMapReady?: () => void },
      ref: React.Ref<unknown>,
    ) => {
      MockReact.useImperativeHandle(ref, () => ({
        animateCamera: mockAnimateMapCamera,
      }));
      MockReact.useEffect(() => {
        onMapReady?.();
      }, []);
      return MockReact.createElement(
        MockReactNative.View,
        { accessibilityLabel: 'Live Google map' },
        children,
      );
    },
  );
  return {
    __esModule: true,
    default: MockMapView,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('@stripe/stripe-react-native', () => {
  if (!mockIsStripeConfigured) {
    throw new Error('Stripe native module loaded while payments are disabled');
  }

  const MockReact = jest.requireActual<typeof import('react')>('react');

  return {
    StripeProvider: ({ children }: { children: React.ReactNode }) =>
      MockReact.createElement(MockReact.Fragment, null, children),
    useStripe: () => ({
      handleURLCallback: jest.fn().mockResolvedValue(true),
      initPaymentSheet: jest.fn().mockResolvedValue({}),
      presentPaymentSheet: jest.fn().mockResolvedValue({}),
    }),
  };
});

import App from '../App';

jest.mock('react-native-safe-area-context', () => {
  const MockReact = jest.requireActual<typeof import('react')>('react');

  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      MockReact.createElement(MockReact.Fragment, null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

beforeEach(() => {
  mockAuthUser = { uid: 'test-customer', email: 'alex@example.com' };
  mockWalletBalanceCallback = null;
  mockIsStripeConfigured = true;
  mockAnimateMapCamera = jest.fn();
  mockDriverProfile = null;
  jest.clearAllMocks();
  jest.spyOn(Animated, 'timing').mockImplementation(() => ({
    start: callback => {
      callback?.({ finished: true });
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  jest.spyOn(Animated, 'loop').mockImplementation(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function renderApp() {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;

  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
    await new Promise<void>(resolve => setImmediate(resolve));
  });

  if (!app) {
    throw new Error('App did not render');
  }
  return app;
}

test('opens without loading Stripe when payments are not configured', async () => {
  mockIsStripeConfigured = false;
  const app = await renderApp();

  expect(
    app.root.findByProps({ accessibilityLabel: 'Drop-off destination' }),
  ).toBeDefined();

  await ReactTestRenderer.act(() => app.unmount());
});

test('opens directly to the customer ride-booking home screen', async () => {
  const app = await renderApp();

  expect(app?.root.findByProps({ accessibilityLabel: 'Drop-off destination' }))
    .toBeDefined();
  expect(
    app?.root.findByProps({ accessibilityLabel: 'Go to Ride' }).props
      .accessibilityState.selected,
  ).toBe(true);

  await ReactTestRenderer.act(() => app?.unmount());
});

test('shows driver requests only for an active driver account', async () => {
  mockDriverProfile = {
    userId: 'driver-1',
    displayName: 'Sam Driver',
    currentRideId: null,
  };
  const app = await renderApp();

  await ReactTestRenderer.act(() =>
    app.root.findByProps({ accessibilityLabel: 'Go to Driver' }).props
      .onPress(),
  );
  expect(
    app.root
      .findAllByType(Text)
      .some(text => text.props.children === 'Driver requests'),
  ).toBe(true);
  expect(
    app.root.findAllByType(Text).some(
      text =>
        text.props.children ===
        'No ride requests right now. New requests will appear here.',
    ),
  ).toBe(true);

  await ReactTestRenderer.act(() => app.unmount());
});

test('creates a Firebase account from the email sign-up form', async () => {
  mockAuthUser = null;
  const app = await renderApp();

  await ReactTestRenderer.act(() =>
    app.root.findByProps({ accessibilityLabel: 'Switch to create account' })
      .props.onPress(),
  );
  await ReactTestRenderer.act(() => {
    app.root.findByProps({ accessibilityLabel: 'Email address' }).props
      .onChangeText('rider@example.com');
    app.root.findByProps({ accessibilityLabel: 'Password' }).props.onChangeText(
      'secure-pass',
    );
  });
  await ReactTestRenderer.act(async () => {
    await app.root.findByProps({ accessibilityLabel: 'Create account' }).props
      .onPress();
  });

  expect(registerCustomer).toHaveBeenCalledWith(
    'rider@example.com',
    'secure-pass',
  );

  await ReactTestRenderer.act(() => app.unmount());
});

test('shows the live map and centers it on the device location', async () => {
  const app = await renderApp();

  expect(
    app.root.findByProps({ accessibilityLabel: 'Live Google map' }),
  ).toBeDefined();
  expect(
    app.root
      .findAllByType(Text)
      .some(label => label.props.children === 'Showing your current location.'),
  ).toBe(true);
  expect(mockAnimateMapCamera).toHaveBeenCalledWith(
    {
      center: { latitude: 12.9716, longitude: 77.5946 },
      zoom: 15,
    },
    { duration: 700 },
  );

  await ReactTestRenderer.act(() => app?.unmount());
});

test('zooms the live map in and out within supported limits', async () => {
  const app = await renderApp();
  const zoomIn = app.root.findByProps({ accessibilityLabel: 'Zoom in map' });
  const zoomOut = app.root.findByProps({ accessibilityLabel: 'Zoom out map' });

  expect(zoomIn.props.accessibilityState.disabled).toBe(false);
  expect(zoomOut.props.accessibilityState.disabled).toBe(false);

  for (let step = 0; step < 5; step += 1) {
    await ReactTestRenderer.act(() =>
      app.root.findByProps({ accessibilityLabel: 'Zoom in map' }).props
        .onPress(),
    );
  }
  expect(
    app.root.findByProps({ accessibilityLabel: 'Zoom in map' }).props
      .accessibilityState.disabled,
  ).toBe(true);
  expect(mockAnimateMapCamera).toHaveBeenCalledWith(
    { zoom: 20 },
    { duration: 250 },
  );

  await ReactTestRenderer.act(() =>
    app.root.findByProps({ accessibilityLabel: 'Zoom out map' }).props
      .onPress(),
  );
  expect(
    app.root.findByProps({ accessibilityLabel: 'Zoom in map' }).props
      .accessibilityState.disabled,
  ).toBe(false);

  await ReactTestRenderer.act(() => app.unmount());
});

test('customer tabs open activity, wallet, and profile', async () => {
  const app = await renderApp();

  const screens = [
    ['Activity', 'YOUR JOURNEYS'],
    ['Wallet', 'Money, made\nmoving.'],
    ['Profile', 'Make yourself\nat home.'],
  ] as const;

  for (const [tabName, heading] of screens) {
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: `Go to ${tabName}` })
        .props.onPress(),
    );
    expect(
      app?.root
        .findAllByType(Text)
        .some(label => label.props.children === heading),
    ).toBe(true);
  }

  await ReactTestRenderer.act(() => app?.unmount());
});

test('wallet balance only changes after the server balance subscription updates', async () => {
  const app = await renderApp();

  await ReactTestRenderer.act(() =>
    app?.root
      .findByProps({ accessibilityLabel: 'Go to Wallet' })
      .props.onPress(),
  );

  await ReactTestRenderer.act(() =>
    app?.root
      .findByProps({ accessibilityLabel: 'Add ₹1,849 to wallet' })
      .props.onPress(),
  );

  expect(createWalletTopUpIntent).toHaveBeenCalledTimes(1);
  expect(
    app?.root
      .findAllByType(Text)
      .some(label => label.props.children === '₹0.00'),
  ).toBe(true);

  await ReactTestRenderer.act(() => {
    mockWalletBalanceCallback?.(1849);
  });
  expect(
    app.root.findAllByType(Text).some(label => label.props.children === '₹1,849.00'),
  ).toBe(true);
  expect(saveCustomerAppData).not.toHaveBeenCalledWith(
    'test-customer',
    expect.objectContaining({ walletBalance: expect.any(Number) }),
  );

  await ReactTestRenderer.act(() => app?.unmount());
});

test('ignores the old client-editable wallet value in saved customer data', () => {
  const legacyData = {
    walletBalance: 999999,
    profile: { name: 'Test', phone: '123', email: 'test@example.com' },
    places: { Home: '', Work: '', Favorite: '' },
    preferences: {
      quietRide: false,
      coolTemperature: false,
      extraLuggage: false,
    },
    selectedRide: 'comfort',
    destination: 'Home',
  };

  expect(parseCustomerAppData(JSON.stringify(legacyData))).not.toHaveProperty(
    'walletBalance',
  );
});
