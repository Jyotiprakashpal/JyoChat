import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../services/api';
import type { AuthMode, AuthSession } from '../models/auth';
import { devCredentials } from '../config/devCredentials';

const SESSION_KEY = '@jyochat/session';

export function useAuthController() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(__DEV__ && devCredentials.enabled ? devCredentials.email : '');
  const [password, setPassword] = useState(__DEV__ && devCredentials.enabled ? devCredentials.password : '');

  async function restoreSession() {
    const value = await AsyncStorage.getItem(SESSION_KEY);
    if (value) {
      setSession(JSON.parse(value));
    }
  }

  async function submit() {
    if (!email.includes('@')) return setError('Enter a valid email address.');
    if (mode === 'register' && name.trim().length < 2) return setError('Enter your name.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    try {
      setLoading(true);
      setError('');
      const next = mode === 'register' ? await authApi.register(name, email, password) : await authApi.login(email, password);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next));
      setSession(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
    setMode('login');
  }

  return { session, mode, loading, error, name, email, password, setName, setEmail, setPassword, setMode, submit, logout, restoreSession };
}
