import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import {
  acceptRide,
  advanceAssignedRide,
  subscribeToDriverQueue,
  subscribeToRide,
  type DriverProfile,
  type RideRecord,
  type RideStatus,
} from '../cloud/rideDispatch';
import { styles } from '../styles';

const rideTypeNames = {
  bike: 'Bike',
  comfort: 'Comfort',
  xl: 'XL',
} as const;

const nextAction: Partial<Record<RideStatus, string>> = {
  accepted: 'Mark driver arriving',
  driver_arriving: 'Start ride',
  in_progress: 'Complete ride',
};

function formatFare(farePaise: number) {
  return `₹${(farePaise / 100).toFixed(0)}`;
}

function DriverScreen({ driverProfile }: { driverProfile: DriverProfile }) {
  const [pendingRides, setPendingRides] = useState<RideRecord[]>([]);
  const [assignedRide, setAssignedRide] = useState<RideRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyRideId, setBusyRideId] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeToDriverQueue(
        rides => {
          setPendingRides(rides);
          setError(null);
        },
        requestError => setError(requestError.message),
      ),
    [],
  );

  useEffect(() => {
    if (!driverProfile.currentRideId) {
      setAssignedRide(null);
      return;
    }

    return subscribeToRide(
      driverProfile.currentRideId,
      ride => {
        setAssignedRide(ride);
        setError(null);
      },
      requestError => setError(requestError.message),
    );
  }, [driverProfile.currentRideId]);

  const runRideAction = async (
    ride: RideRecord,
    action: () => Promise<void>,
  ) => {
    setBusyRideId(ride.rideId);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : 'Unable to update this ride.',
      );
    } finally {
      setBusyRideId(null);
    }
  };

  const currentAction = assignedRide
    ? nextAction[assignedRide.status]
    : undefined;

  return (
    <View>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Driver requests</Text>
        <Text style={styles.pageSubtitle}>
          Signed in as {driverProfile.displayName}
        </Text>
      </View>

      {error && (
        <Text accessibilityRole="alert" style={styles.cloudErrorText}>
          {error}
        </Text>
      )}

      {driverProfile.currentRideId ? (
        assignedRide ? (
          <View style={styles.driverRideCard}>
            <Text style={styles.driverSectionLabel}>YOUR CURRENT RIDE</Text>
            <Text style={styles.driverRideDestination}>
              {assignedRide.destination}
            </Text>
            <Text style={styles.driverRideDetails}>
              {rideTypeNames[assignedRide.rideType]} ·{' '}
              {formatFare(assignedRide.farePaise)} ·{' '}
              {assignedRide.status.replaceAll('_', ' ')}
            </Text>
            {currentAction && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={currentAction}
                disabled={busyRideId === assignedRide.rideId}
                onPress={() =>
                  runRideAction(assignedRide, () =>
                    advanceAssignedRide(assignedRide.rideId),
                  )
                }
                style={styles.driverActionButton}
              >
                {busyRideId === assignedRide.rideId ? (
                  <ActivityIndicator color={styles.driverActionText.color} />
                ) : (
                  <Text style={styles.driverActionText}>{currentAction}</Text>
                )}
              </Pressable>
            )}
          </View>
        ) : (
          <Text style={styles.driverEmptyText}>Loading your current ride…</Text>
        )
      ) : (
        <>
          <Text style={styles.driverSectionLabel}>AVAILABLE REQUESTS</Text>
          {pendingRides.length === 0 ? (
            <Text style={styles.driverEmptyText}>
              No ride requests right now. New requests will appear here.
            </Text>
          ) : (
            <View style={styles.driverRideList}>
              {pendingRides.map(ride => (
                <View key={ride.rideId} style={styles.driverRideCard}>
                  <Text style={styles.driverRideDestination}>
                    {ride.destination}
                  </Text>
                  <Text style={styles.driverRideDetails}>
                    {rideTypeNames[ride.rideType]} · {formatFare(ride.farePaise)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Accept ride to ${ride.destination}`}
                    disabled={busyRideId !== null}
                    onPress={() =>
                      runRideAction(ride, () => acceptRide(ride.rideId, driverProfile))
                    }
                    style={styles.driverActionButton}
                  >
                    {busyRideId === ride.rideId ? (
                      <ActivityIndicator
                        color={styles.driverActionText.color}
                      />
                    ) : (
                      <Text style={styles.driverActionText}>Accept ride</Text>
                    )}
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

export default DriverScreen;
