import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthSession } from '../../models/auth';
import type { TabId } from '../../models/chat';
import { useChatController } from '../../controllers/useChatController';
import ChatListItem from '../components/ChatListItem';
import MessageBubble from '../components/MessageBubble';
import MessageComposer from '../components/MessageComposer';
import { Avatar } from '../components/Primitives';

function PhoneIcon() {
  return <Text style={styles.phoneGlyph}>☎︎</Text>;
}

function VideoIcon() {
  return <View style={styles.videoIcon}><View style={styles.videoBody} /><View style={styles.videoLens} /></View>;
}

function BackIcon() {
  return <View style={styles.backIcon}><View style={styles.backTop} /><View style={styles.backBottom} /></View>;
}

function NavIcon({ type, active }: { type: TabId; active: boolean }) {
  const color = active ? '#008f72' : '#64748b';
  if (type === 'chats') {
    return <View style={[styles.navChatIcon, { borderColor: color }]}>
      <View style={[styles.navChatTail, { borderLeftColor: color }]} />
      <View style={[styles.navChatDot, { backgroundColor: color }]} />
      <View style={[styles.navChatDot, { backgroundColor: color }]} />
      <View style={[styles.navChatDot, { backgroundColor: color }]} />
    </View>;
  }
  if (type === 'contacts') {
    return <View style={styles.navContactsIcon}><View style={[styles.navPersonHead, { borderColor: color }]} /><View style={[styles.navPersonBody, { borderColor: color }]} /><View style={[styles.navPersonHeadSmall, { borderColor: color }]} /><View style={[styles.navPersonBodySmall, { borderColor: color }]} /></View>;
  }
  return <Text style={[styles.navSettingsIcon, { color }]}>⚙︎</Text>;
}

export default function ChatAppView({ session, onLogout }: { session: AuthSession; onLogout: () => void }) {
  const controller = useChatController(session);
  const [callMode, setCallMode] = useState<'voice' | 'video' | null>(null);
  const { tab, setTab, active, otherUser, messages } = controller;
  const tabs: TabId[] = ['chats', 'contacts', 'settings'];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');

  function openConversation(conversation: (typeof controller.conversations)[number]) {
    const other = conversation.participants.find((user) => (user as any)._id !== session.user.id && user.id !== session.user.id);
    if (other) controller.openConversation((other as any)._id || other.id);
  }

  if (active) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={[styles.safe, styles.chatSafe]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0} style={styles.keyboardAvoiding}>
          <View style={styles.chatHeader}>
            <Pressable accessibilityLabel="Back to chats" onPress={() => controller.setActive(null)} style={styles.backButton}>
              <BackIcon />
            </Pressable>
            <Avatar user={otherUser} size={42} />
            <View style={styles.headerCopy}>
              <Text numberOfLines={1} style={styles.headerTitle}>{otherUser?.name || otherUser?.username || 'Conversation'}</Text>
              <Text style={styles.online}>{controller.typing ? 'Typing...' : otherUser?.status === 'online' ? 'Online now' : `Last seen ${otherUser?.lastSeen || 'recently'}`}</Text>
            </View>
            <Pressable accessibilityLabel="Start voice call" onPress={() => setCallMode('voice')} style={styles.headerAction}><PhoneIcon /></Pressable>
            <Pressable accessibilityLabel="Start video call" onPress={() => setCallMode('video')} style={styles.headerAction}><VideoIcon /></Pressable>
            <Pressable accessibilityLabel="Conversation options" style={styles.moreButton}><Text style={styles.more}>•••</Text></Pressable>
          </View>
          <View style={styles.messageSurface}>
            <View pointerEvents="none" style={styles.dots}>{Array.from({ length: 260 }, (_, index) => <View key={index} style={styles.dot} />)}</View>
            <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={styles.messages} contentContainerStyle={styles.messageContent}>
              <View style={styles.todayPill}><Text style={styles.today}>Today</Text></View>
              {messages.length ? messages.map((message) => <MessageBubble key={message._id} message={message} currentUserId={session.user.id} />) : <View style={styles.emptyConversation}><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>▢</Text></View><Text style={styles.emptyTitle}>A fresh conversation</Text><Text style={styles.emptySubtitle}>Say hello to {otherUser?.name || otherUser?.username || 'your contact'}.</Text></View>}
            </ScrollView>
          </View>
          <MessageComposer onSend={controller.sendMessage} onTyping={controller.setTypingState} />
          {callMode && <View style={styles.callOverlay}><View style={styles.callCard}><View style={styles.callAvatar}><Avatar user={otherUser} size={96} /></View><Text style={styles.callLabel}>JyoChat {callMode} call</Text><Text style={styles.callName}>{otherUser?.name || otherUser?.username || 'Conversation'}</Text><Text style={styles.callStatus}>Calling...</Text><View style={styles.callControls}><Pressable accessibilityLabel="Mute microphone" style={styles.callControl}><Text style={styles.callControlText}>Mic</Text></Pressable>{callMode === 'video' && <Pressable accessibilityLabel="Turn off camera" style={styles.callControl}><Text style={styles.callControlText}>Video</Text></Pressable>}<Pressable accessibilityLabel="End call" onPress={() => setCallMode(null)} style={[styles.callControl, styles.endCall]}><Text style={styles.callControlText}>End</Text></Pressable></View></View></View>}
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safe, styles.homeSafe]}>
      <View style={styles.topBar}>
        <Text style={styles.homeBrand}>JyoChat</Text>
        <Pressable onPress={() => setTab('contacts')} accessibilityLabel="New message" style={styles.composeIcon}><Text style={styles.composeIconText}>⌕</Text></Pressable>
      </View>
      {tab === 'chats' && <>
        <View style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search messages" placeholderTextColor="#a8afc0" style={styles.searchInput} /></View>
        <View style={styles.filters}><Pressable onPress={() => setFilter('all')} style={[styles.filter, filter === 'all' && styles.activeFilter]}><Text style={[styles.filterText, filter === 'all' && styles.activeFilterText]}>All</Text></Pressable><Pressable onPress={() => setFilter('unread')} style={styles.filter}><Text style={styles.filterText}>Unread</Text><Text style={styles.filterCount}>6</Text></Pressable><Pressable onPress={() => setFilter('groups')} style={styles.filter}><Text style={styles.filterText}>Groups</Text></Pressable><Pressable onPress={() => setTab('contacts')} style={styles.addFilter}><Text style={styles.addFilterText}>＋</Text></Pressable></View>
      </>}

      <View style={styles.content}>
        {tab === 'chats' && <ScrollView contentContainerStyle={styles.listContent}>{(() => { const items = controller.conversations.filter((conversation) => { const other = conversation.participants.find((user) => (user as any)._id !== session.user.id && user.id !== session.user.id); const text = `${other?.name || other?.username || ''} ${conversation.lastMessage?.text || ''}`.toLowerCase(); const unread = conversation._id.includes('design') || conversation._id.includes('liam'); const group = conversation._id.includes('design'); return text.includes(query.toLowerCase()) && (filter === 'all' || (filter === 'unread' && unread) || (filter === 'groups' && group)); }); return items.length ? items.map((conversation) => <ChatListItem key={conversation._id} conversation={conversation} currentUserId={session.user.id} onPress={() => openConversation(conversation)} />) : <Text style={styles.emptyText}>No conversations found.</Text>; })()}</ScrollView>}
        {tab === 'contacts' && <ScrollView contentContainerStyle={styles.listContent}>{controller.users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase())).length ? controller.users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase())).map((user) => <Pressable key={user.id} style={styles.contact} onPress={() => controller.openConversation(user.id)}><Avatar user={user} /><View style={styles.contactCopy}><Text style={styles.contactName}>{user.name || user.username}</Text><Text style={styles.contactStatus}>{user.status === 'online' ? 'Online now' : 'Available on JyoChat'}</Text></View><Text style={styles.chevron}>›</Text></Pressable>) : <Text style={styles.emptyText}>No contacts found.</Text>}</ScrollView>}
        {tab === 'settings' && <ScrollView contentContainerStyle={styles.settings}><Avatar user={session.user} size={84} /><Text style={styles.settingsName}>{session.user.name}</Text><Text style={styles.muted}>{session.user.email}</Text><Pressable onPress={onLogout} style={styles.logoutButton}><Text style={styles.logoutButtonText}>Sign out</Text></Pressable></ScrollView>}
      </View>
      <View style={styles.tabs}>{tabs.map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: tab === item }} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.selectedTab]}><NavIcon type={item} active={tab === item} /><Text style={[styles.tabText, tab === item && styles.selectedText]}>{item[0].toUpperCase() + item.slice(1)}</Text></Pressable>)}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b151c' },
  chatSafe: { backgroundColor: '#eeeae2' },
  keyboardAvoiding: { flex: 1 },
  callOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 20, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(10, 20, 28, 0.72)' },
  callCard: { width: '100%', maxWidth: 340, alignItems: 'center', padding: 28, borderRadius: 26, backgroundColor: '#f6fbfa' },
  callAvatar: { padding: 6, borderRadius: 60, backgroundColor: '#d9fdd3' },
  callLabel: { color: '#667781', marginTop: 22, fontSize: 12 },
  callName: { color: '#111b21', marginTop: 8, fontSize: 24, fontWeight: '800' },
  callStatus: { color: '#00a884', marginTop: 8, fontSize: 14 },
  callControls: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28 },
  callControl: { minWidth: 62, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', borderRadius: 22, backgroundColor: '#d9fdd3' },
  callControlText: { color: '#008f72', fontWeight: '700' },
  endCall: { backgroundColor: '#d93025' },
  homeSafe: { backgroundColor: '#f0f2f5' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, backgroundColor: '#fff' },
  homeBrand: { color: '#111b21', fontSize: 24, fontWeight: '800' },
  composeIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00a884', shadowColor: '#008f72', shadowOpacity: 0.2, shadowRadius: 5, elevation: 3 },
  composeIconText: { color: '#fff', fontSize: 27, transform: [{ rotate: '-35deg' }] },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logout: { color: '#63dfc7', fontWeight: '700', fontSize: 13 },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 14 },
  pageTitle: { color: '#f5fbfc', fontSize: 28, fontWeight: '800' },
  pageSubtitle: { color: '#8497a2', marginTop: 4, fontSize: 13 },
  composeButton: { backgroundColor: '#184f4e', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12 },
  composeText: { color: '#72e6d0', fontWeight: '700', fontSize: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, marginVertical: 10, paddingHorizontal: 14, height: 45, backgroundColor: '#fff', borderRadius: 9, borderWidth: 0, shadowColor: '#59636a', shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  searchIcon: { color: '#a8afc0', fontSize: 25, marginRight: 9 },
  searchInput: { flex: 1, color: '#17203c', fontSize: 16 },
  filters: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, marginBottom: 9, padding: 4, backgroundColor: '#fff', borderRadius: 9, borderWidth: 0 },
  filter: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, gap: 7 },
  activeFilter: { backgroundColor: '#d9fdd3' },
  filterText: { color: '#3b4a52', fontSize: 14, fontWeight: '600' },
  activeFilterText: { color: '#008f72' },
  filterCount: { color: '#5f6680', fontSize: 12 },
  addFilter: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: '#8ed9c7', marginLeft: 4 },
  addFilterText: { color: '#00a884', fontSize: 24, lineHeight: 25 },
  content: { flex: 1 },
  listContent: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 16 },
  contact: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, paddingHorizontal: 14, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: '#e1e7eb', backgroundColor: '#fff' },
  contactCopy: { flex: 1, marginLeft: 12 },
  contactName: { color: '#111b21', fontSize: 16, fontWeight: '700' },
  contactStatus: { color: '#667781', marginTop: 4, fontSize: 13 },
  chevron: { color: '#00a884', fontSize: 28, fontWeight: '500', paddingHorizontal: 4 },
  tabs: { flexDirection: 'row', marginHorizontal: 12, marginBottom: 10, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 5, gap: 6, borderRadius: 12, borderWidth: 1, borderColor: '#d9dfe2', backgroundColor: '#fff', shadowColor: '#59636a', shadowOpacity: 0.08, shadowRadius: 5, elevation: 2 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
  selectedTab: { backgroundColor: '#d9fdd3', borderRadius: 10 },
  tabText: { color: '#28334b', fontSize: 12, fontWeight: '600' },
  selectedText: { color: '#008f72', fontWeight: '800' },
  navChatIcon: { width: 24, height: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: 2, borderRadius: 7, marginBottom: 5 },
  navChatTail: { position: 'absolute', left: 2, bottom: -5, width: 0, height: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopColor: 'transparent', borderRightColor: 'transparent' },
  navChatDot: { width: 3, height: 3, borderRadius: 2 },
  navContactsIcon: { width: 25, height: 20, marginBottom: 2 },
  navPersonHead: { position: 'absolute', left: 2, top: 0, width: 8, height: 8, borderWidth: 1.8, borderRadius: 4 },
  navPersonBody: { position: 'absolute', left: 0, bottom: 0, width: 13, height: 9, borderWidth: 1.8, borderRadius: 7 },
  navPersonHeadSmall: { position: 'absolute', right: 2, top: 3, width: 7, height: 7, borderWidth: 1.6, borderRadius: 4 },
  navPersonBodySmall: { position: 'absolute', right: 0, bottom: 1, width: 11, height: 8, borderWidth: 1.6, borderRadius: 6 },
  navSettingsIcon: { fontSize: 22, lineHeight: 23, marginBottom: 2 },
  chatHeader: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 7, backgroundColor: '#f6fbfa', borderBottomWidth: 1, borderColor: '#dfe7e5', elevation: 2 },
  backButton: { width: 32, height: 42, alignItems: 'center', justifyContent: 'center', marginRight: 3 },
  backIcon: { width: 22, height: 22, justifyContent: 'center' },
  backTop: { position: 'absolute', left: 2, top: 5, width: 14, height: 3, borderRadius: 2, backgroundColor: '#52616a', transform: [{ rotate: '-45deg' }] },
  backBottom: { position: 'absolute', left: 2, bottom: 5, width: 14, height: 3, borderRadius: 2, backgroundColor: '#52616a', transform: [{ rotate: '45deg' }] },
  headerCopy: { flex: 1, marginLeft: 10 },
  headerTitle: { color: '#101a2c', fontSize: 16, fontWeight: '800' },
  online: { color: '#00a889', marginTop: 3, fontSize: 11 },
  headerAction: { width: 36, height: 42, alignItems: 'center', justifyContent: 'center' },
  phoneGlyph: { color: '#52616a', fontSize: 20, lineHeight: 24, fontFamily: 'sans-serif' },
  videoIcon: { width: 27, height: 19, justifyContent: 'center' },
  videoBody: { width: 20, height: 16, borderWidth: 2.2, borderColor: '#52616a', borderRadius: 3 },
  videoLens: { position: 'absolute', right: 0, top: 5, width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderLeftWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: '#52616a' },
  moreButton: { width: 36, height: 42, alignItems: 'center', justifyContent: 'center' },
  more: { color: '#52616a', fontSize: 18, letterSpacing: 2 },
  messageSurface: { flex: 1, position: 'relative' },
  dots: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', padding: 7, opacity: 0.55 },
  dot: { width: 2, height: 2, borderRadius: 1, backgroundColor: '#d7d2c8', marginHorizontal: 9, marginVertical: 10 },
  messages: { flex: 1, paddingHorizontal: 10 },
  messageContent: { flexGrow: 1, paddingTop: 16, paddingBottom: 16 },
  todayPill: { alignSelf: 'center', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 18, backgroundColor: '#fff', shadowColor: '#8d8b84', shadowOpacity: 0.12, shadowRadius: 4, elevation: 1, marginBottom: 14 },
  today: { color: '#65727a', fontSize: 12 },
  emptyConversation: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 70 },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', shadowColor: '#999', shadowOpacity: 0.14, shadowRadius: 9, elevation: 2 },
  emptyIconText: { color: '#00b894', fontSize: 32 },
  emptyTitle: { color: '#101a2c', fontSize: 17, fontWeight: '800', marginTop: 14 },
  emptySubtitle: { color: '#71808a', fontSize: 14, marginTop: 8 },
  emptyText: { color: '#8497a2', textAlign: 'center', padding: 28, fontSize: 14 },
  settings: { alignItems: 'center', paddingTop: 32, paddingBottom: 32 },
  settingsName: { color: '#111b21', fontSize: 21, fontWeight: '800', marginTop: 14 },
  muted: { color: '#8497a2', marginTop: 5 },
  logoutButton: { marginTop: 28, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6d2932' },
  logoutButtonText: { color: '#ffd7dc', fontWeight: '700' },
});
