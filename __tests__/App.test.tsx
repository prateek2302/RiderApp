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

test('renders correctly', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (app) {
    await ReactTestRenderer.act(() => app?.unmount());
  }
});

test('bottom tabs open their own screens', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (!app) {
    throw new Error('App did not render');
  }

  try {
    const screens = [
      ['Activity', 'Every ride,\nin one place.'],
      ['Wallet', 'Money, made\nmoving.'],
      ['Profile', 'Make yourself\nat home.'],
    ];

    for (const [tabName, heading] of screens) {
      const tab = app.root.findByProps({
        accessibilityLabel: `Go to ${tabName}`,
      });

      if (typeof tab.props.onPress !== 'function') {
        throw new Error(`Could not find the ${tabName} tab`);
      }

      await ReactTestRenderer.act(() => {
        tab.props.onPress();
      });

      expect(
        app.root
          .findAllByType(Text)
          .some(label => label.props.children === heading),
      ).toBe(true);
    }
  } finally {
    await ReactTestRenderer.act(() => app?.unmount());
  }
});
