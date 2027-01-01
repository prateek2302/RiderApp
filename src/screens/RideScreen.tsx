import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  ActivityIndicator,
  Animated,
  Easing,
  PermissionsAndroid,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import type { RideRecord, RideStatus } from '../cloud/rideDispatch';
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
const MIN_MAP_ZOOM = 12;
const MAX_MAP_ZOOM = 20;
const INITIAL_MAP_ZOOM = 15;
const rideStatusLabels: Record<RideStatus, string> = {
  requested: 'Waiting for a driver',
  accepted: 'A driver accepted your ride',
  driver_arriving: 'Your driver is on the way',
  in_progress: 'Your ride is in progress',
  completed: 'Ride completed',
  cancelled: 'Ride cancelled',
};
const BANGALORE_MAP_REGION = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

function formatRideDate(date: Date) {
  return `${weekdays[date.getDay()]}, ${
    months[date.getMonth()]
  } ${date.getDate()}`.toUpperCase();
}

async function requestLocationPermission() {
  if (Platform.OS === 'android') {
    const permissions = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    return (
      permissions[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
        PermissionsAndroid.RESULTS.GRANTED ||
      permissions[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] ===
        PermissionsAndroid.RESULTS.GRANTED
    );
  }

  return new Promise<boolean>(resolve => {
    Geolocation.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    );
  });
}

function RideScreen({
  currentRide,
  selectedRide,
  pickup,
  destination,
  onSelectRide,
  onChangePickup,
  onChangeDestination,
  onBookRide,
}: {
  currentRide: RideRecord | null;
  selectedRide: string;
  pickup: string;
  destination: string;
  onSelectRide: (ride: string) => void;
  onChangePickup: (pickup: string) => void;
  onChangeDestination: (destination: string) => void;
  onBookRide: () => Promise<{ rideId: string; status: string }>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [mapZoomLevel, setMapZoomLevel] = useState(INITIAL_MAP_ZOOM);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [mapLocationMessage, setMapLocationMessage] =
    useState('Finding your location…');
  const [deviceLocation, setDeviceLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const mapRef = useRef<MapView | null>(null);
  const mapZoomRef = useRef(INITIAL_MAP_ZOOM);
  const entrances = useRef(
    [0, 1, 2, 3].map(() => new Animated.Value(0)),
  ).current;
  const beacon = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isActive = true;
    const locateDevice = async () => {
      try {
        const permissionGranted = await requestLocationPermission();
        if (!isActive) {
          return;
        }
        setHasLocationPermission(permissionGranted);
        if (!permissionGranted) {
          setMapLocationMessage(
            'Location permission denied. Showing Bangalore.',
          );
          return;
        }

        Geolocation.getCurrentPosition(
          position => {
            if (!isActive) {
              return;
            }
            setDeviceLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            setMapLocationMessage('Showing your current location.');
          },
          error => {
            if (isActive) {
              setMapLocationMessage(
                `Location unavailable: ${error.message}`,
              );
            }
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
        );
      } catch (error) {
        if (isActive) {
          setMapLocationMessage(
            error instanceof Error
              ? `Location unavailable: ${error.message}`
              : 'Unable to request location permission.',
          );
        }
      }
    };

    locateDevice();
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (isMapReady && deviceLocation) {
      mapRef.current?.animateCamera(
        {
          center: deviceLocation,
          zoom: mapZoomRef.current,
        },
        { duration: 700 },
      );
    }
  }, [deviceLocation, isMapReady]);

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
  const adjustMapZoom = (change: number) => {
    const nextZoom = Math.min(
      MAX_MAP_ZOOM,
      Math.max(MIN_MAP_ZOOM, mapZoomLevel + change),
    );
    mapZoomRef.current = nextZoom;
    setMapZoomLevel(nextZoom);
    mapRef.current?.animateCamera({ zoom: nextZoom }, { duration: 250 });
  };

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
          <MapView
            accessibilityLabel="Live Google map"
            initialRegion={BANGALORE_MAP_REGION}
            onMapReady={() => setIsMapReady(true)}
            onRegionChangeComplete={region => {
              if (region.latitudeDelta <= 0) {
                return;
              }
              const nextZoom = Math.min(
                MAX_MAP_ZOOM,
                Math.max(
                  MIN_MAP_ZOOM,
                  Math.round(Math.log2(360 / region.latitudeDelta)),
                ),
              );
              mapZoomRef.current = nextZoom;
              setMapZoomLevel(current =>
                current === nextZoom ? current : nextZoom,
              );
            }}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            ref={mapRef}
            showsUserLocation={hasLocationPermission}
            style={styles.liveMap}
            userLocationPriority="balanced"
          />

          <View style={styles.mapTopPill}>
            <View style={styles.liveDot} />
            <Text style={styles.mapTopPillText}>LIVE MAP</Text>
          </View>
          <View style={styles.mapBottomPill}>
            <View style={styles.mapBottomIcon}>
              <Text style={styles.mapBottomIconText}>⌖</Text>
            </View>
            <View>
              <Text style={styles.mapBottomTitle}>
                {deviceLocation ? 'Your location' : 'Bangalore'}
              </Text>
              <Text numberOfLines={1} style={styles.mapBottomSubtitle}>
                {mapLocationMessage}
              </Text>
            </View>
            <Text style={styles.mapBottomArrow}>↗</Text>
          </View>
          <View style={styles.mapZoomControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zoom in map"
              accessibilityState={{
                disabled: mapZoomLevel >= MAX_MAP_ZOOM,
              }}
              disabled={mapZoomLevel >= MAX_MAP_ZOOM}
              onPress={() => adjustMapZoom(1)}
              style={[
                styles.mapZoomButton,
                mapZoomLevel >= MAX_MAP_ZOOM &&
                  styles.mapZoomButtonDisabled,
              ]}
            >
              <Text style={styles.mapZoomButtonText}>+</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zoom out map"
              accessibilityState={{
                disabled: mapZoomLevel <= MIN_MAP_ZOOM,
              }}
              disabled={mapZoomLevel <= MIN_MAP_ZOOM}
              onPress={() => adjustMapZoom(-1)}
              style={[
                styles.mapZoomButton,
                mapZoomLevel <= MIN_MAP_ZOOM &&
                  styles.mapZoomButtonDisabled,
              ]}
            >
              <Text style={styles.mapZoomButtonText}>−</Text>
            </Pressable>
          </View>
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
            <TextInput
              accessibilityLabel="Pickup location"
              placeholder={
                deviceLocation
                  ? 'Current location'
                  : 'Bangalore, Karnataka'
              }
              placeholderTextColor="#AAB3AD"
              value={pickup}
              onChangeText={onChangePickup}
              returnKeyType="done"
              style={styles.destinationInput}
            />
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
          onPress={() => {
            onChangePickup(destination);
            onChangeDestination(pickup);
          }}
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
      {currentRide && (
        <View style={styles.activeRideCard}>
          <Text style={styles.driverSectionLabel}>CURRENT RIDE</Text>
          <Text style={styles.driverRideDestination}>
            {currentRide.destination}
          </Text>
          <Text style={styles.driverRideDetails}>
            {rideStatusLabels[currentRide.status]}
            {currentRide.driverName ? ` · ${currentRide.driverName}` : ''}
          </Text>
        </View>
      )}
      {bookingMessage && (
        <Text accessibilityRole="alert" style={styles.pageSubtitle}>
          {bookingMessage}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Request ${activeRide.name} ride`}
        disabled={
          !pickup.trim() ||
          !destination.trim() ||
          isSubmitting ||
          currentRide !== null
        }
        onPress={async () => {
          setIsSubmitting(true);
          setBookingError(null);
          setBookingMessage(null);
          try {
            const ride = await onBookRide();
            setBookingMessage(`Ride request ${ride.rideId} was sent.`);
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
          (!pickup.trim() ||
            !destination.trim() ||
            isSubmitting ||
            currentRide !== null) &&
            styles.bookButtonDisabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={colors.ink} size="small" />
        ) : (
          <Text style={styles.bookButtonArrow}>↗</Text>
        )}
        <Text style={styles.bookButtonText}>
          {isSubmitting
            ? 'Sending request...'
            : currentRide
              ? 'Ride already requested'
              : `Request ${activeRide.name}`}
        </Text>
        <Text style={styles.bookButtonPrice}>{activeRide.price}</Text>
      </Pressable>
    </>
  );
}

export default RideScreen;
