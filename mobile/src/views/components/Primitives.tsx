import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AuthUser } from '../../models/auth';

export function Brand() { return <Text style={styles.brand}>◉ JyoChat</Text>; }

export function Avatar({ user, size = 46 }: { user?: Partial<AuthUser> | null; size?: number }) {
  const label = (user?.name || user?.username || 'U').slice(0, 1).toUpperCase();
  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}><Text style={styles.avatarText}>{label}</Text></View>;
}

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export const styles = StyleSheet.create({
  brand: { color: '#52dbc1', fontSize: 28, fontWeight: '800' },
  avatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#2b6d72' },
  avatarText: { color: '#e5fffb', fontSize: 18, fontWeight: '800' },
  button: { minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#52dbc1', paddingHorizontal: 20 },
  buttonText: { color: '#07151a', fontSize: 16, fontWeight: '800' },
  disabled: { opacity: 0.5 },
});
