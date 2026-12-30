import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { requireFirebaseAuth } from './firebase';

export function subscribeToAuthChanges(
  onUser: (user: User | null) => void,
  onError: (error: Error) => void,
) {
  return onAuthStateChanged(requireFirebaseAuth(), onUser, onError);
}

export async function registerCustomer(email: string, password: string) {
  await createUserWithEmailAndPassword(
    requireFirebaseAuth(),
    email.trim(),
    password,
  );
}

export async function signInCustomer(email: string, password: string) {
  await signInWithEmailAndPassword(
    requireFirebaseAuth(),
    email.trim(),
    password,
  );
}

export async function signOutCustomer() {
  await signOut(requireFirebaseAuth());
}
