import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { ApiMessage } from '../../models/chat';

export default function MessageBubble({ message, currentUserId }: { message: ApiMessage; currentUserId: string }) {
  const senderId = (message.sender as any)._id || message.sender.id;
  const mine = senderId === currentUserId;
  return <View style={[styles.bubble, mine ? styles.mine : styles.other]}>{message.image ? <Image source={{ uri: message.image }} style={styles.image} /> : null}{message.text ? <Text style={styles.text}>{message.text}</Text> : null}<Text style={styles.time}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text></View>;
}

const styles = StyleSheet.create({ bubble: { maxWidth: '82%', marginBottom: 8, padding: 10, borderRadius: 14 }, mine: { alignSelf: 'flex-end', backgroundColor: '#19645f', borderBottomRightRadius: 4 }, other: { alignSelf: 'flex-start', backgroundColor: '#1c3039', borderBottomLeftRadius: 4 }, text: { color: '#fff', fontSize: 16 }, time: { color: '#a7c1c5', fontSize: 10, marginTop: 5, textAlign: 'right' }, image: { width: 230, height: 170, borderRadius: 10, marginBottom: 5 }, });
