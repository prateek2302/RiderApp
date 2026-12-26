import React, { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import PageHeading from '../components/PageHeading';
import { styles } from '../styles';
import { LoginRole } from './LoginScreen';

type ProfileSection =
  | 'Personal details'
  | 'Saved places'
  | 'Ride preferences'
  | 'Help & support';

const profileSections: {
  icon: string;
  title: ProfileSection;
  detail: string;
}[] = [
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
];

export function ProfileScreen({
  role,
  onLogout,
}: {
  role: LoginRole;
  onLogout: () => void;
}) {
  const isRider = role === 'Rider';
  const [activeSection, setActiveSection] = useState<ProfileSection | null>(
    null,
  );
  const [name, setName] = useState('Alex Morgan');
  const [phone, setPhone] = useState('(555) 012-3456');
  const [email, setEmail] = useState('alex.morgan@email.com');
  const [places, setPlaces] = useState({
    Home: 'Brooklyn, NY',
    Work: 'Manhattan, NY',
    Favorite: '',
  });
  const [preferences, setPreferences] = useState({
    quietRide: false,
    coolTemperature: false,
    extraLuggage: false,
  });
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  const updatePlace = (place: keyof typeof places, value: string) => {
    setPlaces(current => ({ ...current, [place]: value }));
  };
  const preferenceOptions: {
    key: keyof typeof preferences;
    title: string;
    detail: string;
  }[] = [
    {
      key: 'quietRide',
      title: 'Quiet ride',
      detail: 'Prefer a peaceful trip',
    },
    {
      key: 'coolTemperature',
      title: 'Cool temperature',
      detail: 'Keep the cabin cool',
    },
    {
      key: 'extraLuggage',
      title: 'Extra luggage',
      detail: 'Let your driver know',
    },
  ];

  const renderField = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    keyboardType: 'default' | 'email-address' | 'phone-pad' = 'default',
  ) => (
    <View style={styles.profileDetailField} key={label}>
      <Text style={styles.profileDetailLabel}>{label.toUpperCase()}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        style={styles.profileDetailInput}
        value={value}
      />
    </View>
  );

  const renderSection = () => {
    switch (activeSection) {
      case 'Personal details':
        return (
          <View style={styles.profileDetailCard}>
            {renderField('Full name', name, setName)}
            {renderField('Phone number', phone, setPhone, 'phone-pad')}
            {renderField('Email address', email, setEmail, 'email-address')}
          </View>
        );
      case 'Saved places':
        return (
          <View style={styles.profileDetailCard}>
            {(
              [
                ['Home', 'Home address'],
                ['Work', 'Work address'],
                ['Favorite', 'Favorite place'],
              ] as const
            ).map(([place, label]) =>
              renderField(label, places[place], value =>
                updatePlace(place, value),
              ),
            )}
          </View>
        );
      case 'Ride preferences':
        return (
          <View style={styles.profileDetailCard}>
            {preferenceOptions.map(item => (
              <View key={item.key} style={styles.profilePreferenceRow}>
                <View style={styles.profilePreferenceCopy}>
                  <Text style={styles.profilePreferenceTitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.profilePreferenceDetail}>
                    {item.detail}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel={item.title}
                  onValueChange={value =>
                    setPreferences(current => ({
                      ...current,
                      [item.key]: value,
                    }))
                  }
                  trackColor={{ false: '#DDE3DC', true: '#AFC966' }}
                  thumbColor={preferences[item.key] ? '#24483D' : '#FFFFFF'}
                  value={preferences[item.key]}
                />
              </View>
            ))}
          </View>
        );
      case 'Help & support':
        return (
          <View style={styles.profileDetailCard}>
            <Text style={styles.supportIntro}>
              Browse quick answers to common questions. Support contact options
              are not configured in this prototype yet.
            </Text>
            {[
              {
                question: 'How do I update a saved place?',
                answer:
                  'Open Saved places from your profile and edit the address field you want to change.',
              },
              {
                question: 'Where can I review a past ride?',
                answer:
                  'Your completed and upcoming rides are available in the Activity tab.',
              },
              {
                question: 'How can I get more help?',
                answer:
                  'Contact options are not configured in this prototype yet. For a trip question, keep your ride date and route details handy.',
              },
            ].map(item => {
              const isOpen = openQuestion === item.question;
              return (
                <View key={item.question}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.question}
                    accessibilityState={{ expanded: isOpen }}
                    onPress={() =>
                      setOpenQuestion(isOpen ? null : item.question)
                    }
                    style={styles.supportQuestion}
                  >
                    <Text style={styles.supportQuestionText}>
                      {item.question}
                    </Text>
                    <Text style={styles.supportQuestionArrow}>
                      {isOpen ? '−' : '+'}
                    </Text>
                  </Pressable>
                  {isOpen && (
                    <Text style={styles.supportAnswer}>{item.answer}</Text>
                  )}
                </View>
              );
            })}
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View>
      {activeSection && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
          onPress={() => setActiveSection(null)}
          style={styles.profileBackButton}
        >
          <Text style={styles.profileBackArrow}>‹</Text>
          <Text style={styles.profileBackText}>Profile</Text>
        </Pressable>
      )}
      <PageHeading
        eyebrow={
          activeSection
            ? activeSection.toUpperCase()
            : isRider
            ? 'RIDER ACCOUNT'
            : 'YOUR ACCOUNT'
        }
        title={
          activeSection ??
          (isRider ? 'Every mile,\nyours.' : 'Make yourself\nat home.')
        }
        subtitle={
          activeSection
            ? activeSection === 'Personal details'
              ? 'Update your name and contact information.'
              : activeSection === 'Saved places'
              ? 'Keep your home, work, and favorite addresses handy.'
              : activeSection === 'Ride preferences'
              ? 'Set the details that make each ride comfortable.'
              : 'Browse answers to common questions.'
            : isRider
            ? 'Vehicle, documents, and rider preferences.'
            : 'All the details that make it yours.'
        }
      />
      {activeSection ? (
        renderSection()
      ) : (
        <>
          <View style={styles.profileCard}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>AM</Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.profileName}>{name}</Text>
              <Text style={styles.profileEmail}>{email}</Text>
            </View>
            <View style={styles.profileRating}>
              <Text style={styles.profileStar}>★</Text>
              <Text style={styles.profileRatingText}>4.9</Text>
            </View>
          </View>
          <Text style={styles.profileSectionTitle}>PREFERENCES</Text>
          <View style={styles.profileMenu}>
            {profileSections.map((item, index) => (
              <View key={item.title}>
                {index > 0 && <View style={styles.profileDivider} />}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.title}`}
                  onPress={() => setActiveSection(item.title)}
                  style={styles.profileMenuRow}
                >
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log out"
            onPress={onLogout}
            style={styles.logoutButton}
          >
            <Text style={styles.logoutButtonText}>Log out</Text>
          </Pressable>
          <Text style={styles.profileFooter}>RIDER APP · VERSION 2.4.1</Text>
        </>
      )}
    </View>
  );
}

export default ProfileScreen;
