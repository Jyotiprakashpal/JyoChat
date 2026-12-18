import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthController } from './src/controllers/useAuthController';
import AuthPage from './src/views/pages/AuthPage';
import ChatAppView from './src/views/pages/ChatAppView';

export default function App() {
  const auth = useAuthController();
  useEffect(() => { auth.restoreSession(); }, []);
  return <SafeAreaProvider><StatusBar barStyle="light-content" backgroundColor="#0b151c" />{auth.session ? <ChatAppView session={auth.session} onLogout={auth.logout} /> : <AuthPage mode={auth.mode} loading={auth.loading} error={auth.error} notice={auth.notice} name={auth.name} email={auth.email} password={auth.password} onNameChange={auth.setName} onEmailChange={auth.setEmail} onPasswordChange={auth.setPassword} onModeChange={auth.setMode} onSubmit={auth.submit} />}</SafeAreaProvider>;
}
