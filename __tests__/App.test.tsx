/**
 * @format
 */

import React from 'react';
import { Alert, Animated, Text } from 'react-native';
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

    const expectedDate = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
      .format(new Date())
      .toUpperCase();
    expect(
      app.root
        .findAllByType(Text)
        .some(label => label.props.children === expectedDate),
    ).toBe(true);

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

      if (tabName === 'Wallet') {
        const addFundsAlert = jest.spyOn(Alert, 'alert');
        const openAddFundsConfirmation = () =>
          ReactTestRenderer.act(() =>
            app?.root
              .findByProps({ accessibilityLabel: 'Add $20 to wallet' })
              .props.onPress(),
          );
        const chooseAlertButton = async (label: string) => {
          const buttons =
            addFundsAlert.mock.calls[addFundsAlert.mock.calls.length - 1]?.[2];
          const button = buttons?.find(item => item.text === label);
          if (!button) {
            throw new Error(
              `Could not find the "${label}" confirmation button`,
            );
          }
          await ReactTestRenderer.act(() => button.onPress?.());
        };

        await openAddFundsConfirmation();
        expect(addFundsAlert).toHaveBeenLastCalledWith(
          'Add $20 to Rider Cash?',
          expect.stringContaining('Visa ending in 2849'),
          expect.arrayContaining([
            { text: 'Cancel', style: 'cancel' },
            expect.objectContaining({ text: 'Add $20' }),
          ]),
        );
        await chooseAlertButton('Cancel');
        expect(
          app.root
            .findAllByType(Text)
            .some(label =>
              Array.isArray(label.props.children)
                ? label.props.children.join('') === '$42.80'
                : label.props.children === '$42.80',
            ),
        ).toBe(true);

        for (let addition = 0; addition < 2; addition += 1) {
          await openAddFundsConfirmation();
          await chooseAlertButton('Add $20');
        }
        expect(
          app.root
            .findAllByType(Text)
            .some(label =>
              Array.isArray(label.props.children)
                ? label.props.children.join('') === '$82.80'
                : label.props.children === '$82.80',
            ),
        ).toBe(true);

        await ReactTestRenderer.act(() =>
          app?.root
            .findByProps({ accessibilityLabel: 'Go to Activity' })
            .props.onPress(),
        );
        await ReactTestRenderer.act(() =>
          app?.root
            .findByProps({ accessibilityLabel: 'Go to Wallet' })
            .props.onPress(),
        );
        expect(
          app.root
            .findAllByType(Text)
            .some(label =>
              Array.isArray(label.props.children)
                ? label.props.children.join('') === '$82.80'
                : label.props.children === '$82.80',
            ),
        ).toBe(true);
      }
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

test('logout returns to login and preserves the wallet balance', async () => {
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
        .findByProps({ accessibilityLabel: 'Go to Wallet' })
        .props.onPress(),
    );
    const addFundsAlert = jest.spyOn(Alert, 'alert');
    await ReactTestRenderer.act(() =>
      app?.root
        .findByProps({ accessibilityLabel: 'Add $20 to wallet' })
        .props.onPress(),
    );
    const confirmationButtons =
      addFundsAlert.mock.calls[addFundsAlert.mock.calls.length - 1]?.[2];
    const confirmButton = confirmationButtons?.find(
      button => button.text === 'Add $20',
    );
    if (!confirmButton) {
      throw new Error('Could not find the add-funds confirmation button');
    }
    await ReactTestRenderer.act(() => confirmButton.onPress?.());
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
        .findByProps({ accessibilityLabel: 'Go to Wallet' })
        .props.onPress(),
    );
    expect(
      app.root
        .findAllByType(Text)
        .some(label =>
          Array.isArray(label.props.children)
            ? label.props.children.join('') === '$62.80'
            : label.props.children === '$62.80',
        ),
    ).toBe(true);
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
