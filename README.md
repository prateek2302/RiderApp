# RiderApp

RiderApp is a React Native customer ride-booking app for Android and iOS. It
uses Firebase Authentication, Cloud Firestore, and Node.js Cloud Functions.
Stripe PaymentSheet is wired for a fixed ₹1,849 wallet top-up, and Firebase
Cloud Messaging (FCM) handles ride, payment, and promotion notifications.

The app submits authenticated ride requests directly to Firestore. Ride status
can be progressed by an enabled driver in the app or by a trusted server
dispatcher. The ride screen uses live maps centered on the device's current
location (Google Maps on Android and Apple Maps on iOS). Dispatch is manual;
automatic driver matching is not included. Sample fares, past trips, rewards,
and promotions are not a live transport service. Wallet funds are credited
only after Stripe confirms payment through a verified webhook. Ride fares are
not charged by this integration. Firebase Storage and file uploads are not
currently used.

## Features

- Create an account with email and password, sign in, and sign out using
  Firebase Authentication
- Keep customer profile, saved places, ride preferences, selected ride, and
  destination synchronized to Firestore across signed-in devices
- View a live map centered on the device location, with map pan and zoom
- Choose Bike, Comfort, or XL for a ride request
- Create an authenticated Firestore ride request that an enabled driver can
  accept and progress in real time
- Edit profile details, saved places, and ride preferences
- Add ₹1,849 to the wallet using Stripe PaymentSheet
- Receive push notifications for ride status, confirmed top-ups, and promotions
- Browse sample past and upcoming trips and help FAQs
- Navigate between Ride, Activity, Wallet, and Profile using a four-tab bar;
  enabled driver accounts also see the Driver tab
- Use the app with Android or iOS safe-area layouts and screen transitions

## Tech stack

- React 19.3.0 and React Native 0.89.1
- TypeScript
- Firebase JavaScript SDK 12.19.0 (Authentication and Cloud Firestore)
- Firebase Cloud Functions for Node.js, using Firebase Admin and Stripe SDKs
- Stripe React Native PaymentSheet
- React Native Firebase App and Cloud Messaging
- React Native Maps with Google Maps on Android, Apple Maps on iOS, and native
  geolocation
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
- **Firebase operations:** Firebase CLI, for publishing Firestore rules and
  indexes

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

Google Maps on Android needs a restricted API key. Enable the Maps SDK for
Android, restrict the key to the app's application ID (`com.riderapp`) and
signing certificate, and note that Google Maps Platform may charge for usage.

- **Android:** Add `GOOGLE_MAPS_API_KEY_ANDROID=<restricted Android key>` to
  `android/local.properties` (this file is ignored by Git).

The app requests location access while the ride screen is open. If access is
denied or location is unavailable, the map remains centered on Bangalore.

## Manual driver dispatch

Driver accounts are provisioned by a project administrator; creating a normal
customer account does not grant driver access.

1. In Firebase Authentication, create or select the driver's account and copy
   its user ID.
2. In Cloud Firestore, create `drivers/<user-id>` with these fields:
   - `active`: `true`
   - `displayName`: the name drivers should see in the customer ride status
   - `currentRideId`: `null`
3. Validate the rules locally and publish the updated rules and customer
   ride-status index:

   ```sh
   npm run test:firestore-rules
   firebase deploy --only firestore:rules,firestore:indexes
   ```

4. The driver signs in to the app with that account. The **Driver** tab shows
   pending requests; accepting one assigns it to that driver. The driver can
   then mark it as arriving, in progress, and completed. A driver can have only
   one active assignment at a time.

Customers see the active ride status update in real time. If no enabled driver
accepts a request, it remains in `requested`; this flow does not automatically
match or notify drivers. Publishing rules and indexes does not deploy Cloud
Functions or change the Firebase billing plan.

## Firebase and native app setup

The app's current Firebase project is `riderapp-5ab03`. Email/Password
authentication is enabled, and its default Cloud Firestore database is in
`asia-south1` (Mumbai). The rules in `firestore.rules` cover customer-owned
profile data, validated customer ride creation, provisioned driver ride
dispatch, read-only wallet records, and server-only payment/promotion records.

Cloud Functions deployment requires the Firebase **Blaze** plan and a linked
billing account. The existing project is on Spark; it must be upgraded before
deploying Functions. Cloud Functions, network use, and other Google Cloud
resources can incur charges.

For a different Firebase project, or to enable native push delivery:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a **Web app** and put its client configuration in
   `src/cloud/firebaseConfig.ts`.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. Create a Cloud Firestore database in `asia-south1` (Mumbai) to match the
   Functions region. Firestore's region cannot be changed after creation.
5. Register an **Android app** with application ID `com.riderapp`. Download
   `google-services.json` into `android/app/`.
6. Register an **iOS app** with bundle ID `com.riderapp`. Add its
   `GoogleService-Info.plist` to the `RiderApp` Xcode target.
7. Publish `firestore.rules` and `firestore.indexes.json` before enabling
   ride dispatch.
8. For iOS push delivery, enable **Push Notifications** and **Background Modes**
   (Remote notifications and Background fetch) for the app's Apple Developer
   identifier, then upload an APNs authentication key in Firebase Console.

The native Firebase files are ignored by Git. Never commit them if your
organization treats their configuration as private.

The project is currently on Spark. The updated rules and index definitions in
this checkout have not yet been published. Publish them before using manual
driver dispatch; this does not require Blaze or change the billing plan:

```sh
firebase deploy --only firestore:rules,firestore:indexes
```

Customer-editable data lives in `customers/{userId}`. The app reads
`wallets/{userId}` and its transaction subcollection, but only server code can
write those documents. The client cannot set its own wallet balance. Signed-in
customers can create only their own validated ride requests; clients cannot
change or delete ride documents. Do not loosen the included rules to public
access.

Firebase client configuration, including its API key, is included in the app
bundle by design; it is not an Admin credential. Never put Firebase Admin
credentials, service-account JSON, or Stripe secret keys in the mobile app.
App Check is not currently configured.

## Node.js API and ride status

The Firebase Functions source is in `functions/src/index.ts`; Functions run in
`asia-south1`. Ride requests are created directly in Firestore and recorded
with status `requested`, so ride submission does not require Cloud Functions
or the Blaze plan. Registering/unregistering the signed-in customer's FCM
device token still uses callable functions. Enabled drivers can progress rides
in the app using Firestore transactions after the driver profile and updated
rules are provisioned. This does not automatically match or notify drivers.

An external, trusted dispatch service can update a ride by calling the
`updateRideStatus` HTTPS function with the `DISPATCH_API_SECRET` bearer token.
Allowed transitions are `requested` → `accepted` → `driver_arriving` →
`in_progress` → `completed`; a ride can also be cancelled before it reaches a
terminal state. Each status change sends an FCM push to that customer's
registered devices. Do not call this endpoint directly from the mobile app.

For local development, install the Firebase CLI and authenticate:

```sh
npm install --global firebase-tools
firebase login
firebase use riderapp-5ab03
npm run functions:install
npm run functions:build
```

Set server credentials through Firebase Secret Manager prompts, not source
files or chat:

```sh
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
firebase functions:secrets:set DISPATCH_API_SECRET
```

The Stripe webhook endpoint is
`https://asia-south1-riderapp-5ab03.cloudfunctions.net/stripeWebhook`. Configure
that endpoint in Stripe to send `payment_intent.succeeded`, then store the
endpoint's signing secret as `STRIPE_WEBHOOK_SECRET`. Deploy Functions and
Firestore rules with:

```sh
npm run functions:deploy
```

To progress a ride, the trusted dispatch service sends a `POST` to
`https://asia-south1-riderapp-5ab03.cloudfunctions.net/updateRideStatus` with
JSON such as `{"rideId":"RIDE_DOCUMENT_ID","status":"accepted"}` and the bearer
secret. The secret is only for a trusted server; never embed it in the app.

Promotions are sent when trusted server code creates an active document in
`promotions/{promotionId}` with `active`, `title`, and `body` fields. Client
Firestore rules deny promotion writes.

## Stripe payments

The app's Stripe PaymentSheet code is disabled until a publishable key is
configured and the server functions are deployed. Wallet top-ups then use a
server-created PaymentIntent. The server fixes each top-up at ₹1,849; changing
a client request cannot change the charge. The wallet balance is increased only
by the signed Stripe webhook, not when the client closes or completes the
payment sheet. The wallet starts at ₹0; the old simulated balance is not
treated as paid money.

1. Create and configure a Stripe account that can accept INR payments. Use
   **test mode** first and enable card payments.
2. Put the Stripe **publishable** test key in
   `src/cloud/paymentConfig.ts`. This key is safe to include in a client app;
   never put a Stripe secret key there.
3. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` using the Firebase CLI
   instructions above, then deploy Functions.
4. In test mode, complete a top-up and verify the resulting transaction and
   server-owned wallet balance in Firestore. Switch to live keys only after
   Stripe account onboarding, webhook configuration, and test purchases are
   complete.

Real Stripe charges and fees apply when live keys are used. The Stripe account
must support INR and the customer's payment method. This top-up flow does not
charge sample ride fares or provide refunds/withdrawals.

## Push notifications

After Firebase's Android/iOS app configuration and native FCM setup are in
place, the app requests notification permission after sign-in and registers
the device token with an authenticated callable function. Notification
delivery is handled by Cloud Functions:

- Ride status changes notify the ride owner.
- Successful Stripe top-ups send payment receipts.
- Trusted server-created active promotions notify registered devices.

Foreground messages appear as an alert. Android 13+ asks for notification
permission at runtime. iOS push delivery also requires an APNs key and the
correct app signing capabilities; a simulator or an app without those
credentials cannot verify live APNs delivery.

## Data and prototype boundaries

Profile details, saved places, ride preferences, selected ride, and destination
are saved in Firestore. Wallet balances and transactions are server-owned and
read separately from that customer profile data. Activity entries, map
illustrations, sample INR fares, rewards, and help content remain demo data.
Booking creates a Firestore record, and enabled drivers can progress rides
manually. There is no automatic driver matching, live driver location,
ride-fare charging, or operational support service yet.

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
| `npm run test:firestore-rules` | Validate Firestore access rules in the emulator |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check the TypeScript files |
| `npm run functions:install` | Install Node.js API dependencies |
| `npm run functions:build` | Compile the Firebase Functions API |
| `npm run functions:deploy` | Deploy Functions and Firestore rules |
| `npm run ios:clear-prebuild-caches` | Clear React Native's macOS prebuild cache |

## Project structure

```text
App.tsx                    Authentication, customer data loading and saving
src/AppNavigator.tsx       Conditional customer and driver navigation
src/screens/               Ride, Driver, Activity, Wallet, and Profile screens
src/components/             Shared screen components
src/cloud/auth.ts           Firebase account operations
src/cloud/firebase.ts       Firebase initialization and persistence
src/cloud/firebaseConfig.ts Firebase client configuration
src/cloud/customerData.ts   Customer data and server-owned wallet reads
src/cloud/api.ts            Callable Function client
src/cloud/rideDispatch.ts   Live driver and customer ride status
src/cloud/notifications.ts  FCM permission and token registration
src/cloud/paymentConfig.ts  Stripe publishable key and top-up amount
src/customerData.ts         Customer data types, defaults, and validation
src/styles.ts               Shared React Native styles
src/theme.ts                Colors and sample ride options
functions/src/index.ts      Stripe, ride, and notification API/triggers
functions/package.json      Functions runtime dependencies and Node version
firebase.json               Functions and Firestore deployment configuration
firestore.rules             Customer/wallet/ride Firestore access rules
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
npm run functions:build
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

### A native module is missing from the app

Errors such as `StripeSdk` or `NativeRNFBTurboApp` not being registered mean
the installed app binary does not include that native package. When Stripe
payments are not configured, the app skips loading Stripe; push registration
also reports that it needs a native build rather than crashing the app. To
enable either feature, rebuild and reinstall the native app—Fast Refresh and
restarting Metro do not add native modules to an existing binary. Run
`npm run ios` or `npm run android`. On iOS, run
`cd ios && bundle exec pod install` first if native dependencies changed.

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
