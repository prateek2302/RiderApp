import { createHash, timingSafeEqual } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import {
  FieldPath,
  FieldValue,
  getFirestore,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import {
  HttpsError,
  onCall,
  onRequest,
} from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import Stripe from 'stripe';

initializeApp();

const db = getFirestore();
const REGION = 'asia-south1';
const CURRENCY = 'inr';
const WALLET_TOP_UP_PAISE = 184900;
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');
const dispatchApiSecret = defineSecret('DISPATCH_API_SECRET');

type RideStatus =
  | 'requested'
  | 'accepted'
  | 'driver_arriving'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

const rideTransitions: Record<RideStatus, readonly RideStatus[]> = {
  requested: ['accepted', 'cancelled'],
  accepted: ['driver_arriving', 'cancelled'],
  driver_arriving: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const rideFarePaise: Record<'bike' | 'comfort' | 'xl', number> = {
  bike: 12000,
  comfort: 25000,
  xl: 40000,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRideStatus(value: unknown): value is RideStatus {
  return (
    typeof value === 'string' &&
    [
      'requested',
      'accepted',
      'driver_arriving',
      'in_progress',
      'completed',
      'cancelled',
    ].includes(value)
  );
}

function getStripe() {
  return new Stripe(stripeSecretKey.value());
}

async function sendToTokens(
  devices: { token: string; ref: DocumentReference }[],
  title: string,
  body: string,
  data: Record<string, string>,
) {
  for (let offset = 0; offset < devices.length; offset += 500) {
    const deviceBatch = devices.slice(offset, offset + 500);
    const tokenBatch = deviceBatch.map(device => device.token);
    const result = await getMessaging().sendEachForMulticast({
      tokens: tokenBatch,
      notification: { title, body },
      data,
    });
    const invalidDeviceIndexes = result.responses.flatMap((response, index) => {
      const code = response.error?.code;
      return code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
        ? [index]
        : [];
    });

    if (invalidDeviceIndexes.length > 0) {
      const batch = db.batch();
      for (const index of invalidDeviceIndexes) {
        batch.delete(deviceBatch[index].ref);
      }
      await batch.commit();
    }
  }
}

async function sendToCustomer(
  customerId: string,
  title: string,
  body: string,
  data: Record<string, string>,
) {
  const devices = await db.collection(`customers/${customerId}/devices`).get();
  const registeredDevices = devices.docs.flatMap(document => {
    const token = document.data().token;
    return typeof token === 'string' && token.length > 0
      ? [{ token, ref: document.ref }]
      : [];
  });

  if (registeredDevices.length > 0) {
    await sendToTokens(registeredDevices, title, body, data);
  }
}

export const createWalletTopUpIntent = onCall(
  { region: REGION, secrets: [stripeSecretKey] },
  async request => {
    const customerId = request.auth?.uid;
    if (!customerId) {
      throw new HttpsError('unauthenticated', 'Sign in to add wallet funds.');
    }

    const intent = await getStripe().paymentIntents.create({
      amount: WALLET_TOP_UP_PAISE,
      currency: CURRENCY,
      allowed_payment_method_types: ['card'],
      metadata: {
        customerId,
        purpose: 'wallet_top_up',
      },
    });

    if (!intent.client_secret) {
      throw new HttpsError(
        'internal',
        'Stripe did not return a payment session.',
      );
    }

    return {
      paymentIntentClientSecret: intent.client_secret,
      amountPaise: WALLET_TOP_UP_PAISE,
      currency: CURRENCY,
    };
  },
);

export const stripeWebhook = onRequest(
  {
    region: REGION,
    secrets: [stripeSecretKey, stripeWebhookSecret],
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.status(405).send('Method not allowed.');
      return;
    }

    const signature = request.get('stripe-signature');
    if (!signature) {
      response.status(400).send('Missing Stripe signature.');
      return;
    }

    let event: Stripe.Event;
    try {
      event = getStripe().webhooks.constructEvent(
        request.rawBody,
        signature,
        stripeWebhookSecret.value(),
      );
    } catch (error) {
      logger.warn('Rejected Stripe webhook with invalid signature.', error);
      response.status(400).send('Invalid Stripe signature.');
      return;
    }

    if (event.type !== 'payment_intent.succeeded') {
      response.status(200).json({ received: true });
      return;
    }

    const intent = event.data.object as Stripe.PaymentIntent;
    const customerId = intent.metadata.customerId;
    if (intent.metadata.purpose !== 'wallet_top_up') {
      response.status(200).json({ received: true });
      return;
    }

    if (
      !customerId ||
      intent.amount !== WALLET_TOP_UP_PAISE ||
      intent.currency !== CURRENCY
    ) {
      logger.error('Ignoring Stripe payment with unexpected wallet metadata.', {
        eventId: event.id,
        paymentIntentId: intent.id,
      });
      response.status(400).send('Unexpected payment details.');
      return;
    }

    const eventRef = db.doc(`stripeEvents/${event.id}`);
    const walletRef = db.doc(`wallets/${customerId}`);
    const transactionRef = db.doc(
      `wallets/${customerId}/transactions/${intent.id}`,
    );

    await db.runTransaction(async transaction => {
      const [processedEvent, existingTransaction] = await Promise.all([
        transaction.get(eventRef),
        transaction.get(transactionRef),
      ]);

      if (processedEvent.exists) {
        return;
      }

      if (!existingTransaction.exists) {
        const wallet = await transaction.get(walletRef);
        const balancePaise = wallet.exists
          ? wallet.data()?.balancePaise
          : 0;
        if (
          typeof balancePaise !== 'number' ||
          !Number.isSafeInteger(balancePaise) ||
          balancePaise < 0
        ) {
          throw new Error('Stored wallet balance is invalid.');
        }
        const nextBalancePaise = balancePaise + intent.amount;
        if (!Number.isSafeInteger(nextBalancePaise)) {
          throw new Error('Wallet balance would exceed its supported range.');
        }

        transaction.set(walletRef, {
          balancePaise: nextBalancePaise,
          updatedAt: FieldValue.serverTimestamp(),
        });
        transaction.set(transactionRef, {
          type: 'top_up',
          amountPaise: intent.amount,
          currency: intent.currency,
          paymentIntentId: intent.id,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      transaction.set(eventRef, {
        type: event.type,
        paymentIntentId: intent.id,
        processedAt: FieldValue.serverTimestamp(),
      });
    });

    response.status(200).json({ received: true });
  },
);

export const registerPushToken = onCall(
  { region: REGION },
  async request => {
    const customerId = request.auth?.uid;
    const payload: unknown = request.data;
    if (!customerId) {
      throw new HttpsError('unauthenticated', 'Sign in to register a device.');
    }
    if (
      !isRecord(payload) ||
      typeof payload.token !== 'string' ||
      payload.token.length < 20 ||
      payload.token.length > 4096 ||
      (payload.platform !== 'ios' && payload.platform !== 'android')
    ) {
      throw new HttpsError('invalid-argument', 'Invalid device registration.');
    }

    const token = payload.token;
    const tokenId = createHash('sha256').update(token).digest('hex');
    await db.doc(`customers/${customerId}/devices/${tokenId}`).set({
      token,
      platform: payload.platform,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { registered: true };
  },
);

export const removePushToken = onCall(
  { region: REGION },
  async request => {
    const customerId = request.auth?.uid;
    const payload: unknown = request.data;
    if (
      !isRecord(payload) ||
      typeof payload.token !== 'string' ||
      payload.token.length < 20 ||
      payload.token.length > 4096
    ) {
      throw new HttpsError('invalid-argument', 'Invalid device registration.');
    }
    if (!customerId) {
      throw new HttpsError('unauthenticated', 'Sign in to remove a device.');
    }

    const tokenId = createHash('sha256').update(payload.token).digest('hex');
    await db.doc(`customers/${customerId}/devices/${tokenId}`).delete();
    return { removed: true };
  },
);

export const createRideRequest = onCall(
  { region: REGION },
  async request => {
    const customerId = request.auth?.uid;
    const payload: unknown = request.data;
    if (!customerId) {
      throw new HttpsError('unauthenticated', 'Sign in to request a ride.');
    }
    if (
      !isRecord(payload) ||
      typeof payload.destination !== 'string' ||
      payload.destination.trim().length === 0 ||
      payload.destination.trim().length > 200 ||
      (payload.pickup !== undefined &&
        (typeof payload.pickup !== 'string' ||
          payload.pickup.trim().length === 0 ||
          payload.pickup.trim().length > 200)) ||
      (payload.rideType !== 'bike' &&
        payload.rideType !== 'comfort' &&
        payload.rideType !== 'xl')
    ) {
      throw new HttpsError('invalid-argument', 'Invalid ride request.');
    }

    const ride = await db.collection('rides').add({
      customerId,
      ...(typeof payload.pickup === 'string' &&
        payload.pickup.trim().length > 0 && {
          pickup: payload.pickup.trim(),
        }),
      destination: payload.destination.trim(),
      rideType: payload.rideType,
      farePaise: rideFarePaise[payload.rideType],
      currency: CURRENCY,
      status: 'requested' satisfies RideStatus,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { rideId: ride.id, status: 'requested' satisfies RideStatus };
  },
);

export const updateRideStatus = onRequest(
  { region: REGION, secrets: [dispatchApiSecret] },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.status(405).send('Method not allowed.');
      return;
    }

    const authorization = request.get('authorization') ?? '';
    const presentedSecret = authorization.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : '';
    const expectedSecret = dispatchApiSecret.value();
    const presented = Buffer.from(presentedSecret);
    const expected = Buffer.from(expectedSecret);
    if (
      presented.length === 0 ||
      presented.length !== expected.length ||
      !timingSafeEqual(presented, expected)
    ) {
      response.status(401).send('Unauthorized.');
      return;
    }

    const payload: unknown = request.body;
    if (
      !isRecord(payload) ||
      typeof payload.rideId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(payload.rideId) ||
      !isRideStatus(payload.status) ||
      payload.status === 'requested'
    ) {
      response.status(400).send('Invalid ride status update.');
      return;
    }

    const rideRef = db.doc(`rides/${payload.rideId}`);
    const nextStatus = payload.status;
    const updateResult = await db.runTransaction(async transaction => {
      const ride = await transaction.get(rideRef);
      if (!ride.exists) {
        return 'not_found' as const;
      }

      const currentStatus = ride.data()?.status;
      if (!isRideStatus(currentStatus)) {
        return 'invalid_current_status' as const;
      }
      if (!rideTransitions[currentStatus].includes(nextStatus)) {
        return 'invalid_transition' as const;
      }

      transaction.update(rideRef, {
        status: nextStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return 'updated' as const;
    });

    if (updateResult === 'not_found') {
      response.status(404).send('Ride not found.');
      return;
    }
    if (updateResult === 'invalid_current_status') {
      response.status(409).send('Ride has an invalid current status.');
      return;
    }
    if (updateResult === 'invalid_transition') {
      response.status(409).send('Ride status transition is not allowed.');
      return;
    }

    response.status(200).json({ rideId: rideRef.id, status: nextStatus });
  },
);

export const notifyRideStatus = onDocumentUpdated(
  { document: 'rides/{rideId}', region: REGION },
  async event => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (
      !before ||
      !after ||
      before.status === after.status ||
      typeof after.customerId !== 'string' ||
      !isRideStatus(after.status)
    ) {
      return;
    }

    const messages: Record<RideStatus, string> = {
      requested: 'Your ride request has been received.',
      accepted: 'A driver accepted your ride.',
      driver_arriving: 'Your driver is on the way.',
      in_progress: 'Your ride has started.',
      completed: 'Your ride is complete.',
      cancelled: 'Your ride was cancelled.',
    };
    await sendToCustomer(
      after.customerId,
      'Ride update',
      messages[after.status],
      { type: 'ride_status', rideId: event.params.rideId, status: after.status },
    );
  },
);

export const notifyWalletTopUp = onDocumentCreated(
  { document: 'wallets/{customerId}/transactions/{transactionId}', region: REGION },
  async event => {
    const transaction = event.data?.data();
    if (
      !transaction ||
      transaction.type !== 'top_up' ||
      typeof event.params.customerId !== 'string'
    ) {
      return;
    }

    await sendToCustomer(
      event.params.customerId,
      'Wallet top-up successful',
      'Your ₹1,849 wallet top-up is confirmed.',
      { type: 'payment_receipt', transactionId: event.params.transactionId },
    );
  },
);

export const notifyPromotion = onDocumentCreated(
  { document: 'promotions/{promotionId}', region: REGION },
  async event => {
    const promotion = event.data?.data();
    if (
      !promotion ||
      promotion.active !== true ||
      typeof promotion.title !== 'string' ||
      promotion.title.length === 0 ||
      promotion.title.length > 100 ||
      typeof promotion.body !== 'string' ||
      promotion.body.length === 0 ||
      promotion.body.length > 500
    ) {
      return;
    }

    let cursor: QueryDocumentSnapshot | undefined;
    while (true) {
      let query = db
        .collectionGroup('devices')
        .orderBy(FieldPath.documentId())
        .limit(500);
      if (cursor) {
        query = query.startAfter(cursor);
      }
      const devices = await query.get();
      if (devices.empty) {
        break;
      }

      const registeredDevices = devices.docs.flatMap(document => {
        const token = document.data().token;
        return typeof token === 'string' && token.length > 0
          ? [{ token, ref: document.ref }]
          : [];
      });
      if (registeredDevices.length > 0) {
        await sendToTokens(registeredDevices, promotion.title, promotion.body, {
          type: 'promotion',
          promotionId: event.params.promotionId,
        });
      }
      cursor = devices.docs[devices.docs.length - 1];
      if (devices.size < 500) {
        break;
      }
    }
  },
);
