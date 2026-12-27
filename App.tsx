import React, { useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/AppNavigator';

function App() {
  const [walletBalance, setWalletBalance] = useState(42.8);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AppNavigator
        walletBalance={walletBalance}
        onAddFunds={() => setWalletBalance(value => value + 20)}
      />
    </SafeAreaProvider>
  );
}

export default App;
