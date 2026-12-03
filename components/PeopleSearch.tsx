import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import TextInput from './AppTextInput';
import { supabase } from '../supabase';
import { sendSocialPush } from '../push';

type Person = { id: string; full_name: string | null; username: string | null; is_private: boolean };
type IncomingRequest = { id: string; requester_id: string; person: Person };

export default function PeopleSearch({ userId }: { userId: string }) {
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<string[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingRequest[]>([]);
  const [blockedPeople, setBlockedPeople] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const searchSequence = useRef(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => { void loadIncomingRequests(); void loadBlockedPeople(); }, [userId]);

  async function loadIncomingRequests() {
    const { data, error } = await supabase.from('follow_requests')
      .select('id,requester_id').eq('target_id', userId).order('created_at', { ascending: false });
    if (error) { Alert.alert('फॉलो रिक्वेस्ट नहीं मिली', error.message); return; }
    const requests = data ?? [];
    if (!requests.length) { setIncomingRequests([]); return; }
    const ids = requests.map((item) => item.requester_id);
    const { data: profiles, error: profileError } = await supabase.from('profiles')
      .select('id,full_name,username,is_private').in('id', ids);
    if (profileError) { Alert.alert('प्रोफाइल नहीं मिली', profileError.message); return; }
    const map = new Map((profiles ?? []).map((person) => [person.id, person as Person]));
    setIncomingRequests(requests.flatMap((item) => {
      const person = map.get(item.requester_id);
      return person ? [{ id: item.id, requester_id: item.requester_id, person }] : [];
    }));
  }

  async function loadBlockedPeople() {
    const { data: blocks, error } = await supabase.from('blocks')
      .select('blocked_id').eq('blocker_id', userId).order('created_at', { ascending: false });
    if (error) { Alert.alert('ब्लॉक सूची नहीं खुली', error.message); return; }
    const ids = (blocks ?? []).map((item) => item.blocked_id);
    if (!ids.length) { setBlockedPeople([]); return; }
    const { data: profiles, error: profileError } = await supabase.from('profiles')
      .select('id,full_name,username,is_private').in('id', ids);
    if (profileError) { Alert.alert('ब्लॉक किए गए अकाउंट नहीं मिले', profileError.message); return; }
    const profileMap = new Map((profiles ?? []).map((person) => [person.id, person as Person]));
    setBlockedPeople(ids.flatMap((id) => {
      const person = profileMap.get(id);
      return person ? [person] : [];
    }));
  }

  async function unblockPerson(person: Person) {
    Alert.alert('अकाउंट अनब्लॉक करें?', 'यह अकाउंट फिर से आपकी पोस्ट और प्रोफाइल देख सकता है, आपकी प्राइवेसी सेटिंग के अनुसार।', [
      { text: 'रद्द करें', style: 'cancel' },
      { text: 'अनब्लॉक करें', onPress: async () => {
        setBusyId(person.id);
        const { error } = await supabase.from('blocks').delete()
          .eq('blocker_id', userId).eq('blocked_id', person.id);
        setBusyId(null);
        if (error) { Alert.alert('अनब्लॉक नहीं हुआ', error.message); return; }
        setBlockedPeople((current) => current.filter((item) => item.id !== person.id));
        Alert.alert('अनब्लॉक हो गया', 'अकाउंट आपकी ब्लॉक सूची से हट गया।');
      } },
    ]);
  }

  async function searchPeople() {
    const currentSearch = ++searchSequence.current;
    // Strip PostgREST OR-filter control characters before interpolating user input.
    const value = term.trim().replace(/[,%()"\\]/g, '').replace(/\s+/g, ' ');
    if (value.length < 2) {
      Alert.alert('खोज लिखें', 'कम-से-कम 2 अक्षर लिखें।');
      return;
    }
    setSearching(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,username,is_private')
      .or(`full_name.ilike.%${value}%,username.ilike.%${value}%`)
      .neq('id', userId)
      .limit(20);
    if (error) {
      Alert.alert('खोज नहीं हुई', error.message);
      if (currentSearch === searchSequence.current) setSearching(false);
      return;
    }
    const candidates = (data ?? []) as Person[];
    const ids = candidates.map((person) => person.id);
    if (ids.length) {
      const [{ data: edges, error: followError }, { data: requests, error: requestError }, { data: blocks, error: blockError }] = await Promise.all([
        supabase.from('follows').select('following_id').eq('follower_id', userId).in('following_id', ids),
        supabase.from('follow_requests').select('target_id').eq('requester_id', userId).in('target_id', ids),
        supabase.from('blocks').select('blocked_id').eq('blocker_id', userId).in('blocked_id', ids),
      ]);
      if (followError || requestError || blockError) {
        Alert.alert('फॉलो जानकारी नहीं मिली', followError?.message ?? requestError?.message ?? blockError?.message ?? 'फिर कोशिश करें।');
        if (currentSearch === searchSequence.current) setSearching(false);
        return;
      }
      const blockedIds = new Set((blocks ?? []).map((item) => item.blocked_id));
      const rows = candidates.filter((person) => !blockedIds.has(person.id));
      if (currentSearch === searchSequence.current) setPeople(rows);
      setFollowing((edges ?? []).map((edge) => edge.following_id).filter((id) => !blockedIds.has(id)));
      setOutgoingRequests((requests ?? []).map((request) => request.target_id).filter((id) => !blockedIds.has(id)));
    } else {
      if (currentSearch === searchSequence.current) setPeople([]);
      setFollowing([]);
      setOutgoingRequests([]);
    }
    if (currentSearch === searchSequence.current) setSearching(false);
  }

  async function toggleFollow(person: Person) {
    const isFollowing = following.includes(person.id);
    const requestPending = outgoingRequests.includes(person.id);
    setBusyId(person.id);
    if (requestPending) {
      setBusyId(null);
      return;
    }
    if (isFollowing) {
      const { error } = await supabase.from('follows').delete().eq('follower_id', userId).eq('following_id', person.id);
      setBusyId(null);
      if (error) { Alert.alert('अनफॉलो नहीं हुआ', error.message); return; }
      setFollowing((current) => current.filter((id) => id !== person.id));
      return;
    }
    if (person.is_private) {
      const { data: request, error } = await supabase.from('follow_requests').insert({ requester_id: userId, target_id: person.id }).select('id').single();
      setBusyId(null);
      if (error || !request) { Alert.alert('रिक्वेस्ट नहीं भेजी गई', error?.message ?? 'कृपया फिर कोशिश करें।'); return; }
      void sendSocialPush(person.id, 'follow_request', request.id);
      setOutgoingRequests((current) => [...current, person.id]);
      return;
    }
    const { error } = await supabase.from('follows').insert({ follower_id: userId, following_id: person.id });
    setBusyId(null);
    if (error) { Alert.alert('फॉलो नहीं हुआ', error.message); return; }
    void sendSocialPush(person.id, 'follow', person.id);
    setFollowing((current) => [...current, person.id]);
  }

  async function submitReport(person: Person, reason: string) {
    const { error } = await supabase.from('reports').insert({
      reporter_id: userId,
      target_type: 'user',
      target_id: person.id,
      reason,
    });
    if (error) Alert.alert('रिपोर्ट नहीं भेजी गई', error.message);
    else Alert.alert('रिपोर्ट भेज दी गई', 'हमारी टीम इसकी समीक्षा करेगी।');
  }

  function reportPerson(person: Person) {
    Alert.alert('रिपोर्ट का कारण चुनें', 'इस अकाउंट की रिपोर्ट क्यों करनी है?', [
      { text: 'स्पैम', onPress: () => void submitReport(person, 'spam') },
      { text: 'परेशान करना या बुलिंग', onPress: () => void submitReport(person, 'bullying_or_harassment') },
      { text: 'और कारण', onPress: () => Alert.alert('दूसरा कारण चुनें', 'रिपोर्ट का कारण चुनें।', [
        { text: 'अनुचित सामग्री', onPress: () => void submitReport(person, 'inappropriate_content') },
        { text: 'नकली अकाउंट', onPress: () => void submitReport(person, 'fake_account') },
        { text: 'रद्द करें', style: 'cancel' },
      ]) },
    ]);
  }

  async function confirmBlock(person: Person) {
    setBusyId(person.id);
    const { error } = await supabase.from('blocks').insert({ blocker_id: userId, blocked_id: person.id });
    setBusyId(null);
    if (error && !error.message.toLowerCase().includes('duplicate')) {
      Alert.alert('ब्लॉक नहीं हुआ', error.message);
      return;
    }
    await supabase.from('follow_requests').delete().or(`and(requester_id.eq.${userId},target_id.eq.${person.id}),and(requester_id.eq.${person.id},target_id.eq.${userId})`);
    setPeople((current) => current.filter((item) => item.id !== person.id));
    setFollowing((current) => current.filter((id) => id !== person.id));
    setOutgoingRequests((current) => current.filter((id) => id !== person.id));
    setBlockedPeople((current) => current.some((item) => item.id === person.id) ? current : [...current, person]);
    Alert.alert('अकाउंट ब्लॉक हो गया', 'इस अकाउंट की पोस्ट आपके फीड में नहीं दिखेंगी।');
  }

  function blockPerson(person: Person) {
    Alert.alert('अकाउंट ब्लॉक करें?', 'ब्लॉक करने पर इस अकाउंट की पोस्ट आपके फीड में नहीं दिखेंगी।', [
      { text: 'रद्द करें', style: 'cancel' },
      { text: 'ब्लॉक करें', style: 'destructive', onPress: () => void confirmBlock(person) },
    ]);
  }

  async function respondToRequest(request: IncomingRequest, accept: boolean) {
    setBusyId(request.id);
    if (accept) {
      const { error: followError } = await supabase.from('follows').insert({ follower_id: request.requester_id, following_id: userId });
      if (followError && !followError.message.toLowerCase().includes('duplicate')) {
        setBusyId(null);
        Alert.alert('रिक्वेस्ट स्वीकार नहीं हुई', followError.message);
        return;
      }
    }
    const { error } = await supabase.from('follow_requests').delete().eq('id', request.id);
    setBusyId(null);
    if (error) { Alert.alert('रिक्वेस्ट अपडेट नहीं हुई', error.message); return; }
    setIncomingRequests((current) => current.filter((item) => item.id !== request.id));
    if (accept) Alert.alert('रिक्वेस्ट स्वीकार हुई', 'फॉलो रिक्वेस्ट स्वीकार कर ली गई।');
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>लोगों को खोजें</Text>
      {incomingRequests.length > 0 && (
        <View style={styles.requests}>
          <Text style={styles.sectionTitle}>फॉलो रिक्वेस्ट · {incomingRequests.length}</Text>
          {incomingRequests.map((request) => (
            <View key={request.id} style={styles.personRow}>
              <View style={styles.personInfo}>
                <Text style={styles.personName}>{request.person.full_name || request.person.username || 'Rajan Social सदस्य'}</Text>
                {!!request.person.username && <Text style={styles.handle}>@{request.person.username}</Text>}
              </View>
              <View style={styles.responseRow}>
                <TouchableOpacity style={styles.acceptButton} onPress={() => respondToRequest(request, true)} disabled={busyId === request.id}>
                  <Text style={styles.buttonText}>{busyId === request.id ? '…' : 'स्वीकार'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejectButton} onPress={() => respondToRequest(request, false)} disabled={busyId === request.id}>
                  <Text style={styles.buttonText}>हटाएँ</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
      {blockedPeople.length > 0 && (
        <View style={styles.blockedSection}>
          <Text style={styles.sectionTitle}>ब्लॉक किए गए अकाउंट · {blockedPeople.length}</Text>
          {blockedPeople.map((person) => (
            <View key={person.id} style={styles.personRow}>
              <View style={styles.personInfo}>
                <Text style={styles.personName}>{person.full_name || person.username || 'Rajan Social सदस्य'}</Text>
                {!!person.username && <Text style={styles.handle}>@{person.username}</Text>}
              </View>
              <TouchableOpacity style={styles.unblockButton} onPress={() => unblockPerson(person)} disabled={busyId === person.id}>
                {busyId === person.id ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>अनब्लॉक</Text>}
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      <View style={styles.searchRow}>
        <TextInput value={term} onChangeText={setTerm} onSubmitEditing={searchPeople} returnKeyType="search" placeholder="नाम या यूज़रनेम" placeholderTextColor="#888" style={styles.input} maxLength={40} />
        <TouchableOpacity style={styles.searchButton} onPress={searchPeople} disabled={searching}>
          {searching ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>खोजें</Text>}
        </TouchableOpacity>
      </View>
      {people.map((person) => {
        const isFollowing = following.includes(person.id);
        const pending = outgoingRequests.includes(person.id);
        return (
          <View key={person.id} style={styles.personRow}>
            <View style={styles.personInfo}>
              <Text style={styles.personName}>{person.full_name || person.username || 'Rajan Social सदस्य'}</Text>
              {!!person.username && <Text style={styles.handle}>@{person.username}</Text>}
              {person.is_private && <Text style={styles.handle}>निजी प्रोफाइल</Text>}
            </View>
            <View style={styles.personActions}>
              <TouchableOpacity style={styles.followButton} onPress={() => toggleFollow(person)} disabled={busyId === person.id || pending}>
                {busyId === person.id ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{isFollowing ? 'फॉलो कर रहे हैं' : pending ? 'रिक्वेस्ट भेजी' : person.is_private ? 'रिक्वेस्ट भेजें' : 'फॉलो करें'}</Text>}
              </TouchableOpacity>
              <View style={styles.safetyRow}>
                <TouchableOpacity onPress={() => reportPerson(person)}><Text style={styles.safetyLink}>रिपोर्ट</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => blockPerson(person)}><Text style={styles.safetyLink}>ब्लॉक</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}
      {!searching && people.length === 0 && <Text style={styles.hint}>नाम लिखकर खोजें और दूसरे सदस्यों को फॉलो करें।</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700' },
  sectionTitle: { color: '#c4b5fd', fontSize: 14, fontWeight: '700', marginTop: 4 },
  requests: { marginTop: 10, padding: 10, backgroundColor: '#171722', borderRadius: 10 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  blockedSection: { marginTop: 12, padding: 10, backgroundColor: '#171722', borderRadius: 10 },
  unblockButton: { backgroundColor: '#654044', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9 },
  input: { flex: 1, backgroundColor: '#151520', color: '#fff', borderColor: '#39394b', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginTop: 12, fontSize: 15 },
  searchButton: { backgroundColor: '#7c3aed', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 13, marginTop: 12, minWidth: 68, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  personRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#383847', paddingTop: 11, marginTop: 11 },
  personInfo: { flex: 1, paddingRight: 8 },
  personName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  handle: { color: '#aaa', fontSize: 11, marginTop: 2 },
  personActions: { alignItems: 'flex-end', gap: 5 },
  followButton: { backgroundColor: '#45405f', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, minWidth: 110, alignItems: 'center' },
  safetyRow: { flexDirection: 'row', gap: 12 },
  safetyLink: { color: '#c4b5fd', fontSize: 10, fontWeight: '600' },
  responseRow: { flexDirection: 'row', gap: 6 },
  acceptButton: { backgroundColor: '#28634b', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 8 },
  rejectButton: { backgroundColor: '#654044', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 8 },
  hint: { color: '#999', marginTop: 12, fontSize: 12 },
});
