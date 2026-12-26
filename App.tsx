import React, { useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/AppNavigator';
import LoginScreen, { LoginRole } from './src/screens/LoginScreen';

function App() {
  const [loginRole, setLoginRole] = useState<LoginRole | null>(null);
  const [walletBalance, setWalletBalance] = useState(42.8);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {loginRole ? (
        <AppNavigator
          role={loginRole}
          onLogout={() => setLoginRole(null)}
          walletBalance={walletBalance}
          onAddFunds={() => setWalletBalance(value => value + 20)}
        />
      ) : (
        <LoginScreen onLogin={setLoginRole} />
      )}
    </SafeAreaProvider>
  );
}

export default App;
