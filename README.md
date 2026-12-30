# RiderApp

RiderApp is a React Native customer ride-booking prototype for Android and iOS.
It uses Firebase Authentication for customer accounts and Cloud Firestore to
sync each signed-in customer's profile, saved places, ride preferences, wallet
demo balance, selected ride, and destination.

The ride map, vehicle availability, booking search, trip history, rewards, and
payment methods are simulated. The app does not provide live maps or location,
ride dispatch, payment processing, or real wallet funds. Firebase Storage and
file uploads are not currently used.

## Features

- Create an account with email and password, sign in, and sign out using
  Firebase Authentication
- Keep customer settings synchronized to Firestore across signed-in devices
- Choose Bike, Comfort, or XL; the selected vehicle is reflected in the map
  illustration and booking card
- Edit profile details, saved places, and ride preferences
- View the saved demo wallet balance and add simulated $20 increments
- Browse sample past and upcoming trips and help FAQs
- Navigate between Ride, Activity, Wallet, and Profile using a four-tab bar
- Use the app with Android or iOS safe-area layouts and screen transitions

## Screenshots

### Ride

![Ride screen](screenshots/ride.png)

### Activity

![Activity screen](screenshots/activity.png)

### Wallet

![Wallet screen](screenshots/wallet.png)

### Profile

![Profile screen](screenshots/profile.png)

## Tech stack

- React 19.3.0 and React Native 0.89.1
- TypeScript
- Firebase JavaScript SDK 12.19.0 (Authentication and Cloud Firestore)
- AsyncStorage-backed Firebase Authentication persistence
- React Native Safe Area Context
- Jest and React Test Renderer
- ESLint and Prettier
- Native Android (Gradle/Kotlin) and iOS (Xcode/CocoaPods) projects

## Prerequisites

The repository requires Node.js 22.11.0 or newer (`.nvmrc` is 22.11.0) and npm.
For native development, install:

- **Android:** Android Studio, Android SDK, an emulator or connected device,
  and JDK 17
- **iOS (macOS):** Xcode, Xcode Command Line Tools, Ruby, Bundler, and
  CocoaPods
- **Recommended:** Watchman on macOS

If you use `nvm`, install and select the repository's Node version:

```sh
nvm install
nvm use
```

Install the JavaScript dependencies from the repository root:

```sh
npm ci
```

For iOS, install the Ruby and CocoaPods dependencies:

```sh
bundle install
cd ios
bundle exec pod install
cd ..
```

Run `pod install` again after changing native dependencies or the Podfile.

## Firebase setup

The app's current Firebase project is `riderapp-5ab03`. Email/Password
authentication is enabled, and its default Cloud Firestore database is in
`asia-south1` (Mumbai). The rules in `firestore.rules` are published to that
database.

To connect a different Firebase project:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a **Web app** in the project and copy its Firebase configuration.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. Create a Cloud Firestore database. Choose its region carefully; the database
   region cannot be changed after creation.
5. Replace the values in `src/cloud/firebaseConfig.ts` with the new app's
   configuration.
6. Publish `firestore.rules` in **Firestore Database → Rules**.

The app creates a customer document at `customers/{userId}`. The included rules
allow a signed-in user to read or write only the document whose ID matches
their Firebase Authentication UID. Do not loosen these rules to public access.

Firebase client configuration, including its API key, is included in the app
bundle and is not a service-account credential. Do not put Firebase Admin SDK
keys, service-account JSON, or other server credentials in the app. Firestore
Security Rules enforce customer data access. App Check is not currently
configured.

Customer profile details, saved places, preferences, demo wallet balance,
selected ride, and destination are saved in Firestore. Changes are synchronized
after a short delay and are also saved before signing out. Activity entries,
the map, rewards, and payment methods are sample UI data, not backend records.

## Run the app

Start Metro from the repository root:

```sh
npm start
```

Keep Metro running, then launch the app in another terminal.

### Android

Start an emulator or connect a device, then run:

```sh
npm run android
```

The Android application ID is `com.riderapp`. The debug build uses the
repository's development keystore; do not use it to sign a production release.
You can also open the `android` directory in Android Studio and run the app
configuration.

### iOS

On macOS, run:

```sh
npm run ios
```

You can also open `ios/RiderApp.xcodeproj` in Xcode, choose a simulator, and
press **Run**.

## Available scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Metro bundler |
| `npm run android` | Build and run the Android app |
| `npm run ios` | Build and run the iOS app |
| `npm test` | Run the Jest test suite |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check the TypeScript files |
| `npm run ios:clear-prebuild-caches` | Clear React Native's macOS prebuild cache |

## Project structure

```text
App.tsx                    Authentication, customer data loading and saving
src/AppNavigator.tsx       Four-tab navigation
src/screens/               Ride, Activity, Wallet, and Profile screens
src/components/             Shared screen components
src/cloud/auth.ts           Firebase account operations
src/cloud/firebase.ts       Firebase initialization and persistence
src/cloud/firebaseConfig.ts Firebase client configuration
src/cloud/customerData.ts   Firestore customer data load/save
src/customerData.ts         Customer data types, defaults, and validation
src/styles.ts               Shared React Native styles
src/theme.ts                Colors and sample ride options
firestore.rules             Customer-owned Firestore access rules
__tests__/                  App and navigation tests
android/                    Native Android project
ios/                        Native iOS project
screenshots/                App screenshots used in this README
```

## Development and testing

Edit TypeScript components in `App.tsx` or `src/`. Metro provides Fast Refresh
while the app is running. Ride options and theme colors are in `src/theme.ts`;
shared styles are in `src/styles.ts`.

Run the available checks from the repository root:

```sh
npm test
npm run lint
npx tsc --noEmit
```

## Troubleshooting

### The app says “Firebase setup required”

Check that all values in `src/cloud/firebaseConfig.ts` belong to a registered
Firebase app and are not placeholders. Verify that Email/Password
authentication is enabled and that a Firestore database exists.

### Sign-up, sign-in, or customer data loading fails

Check the error shown in the app. Confirm that the device has network access,
the account uses a valid email and password, and the Firestore rules have been
published. A Firestore permission error usually means the user is not signed
in or the active rules do not match `firestore.rules`.

### Metro serves a stale bundle

Stop Metro and restart it with a clean cache:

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

For signing or simulator errors, verify that Xcode and the required iOS SDK are
installed, then retry from Xcode or with `npm run ios`.
