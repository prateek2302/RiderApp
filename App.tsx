import React, { useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/AppNavigator';
import LoginScreen, { LoginRole } from './src/screens/LoginScreen';

function App() {
  const [loginRole, setLoginRole] = useState<LoginRole | null>(null);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {loginRole ? (
        <AppNavigator
          role={loginRole}
          onLogout={() => setLoginRole(null)}
        />
      ) : (
        <LoginScreen onLogin={setLoginRole} />
      )}
    </SafeAreaProvider>
  );
}

export default App;
