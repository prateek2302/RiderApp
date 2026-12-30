import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { walletTopUpAmountRupees } from '../cloud/paymentConfig';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';

export function WalletScreen({
  balance,
  onTopUp,
  isPaymentConfigured,
  paymentMessage,
}: {
  balance: number;
  onTopUp: () => Promise<void>;
  isPaymentConfigured: boolean;
  paymentMessage: string | null;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const formattedBalance = `₹${balance.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const formattedTopUp = `₹${walletTopUpAmountRupees.toLocaleString('en-IN')}`;

  return (
    <View>
      <PageHeading
        eyebrow="YOUR WALLET"
        title={'Money, made\nmoving.'}
        subtitle="Your rides. Your rewards. All together."
      />
      <View style={styles.balanceCard}>
        <View style={styles.balanceCardTop}>
          <View>
            <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
            <Text style={styles.balanceAmount}>{formattedBalance}</Text>
          </View>
          <View style={styles.balanceMark}>
            <Text style={styles.balanceMarkText}>r.</Text>
          </View>
        </View>
        <View style={styles.balanceCardBottom}>
          <Text style={styles.balanceCardCaption}>RIDE CASH</Text>
          <Text style={styles.balanceCardCaption}>•••• 2849</Text>
        </View>
      </View>
      <View style={styles.walletActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${formattedTopUp} to wallet`}
          disabled={!isPaymentConfigured || isSubmitting}
          onPress={async () => {
            setIsSubmitting(true);
            setPaymentError(null);
            try {
              await onTopUp();
            } catch (error) {
              setPaymentError(
                error instanceof Error
                  ? error.message
                  : 'Unable to start the payment.',
              );
            } finally {
              setIsSubmitting(false);
            }
          }}
          style={[
            styles.walletActionPrimary,
            (!isPaymentConfigured || isSubmitting) &&
              styles.loginButtonDisabled,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#24483D" />
          ) : (
            <>
              <Text style={styles.walletActionPlus}>＋</Text>
              <Text style={styles.walletActionPrimaryText}>
                Add {formattedTopUp}
              </Text>
            </>
          )}
        </Pressable>
      </View>
      {!isPaymentConfigured && (
        <Text style={styles.supportIntro}>
          Add your Stripe test publishable key to enable wallet top-ups.
        </Text>
      )}
      {paymentMessage && (
        <Text accessibilityRole="alert" style={styles.pageSubtitle}>
          {paymentMessage}
        </Text>
      )}
      {paymentError && (
        <Text accessibilityRole="alert" style={styles.cloudErrorText}>
          {paymentError}
        </Text>
      )}
      <View style={styles.rewardCard}>
        <View style={styles.rewardIcon}>
          <Text style={styles.rewardIconText}>✦</Text>
        </View>
        <View style={styles.rewardCopy}>
          <Text style={styles.rewardTitle}>A little something back</Text>
          <Text style={styles.rewardSubtitle}>
            Sample reward: ₹120. Rewards are not redeemable.
          </Text>
        </View>
        <Text style={styles.rewardArrow}>↗</Text>
      </View>
      <Text style={styles.walletSectionTitle}>PAYMENTS</Text>
      <View style={styles.paymentMethod}>
        <View style={styles.paymentCardIcon}>
          <Text style={styles.paymentCardGlyph}>▰</Text>
        </View>
        <View style={styles.paymentCopy}>
          <Text style={styles.paymentName}>Secure Stripe checkout</Text>
          <Text style={styles.paymentDetail}>
            Card details are entered in Stripe’s payment sheet
          </Text>
        </View>
        <View style={styles.defaultBadge}>
          <Text style={styles.defaultBadgeText}>SECURE</Text>
        </View>
      </View>
    </View>
  );
}

export default WalletScreen;
