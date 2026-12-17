import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';

export default function MessageComposer({ onSend, onTyping }: { onSend: (text: string, image?: string) => void; onTyping: (typing: boolean) => void }) {
  const [text, setText] = useState('');
  async function pickImage() {
    const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, quality: 0.8 });
    const asset = result.assets?.[0];
    if (asset?.base64) onSend('', `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`);
  }
  function submit() { if (!text.trim()) return; onSend(text.trim()); setText(''); onTyping(false); }
  return <View style={styles.container}><Pressable onPress={pickImage}><Text style={styles.attach}>＋</Text></Pressable><TextInput value={text} onChangeText={(value) => { setText(value); onTyping(Boolean(value)); }} placeholder="Write a message…" placeholderTextColor="#8497a2" style={styles.input} multiline /><Pressable onPress={submit} style={styles.send}><Text style={styles.sendText}>➤</Text></Pressable></View>;
}

const styles = StyleSheet.create({ container: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#253945', backgroundColor: '#101c24' }, attach: { color: '#52dbc1', fontSize: 28 }, input: { flex: 1, maxHeight: 100, color: '#fff', backgroundColor: '#192a34', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 }, send: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#52dbc1' }, sendText: { color: '#07151a', fontSize: 20, fontWeight: '800' }, });
