import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/AppNavigator';
import {
  registerCustomer,
  signInCustomer,
  signOutCustomer,
  subscribeToAuthChanges,
} from './src/cloud/auth';
import {
  isFirebaseConfigured,
  type FirebaseCustomer,
} from './src/cloud/firebase';
import {
  loadCurrentCustomerAppData,
  saveCustomerAppData,
} from './src/cloud/customerData';
import {
  createDefaultCustomerAppData,
  CustomerAppData,
} from './src/customerData';
import { styles } from './src/styles';

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected cloud storage error occurred.';
}

function FirebaseSetupScreen() {
  return (
    <View style={styles.cloudScreen}>
      <View style={styles.brand}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>r.</Text>
        </View>
        <Text style={styles.brandName}>ride</Text>
      </View>
      <Text style={styles.cloudSetupTitle}>Firebase setup required</Text>
      <Text style={styles.cloudSetupCopy}>
        Create a Firebase project, enable Email/Password sign-in, and create a
        Cloud Firestore database. Add your Firebase app configuration in
        {'\n'}src/cloud/firebaseConfig.ts
        {'\n\n'}Publish the included firestore.rules to keep each customer’s
        data private.
      </Text>
    </View>
  );
}

function AuthenticationScreen({ initialError }: { initialError: string | null }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  const onSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      if (isSignUp) {
        await registerCustomer(email, password);
      } else {
        await signInCustomer(email, password);
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.cloudScreen}>
      <View style={styles.brand}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>r.</Text>
        </View>
        <Text style={styles.brandName}>ride</Text>
      </View>
      <Text style={styles.cloudSetupTitle}>
        {isSignUp ? 'Create your account' : 'Welcome back'}
      </Text>
      <Text style={styles.cloudSetupCopy}>
        Sign in to keep your rides and preferences synced.
      </Text>
      <TextInput
        accessibilityLabel="Email address"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="Email address"
        style={styles.authInput}
        value={email}
      />
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoComplete={isSignUp ? 'new-password' : 'password'}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        style={styles.authInput}
        value={password}
      />
      {error && (
        <Text accessibilityRole="alert" style={styles.cloudErrorText}>
          {error}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isSignUp ? 'Create account' : 'Sign in'}
        disabled={isSubmitting || !email.trim() || !password}
        onPress={onSubmit}
        style={[
          styles.loginButton,
          (isSubmitting || !email.trim() || !password) &&
            styles.loginButtonDisabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#24483D" />
        ) : (
          <Text style={styles.loginButtonText}>
            {isSignUp ? 'Create account' : 'Sign in'}
          </Text>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isSignUp ? 'Switch to sign in' : 'Switch to create account'
        }
        onPress={() => {
          setIsSignUp(value => !value);
          setError(null);
        }}
        style={styles.loginSignup}
      >
        <Text style={styles.loginSignupText}>
          {isSignUp ? 'Already have an account? ' : 'New to ride? '}
          <Text style={styles.loginSignupLink}>
            {isSignUp ? 'Sign in' : 'Create account'}
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}

function AuthenticatedCustomerApp({ user }: { user: FirebaseCustomer }) {
  const [customerData, setCustomerData] = useState<CustomerAppData>(
    createDefaultCustomerAppData(),
  );
  const customerDataRef = useRef(customerData);
  customerDataRef.current = customerData;
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let isMounted = true;
    setLoadState('loading');

    loadCurrentCustomerAppData(user.uid, user.email ?? '')
      .then(({ username, appData }) => {
        if (!isMounted) {
          return;
        }
        const nextData =
          appData ??
          createDefaultCustomerAppData(
            username.includes('@') ? username : undefined,
          );
        customerDataRef.current = nextData;
        setCustomerData(nextData);
        setLoadError(null);
        setLoadState('ready');
      })
      .catch(error => {
        if (isMounted) {
          setLoadError(getErrorMessage(error));
          setLoadState('error');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [loadAttempt, user.email, user.uid]);

  useEffect(() => {
    if (loadState !== 'ready') {
      return;
    }

    const snapshot = customerData;
    const timeout = setTimeout(() => {
      saveQueue.current = saveQueue.current
        .then(() => saveCustomerAppData(user.uid, snapshot))
        .then(() => setCloudError(null))
        .catch(error => setCloudError(getErrorMessage(error)));
    }, 500);

    return () => clearTimeout(timeout);
  }, [customerData, loadState, user.uid]);

  const onChangeCustomerData = useCallback(
    (update: (current: CustomerAppData) => CustomerAppData) => {
      const nextData = update(customerDataRef.current);
      customerDataRef.current = nextData;
      setCustomerData(nextData);
      setCloudError(null);
    },
    [],
  );

  const onSignOut = async () => {
    try {
      await saveQueue.current;
      await saveCustomerAppData(user.uid, customerDataRef.current);
      await signOutCustomer();
    } catch (error) {
      setCloudError(getErrorMessage(error));
    }
  };

  if (loadState === 'loading') {
    return (
      <View style={styles.cloudLoadingScreen}>
        <ActivityIndicator color="#24483D" />
        <Text style={styles.cloudLoadingText}>
          Loading your saved data…
        </Text>
      </View>
    );
  }

  if (loadState === 'error') {
    return (
      <View style={styles.cloudScreen}>
        <Text style={styles.pageTitle}>Couldn’t load your data</Text>
        <Text accessibilityRole="alert" style={styles.pageSubtitle}>
          {loadError}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry cloud data load"
          onPress={() => setLoadAttempt(attempt => attempt + 1)}
          style={styles.cloudRetryButton}
        >
          <Text style={styles.loginButtonText}>Try again</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            signOutCustomer().catch(error =>
              setLoadError(getErrorMessage(error)),
            )
          }
          style={styles.loginSignup}
        >
          <Text style={styles.loginSignupLink}>Sign out</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <AppNavigator
      customerData={customerData}
      onChangeCustomerData={onChangeCustomerData}
      onSignOut={onSignOut}
      cloudError={cloudError}
    />
  );
}

function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseCustomer | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return;
    }

    return subscribeToAuthChanges(
      user => {
        setCurrentUser(user);
        setAuthError(null);
        setAuthLoading(false);
      },
      error => {
        setAuthError(getErrorMessage(error));
        setAuthLoading(false);
      },
    );
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {!isFirebaseConfigured ? (
        <FirebaseSetupScreen />
      ) : authLoading ? (
        <View style={styles.cloudLoadingScreen}>
          <ActivityIndicator color="#24483D" />
          <Text style={styles.cloudLoadingText}>Checking your account…</Text>
        </View>
      ) : currentUser ? (
        <AuthenticatedCustomerApp user={currentUser} />
      ) : (
        <AuthenticationScreen initialError={authError} />
      )}
    </SafeAreaProvider>
  );
}

export default App;
