import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import { supabase } from '../supabase';
import type { Database } from '../types/database.types';

type Settings = {
  is_private: boolean;
  notifications_enabled: boolean;
  show_activity_status: boolean;
  allow_comments_from: string;
  allow_tags: boolean;
  allow_messages_from: string;
  read_receipts_enabled: boolean;
  data_saver_enabled: boolean;
};

const defaults: Settings = {
  is_private: false,
  notifications_enabled: true,
  show_activity_status: true,
  allow_comments_from: 'everyone',
  allow_tags: true,
  allow_messages_from: 'everyone',
  read_receipts_enabled: true,
  data_saver_enabled: false,
};

export default function AccountSettings({ userId, onNotificationsPreferenceChange, onDataSaverPreferenceChange }: { userId: string; onNotificationsPreferenceChange?: () => void; onDataSaverPreferenceChange?: (enabled: boolean) => void }) {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<keyof Settings | null>(null);

  useEffect(() => { void loadSettings(); }, [userId]);

  async function loadSettings() {
    setLoading(true);
    const { data, error } = await supabase.from('profiles')
      .select('is_private,notifications_enabled,show_activity_status,allow_comments_from,allow_tags,allow_messages_from,read_receipts_enabled,data_saver_enabled')
      .eq('id', userId).maybeSingle();
    if (error) Alert.alert('सेटिंग्स नहीं खुलीं', error.message);
    else if (data) setSettings({ ...defaults, ...data });
    setLoading(false);
  }

  async function updateSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    if (savingKey !== null) return;
    const previous = settings[key];
    setSettings((current) => ({ ...current, [key]: value }));
    setSavingKey(key);
    const patch = { [key]: value } as unknown as Database['public']['Tables']['profiles']['Update'];
    let saveError: string | null = null;
    let saved = false;
    try {
      const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('id').maybeSingle();
      saveError = error?.message ?? null;
      saved = Boolean(data);
    } catch (caught) {
      saveError = caught instanceof Error ? caught.message : 'नेटवर्क समस्या हुई। कृपया दोबारा कोशिश करें।';
    } finally {
      setSavingKey(null);
    }
    if (saveError || !saved) {
      setSettings((current) => ({ ...current, [key]: previous }));
      Alert.alert('सेटिंग सेव नहीं हुई', saveError ?? 'आपकी प्रोफाइल अपडेट नहीं हुई। कृपया दोबारा लॉगिन करके फिर कोशिश करें।');
    } else if (key === 'data_saver_enabled') {
      onDataSaverPreferenceChange?.(value as boolean);
    } else if (key === 'notifications_enabled') {
      if (value === false) {
        const { error: tokenError } = await supabase.from('push_tokens').delete().eq('user_id', userId);
        if (tokenError) Alert.alert('नोटिफिकेशन टोकन नहीं हटे', tokenError.message);
      } else {
        onNotificationsPreferenceChange?.();
      }
    }
  }

  function settingRow(key: keyof Settings, title: string, description: string) {
    const value = settings[key];
    return (
      <View key={key} style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
        {savingKey === key ? <ActivityIndicator color="#c4b5fd" /> : key === 'allow_messages_from' ? (
          <View style={styles.messageOptions}>
            {([
              ['everyone', 'सब'],
              ['following', 'फॉलोअर्स'],
              ['none', 'कोई नहीं'],
            ] as const).map(([option, label]) => (
              <TouchableOpacity key={option} disabled={savingKey !== null} onPress={() => updateSetting('allow_messages_from', option)}
                style={[styles.messageOption, value === option && styles.messageOptionActive]}>
                <Text style={[styles.messageOptionText, value === option && styles.messageOptionTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Switch
            value={typeof value === 'boolean' ? value : value === 'everyone'}
            disabled={savingKey !== null}
            onValueChange={(enabled) => updateSetting(key, ((key === 'allow_comments_from') ? (enabled ? 'everyone' : 'none') : enabled) as Settings[typeof key])}
            trackColor={{ false: '#4b4b5b', true: '#7652b5' }}
            thumbColor={(typeof value === 'boolean' ? value : value === 'everyone') ? '#fff' : '#d1d1d8'}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>अकाउंट और प्राइवेसी सेटिंग्स</Text>
      {loading ? <ActivityIndicator color="#c4b5fd" style={{ marginTop: 16 }} /> : (
        <>
          {settingRow('is_private', 'प्राइवेट अकाउंट', 'चालू करने पर नए फॉलोअर्स को आपकी मंजूरी चाहिए।')}
          {settingRow('notifications_enabled', 'नोटिफिकेशन', 'ऐप नोटिफिकेशन पाने की आपकी पसंद सेव करें।')}
          {settingRow('show_activity_status', 'एक्टिविटी स्टेटस', 'दूसरे सदस्यों को आपकी सक्रिय स्थिति दिखाएँ।')}
          {settingRow('allow_comments_from', 'कमेंट की अनुमति', 'कौन आपकी पोस्ट पर कमेंट कर सकता है।')}
          {settingRow('allow_tags', 'टैग की अनुमति', 'दूसरे सदस्य आपको पोस्ट में टैग कर सकते हैं।')}
          {settingRow('allow_messages_from', 'मैसेज की अनुमति', 'सभी, केवल फॉलोअर्स, या किसी से भी मैसेज न लें।')}
          {settingRow('read_receipts_enabled', 'रीड रिसीट', 'मैसेज पढ़ने की जानकारी दिखाएँ।')}
          {settingRow('data_saver_enabled', 'डेटा सेवर', 'कम डेटा उपयोग करने की प्राथमिकता सेव करें।')}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#383847', paddingVertical: 12, gap: 12 },
  copy: { flex: 1 },
  messageOptions: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' },
  messageOption: { paddingHorizontal: 7, paddingVertical: 7, borderRadius: 9, backgroundColor: '#343442' },
  messageOptionActive: { backgroundColor: '#7652b5' },
  messageOptionText: { color: '#ccc', fontSize: 10, fontWeight: '600' },
  messageOptionTextActive: { color: '#fff' },
  title: { color: '#fff', fontSize: 14, fontWeight: '600' },
  description: { color: '#aaa', fontSize: 11, marginTop: 3 },
});
