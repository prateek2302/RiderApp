import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';
import { LoginRole } from './LoginScreen';

export function WalletScreen({ role }: { role: LoginRole }) {
  const [balance, setBalance] = useState(42.8);
  const isRider = role === 'Rider';

  return (
    <View>
      <PageHeading
        eyebrow={isRider ? 'YOUR EARNINGS' : 'YOUR WALLET'}
        title={isRider ? 'Work. Earn.\nKeep moving.' : 'Money, made\nmoving.'}
        subtitle={
          isRider
            ? 'Track payouts, tips, and this week’s earnings.'
            : 'Your rides. Your rewards. All together.'
        }
      />
      <View style={styles.balanceCard}>
        <View style={styles.balanceCardTop}>
          <View>
            <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
            <Text style={styles.balanceAmount}>${balance.toFixed(2)}</Text>
          </View>
          <View style={styles.balanceMark}>
            <Text style={styles.balanceMarkText}>r.</Text>
          </View>
        </View>
        <View style={styles.balanceCardBottom}>
          <Text style={styles.balanceCardCaption}>RIDER CASH</Text>
          <Text style={styles.balanceCardCaption}>•••• 2849</Text>
        </View>
      </View>
      <View style={styles.walletActions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setBalance(value => value + 20)}
          style={styles.walletActionPrimary}
        >
          <Text style={styles.walletActionPlus}>＋</Text>
          <Text style={styles.walletActionPrimaryText}>Add $20</Text>
        </Pressable>
        <View style={styles.walletActionSecondary}>
          <Text style={styles.walletActionGlyph}>▤</Text>
          <Text style={styles.walletActionSecondaryText}>•••• 2849</Text>
        </View>
      </View>
      <View style={styles.rewardCard}>
        <View style={styles.rewardIcon}>
          <Text style={styles.rewardIconText}>✦</Text>
        </View>
        <View style={styles.rewardCopy}>
          <Text style={styles.rewardTitle}>A little something back</Text>
          <Text style={styles.rewardSubtitle}>
            You’ve earned $6.40 in ride rewards.
          </Text>
        </View>
        <Text style={styles.rewardArrow}>↗</Text>
      </View>
      <Text style={styles.walletSectionTitle}>PAYMENT METHODS</Text>
      <View style={styles.paymentMethod}>
        <View style={styles.paymentCardIcon}>
          <Text style={styles.paymentCardGlyph}>▰</Text>
        </View>
        <View style={styles.paymentCopy}>
          <Text style={styles.paymentName}>Visa ending in 2849</Text>
          <Text style={styles.paymentDetail}>Expires 08/28</Text>
        </View>
        <View style={styles.defaultBadge}>
          <Text style={styles.defaultBadgeText}>DEFAULT</Text>
        </View>
      </View>
    </View>
  );
}

export default WalletScreen;
