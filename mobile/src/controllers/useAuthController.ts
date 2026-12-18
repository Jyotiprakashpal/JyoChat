import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../services/api';
import type { AuthMode, AuthSession } from '../models/auth';

const SESSION_KEY = '@jyochat/session';

export function useAuthController() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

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
      setNotice('');
      if (mode === 'register') {
        await authApi.register(name, email, password);
        setMode('login');
        setName('');
        setPassword('');
        setNotice('Account created. Please sign in to continue.');
        return;
      }
      const next = await authApi.login(email, password);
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

  return { session, mode, loading, error, notice, name, email, password, setName, setEmail, setPassword, setMode, submit, logout, restoreSession };
}
