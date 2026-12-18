import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { ApiMessage } from '../../models/chat';

export default function MessageBubble({ message, currentUserId }: { message: ApiMessage; currentUserId: string }) {
  const senderId = (message.sender as any)._id || message.sender.id;
  const mine = senderId === currentUserId;
  return <View style={[styles.bubble, mine ? styles.mine : styles.other]}>{message.image && message.image !== 'demo-image' ? <Image source={{ uri: message.image }} style={styles.image} /> : null}{message.text ? <Text style={styles.text}>{message.text}</Text> : message.image ? <Text style={styles.text}>Photo</Text> : null}<Text style={styles.time}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text></View>;
}

const styles = StyleSheet.create({ bubble: { maxWidth: '82%', marginBottom: 8, padding: 10, borderRadius: 14 }, mine: { alignSelf: 'flex-end', backgroundColor: '#d9fdd3', borderBottomRightRadius: 4 }, other: { alignSelf: 'flex-start', backgroundColor: '#fff', borderBottomLeftRadius: 4 }, text: { color: '#17202a', fontSize: 15 }, time: { color: '#71808a', fontSize: 10, marginTop: 5, textAlign: 'right' }, image: { width: 230, height: 170, borderRadius: 10, marginBottom: 5 }, });
