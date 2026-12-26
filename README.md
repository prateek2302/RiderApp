# RiderApp

RiderApp is a React Native 0.89 ride-booking interface for Android and iOS. It
provides a polished, interactive prototype for choosing a ride, reviewing trip
activity, managing a simulated wallet, and viewing account preferences.

The current app uses local React state and static mock data. It does not include
a backend, authentication, live location services, maps SDK, payments, or ride
dispatch integration.

## Features

- Customer and Rider login screen with role selection
- Rider login opens a dedicated rider dashboard with online status, earnings,
  trip views, and rider account content
- Ride booking screen with a static map, animated pickup beacon, destination
  input, ride options, and booking/search state
- Activity screen with past and upcoming trips and an action that returns to
  the ride screen
- Wallet screen with a Rider Cash balance, $20 balance action, rewards, and a
  payment-method card
- Profile screen with editable personal details and saved places, toggleable
  ride preferences, expandable help FAQs, and a logout action
- Four-tab bottom navigation with safe-area support and screen transitions

## Screenshots

### Login

![Login screen](screenshots/login.png)

### Ride

![Ride screen](screenshots/ride.png)

### Rider dashboard

![Rider dashboard](screenshots/rider.png)

### Activity

![Activity screen](screenshots/activity.png)

### Wallet

![Wallet screen](screenshots/wallet.png)

### Profile

![Profile screen](screenshots/profile.png)

## Tech stack

- React 19.3
- React Native 0.89.1
- TypeScript
- React Native Safe Area Context
- Jest and React Test Renderer
- ESLint and Prettier
- Gradle 9.4.1 and Kotlin 2.3.21 for Android
- Swift and Swift Package Manager support for iOS

## Prerequisites

The repository pins Node.js 22.11.0 or newer in `package.json` and records
Node 22.11.0 as the `.nvmrc` version.

### macOS: iOS and Android

Install the standard React Native development tools:

- Xcode and Xcode Command Line Tools
- Ruby, Bundler, and CocoaPods
- Android Studio, Android SDK, and an Android emulator or connected device
- Node.js 22.11.0+ and npm
- Watchman (recommended)
- JDK 17 (recommended for React Native/Gradle builds)

If you use `nvm`:

```sh
nvm install
nvm use
```

Install JavaScript dependencies from the repository root:

```sh
npm install
```

For iOS, install the Ruby dependencies and native packages:

```sh
bundle install
cd ios
bundle exec pod install
cd ..
```

The project contains Swift Package Manager and CocoaPods configuration. Run
`pod install` again when native dependencies or the Podfile change.

## Running the app

Start Metro in one terminal:

```sh
npm start
```

### Android

In another terminal, start an emulator or connect a device, then run:

```sh
npm run android
```

The Android package ID is `com.riderapp`. Its debug build is signed with the
included Android debug keystore.

You can also open the `android` directory in Android Studio and run the
`app` configuration.

### iOS

On macOS, open or build the app with:

```sh
npm run ios
```

You can also open `ios/RiderApp.xcodeproj` in Xcode, select a simulator, and
press Run.

If iOS dependencies are out of sync, refresh them with:

```sh
bundle install
cd ios
bundle exec pod install
cd ..
```

For Swift Package Manager maintenance, the React Native CLI exposes:

```sh
npx react-native spm update
```

## Available scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Metro bundler |
| `npm run android` | Build and run the Android app |
| `npm run ios` | Build and run the iOS app |
| `npm test` | Run Jest tests |
| `npm run lint` | Run ESLint |
| `npm run ios:clear-prebuild-caches` | Clear React Native's macOS prebuild caches |

## Project structure

```text
App.tsx                 App root and status-bar setup
index.js                React Native component registration
src/AppNavigator.tsx    Bottom-tab navigation and screen transitions
src/screens/            Ride, activity, wallet, and profile screens
src/components/         Shared page-heading component
src/styles.ts           Centralized React Native styles
src/theme.ts            App colors and mock ride options
android/                Native Android project
ios/                    Native iOS project
__tests__/App.test.tsx  Jest rendering and navigation tests
```

## Development

- Edit TypeScript components in `App.tsx` or `src/`.
- Metro enables Fast Refresh for JavaScript and TypeScript changes.
- Keep screen-specific styles and shared styles consistent with `src/styles.ts`.
- Mock ride data and colors are centralized in `src/theme.ts`.
- Existing UI actions are intentionally local state; they reset when the app
  process restarts.

Useful checks:

```sh
npm test
npm run lint
```

## Troubleshooting

### Metro or stale bundle issues

```sh
npm start -- --reset-cache
```

### Android build or Gradle issues

```sh
cd android
./gradlew clean
cd ..
npm run android
```

### iOS package or build issues

```sh
cd ios
bundle exec pod install --repo-update
cd ..
npm run ios
```

If Xcode reports a signing or simulator issue, verify that Xcode and the iOS
SDK are installed, then retry through Xcode or `npm run ios`.
