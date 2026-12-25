import React, { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from '../styles';

export type LoginRole = 'Customer' | 'Rider';

type LoginScreenProps = {
  onLogin: (role: LoginRole) => void;
};

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<LoginRole>('Customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canContinue = email.trim().length > 0 && password.length > 0;

  return (
    <View
      style={[
        styles.loginScreen,
        { paddingTop: Math.max(insets.top, 18), paddingBottom: insets.bottom },
      ]}
    >
      <View style={styles.loginBrand}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>r.</Text>
        </View>
        <Text style={styles.brandName}>rider</Text>
      </View>

      <View style={styles.loginContent}>
        <View style={styles.loginHeading}>
          <Text style={styles.loginEyebrow}>WELCOME BACK</Text>
          <Text style={styles.loginTitle}>
            {role === 'Customer'
              ? 'Ready when\nyou are.'
              : 'Let’s get you\nmoving.'}
          </Text>
          <Text style={styles.loginSubtitle}>
            {role === 'Customer'
              ? 'Sign in to book your next ride.'
              : 'Sign in to view trips and start driving.'}
          </Text>
        </View>

        <View style={styles.roleSwitch}>
          {(['Customer', 'Rider'] as const).map(option => {
            const isActive = role === option;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Login as ${option}`}
                accessibilityState={{ selected: isActive }}
                key={option}
                onPress={() => setRole(option)}
                style={[
                  styles.roleOption,
                  isActive && styles.roleOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.roleOptionText,
                    isActive && styles.roleOptionTextActive,
                  ]}
                >
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.loginForm}>
          <View style={styles.loginField}>
            <Text style={styles.loginFieldLabel}>EMAIL ADDRESS</Text>
            <TextInput
              accessibilityLabel="Email address"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor="#AAB3AD"
              style={styles.loginInput}
              value={email}
            />
          </View>
          <View style={styles.loginField}>
            <View style={styles.loginPasswordHeading}>
              <Text style={styles.loginFieldLabel}>PASSWORD</Text>
              <Pressable accessibilityRole="button">
                <Text style={styles.loginForgotText}>Forgot?</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Password"
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#AAB3AD"
              secureTextEntry
              style={styles.loginInput}
              value={password}
            />
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue login"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={() => onLogin(role)}
          style={[
            styles.loginButton,
            !canContinue && styles.loginButtonDisabled,
          ]}
        >
          <Text style={styles.loginButtonText}>
            Continue as {role}
          </Text>
          <Text style={styles.loginButtonArrow}>↗</Text>
        </Pressable>

        <Pressable accessibilityRole="button" style={styles.loginSignup}>
          <Text style={styles.loginSignupText}>
            New here? <Text style={styles.loginSignupLink}>Create account</Text>
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
