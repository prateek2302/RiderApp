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

test('customer login opens the bottom-tab app', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (!app) {
    throw new Error('App did not render');
  }

  try {
    const email = app.root.findByProps({ accessibilityLabel: 'Email address' });
    const password = app.root.findByProps({ accessibilityLabel: 'Password' });

    await ReactTestRenderer.act(() =>
      email.props.onChangeText('alex@example.com'),
    );
    await ReactTestRenderer.act(() => password.props.onChangeText('password'));

    const login = app.root.findByProps({
      accessibilityLabel: 'Continue login',
    });

    await ReactTestRenderer.act(() => login.props.onPress());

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

test('profile menu opens working detail screens and returns to profile', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (!app) {
    throw new Error('App did not render');
  }

  try {
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Email address' })
        .props.onChangeText('alex@example.com'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Password' })
        .props.onChangeText('password'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Continue login' })
        .props.onPress(),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Go to Profile' })
        .props.onPress(),
    );

    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Open Personal details' })
        .props.onPress(),
    );
    expect(
      app.root.findByProps({ accessibilityLabel: 'Full name' }).props.value,
    ).toBe('Alex Morgan');
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Full name' })
        .props.onChangeText('Alex Rider'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Back to profile' })
        .props.onPress(),
    );
    expect(
      app.root
        .findAllByType(Text)
        .some(label => label.props.children === 'Alex Rider'),
    ).toBe(true);

    const destinations = [
      ['Saved places', 'Home address'],
      ['Ride preferences', 'Quiet ride'],
      ['Help & support', 'How do I update a saved place?'],
    ] as const;
    for (const [section, contentLabel] of destinations) {
      await ReactTestRenderer.act(() =>
        app?.root
          .findByProps({ accessibilityLabel: `Open ${section}` })
          .props.onPress(),
      );
      expect(
        app.root.findByProps({ accessibilityLabel: contentLabel }),
      ).toBeDefined();
      if (section === 'Ride preferences') {
        await ReactTestRenderer.act(() =>
          app?.root
            .findByProps({ accessibilityLabel: 'Quiet ride' })
            .props.onValueChange(true),
        );
        expect(
          app.root.findByProps({ accessibilityLabel: 'Quiet ride' }).props
            .value,
        ).toBe(true);
      }
      await ReactTestRenderer.act(() =>
        app?.root
          .findByProps({ accessibilityLabel: 'Back to profile' })
          .props.onPress(),
      );
    }

    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Open Help & support' })
        .props.onPress(),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({
          accessibilityLabel: 'How do I update a saved place?',
        })
        .props.onPress(),
    );
    expect(
      app.root
        .findAllByType(Text)
        .some(
          label =>
            label.props.children ===
            'Open Saved places from your profile and edit the address field you want to change.',
        ),
    ).toBe(true);
  } finally {
    await ReactTestRenderer.act(() => app?.unmount());
  }
});

test('logout returns to the login screen', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (!app) {
    throw new Error('App did not render');
  }

  try {
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Email address' })
        .props.onChangeText('alex@example.com'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Password' })
        .props.onChangeText('password'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Continue login' })
        .props.onPress(),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Go to Profile' })
        .props.onPress(),
    );
    await ReactTestRenderer.act(() =>
      app?.root.findByProps({ accessibilityLabel: 'Log out' }).props.onPress(),
    );

    expect(
      app.root.findByProps({ accessibilityLabel: 'Email address' }),
    ).toBeDefined();
  } finally {
    await ReactTestRenderer.act(() => app?.unmount());
  }
});

test('rider login opens the rider dashboard', async () => {
  let app: ReturnType<typeof ReactTestRenderer.create> | undefined;
  await ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });

  if (!app) {
    throw new Error('App did not render');
  }

  try {
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Login as Rider' })
        .props.onPress(),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Email address' })
        .props.onChangeText('jordan@example.com'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Password' })
        .props.onChangeText('password'),
    );
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Continue login' })
        .props.onPress(),
    );

    expect(
      app.root
        .findAllByType(Text)
        .some(label => label.props.children === 'RIDER HOME'),
    ).toBe(true);
    expect(
      app.root.findByProps({ accessibilityLabel: 'Go online' }),
    ).toBeDefined();

    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Go to Earnings' })
        .props.onPress(),
    );
    expect(
      app.root
        .findAllByType(Text)
        .some(label =>
          Array.isArray(label.props.children)
            ? label.props.children.join('') === 'Work. Earn.Keep moving.'
            : label.props.children === 'Work. Earn.\nKeep moving.',
        ),
    ).toBe(true);
  } finally {
    await ReactTestRenderer.act(() => app?.unmount());
  }
});
