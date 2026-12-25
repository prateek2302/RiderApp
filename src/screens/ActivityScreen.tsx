import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';
import { LoginRole } from './LoginScreen';

export function ActivityScreen({
  role,
  onBookRide,
}: {
  role: LoginRole;
  onBookRide: () => void;
}) {
  const isRider = role === 'Rider';
  const [filter, setFilter] = useState<'Past' | 'Upcoming'>('Past');
  const trips =
    filter === 'Past'
      ? [
          {
            date: 'TODAY · 10:42 AM',
            from: 'The Hoxton',
            to: 'The High Line',
            price: '$14.20',
            kind: 'Comfort',
          },
          {
            date: 'MON, OCT 23 · 8:16 PM',
            from: 'Soho House',
            to: 'Home · Brooklyn',
            price: '$21.60',
            kind: 'XL',
          },
          {
            date: 'SUN, OCT 22 · 2:05 PM',
            from: 'Union Square',
            to: 'Little Island',
            price: '$8.50',
            kind: 'Bike',
          },
        ]
      : [
          {
            date: 'TOMORROW · 9:15 AM',
            from: 'Home · Brooklyn',
            to: 'JFK Airport',
            price: '$38.40',
            kind: 'Comfort',
          },
        ];

  return (
    <View>
      <PageHeading
        eyebrow={isRider ? 'YOUR TRIPS' : 'YOUR JOURNEYS'}
        title={isRider ? 'Miles that\nadd up.' : 'Every ride,\nin one place.'}
        subtitle={
          isRider
            ? 'Review your completed and upcoming trips.'
            : 'The little moments that move you.'
        }
      />
      <View style={styles.filterBar}>
        {(['Past', 'Upcoming'] as const).map(item => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === item }}
            key={item}
            onPress={() => setFilter(item)}
            style={[
              styles.filterButton,
              filter === item && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filter === item && styles.filterTextActive,
              ]}
            >
              {item} rides
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.tripList}>
        {trips.map(trip => (
          <View key={trip.date} style={styles.tripCard}>
            <View style={styles.tripTopLine}>
              <Text style={styles.tripDate}>{trip.date}</Text>
              <Text style={styles.tripPrice}>{trip.price}</Text>
            </View>
            <View style={styles.tripRoute}>
              <View style={styles.tripRouteRail}>
                <View style={styles.tripOriginDot} />
                <View style={styles.tripRouteDash} />
                <View style={styles.tripDestinationDot} />
              </View>
              <View style={styles.tripPlaces}>
                <Text style={styles.tripPlace}>{trip.from}</Text>
                <Text style={styles.tripPlace}>{trip.to}</Text>
              </View>
              <View style={styles.tripTypePill}>
                <Text style={styles.tripType}>{trip.kind}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onBookRide}
        style={styles.outlineAction}
      >
        <Text style={styles.outlineActionText}>＋ Book another ride</Text>
      </Pressable>
    </View>
  );
}

export default ActivityScreen;
