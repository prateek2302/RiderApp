import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';

export default function RiderScreen() {
  const [isOnline, setIsOnline] = useState(false);

  return (
    <View>
      <PageHeading
        eyebrow="RIDER HOME"
        title={'Good morning,\nJordan.'}
        subtitle="Your next trip could be right around the corner."
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isOnline ? 'Go offline' : 'Go online'}
        accessibilityState={{ selected: isOnline }}
        onPress={() => setIsOnline(current => !current)}
        style={[
          styles.riderStatusCard,
          isOnline && styles.riderStatusCardOnline,
        ]}
      >
        <View>
          <Text
            style={[
              styles.riderStatusLabel,
              isOnline && styles.riderStatusLabelOnline,
            ]}
          >
            {isOnline ? 'YOU ARE ONLINE' : 'YOU ARE OFFLINE'}
          </Text>
          <Text
            style={[
              styles.riderStatusTitle,
              isOnline && styles.riderStatusTitleOnline,
            ]}
          >
            {isOnline ? 'Waiting for trips' : 'Ready to start?'}
          </Text>
        </View>
        <View
          style={[
            styles.riderStatusToggle,
            isOnline && styles.riderStatusToggleOnline,
          ]}
        >
          <View
            style={[
              styles.riderStatusThumb,
              isOnline && styles.riderStatusThumbOnline,
            ]}
          />
        </View>
      </Pressable>

      <View style={styles.riderStatsRow}>
        <View style={styles.riderStatCard}>
          <Text style={styles.riderStatLabel}>TODAY'S EARNINGS</Text>
          <Text style={styles.riderStatValue}>$128.40</Text>
          <Text style={styles.riderStatDetail}>8 trips · 4h 32m</Text>
        </View>
        <View style={styles.riderStatCard}>
          <Text style={styles.riderStatLabel}>RATING</Text>
          <Text style={styles.riderStatValue}>4.9 ★</Text>
          <Text style={styles.riderStatDetail}>Top 12% this week</Text>
        </View>
      </View>

      <View style={styles.riderRequestCard}>
        <View style={styles.riderRequestHeader}>
          <View>
            <Text style={styles.riderRequestLabel}>NEXT BEST AREA</Text>
            <Text style={styles.riderRequestTitle}>West Chelsea</Text>
          </View>
          <Text style={styles.riderRequestDistance}>3 min</Text>
        </View>
        <View style={styles.riderRoute}>
          <View style={styles.riderRouteDot} />
          <View style={styles.riderRouteLine} />
          <View style={styles.riderRouteDotEnd} />
        </View>
        <View style={styles.riderRouteCopy}>
          <View>
            <Text style={styles.riderRouteLabel}>PICKUP ESTIMATE</Text>
            <Text style={styles.riderRouteValue}>Chelsea Market</Text>
          </View>
          <Text style={styles.riderFare}>$18.60</Text>
        </View>
      </View>
    </View>
  );
}
