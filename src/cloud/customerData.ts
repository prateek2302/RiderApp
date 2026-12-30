import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  CustomerAppData,
  parseCustomerAppData,
} from '../customerData';
import { requireFirestore } from './firebase';

export async function loadCurrentCustomerAppData(
  userId: string,
  username: string,
) {
  const savedRecord = await getDoc(
    doc(requireFirestore(), 'customers', userId),
  );

  if (!savedRecord.exists()) {
    return {
      userId,
      username,
      appData: null,
    };
  }

  const payload = savedRecord.data().payload;
  if (typeof payload !== 'string') {
    throw new Error('Stored customer data has an unsupported format.');
  }

  return {
    userId,
    username,
    appData: parseCustomerAppData(payload),
  };
}

export async function saveCustomerAppData(
  userId: string,
  appData: CustomerAppData,
) {
  await setDoc(doc(requireFirestore(), 'customers', userId), {
    payload: JSON.stringify(appData),
  });
}

export function subscribeToWalletBalance(
  userId: string,
  onBalance: (balance: number) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(requireFirestore(), 'wallets', userId),
    snapshot => {
      const balancePaise = snapshot.exists()
        ? snapshot.data().balancePaise
        : 0;
      if (
        typeof balancePaise !== 'number' ||
        !Number.isSafeInteger(balancePaise) ||
        balancePaise < 0
      ) {
        onError(new Error('The saved wallet balance has an invalid format.'));
        return;
      }
      onBalance(balancePaise / 100);
    },
    onError,
  );
}
