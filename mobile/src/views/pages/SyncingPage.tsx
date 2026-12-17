import React from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text } from 'react-native';
import { Brand } from '../components/Primitives';

export default function SyncingPage() { return <SafeAreaView style={styles.container}><Brand /><ActivityIndicator size="large" color="#52dbc1" /><Text style={styles.title}>Your conversations are coming together.</Text><Text style={styles.copy}>Securing your session</Text></SafeAreaView>; }
const styles = StyleSheet.create({ container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: '#0d151c', padding: 24 }, title: { color: '#fff', textAlign: 'center', fontSize: 24, fontWeight: '800' }, copy: { color: '#8497a2' } });
