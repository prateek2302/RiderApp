import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, rides } from '../theme';
import { styles } from '../styles';

const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatRideDate(date: Date) {
  return `${weekdays[date.getDay()]}, ${
    months[date.getMonth()]
  } ${date.getDate()}`.toUpperCase();
}

function RideScreen({
  selectedRide,
  destination,
  onSelectRide,
  onChangeDestination,
  onBookRide,
}: {
  selectedRide: string;
  destination: string;
  onSelectRide: (ride: string) => void;
  onChangeDestination: (destination: string) => void;
  onBookRide: () => Promise<{ rideId: string; status: string }>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const entrances = useRef(
    [0, 1, 2, 3].map(() => new Animated.Value(0)),
  ).current;
  const beacon = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let midnightTimeout: ReturnType<typeof setTimeout>;
    const updateDate = () => {
      const now = new Date();
      setCurrentDate(now);
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      midnightTimeout = setTimeout(
        updateDate,
        nextMidnight.getTime() - now.getTime(),
      );
    };

    updateDate();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        clearTimeout(midnightTimeout);
        updateDate();
      }
    });

    return () => {
      clearTimeout(midnightTimeout);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const intro = Animated.stagger(
      100,
      entrances.map(value =>
        Animated.timing(value, {
          toValue: 1,
          duration: 620,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(beacon, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(beacon, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    intro.start();
    pulse.start();
    return () => {
      intro.stop();
      pulse.stop();
    };
  }, [beacon, entrances]);

  const enterStyle = (index: number) => ({
    opacity: entrances[index],
    transform: [
      {
        translateY: entrances[index].interpolate({
          inputRange: [0, 1],
          outputRange: [22, 0],
        }),
      },
    ],
  });

  const activeRide = rides.find(ride => ride.id === selectedRide) ?? rides[1];
  const mapVehicle =
    selectedRide === 'bike'
      ? { label: 'Bike', icon: '🚲' }
      : selectedRide === 'xl'
        ? { label: 'XL', icon: '🚐' }
        : { label: 'Comfort', icon: '🚘' };

  return (
    <>
      <Animated.View style={[styles.headlineBlock, enterStyle(0)]}>
        <View style={styles.eyebrow}>
          <View style={styles.eyebrowDot} />
          <Text style={styles.eyebrowText}>{formatRideDate(currentDate)}</Text>
        </View>
        <Text style={styles.headline}>Where to,{'\n'}Alex?</Text>
      </Animated.View>

      <Animated.View style={[styles.mapCard, enterStyle(1)]}>
        <View style={styles.mapCanvas}>
          <View style={[styles.mapBlock, styles.blockOne]} />
          <View style={[styles.mapBlock, styles.blockTwo]} />
          <View style={[styles.mapBlock, styles.blockThree]} />
          <View style={[styles.mapBlock, styles.blockFour]} />
          <View style={[styles.mapBlock, styles.blockFive]} />
          <View style={[styles.road, styles.roadOne]} />
          <View style={[styles.road, styles.roadTwo]} />
          <View style={[styles.road, styles.roadThree]} />
          <View style={[styles.road, styles.roadFour]} />
          <View style={[styles.road, styles.roadFive]} />
          <View style={[styles.route, styles.routeOne]} />
          <View style={[styles.route, styles.routeTwo]} />
          <View style={[styles.route, styles.routeThree]} />
          <View style={[styles.route, styles.routeFour]} />

          <View style={styles.mapLabelOne}>
            <Text style={styles.mapLabel}>CHELSEA</Text>
          </View>
          <View style={styles.mapLabelTwo}>
            <Text style={styles.mapLabel}>WEST VILLAGE</Text>
          </View>

          <View style={styles.originMarker}>
            <Animated.View
              style={[
                styles.originPulse,
                {
                  opacity: beacon.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.2, 0.06],
                  }),
                  transform: [
                    {
                      scale: beacon.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.9, 1.8],
                      }),
                    },
                  ],
                },
              ]}
            />
            <View style={styles.originDot} />
          </View>
          <View style={styles.destinationMarker}>
            <Text style={styles.destinationMarkerText}>✦</Text>
          </View>
          <View
            accessibilityLabel={`${mapVehicle.label} shown on map`}
            style={styles.driverMarker}
          >
            <Text style={styles.driverMarkerText}>{mapVehicle.icon}</Text>
          </View>

          <View style={styles.mapTopPill}>
            <View style={styles.liveDot} />
            <Text style={styles.mapTopPillText}>SAMPLE MAP</Text>
          </View>
          <View style={styles.mapBottomPill}>
            <View style={styles.mapBottomIcon}>
              <Text style={styles.mapBottomIconText}>⌖</Text>
            </View>
            <View>
              <Text style={styles.mapBottomTitle}>Illustrative preview</Text>
              <Text style={styles.mapBottomSubtitle}>
                No live drivers connected
              </Text>
            </View>
            <Text style={styles.mapBottomArrow}>↗</Text>
          </View>
          <Text style={styles.mapScale}>0.4 MI</Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.bookingCard, enterStyle(2)]}>
        <View style={styles.locationRail}>
          <View style={styles.locationStartDot} />
          <View style={styles.locationDashes}>
            <View style={styles.locationDash} />
            <View style={styles.locationDash} />
            <View style={styles.locationDash} />
          </View>
          <View style={styles.locationEndDot} />
        </View>
        <View style={styles.locationFields}>
          <View style={styles.locationField}>
            <Text style={styles.locationLabel}>PICKUP</Text>
            <Text style={styles.locationValue}>Current location</Text>
          </View>
          <View style={styles.fieldDivider} />
          <View style={styles.locationField}>
            <Text style={styles.locationLabel}>DROP-OFF</Text>
            <TextInput
              accessibilityLabel="Drop-off destination"
              placeholder="Where are you headed?"
              placeholderTextColor="#AAB3AD"
              value={destination}
              onChangeText={onChangeDestination}
              returnKeyType="done"
              style={styles.destinationInput}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Swap pickup and drop-off"
          style={styles.swapButton}
          onPress={() =>
            onChangeDestination(
              destination === 'The High Line'
                ? 'Current location'
                : 'The High Line',
            )
          }
        >
          <Text style={styles.swapGlyph}>↕</Text>
        </Pressable>
      </Animated.View>

      <Animated.View style={[styles.rideSection, enterStyle(3)]}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Choose your ride</Text>
          <Text style={styles.sectionCaption}>ALL PRICES UPFRONT</Text>
        </View>
        <View style={styles.rideOptions}>
          {rides.map(ride => {
            const isSelected = selectedRide === ride.id;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose ${ride.name} ride`}
                accessibilityState={{ selected: isSelected }}
                key={ride.id}
                onPress={() => onSelectRide(ride.id)}
                style={[
                  styles.rideOption,
                  isSelected && styles.rideOptionSelected,
                ]}
              >
                <View
                  style={[
                    styles.rideSymbolWrap,
                    isSelected && styles.rideSymbolWrapSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.rideSymbol,
                      isSelected && styles.rideSymbolSelected,
                    ]}
                  >
                    {ride.symbol}
                  </Text>
                </View>
                <View style={styles.rideCopy}>
                  <Text
                    style={[
                      styles.rideName,
                      isSelected && styles.rideNameSelected,
                    ]}
                  >
                    {ride.name}
                  </Text>
                  <Text
                    style={[
                      styles.rideDetail,
                      isSelected && styles.rideDetailSelected,
                    ]}
                  >
                    {ride.detail}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.ridePrice,
                    isSelected && styles.ridePriceSelected,
                  ]}
                >
                  {ride.price}
                </Text>
                {isSelected && (
                  <View style={styles.selectedCheck}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {bookingError && (
        <Text accessibilityRole="alert" style={styles.cloudErrorText}>
          {bookingError}
        </Text>
      )}
      {bookingMessage && (
        <Text accessibilityRole="alert" style={styles.pageSubtitle}>
          {bookingMessage}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Request ${activeRide.name} ride`}
        disabled={!destination.trim() || isSubmitting}
        onPress={async () => {
          setIsSubmitting(true);
          setBookingError(null);
          setBookingMessage(null);
          try {
            const ride = await onBookRide();
            setBookingMessage(
              `Ride request ${ride.rideId} was sent. Waiting for dispatch.`,
            );
          } catch (error) {
            setBookingError(
              error instanceof Error ? error.message : 'Unable to request a ride.',
            );
          } finally {
            setIsSubmitting(false);
          }
        }}
        style={({ pressed }) => [
          styles.bookButton,
          pressed && styles.bookButtonPressed,
          (!destination.trim() || isSubmitting) && styles.bookButtonDisabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={colors.ink} size="small" />
        ) : (
          <Text style={styles.bookButtonArrow}>↗</Text>
        )}
        <Text style={styles.bookButtonText}>
          {isSubmitting ? 'Sending request...' : `Request ${activeRide.name}`}
        </Text>
        <Text style={styles.bookButtonPrice}>{activeRide.price}</Text>
      </Pressable>
    </>
  );
}

export default RideScreen;
