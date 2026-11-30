import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

type Person = { id: string; full_name: string | null; username: string | null; allow_messages_from?: string };
type Message = { id: string; sender_id: string; body: string; created_at: string };

export default function DirectMessages({ userId }: { userId: string }) {
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [activePerson, setActivePerson] = useState<Person | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  async function searchPeople() {
    const value = term.trim().replace(/[,%()]/g, '');
    if (value.length < 2) { Alert.alert('खोज लिखें', 'कम-से-कम 2 अक्षर लिखें।'); return; }
    setLoading(true);
    const { data, error } = await supabase.from('profiles')
      .select('id,full_name,username,allow_messages_from')
      .or(`full_name.ilike.%${value}%,username.ilike.%${value}%`)
      .neq('id', userId).limit(15);
    setLoading(false);
    if (error) { Alert.alert('सदस्य नहीं मिले', error.message); return; }
    setPeople((data ?? []) as Person[]);
  }

  async function openChat(person: Person) {
    if (person.allow_messages_from === 'nobody') {
      Alert.alert('मैसेज उपलब्ध नहीं', 'इस सदस्य ने मैसेज बंद रखे हैं।');
      return;
    }
    setLoading(true);
    setActivePerson(person);
    setMessages([]);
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
    setLoading(false);
  }

  async function loadMessages(id = conversationId) {
    if (!id) return;
    const { data, error } = await supabase.from('messages')
      .select('id,sender_id,body,created_at')
      .eq('conversation_id', id).order('created_at', { ascending: true }).limit(100);
    if (error) Alert.alert('मैसेज लोड नहीं हुए', error.message);
    else setMessages((data ?? []) as Message[]);
  }

  async function sendMessage() {
    const body = draft.trim();
    if (!body || !conversationId) return;
    setSending(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId, sender_id: userId, body,
    });
    setSending(false);
    if (error) { Alert.alert('मैसेज नहीं गया', error.message); return; }
    setDraft('');
    await loadMessages();
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>मैसेज</Text>
      <View style={styles.searchRow}>
        <TextInput value={term} onChangeText={setTerm} onSubmitEditing={searchPeople} returnKeyType="search" placeholder="किसी सदस्य को खोजें" placeholderTextColor="#888" style={styles.input} />
        <TouchableOpacity style={styles.searchButton} onPress={searchPeople} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>खोजें</Text>}
        </TouchableOpacity>
      </View>
      {!activePerson && people.map((person) => (
        <TouchableOpacity key={person.id} style={styles.personRow} onPress={() => openChat(person)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.personName}>{person.full_name || person.username || 'Rajan Social सदस्य'}</Text>
            {!!person.username && <Text style={styles.hint}>@{person.username}</Text>}
          </View>
          <Text style={styles.link}>चैट खोलें</Text>
        </TouchableOpacity>
      ))}
      {activePerson && (
        <View style={styles.chat}>
          <View style={styles.chatHeader}>
            <Text style={styles.personName}>{activePerson.full_name || activePerson.username || 'सदस्य'}</Text>
            <TouchableOpacity onPress={() => { setActivePerson(null); setConversationId(null); }}><Text style={styles.link}>वापस</Text></TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color="#a78bfa" /> : (
            <>
              <FlatList
                data={messages}
                keyExtractor={(item) => item.id}
                style={styles.messageList}
                ListEmptyComponent={<Text style={styles.hint}>अभी बातचीत शुरू करें।</Text>}
                renderItem={({ item }) => (
                  <View style={[styles.bubble, item.sender_id === userId ? styles.mine : styles.theirs]}>
                    <Text style={styles.messageText}>{item.body}</Text>
                    <Text style={styles.time}>{new Date(item.created_at).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                )}
              />
              <View style={styles.sendRow}>
                <TextInput value={draft} onChangeText={setDraft} placeholder="मैसेज लिखें..." placeholderTextColor="#888" style={[styles.input, { flex: 1 }]} multiline maxLength={2000} />
                <TouchableOpacity style={styles.searchButton} onPress={sendMessage} disabled={sending || !draft.trim() || !conversationId}>
                  {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>भेजें</Text>}
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => loadMessages()}><Text style={styles.link}>मैसेज रीफ्रेश करें</Text></TouchableOpacity>
            </>
          )}
        </View>
      )}
      {!activePerson && people.length === 0 && <Text style={styles.hint}>नाम खोजकर सदस्य के साथ निजी बातचीत शुरू करें।</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700' },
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
});
