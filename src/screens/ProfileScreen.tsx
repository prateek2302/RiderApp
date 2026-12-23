import React from 'react';
import { Pressable, Text, View } from 'react-native';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';

export function ProfileScreen() {
  return (
    <View>
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title={'Make yourself\nat home.'}
        subtitle="All the details that make it yours."
      />
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>AM</Text>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.profileName}>Alex Morgan</Text>
          <Text style={styles.profileEmail}>alex.morgan@email.com</Text>
        </View>
        <View style={styles.profileRating}>
          <Text style={styles.profileStar}>★</Text>
          <Text style={styles.profileRatingText}>4.9</Text>
        </View>
      </View>
      <Text style={styles.profileSectionTitle}>PREFERENCES</Text>
      <View style={styles.profileMenu}>
        {[
          {
            icon: '◉',
            title: 'Personal details',
            detail: 'Name, phone and email',
          },
          {
            icon: '⌖',
            title: 'Saved places',
            detail: 'Home, work and favorites',
          },
          {
            icon: '♧',
            title: 'Ride preferences',
            detail: 'Make every trip your own',
          },
          {
            icon: '?',
            title: 'Help & support',
            detail: 'We’re here when you need us',
          },
        ].map((item, index) => (
          <View key={item.title}>
            {index > 0 && <View style={styles.profileDivider} />}
            <Pressable accessibilityRole="button" style={styles.profileMenuRow}>
              <View style={styles.profileMenuIcon}>
                <Text style={styles.profileMenuGlyph}>{item.icon}</Text>
              </View>
              <View style={styles.profileMenuCopy}>
                <Text style={styles.profileMenuTitle}>{item.title}</Text>
                <Text style={styles.profileMenuDetail}>{item.detail}</Text>
              </View>
              <Text style={styles.profileMenuArrow}>›</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Text style={styles.profileFooter}>RIDER APP · VERSION 2.4.1</Text>
    </View>
  );
}

export default ProfileScreen;
