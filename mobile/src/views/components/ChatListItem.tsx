import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Conversation } from '../../models/chat';
import { Avatar } from './Primitives';

export default function ChatListItem({ conversation, currentUserId, onPress }: { conversation: Conversation; currentUserId: string; onPress: () => void }) {
  const other = conversation.participants.find((user) => (user as any)._id !== currentUserId && user.id !== currentUserId);
  return <Pressable onPress={onPress} style={styles.row}><Avatar user={other} /><View style={styles.copy}><View style={styles.line}><Text style={styles.name}>{other?.name || other?.username || 'Conversation'}</Text><Text style={styles.time}>{conversation.lastMessage ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text></View><Text numberOfLines={1} style={styles.preview}>{conversation.lastMessage?.text || (conversation.lastMessage?.image ? 'Photo' : 'Start a conversation')}</Text></View></Pressable>;
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#192a34' }, copy: { flex: 1 }, line: { flexDirection: 'row', justifyContent: 'space-between' }, name: { color: '#fff', fontSize: 16, fontWeight: '700' }, time: { color: '#8497a2', fontSize: 12 }, preview: { color: '#8497a2', marginTop: 5 }, });
