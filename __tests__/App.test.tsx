/**
 * @format
 */

import React from 'react';
import { Animated, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { registerCustomer } from '../src/cloud/auth';
import { saveCustomerAppData } from '../src/cloud/customerData';

let mockAuthUser: { uid: string; email: string } | null = {
  uid: 'test-customer',
  email: 'alex@example.com',
};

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
}));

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

test('shows the selected ride vehicle on the map', async () => {
  const app = await renderApp();

  const mapVehicles = [
    ['Bike', '🚲'],
    ['Comfort', '🚘'],
    ['XL', '🚐'],
  ] as const;
  for (const [ride, icon] of mapVehicles) {
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: `Choose ${ride} ride` })
        .props.onPress(),
    );
    expect(
      app?.root.findByProps({ accessibilityLabel: `${ride} shown on map` }),
    ).toBeDefined();
    expect(
      app?.root.findAllByType(Text).some(label => label.props.children === icon),
    ).toBe(true);
  }

  await ReactTestRenderer.act(() => app?.unmount());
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

test('wallet add-funds button immediately updates the balance', async () => {
  const app = await renderApp();

  await ReactTestRenderer.act(() =>
    app?.root
      .findByProps({ accessibilityLabel: 'Go to Wallet' })
      .props.onPress(),
  );

  await ReactTestRenderer.act(() =>
    app?.root
      .findByProps({ accessibilityLabel: 'Add $20 to wallet' })
      .props.onPress(),
  );

  expect(
    app?.root
      .findAllByType(Text)
      .some(label =>
        Array.isArray(label.props.children)
          ? label.props.children.join('') === '$62.80'
          : label.props.children === '$62.80',
      ),
  ).toBe(true);

  await ReactTestRenderer.act(() =>
    app?.root
      .findByProps({ accessibilityLabel: 'Add $20 to wallet' })
      .props.onPress(),
  );
  expect(
    app?.root
      .findAllByType(Text)
      .some(label =>
        Array.isArray(label.props.children)
          ? label.props.children.join('') === '$82.80'
          : label.props.children === '$82.80',
      ),
  ).toBe(true);

  await ReactTestRenderer.act(
    () => new Promise(resolve => setTimeout(resolve, 550)),
  );
  expect(saveCustomerAppData).toHaveBeenLastCalledWith(
    'test-customer',
    expect.objectContaining({ walletBalance: 82.8 }),
  );

  await ReactTestRenderer.act(() => app?.unmount());
});
