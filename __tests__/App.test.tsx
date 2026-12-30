/**
 * @format
 */

import React from 'react';
import { Animated, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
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
  jest.spyOn(Animated, 'timing').mockImplementation((value, config) => ({
    start: callback => {
      value.setValue(config.toValue);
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

test('opens directly to the customer ride-booking home screen', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;

  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  expect(app?.root.findByProps({ accessibilityLabel: 'Drop-off destination' }))
    .toBeDefined();
  expect(
    app?.root.findByProps({ accessibilityLabel: 'Go to Ride' }).props
      .accessibilityState.selected,
  ).toBe(true);

  await ReactTestRenderer.act(() => app?.unmount());
});

test('shows the selected ride vehicle on the map', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;

  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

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
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;

  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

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
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;

  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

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

  await ReactTestRenderer.act(() => app?.unmount());
});
