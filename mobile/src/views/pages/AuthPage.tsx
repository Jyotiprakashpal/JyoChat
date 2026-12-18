import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthMode } from '../../models/auth';
import { Brand, PrimaryButton } from '../components/Primitives';

type Props = {
  mode: AuthMode;
  loading: boolean;
  error: string;
  notice: string;
  name: string;
  email: string;
  password: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: () => void;
};

export default function AuthPage({ mode, loading, error, notice, name, email, password, onNameChange, onEmailChange, onPasswordChange, onModeChange, onSubmit }: Props) {
  const register = mode === 'register';
  const [showPassword, setShowPassword] = useState(false);
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0} style={styles.keyboard}>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.container}>
          <View style={styles.brandWrap}><Brand /></View>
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
            <View style={styles.passwordField}>
              <TextInput value={password} onChangeText={onPasswordChange} secureTextEntry={!showPassword} placeholder="Password" placeholderTextColor="#8497a2" style={styles.passwordInput} />
              <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword((visible) => !visible)} style={styles.eyeButton}>
                <Text style={styles.eye}>{showPassword ? '◉' : '◎'}</Text>
              </Pressable>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            <PrimaryButton label={loading ? 'Please wait...' : register ? 'Create account' : 'Sign in'} disabled={loading} onPress={onSubmit} />
            <Text style={styles.switch}>{register ? 'Already have an account? ' : 'New to JyoChat? '}<Text onPress={() => onModeChange(register ? 'login' : 'register')} style={styles.link}>{register ? 'Sign in' : 'Create account'}</Text></Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#0d151c' }, keyboard: { flex: 1 }, container: { flexGrow: 1, justifyContent: 'center', padding: 24 }, brandWrap: { alignItems: 'center' }, tagline: { color: '#8497a2', textAlign: 'center', marginTop: 8, marginBottom: 28, fontSize: 15 }, tabs: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: '#192a34', marginBottom: 16 }, tab: { flex: 1, textAlign: 'center', color: '#8497a2', padding: 12, borderRadius: 10 }, activeTab: { color: '#07151a', backgroundColor: '#52dbc1', fontWeight: '800' }, card: { gap: 14, padding: 20, backgroundColor: '#14212b', borderRadius: 20, borderWidth: 1, borderColor: '#263b48' }, eyebrow: { color: '#52dbc1', fontSize: 11, letterSpacing: 1.5 }, title: { color: '#fff', fontSize: 26, fontWeight: '800', marginBottom: 4 }, input: { color: '#fff', backgroundColor: '#101b23', borderWidth: 1, borderColor: '#2d4654', borderRadius: 12, padding: 14 }, passwordField: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#101b23', borderWidth: 1, borderColor: '#2d4654', borderRadius: 12 }, passwordInput: { flex: 1, color: '#fff', padding: 14 }, eyeButton: { paddingHorizontal: 14, paddingVertical: 12 }, eye: { color: '#63dfc7', fontSize: 20 }, error: { color: '#ff9c9c' }, notice: { color: '#63dfc7' }, switch: { color: '#8497a2', textAlign: 'center', marginTop: 4 }, link: { color: '#52dbc1', fontWeight: '700' } });
