import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getReactNativePersistence } from '@firebase/auth';
import {
  initializeAuth,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  value => value.length > 0 && !value.startsWith('YOUR_'),
);

const app = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseAuth = app
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    })
  : null;

export const firestore = app ? getFirestore(app) : null;

export function requireFirebaseAuth() {
  if (!firebaseAuth) {
    throw new Error('Firebase is not configured for this app.');
  }
  return firebaseAuth;
}

export function requireFirebaseApp() {
  if (!app) {
    throw new Error('Firebase is not configured for this app.');
  }
  return app;
}

export function requireFirestore() {
  if (!firestore) {
    throw new Error('Firebase is not configured for this app.');
  }
  return firestore;
}

export type FirebaseCustomer = User;
