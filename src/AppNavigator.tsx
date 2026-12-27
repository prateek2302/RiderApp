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
import ProfileScreen from './screens/ProfileScreen';
import RideScreen from './screens/RideScreen';
import WalletScreen from './screens/WalletScreen';
import { styles } from './styles';

type AppNavigatorProps = {
  walletBalance: number;
  onAddFunds: () => void;
};

function AppNavigator({
  walletBalance,
  onAddFunds,
}: AppNavigatorProps) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('Ride');
  const tabs = [
    { label: 'Ride', icon: '⌂', labelText: 'Ride' },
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
            <RideScreen />
          ) : activeTab === 'Activity' ? (
            <ActivityScreen onBookRide={() => setActiveTab('Ride')} />
          ) : activeTab === 'Wallet' ? (
            <WalletScreen
              balance={walletBalance}
              onAddFunds={onAddFunds}
            />
          ) : (
            <ProfileScreen />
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
