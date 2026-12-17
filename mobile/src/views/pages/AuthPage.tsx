import React from 'react';
import { KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AuthMode } from '../../models/auth';
import { Brand, PrimaryButton } from '../components/Primitives';

type Props = {
  mode: AuthMode;
  loading: boolean;
  error: string;
  name: string;
  email: string;
  password: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: () => void;
};

export default function AuthPage({ mode, loading, error, name, email, password, onNameChange, onEmailChange, onPasswordChange, onModeChange, onSubmit }: Props) {
  const register = mode === 'register';
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <Brand />
        <Text style={styles.tagline}>Private conversations. Beautifully simple.</Text>
        <View style={styles.tabs}>
          <Text onPress={() => onModeChange('login')} style={[styles.tab, !register && styles.activeTab]}>Sign in</Text>
          <Text onPress={() => onModeChange('register')} style={[styles.tab, register && styles.activeTab]}>Create account</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>{register ? 'JOIN JYOCHAT' : 'WELCOME BACK'}</Text>
          <Text style={styles.title}>{register ? 'Create your account' : 'Sign in to JyoChat'}</Text>
          {register && <TextInput value={name} onChangeText={onNameChange} placeholder="Full name" placeholderTextColor="#8497a2" style={styles.input} />}
          <TextInput value={email} onChangeText={onEmailChange} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" placeholderTextColor="#8497a2" style={styles.input} />
          <TextInput value={password} onChangeText={onPasswordChange} secureTextEntry placeholder="Password" placeholderTextColor="#8497a2" style={styles.input} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <PrimaryButton label={loading ? 'Please wait...' : register ? 'Create account' : 'Sign in'} disabled={loading} onPress={onSubmit} />
          <Text style={styles.switch}>{register ? 'Already have an account? ' : 'New to JyoChat? '}<Text onPress={() => onModeChange(register ? 'login' : 'register')} style={styles.link}>{register ? 'Sign in' : 'Create account'}</Text></Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#0d151c' }, container: { flex: 1, justifyContent: 'center', padding: 24 }, tagline: { color: '#8497a2', marginTop: 8, marginBottom: 28, fontSize: 15 }, tabs: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: '#192a34', marginBottom: 16 }, tab: { flex: 1, textAlign: 'center', color: '#8497a2', padding: 12, borderRadius: 10 }, activeTab: { color: '#07151a', backgroundColor: '#52dbc1', fontWeight: '800' }, card: { gap: 14, padding: 20, backgroundColor: '#14212b', borderRadius: 20, borderWidth: 1, borderColor: '#263b48' }, eyebrow: { color: '#52dbc1', fontSize: 11, letterSpacing: 1.5 }, title: { color: '#fff', fontSize: 26, fontWeight: '800', marginBottom: 4 }, input: { color: '#fff', backgroundColor: '#101b23', borderWidth: 1, borderColor: '#2d4654', borderRadius: 12, padding: 14 }, error: { color: '#ff9c9c' }, switch: { color: '#8497a2', textAlign: 'center', marginTop: 4 }, link: { color: '#52dbc1', fontWeight: '700' } });
