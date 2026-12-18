import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';

function SmileIcon() {
  return <View style={styles.smileIcon}><View style={styles.smileEyeLeft} /><View style={styles.smileEyeRight} /><View style={styles.smileMouth} /></View>;
}

function PaperclipIcon() {
  return <View style={styles.paperclipIcon}><View style={styles.paperclipInner} /></View>;
}

function MicrophoneIcon() {
  return <View style={styles.micIcon}><View style={styles.micHead} /><View style={styles.micStem} /><View style={styles.micBase} /></View>;
}

export default function MessageComposer({ onSend, onTyping }: { onSend: (text: string, image?: string) => void; onTyping: (typing: boolean) => void }) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  async function pickImage() {
    const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, quality: 0.8 });
    const asset = result.assets?.[0];
    if (asset?.base64) onSend('', `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`);
  }
  function submit() { if (!text.trim()) return; onSend(text.trim()); setText(''); onTyping(false); }
  return <View style={styles.container}><Pressable accessibilityLabel="Emoji"><SmileIcon /></Pressable><Pressable onPress={pickImage} accessibilityLabel="Attach image"><PaperclipIcon /></Pressable><TextInput value={text} onChangeText={(value) => { setText(value); onTyping(Boolean(value)); }} placeholder={recording ? 'Recording voice message...' : 'Write a message...'} placeholderTextColor="#9aa5ad" style={styles.input} multiline editable={!recording} /><Pressable onPress={text.trim() ? submit : () => setRecording((current) => !current)} accessibilityLabel={recording ? 'Stop recording' : 'Record voice message'} style={[styles.send, recording && styles.recording]}>{text.trim() ? <Text style={styles.sendText}>➤</Text> : <MicrophoneIcon />}</Pressable></View>;
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingTop: 6, paddingBottom: 7, borderTopWidth: 1, borderTopColor: '#dfe7e5', backgroundColor: '#f0f2f5' },
  input: { flex: 1, maxHeight: 100, minHeight: 45, color: '#17202a', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 24, fontSize: 15 },
  send: { width: 45, height: 45, alignItems: 'center', justifyContent: 'center', borderRadius: 23, backgroundColor: '#00b894' },
  recording: { backgroundColor: '#e5484d' },
  sendText: { color: '#fff', fontSize: 21, fontWeight: '800' },
  smileIcon: { width: 20, height: 20, borderWidth: 1.8, borderColor: '#586873', borderRadius: 10, marginHorizontal: 4, position: 'relative' },
  smileEyeLeft: { position: 'absolute', width: 2, height: 2, borderRadius: 1, backgroundColor: '#586873', left: 5, top: 6 },
  smileEyeRight: { position: 'absolute', width: 2, height: 2, borderRadius: 1, backgroundColor: '#586873', right: 5, top: 6 },
  smileMouth: { position: 'absolute', width: 7, height: 4, borderBottomWidth: 1.5, borderColor: '#586873', borderRadius: 5, left: 5, top: 9 },
  paperclipIcon: { width: 20, height: 22, marginHorizontal: 4, transform: [{ rotate: '-42deg' }] },
  paperclipInner: { width: 11, height: 19, marginLeft: 4, borderWidth: 2, borderColor: '#586873', borderRadius: 7 },
  micIcon: { width: 20, height: 25, alignItems: 'center' },
  micHead: { width: 9, height: 14, borderRadius: 5, backgroundColor: '#fff' },
  micStem: { width: 14, height: 8, borderWidth: 1.8, borderTopWidth: 0, borderColor: '#fff', borderBottomLeftRadius: 9, borderBottomRightRadius: 9 },
  micBase: { width: 2, height: 4, backgroundColor: '#fff', marginTop: 1 },
});
