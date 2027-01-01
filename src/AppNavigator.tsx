import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActivityScreen from './screens/ActivityScreen';
import DriverScreen from './screens/DriverScreen';
import ProfileScreen from './screens/ProfileScreen';
import RideScreen from './screens/RideScreen';
import WalletScreen from './screens/WalletScreen';
import { styles } from './styles';
import type { DriverProfile, RideRecord } from './cloud/rideDispatch';
import type { CustomerAppData } from './customerData';

type AppNavigatorProps = {
  customerData: CustomerAppData;
  driverProfile: DriverProfile | null;
  activeRide: RideRecord | null;
  onChangeCustomerData: (
    update: (current: CustomerAppData) => CustomerAppData,
  ) => void;
  walletBalance: number;
  onTopUp: () => Promise<void>;
  isPaymentConfigured: boolean;
  paymentMessage: string | null;
  onSignOut: () => void;
  cloudError: string | null;
  onBookRide: (
    destination: string,
    rideType: string,
    pickup?: string,
  ) => Promise<{ rideId: string; status: string }>;
};

function AppNavigator({
  customerData,
  driverProfile,
  activeRide,
  onChangeCustomerData,
  walletBalance,
  onTopUp,
  isPaymentConfigured,
  paymentMessage,
  onSignOut,
  cloudError,
  onBookRide,
}: AppNavigatorProps) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('Ride');
  const tabs = [
    { label: 'Ride', icon: '⌂', labelText: 'Ride' },
    ...(driverProfile
      ? [{ label: 'Driver', icon: '↗', labelText: 'Driver' }]
      : []),
    { label: 'Activity', icon: '◷', labelText: 'Activity' },
    { label: 'Wallet', icon: '▱', labelText: 'Wallet' },
    { label: 'Profile', icon: '◉', labelText: 'Profile' },
  ];
  const screenTransition = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenTransition.setValue(0);
    const transition = Animated.timing(screenTransition, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [activeTab, screenTransition]);

  useEffect(() => {
    if (!driverProfile && activeTab === 'Driver') {
      setActiveTab('Ride');
    }
  }, [activeTab, driverProfile]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 8) }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>r.</Text>
            </View>
            <Text style={styles.brandName}>ride</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={styles.notificationButton}
          >
            <Text style={styles.notificationGlyph}>⌁</Text>
            <View style={styles.notificationDot} />
          </Pressable>
        </View>
        {cloudError && (
          <Text accessibilityRole="alert" style={styles.cloudErrorText}>
            {cloudError}
          </Text>
        )}
        <Animated.View
          style={{
            opacity: screenTransition,
            transform: [
              {
                translateY: screenTransition.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          }}
        >
          {activeTab === 'Ride' ? (
            <RideScreen
              selectedRide={customerData.selectedRide}
              pickup={customerData.pickup}
              destination={customerData.destination}
              currentRide={activeRide}
              onSelectRide={selectedRide =>
                onChangeCustomerData(current => ({
                  ...current,
                  selectedRide,
                }))
              }
              onChangeDestination={destination =>
                onChangeCustomerData(current => ({
                  ...current,
                  destination,
                }))
              }
              onChangePickup={pickup =>
                onChangeCustomerData(current => ({
                  ...current,
                  pickup,
                }))
              }
              onBookRide={() =>
                onBookRide(
                  customerData.destination,
                  customerData.selectedRide,
                  customerData.pickup,
                )
              }
            />
          ) : activeTab === 'Driver' && driverProfile ? (
            <DriverScreen driverProfile={driverProfile} />
          ) : activeTab === 'Activity' ? (
            <ActivityScreen onBookRide={() => setActiveTab('Ride')} />
          ) : activeTab === 'Wallet' ? (
            <WalletScreen
              balance={walletBalance}
              onTopUp={onTopUp}
              isPaymentConfigured={isPaymentConfigured}
              paymentMessage={paymentMessage}
            />
          ) : (
            <ProfileScreen
              profile={customerData.profile}
              places={customerData.places}
              preferences={customerData.preferences}
              onProfileChange={(field, value) =>
                onChangeCustomerData(current => ({
                  ...current,
                  profile: { ...current.profile, [field]: value },
                }))
              }
              onPlaceChange={(place, value) =>
                onChangeCustomerData(current => ({
                  ...current,
                  places: { ...current.places, [place]: value },
                }))
              }
              onPreferenceChange={(preference, value) =>
                onChangeCustomerData(current => ({
                  ...current,
                  preferences: {
                    ...current.preferences,
                    [preference]: value,
                  },
                }))
              }
              onSignOut={onSignOut}
            />
          )}
        </Animated.View>
      </ScrollView>
      <View
        style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      >
        {tabs.map(tab => {
          const isActive = activeTab === tab.label;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Go to ${tab.labelText}`}
              accessibilityState={{ selected: isActive }}
              key={tab.label}
              onPress={() => setActiveTab(tab.label)}
              style={styles.tabItem}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                {tab.icon}
              </Text>
              <Text
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}
              >
                {tab.labelText}
              </Text>
              {isActive && <View style={styles.tabIndicator} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default AppNavigator;
