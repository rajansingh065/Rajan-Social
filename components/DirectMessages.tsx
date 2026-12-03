import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import TextInput from './AppTextInput';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../supabase';
import { sendSocialPush } from '../push';
import * as ScreenCapture from 'expo-screen-capture';
import MediaVideo from './MediaVideo';

type Person = { id: string; full_name: string | null; username: string | null; allow_messages_from?: string };
type Message = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null; media_type?: 'text' | 'image' | 'video'; media_url?: string | null; display_url?: string | null };
type InboxItem = { conversationId: string; person: Person; lastMessage: string; createdAt: string };

export default function DirectMessages({ userId }: { userId: string }) {
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const searchSequence = useRef(0);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [activePerson, setActivePerson] = useState<Person | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [readReceiptsEnabled, setReadReceiptsEnabled] = useState(true);
  const [hasOlderMessages, setHasOlderMessages] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  useEffect(() => {
    void loadInbox();
    void supabase.from('profiles').select('read_receipts_enabled').eq('id', userId).maybeSingle()
      .then(({ data }) => { if (data) setReadReceiptsEnabled(data.read_receipts_enabled ?? true); });
  }, [userId]);

  useEffect(() => {
    if (!conversationId) return;
    const timer = setInterval(() => { void loadMessages(conversationId, true); }, 5000);
    return () => clearInterval(timer);
  }, [conversationId, readReceiptsEnabled]);

  useEffect(() => {
    if (!conversationId || !activePerson) return;
    let mounted = true;
    let subscription: { remove: () => void } | null = null;
    const enableScreenshotAlerts = async () => {
      try {
        const permission = await ScreenCapture.requestPermissionsAsync();
        if (!mounted) return;
        if (!permission.granted) {
          Alert.alert('स्क्रीनशॉट अलर्ट बंद', 'इस डिवाइस पर स्क्रीनशॉट पहचानने की अनुमति नहीं मिली।');
          return;
        }
        subscription = ScreenCapture.addScreenshotListener(async () => {
          const { data, error } = await supabase.from('messages').insert({
            conversation_id: conversationId,
            sender_id: userId,
            body: '📸 इस चैट का स्क्रीनशॉट लिया गया।',
          }).select('id').single();
          if (error || !data) {
            Alert.alert('स्क्रीनशॉट अलर्ट नहीं गया', error?.message ?? 'कृपया फिर कोशिश करें।');
            return;
          }
          void sendSocialPush(activePerson.id, 'message', data.id);
          void loadMessages(conversationId, true);
          void loadInbox();
        });
      } catch (error: any) {
        if (mounted) Alert.alert('स्क्रीनशॉट पहचान उपलब्ध नहीं', error?.message ?? 'इस डिवाइस पर यह सुविधा उपलब्ध नहीं है।');
      }
    };
    void enableScreenshotAlerts();
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [conversationId, activePerson?.id, userId]);

  async function loadInbox() {
    const { data: memberships, error } = await supabase.from('conversation_members')
      .select('conversation_id').eq('user_id', userId);
    if (error) { Alert.alert('इनबॉक्स नहीं खुला', error.message); return; }
    const ids = [...new Set((memberships ?? []).map((row) => row.conversation_id))];
    if (!ids.length) { setInbox([]); return; }
    const { data: otherMembers, error: membersError } = await supabase.from('conversation_members')
      .select('conversation_id,user_id').in('conversation_id', ids).neq('user_id', userId);
    if (membersError) { Alert.alert('चैट सूची नहीं मिली', membersError.message); return; }
    const otherIds = [...new Set((otherMembers ?? []).map((row) => row.user_id))];
    const [{ data: profiles, error: profilesError }, { data: conversations, error: conversationsError }] = await Promise.all([
      supabase.from('profiles').select('id,full_name,username,allow_messages_from').in('id', otherIds),
      supabase.from('conversations').select('id,created_at').in('id', ids),
    ]);
    if (profilesError || conversationsError) {
      Alert.alert('इनबॉक्स लोड नहीं हुआ', profilesError?.message ?? conversationsError?.message ?? 'फिर कोशिश करें।');
      return;
    }
    // Fetch the latest message separately for each conversation. A single global
    // limit(100) can omit older conversations when the account has many chats.
    const latestResults = await Promise.all(ids.map(async (id) => {
      const { data, error } = await supabase.from('messages')
        .select('body,created_at').eq('conversation_id', id)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      return { id, data, error };
    }));
    const failedLatest = latestResults.find((result) => result.error);
    if (failedLatest) {
      Alert.alert('इनबॉक्स लोड नहीं हुआ', failedLatest.error?.message ?? 'मैसेज सूची नहीं मिली।');
      return;
    }
    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p as Person]));
    const conversationMap = new Map((conversations ?? []).map((c) => [c.id, c]));
    const latestByConversation = new Map(latestResults
      .filter((result) => result.data)
      .map((result) => [result.id, result.data!]));
    const items: InboxItem[] = (otherMembers ?? []).flatMap((member) => {
      const person = profileMap.get(member.user_id);
      if (!person) return [];
      const conversation = conversationMap.get(member.conversation_id);
      const latest = latestByConversation.get(member.conversation_id);
      return [{ conversationId: member.conversation_id, person, lastMessage: latest?.body || 'मीडिया संदेश / बातचीत शुरू करें', createdAt: latest?.created_at ?? conversation?.created_at ?? '' }];
    });
    const unique = [...new Map(items.map((item) => [item.conversationId, item])).values()];
    unique.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setInbox(unique);
  }

  async function searchPeople() {
    const currentSearch = ++searchSequence.current;
    // Strip PostgREST OR-filter control characters before interpolating user input.
    const value = term.trim().replace(/[,%()"\\]/g, '').replace(/\s+/g, ' ');
    if (value.length < 2) { Alert.alert('खोज लिखें', 'कम-से-कम 2 अक्षर लिखें।'); return; }
    setLoading(true);
    const { data, error } = await supabase.from('profiles')
      .select('id,full_name,username,allow_messages_from')
      .or(`full_name.ilike.%${value}%,username.ilike.%${value}%`)
      .neq('id', userId).limit(15);
    if (currentSearch !== searchSequence.current) return;
    setLoading(false);
    if (error) { Alert.alert('सदस्य नहीं मिले', error.message); return; }
    setPeople((data ?? []) as Person[]);
  }

  async function canMessage(person: Person) {
    if (person.allow_messages_from === 'none') return false;
    if (person.allow_messages_from === 'following') {
      const { data, error } = await supabase.from('follows').select('follower_id')
        .eq('follower_id', userId).eq('following_id', person.id).maybeSingle();
      if (error) {
        Alert.alert('मैसेज अनुमति जाँच नहीं हुई', error.message);
        return false;
      }
      return !!data;
    }
    return true;
  }

  async function openExistingChat(item: InboxItem) {
    // Existing conversations remain readable; the database RLS policy
    // independently decides whether the current user may send a new message.
    setLoading(true);
    setActivePerson(item.person);
    setConversationId(item.conversationId);
    setMessages([]);
    setHasOlderMessages(true);
    await loadMessages(item.conversationId);
    setLoading(false);
  }

  async function openChat(person: Person) {
    if (!(await canMessage(person))) {
      Alert.alert('मैसेज उपलब्ध नहीं', person.allow_messages_from === 'none'
        ? 'इस सदस्य ने मैसेज बंद रखे हैं।'
        : 'यह सदस्य केवल अपने फॉलोअर्स से मैसेज लेता है।');
      return;
    }
    setLoading(true);
    setActivePerson(person);
    setMessages([]);
    setHasOlderMessages(true);
    setConversationId(null);

    const { data: mine, error: mineError } = await supabase.from('conversation_members')
      .select('conversation_id').eq('user_id', userId);
    if (mineError) { setLoading(false); Alert.alert('चैट नहीं खुली', mineError.message); return; }

    let foundId: string | null = null;
    const ids = (mine ?? []).map((row) => row.conversation_id);
    if (ids.length) {
      const { data: theirs, error: theirsError } = await supabase.from('conversation_members')
        .select('conversation_id').eq('user_id', person.id).in('conversation_id', ids);
      if (theirsError) { setLoading(false); Alert.alert('चैट नहीं खुली', theirsError.message); return; }
      foundId = theirs?.[0]?.conversation_id ?? null;
    }

    if (!foundId) {
      const { data: conversation, error: createError } = await supabase.from('conversations')
        .insert({ created_by: userId, is_group: false }).select('id').single();
      if (createError || !conversation) {
        setLoading(false);
        Alert.alert('चैट नहीं बनी', createError?.message ?? 'कृपया फिर कोशिश करें।');
        return;
      }
      const { error: membersError } = await supabase.from('conversation_members').insert([
        { conversation_id: conversation.id, user_id: userId },
        { conversation_id: conversation.id, user_id: person.id },
      ]);
      if (membersError) {
        setLoading(false);
        Alert.alert('चैट सदस्य नहीं जुड़े', membersError.message);
        return;
      }
      foundId = conversation.id;
    }

    setConversationId(foundId);
    await loadMessages(foundId);
    await loadInbox();
    setLoading(false);
  }

  async function loadMessages(id = conversationId, silent = false) {
    if (!id) return;
    const { data, error } = await supabase.from('messages')
      .select('id,sender_id,body,created_at,read_at,media_type,media_url')
      .eq('conversation_id', id).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100);
    if (error) { if (!silent) Alert.alert('मैसेज लोड नहीं हुए', error.message); }
    else {
      const rawRows = ((data ?? []) as Message[]).reverse();
      const rows = await Promise.all(rawRows.map(async (message) => {
        if (!message.media_url || message.media_type === 'text') return message;
        const { data: signed } = await supabase.storage.from('chat-media').createSignedUrl(message.media_url, 3600);
        return { ...message, display_url: signed?.signedUrl ?? null };
      }));
      if (rows.length === 100) setHasOlderMessages(true);
      const unreadIds = readReceiptsEnabled
        ? rows.filter((message) => message.sender_id !== userId && !message.read_at).map((message) => message.id)
        : [];
      let displayRows = rows;
      if (unreadIds.length) {
        const readAt = new Date().toISOString();
        const { error: readError } = await supabase.from('messages').update({ read_at: readAt })
          .in('id', unreadIds).is('read_at', null);
        if (readError && !silent) Alert.alert('रीड रिसीट अपडेट नहीं हुआ', readError.message);
        displayRows = rows.map((message) => unreadIds.includes(message.id) ? { ...message, read_at: readAt } : message);
      }
      // Polling refreshes the latest page without discarding older pages the
      // user has already loaded into this conversation.
      setMessages((current) => {
        const byId = new Map(current.map((message) => [message.id, message]));
        displayRows.forEach((message) => byId.set(message.id, message));
        return [...byId.values()].sort((a, b) =>
          a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
      });
    }
  }

  async function loadOlderMessages() {
    if (!conversationId || !messages.length || !hasOlderMessages || loadingOlder) return;
    setLoadingOlder(true);
    const oldest = messages[0];
    const { data, error } = await supabase.from('messages')
      .select('id,sender_id,body,created_at,read_at,media_type,media_url')
      .eq('conversation_id', conversationId)
      .or(`created_at.lt.${oldest.created_at},and(created_at.eq.${oldest.created_at},id.lt.${oldest.id})`)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);
    setLoadingOlder(false);
    if (error) { Alert.alert('पुरानी चैट लोड नहीं हुई', error.message); return; }
    const rawOlder = ((data ?? []) as Message[]).reverse();
    const older = await Promise.all(rawOlder.map(async (message) => {
      if (!message.media_url || message.media_type === 'text') return message;
      const { data: signed } = await supabase.storage.from('chat-media').createSignedUrl(message.media_url, 3600);
      return { ...message, display_url: signed?.signedUrl ?? null };
    }));
    setHasOlderMessages(older.length === 100);
    if (older.length) setMessages((current) => [...older, ...current]);
  }

  async function sendMediaMessage() {
    if (!conversationId || !activePerson || uploadingMedia) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('अनुमति चाहिए', 'फोटो या वीडियो चुनने के लिए मीडिया लाइब्रेरी की अनुमति दें।'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsEditing: false, quality: 0.8, videoMaxDuration: 60 });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    const mediaType = asset.type === 'video' ? 'video' : 'image';
    const extension = (asset.fileName?.split('.').pop() || (mediaType === 'video' ? 'mp4' : 'jpg')).replace(/[^a-zA-Z0-9]/g, '');
    const objectPath = userId + '/' + conversationId + '/' + Date.now() + '.' + extension;
    setUploadingMedia(true);
    try {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const contentType = asset.mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg');
      const { error: uploadError } = await supabase.storage.from('chat-media').upload(objectPath, blob, { contentType, upsert: false });
      if (uploadError) throw uploadError;
      const { data: sentMediaMessage, error: messageError } = await supabase.from('messages')
        .insert({ conversation_id: conversationId, sender_id: userId, body: '', media_type: mediaType, media_url: objectPath })
        .select('id').single();
      if (messageError || !sentMediaMessage) {
        await supabase.storage.from('chat-media').remove([objectPath]);
        throw messageError ?? new Error('मैसेज सेव नहीं हुआ।');
      }
      void sendSocialPush(activePerson.id, 'message', sentMediaMessage.id);
      await loadMessages(); await loadInbox();
    } catch (error: any) { Alert.alert('मीडिया नहीं भेजा गया', error?.message ?? 'कृपया दोबारा कोशिश करें।'); }
    finally { setUploadingMedia(false); }
  }

  async function sendMessage() {
    const body = draft.trim();
    if (!body || !conversationId) return;
    if (activePerson && !(await canMessage(activePerson))) {
      Alert.alert('मैसेज नहीं भेज सकते', 'इस सदस्य की मैसेज अनुमति बदल गई है।');
      return;
    }
    setSending(true);
    const { data: sentMessage, error } = await supabase.from('messages').insert({
      conversation_id: conversationId, sender_id: userId, body,
    }).select('id').single();
    setSending(false);
    if (error || !sentMessage) {
      Alert.alert('मैसेज नहीं गया', error?.message ?? 'मैसेज सेव नहीं हुआ।');
      return;
    }
    if (activePerson) void sendSocialPush(activePerson.id, 'message', sentMessage.id);
    setDraft('');
    await loadMessages();
    await loadInbox();
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>मैसेज</Text>
      {!activePerson && (
        <>
          <Text style={styles.sectionTitle}>आपकी बातचीत</Text>
          {inbox.length === 0 ? <Text style={styles.hint}>अभी कोई बातचीत नहीं है। नीचे सदस्य खोजें।</Text> : inbox.map((item) => (
            <TouchableOpacity key={item.conversationId} style={styles.personRow} onPress={() => openExistingChat(item)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.personName}>{item.person.full_name || item.person.username || 'Rajan Social सदस्य'}</Text>
                <Text style={styles.hint} numberOfLines={1}>{item.lastMessage}</Text>
              </View>
              <Text style={styles.link}>खोलें</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.sectionTitle}>नया मैसेज</Text>
          <View style={styles.searchRow}>
            <TextInput value={term} onChangeText={setTerm} onSubmitEditing={searchPeople} returnKeyType="search" placeholder="किसी सदस्य को खोजें" placeholderTextColor="#888" style={styles.input} />
            <TouchableOpacity style={styles.searchButton} onPress={searchPeople} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>खोजें</Text>}
            </TouchableOpacity>
          </View>
          {people.map((person) => (
            <TouchableOpacity key={person.id} style={styles.personRow} onPress={() => openChat(person)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.personName}>{person.full_name || person.username || 'Rajan Social सदस्य'}</Text>
                {!!person.username && <Text style={styles.hint}>@{person.username}</Text>}
              </View>
              <Text style={styles.link}>चैट खोलें</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
      {activePerson && (
        <View style={styles.chat}>
          <View style={styles.chatHeader}>
            <Text style={styles.personName}>{activePerson.full_name || activePerson.username || 'सदस्य'}</Text>
            <TouchableOpacity onPress={() => { setActivePerson(null); setConversationId(null); void loadInbox(); }}><Text style={styles.link}>वापस</Text></TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color="#a78bfa" /> : (
            <>
              <FlatList
                data={messages}
                ListHeaderComponent={loadingOlder ? <ActivityIndicator color="#a78bfa" /> : hasOlderMessages && messages.length ? <TouchableOpacity onPress={loadOlderMessages}><Text style={styles.link}>पुराने मैसेज लोड करें</Text></TouchableOpacity> : undefined}
                keyExtractor={(item) => item.id}
                style={styles.messageList}
                ListEmptyComponent={<Text style={styles.hint}>अभी बातचीत शुरू करें।</Text>}
                renderItem={({ item }) => (
                  <View style={[styles.bubble, item.sender_id === userId ? styles.mine : styles.theirs]}>
                    {item.media_type === 'image' && item.display_url ? <Image source={{ uri: item.display_url }} style={styles.chatImage} resizeMode="cover" /> : null}
                    {item.media_type === 'video' && item.display_url ? <MediaVideo uri={item.display_url} style={{ width: 224, height: 168, borderRadius: 12 }} /> : null}
                    {!!item.body && <Text style={styles.messageText}>{item.body}</Text>}
                    <Text style={styles.time}>{new Date(item.created_at).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })}{item.sender_id === userId && item.read_at ? ' · पढ़ा' : ''}</Text>
                  </View>
                )}
              />
              <View style={styles.sendRow}>
                <TouchableOpacity style={styles.attachButton} onPress={sendMediaMessage} disabled={uploadingMedia || sending}>
                  {uploadingMedia ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>＋</Text>}
                </TouchableOpacity>
                <TextInput value={draft} onChangeText={setDraft} placeholder="मैसेज लिखें..." placeholderTextColor="#888" style={[styles.input, { flex: 1 }]} multiline maxLength={2000} />
                <TouchableOpacity style={styles.searchButton} onPress={sendMessage} disabled={sending || !draft.trim() || !conversationId}>
                  {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>भेजें</Text>}
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => loadMessages()}><Text style={styles.link}>मैसेज अपने-आप हर 5 सेकंड में अपडेट होंगे</Text></TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700' },
  sectionTitle: { color: '#c4b5fd', fontSize: 14, fontWeight: '700', marginTop: 14 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { backgroundColor: '#151520', color: '#fff', borderColor: '#39394b', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginTop: 12, fontSize: 15 },
  searchButton: { backgroundColor: '#7c3aed', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginTop: 12, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  personRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#383847', paddingTop: 12, marginTop: 12 },
  personName: { color: '#fff', fontWeight: '700' },
  hint: { color: '#999', fontSize: 12, marginTop: 5 },
  link: { color: '#c4b5fd', fontWeight: '700', paddingVertical: 8 },
  chat: { marginTop: 14, borderTopWidth: 1, borderTopColor: '#383847', paddingTop: 10 },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  messageList: { maxHeight: 280, marginTop: 8 },
  bubble: { maxWidth: '85%', padding: 10, borderRadius: 12, marginVertical: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#514078' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#30303e' },
  messageText: { color: '#fff', fontSize: 14 },
  time: { color: '#c4b5fd', fontSize: 9, marginTop: 4, textAlign: 'right' },
  sendRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  attachButton: { backgroundColor: '#45405f', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginTop: 12, minWidth: 42, alignItems: 'center' },
  chatImage: { width: 210, height: 180, borderRadius: 9, marginBottom: 4 },
});
