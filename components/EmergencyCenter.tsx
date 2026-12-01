import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Alert, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

type Contact = { name: string; phone: string };
type SavedLocation = { latitude: number; longitude: number; capturedAt: string; accuracy: number | null };

export default function EmergencyCenter({ userId }: { userId: string }) {
  const storageKey = `rs-emergency:${userId}`;
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [lastLocation, setLastLocation] = useState<SavedLocation | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (!active || !raw) return;
      try {
        const saved = JSON.parse(raw) as { contacts?: Contact[]; lastLocation?: SavedLocation | null };
        setContacts(Array.isArray(saved.contacts) ? saved.contacts : []);
        setLastLocation(saved.lastLocation ?? null);
      } catch {
        console.warn('Emergency settings could not be read.');
      }
    }).catch((error) => console.warn('Emergency settings load failed:', error));
    return () => { active = false; };
  }, [storageKey]);

  async function persist(nextContacts: Contact[], nextLocation = lastLocation) {
    setContacts(nextContacts);
    setLastLocation(nextLocation);
    await AsyncStorage.setItem(storageKey, JSON.stringify({ contacts: nextContacts, lastLocation: nextLocation }));
  }

  async function addContact() {
    const cleanName = name.trim().slice(0, 40);
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const digits = cleanPhone.replace(/\D/g, '');
    if (!cleanName || digits.length < 10 || digits.length > 13) {
      Alert.alert('जानकारी जाँचें', 'नाम और सही मोबाइल नंबर लिखें।');
      return;
    }
    if (contacts.some((item) => item.phone === cleanPhone)) {
      Alert.alert('नंबर पहले से है', 'यह नंबर Emergency Contacts में पहले से जुड़ा है।');
      return;
    }
    try {
      await persist([...contacts, { name: cleanName, phone: cleanPhone }]);
      setName('');
      setPhone('');
    } catch {
      Alert.alert('सेव नहीं हुआ', 'कृपया फिर कोशिश करें।');
    }
  }

  async function getEmergencyLocation(): Promise<SavedLocation | null> {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert('लोकेशन अनुमति जरूरी है', 'SOS में लोकेशन जोड़ने के लिए फोन की Location अनुमति दें।');
      return lastLocation;
    }
    try {
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const saved: SavedLocation = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        capturedAt: new Date(current.timestamp).toISOString(),
        accuracy: current.coords.accuracy ?? null,
      };
      await persist(contacts, saved);
      return saved;
    } catch {
      const cached = await Location.getLastKnownPositionAsync({});
      if (cached) {
        const saved: SavedLocation = {
          latitude: cached.coords.latitude,
          longitude: cached.coords.longitude,
          capturedAt: new Date(cached.timestamp).toISOString(),
          accuracy: cached.coords.accuracy ?? null,
        };
        await persist(contacts, saved);
        return saved;
      }
      return lastLocation;
    }
  }

  async function openSmsComposer() {
    if (!contacts.length) {
      Alert.alert('पहले परिवार का नंबर जोड़ें', 'Emergency Contacts में कम-से-कम एक भरोसेमंद नंबर जोड़ें।');
      return;
    }
    setBusy(true);
    try {
      const location = await getEmergencyLocation();
      const locationText = location
        ? `लोकेशन: https://maps.google.com/?q=${location.latitude},${location.longitude}\nलोकेशन समय: ${new Date(location.capturedAt).toLocaleString('hi-IN')}\nसटीकता: ${location.accuracy == null ? 'उपलब्ध नहीं' : Math.round(location.accuracy) + ' मीटर'}`
        : 'अभी लोकेशन उपलब्ध नहीं है। कृपया मुझे कॉल करें।';
      const body = `EMERGENCY ALERT - मुझे मदद चाहिए। कृपया तुरंत संपर्क करें।\n${locationText}\nयह SMS Rajan Social से तैयार किया गया है।`;
      const recipients = contacts.map((item) => item.phone).join(Platform.OS === 'android' ? ';' : ',');
      const url = `sms:${recipients}?body=${encodeURIComponent(body)}`;
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('SMS ऐप उपलब्ध नहीं', 'इस फोन में SMS भेजने वाला ऐप सेट नहीं है। जरूरत हो तो 112 पर कॉल करें।');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('SMS तैयार नहीं हुआ', 'कृपया SMS ऐप खोलकर परिवार को कॉल करें या 112 डायल करें।');
    } finally {
      setBusy(false);
    }
  }

  function callEmergencyNumber() {
    Linking.openURL('tel:112').catch(() => Alert.alert('कॉल नहीं हो सकी', 'फोन से 112 डायल करने की कोशिश करें।'));
  }

  function openNearbyPolice() {
    Linking.openURL('https://www.google.com/maps/search/?api=1&query=police+station+near+me').catch(() => {
      Alert.alert('मैप नहीं खुला', 'मैप ऐप में नजदीकी पुलिस स्टेशन खोजें।');
    });
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>RS SAFETY CENTER</Text>
      <Text style={styles.heading}>इमरजेंसी अलर्ट</Text>
      <Text style={styles.note}>SOS दबाने पर SMS ऐप खुलेगा। संदेश और लोकेशन देखकर आपको Send दबाना होगा। मोबाइल नेटवर्क और SMS सेवा जरूरी है; मोबाइल डेटा जरूरी नहीं।</Text>
      <TouchableOpacity testID="emergency-sos" style={[styles.sos, busy && styles.disabled]} onPress={() => Alert.alert('Emergency SMS तैयार करें?', 'आपकी वर्तमान या आखिरी सेव लोकेशन परिवार के SMS में जोड़ी जाएगी।', [{ text: 'रद्द करें', style: 'cancel' }, { text: 'आगे बढ़ें', onPress: () => void openSmsComposer() }])} disabled={busy}>
        <Text style={styles.sosText}>{busy ? 'तैयार हो रहा है…' : 'SOS — EMERGENCY ALERT'}</Text>
      </TouchableOpacity>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.action} onPress={callEmergencyNumber}><Text style={styles.actionText}>112 पर कॉल</Text></TouchableOpacity>
        <TouchableOpacity style={styles.action} onPress={openNearbyPolice}><Text style={styles.actionText}>नजदीकी पुलिस स्टेशन</Text></TouchableOpacity>
      </View>
      <Text style={styles.section}>परिवार के इमरजेंसी नंबर</Text>
      <TextInput value={name} onChangeText={setName} placeholder="परिवार के सदस्य का नाम" placeholderTextColor="#888" style={styles.input} maxLength={40} />
      <TextInput value={phone} onChangeText={setPhone} placeholder="मोबाइल नंबर" placeholderTextColor="#888" style={styles.input} keyboardType="phone-pad" maxLength={16} />
      <TouchableOpacity style={styles.add} onPress={() => void addContact()}><Text style={styles.addText}>+ नंबर जोड़ें</Text></TouchableOpacity>
      {contacts.length === 0 ? <Text style={styles.note}>अभी कोई नंबर नहीं जोड़ा गया। नंबर इसी फोन में सेव होंगे।</Text> : contacts.map((item) => (
        <View key={item.phone} style={styles.contactRow}>
          <View style={{ flex: 1 }}><Text style={styles.contactName}>{item.name}</Text><Text style={styles.contactPhone}>{item.phone}</Text></View>
          <TouchableOpacity onPress={() => Alert.alert('नंबर हटाएँ?', item.name + ' को Emergency Contacts से हटाएँ?', [{ text: 'रद्द करें', style: 'cancel' }, { text: 'हटाएँ', style: 'destructive', onPress: () => void persist(contacts.filter((contact) => contact.phone !== item.phone)) }])}><Text style={styles.remove}>हटाएँ</Text></TouchableOpacity>
        </View>
      ))}
      <Text style={styles.lastLocation}>आखिरी सेव लोकेशन: {lastLocation ? new Date(lastLocation.capturedAt).toLocaleString('hi-IN') : 'अभी उपलब्ध नहीं'}</Text>
      <Text style={styles.disclaimer}>ध्यान दें: SMS अपने-आप नहीं भेजा जाता; फोन का SMS ऐप खुलता है और Send दबाना होता है। फोन पूरी तरह बंद हो या मोबाइल नेटवर्क न हो तो SMS नहीं जा सकता। यह सुविधा लाइव ट्रैकिंग नहीं, लोकेशन का एक अपडेट भेजती है।</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#211a25', borderRadius: 16, borderWidth: 1, borderColor: '#70404a' },
  eyebrow: { color: '#fda4af', fontSize: 10, fontWeight: '900', letterSpacing: 1.3 },
  heading: { color: '#fff', fontSize: 19, fontWeight: '900', marginTop: 4 },
  note: { color: '#c7b9c0', fontSize: 11, lineHeight: 17, marginTop: 8 },
  sos: { backgroundColor: '#b91c1c', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 13 },
  sosText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  disabled: { opacity: 0.6 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 9 },
  action: { flex: 1, backgroundColor: '#44313c', borderRadius: 9, padding: 11, alignItems: 'center' },
  actionText: { color: '#ffe4e6', fontSize: 11, fontWeight: '800' },
  section: { color: '#fda4af', fontSize: 13, fontWeight: '900', marginTop: 17 },
  input: { backgroundColor: '#17131b', color: '#fff', borderColor: '#51404a', borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 11, marginTop: 9, fontSize: 14 },
  add: { backgroundColor: '#55404b', borderRadius: 9, padding: 11, alignItems: 'center', marginTop: 9 },
  addText: { color: '#fff', fontWeight: '800' },
  contactRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#45323c', paddingVertical: 10 },
  contactName: { color: '#fff', fontWeight: '800', fontSize: 12 },
  contactPhone: { color: '#c7b9c0', fontSize: 11, marginTop: 3 },
  remove: { color: '#fda4af', fontWeight: '800', padding: 8 },
  lastLocation: { color: '#e9d5dc', fontSize: 10, marginTop: 13 },
  disclaimer: { color: '#a99ba2', fontSize: 9, lineHeight: 14, marginTop: 12 },
});
