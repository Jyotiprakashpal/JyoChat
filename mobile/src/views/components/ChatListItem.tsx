import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Conversation } from '../../models/chat';
import { Avatar } from './Primitives';

export default function ChatListItem({ conversation, currentUserId, onPress }: { conversation: Conversation; currentUserId: string; onPress: () => void }) {
  const other = conversation.participants.find((user) => (user as any)._id !== currentUserId && user.id !== currentUserId);
  return <Pressable onPress={onPress} style={styles.row}><View style={styles.avatarWrap}><Avatar user={other} /></View><View style={styles.copy}><View style={styles.line}><Text numberOfLines={1} style={styles.name}>{other?.name || other?.username || 'Conversation'}</Text><Text style={styles.time}>{conversation.lastMessage ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text></View><Text numberOfLines={1} style={styles.preview}>{conversation.lastMessage?.text || (conversation.lastMessage?.image ? 'Photo' : 'Start a conversation')}</Text></View></Pressable>;
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#e5e8ea', backgroundColor: '#fff' }, avatarWrap: { marginRight: 10 }, copy: { flex: 1 }, line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, name: { color: '#111b21', fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 }, time: { color: '#667781', fontSize: 11 }, preview: { color: '#667781', marginTop: 5, fontSize: 13 }, });
