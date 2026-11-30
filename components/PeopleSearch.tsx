import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

type Person = { id: string; full_name: string | null; username: string | null; is_private: boolean };

export default function PeopleSearch({ userId }: { userId: string }) {
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function searchPeople() {
    const value = term.trim().replace(/[,%()]/g, '');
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
      setSearching(false);
      return;
    }
    const rows = (data ?? []) as Person[];
    setPeople(rows);
    if (rows.length) {
      const { data: edges, error: followError } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId)
        .in('following_id', rows.map((person) => person.id));
      if (followError) Alert.alert('फॉलो जानकारी नहीं मिली', followError.message);
      setFollowing((edges ?? []).map((edge) => edge.following_id));
    } else {
      setFollowing([]);
    }
    setSearching(false);
  }

  async function toggleFollow(person: Person) {
    const isFollowing = following.includes(person.id);
    setBusyId(person.id);
    const result = isFollowing
      ? await supabase.from('follows').delete().eq('follower_id', userId).eq('following_id', person.id)
      : await supabase.from('follows').insert({ follower_id: userId, following_id: person.id });
    setBusyId(null);
    if (result.error) {
      Alert.alert('अपडेट नहीं हुआ', result.error.message);
      return;
    }
    setFollowing((current) => isFollowing
      ? current.filter((id) => id !== person.id)
      : [...current, person.id]);
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>लोगों को खोजें</Text>
      <View style={styles.searchRow}>
        <TextInput value={term} onChangeText={setTerm} onSubmitEditing={searchPeople} returnKeyType="search" placeholder="नाम या यूज़रनेम" placeholderTextColor="#888" style={styles.input} maxLength={40} />
        <TouchableOpacity style={styles.searchButton} onPress={searchPeople} disabled={searching}>
          {searching ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>खोजें</Text>}
        </TouchableOpacity>
      </View>
      {people.map((person) => (
        <View key={person.id} style={styles.personRow}>
          <View style={styles.personInfo}>
            <Text style={styles.personName}>{person.full_name || person.username || 'Rajan Social सदस्य'}</Text>
            {!!person.username && <Text style={styles.handle}>@{person.username}</Text>}
            {person.is_private && <Text style={styles.handle}>निजी प्रोफाइल</Text>}
          </View>
          <TouchableOpacity style={styles.followButton} onPress={() => toggleFollow(person)} disabled={busyId === person.id}>
            {busyId === person.id ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{following.includes(person.id) ? 'फॉलो कर रहे हैं' : 'फॉलो करें'}</Text>}
          </TouchableOpacity>
        </View>
      ))}
      {!searching && people.length === 0 && <Text style={styles.hint}>नाम लिखकर खोजें और दूसरे सदस्यों को फॉलो करें।</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#151520', color: '#fff', borderColor: '#39394b', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginTop: 12, fontSize: 15 },
  searchButton: { backgroundColor: '#7c3aed', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 13, marginTop: 12, minWidth: 68, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  personRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#383847', paddingTop: 11, marginTop: 11 },
  personInfo: { flex: 1, paddingRight: 8 },
  personName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  handle: { color: '#aaa', fontSize: 11, marginTop: 2 },
  followButton: { backgroundColor: '#45405f', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, minWidth: 110, alignItems: 'center' },
  hint: { color: '#999', marginTop: 12, fontSize: 12 },
});
