import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import { supabase } from '../supabase';

type Notification = {
  id: string;
  user_id: string;
  actor_id: string | null;
  kind: string;
  entity_id: string | null;
  body: string | null;
  is_read: boolean;
  created_at: string;
  actor_name: string;
};

const labels: Record<string, string> = {
  like: '❤️ पसंद',
  comment: '💬 कमेंट',
  follow: '👤 नया फॉलोअर',
  follow_request: '🔒 फॉलो रिक्वेस्ट',
  message: '✉️ मैसेज',
};

export default function Notifications({ userId }: { userId: string }) {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const loadNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const { data, error } = await supabase.from('notifications')
      .select('id,user_id,actor_id,kind,entity_id,body,is_read,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) {
      if (!silent) Alert.alert('नोटिफिकेशन नहीं खुले', error.message);
      if (!silent) setLoading(false);
      return;
    }
    const rows = data ?? [];
    const actorIds = [...new Set(rows.map((row) => row.actor_id).filter((id): id is string => !!id))];
    let names = new Map<string, string>();
    if (actorIds.length) {
      const { data: profiles, error: profileError } = await supabase.from('profiles')
        .select('id,full_name,username').in('id', actorIds);
      if (!profileError) names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name || profile.username || 'Rajan Social सदस्य']));
    }
    setItems(rows.map((row) => ({
      ...row,
      actor_name: row.actor_id ? (names.get(row.actor_id) ?? 'Rajan Social सदस्य') : 'Rajan Social',
    })) as Notification[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadNotifications();
    const channel = supabase.channel(`notifications:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, () => { void loadNotifications(true); })
      .subscribe();
    const timer = setInterval(() => { void loadNotifications(true); }, 30000);
    return () => { clearInterval(timer); void supabase.removeChannel(channel); };
  }, [loadNotifications]);

  async function markRead(id: string) {
    const previous = items;
    try {
    setItems((current) => current.map((item) => item.id === id ? { ...item, is_read: true } : item));
    const { data, error } = await supabase.from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', userId).select('id').maybeSingle();
    if (error || !data) {
      setItems(previous);
      Alert.alert('नोटिफिकेशन अपडेट नहीं हुआ', error?.message ?? 'यह नोटिफिकेशन नहीं मिला या अनुमति उपलब्ध नहीं है।');
      void loadNotifications(true);
    }
    } catch (caught) {
      setItems(previous);
      Alert.alert('नोटिफिकेशन अपडेट नहीं हुआ', caught instanceof Error ? caught.message : 'कनेक्शन में समस्या है।');
      void loadNotifications(true);
    }
  }

  async function markAllRead() {
    setMarking(true);
    try {
    const { data, error } = await supabase.from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId).eq('is_read', false).select('id');
    if (error || (!data?.length && unread > 0)) {
      Alert.alert('अपडेट नहीं हुआ', error?.message ?? 'नोटिफिकेशन अपडेट नहीं हुए। कृपया दोबारा कोशिश करें।');
      void loadNotifications(true);
    }
    else setItems((current) => current.map((item) => ({ ...item, is_read: true })));
    } catch (caught) {
      Alert.alert('अपडेट नहीं हुआ', caught instanceof Error ? caught.message : 'कनेक्शन में समस्या है। कृपया दोबारा कोशिश करें।');
      void loadNotifications(true);
    } finally {
      setMarking(false);
    }
  }

  const unread = items.filter((item) => !item.is_read).length;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>नोटिफिकेशन {unread > 0 ? `· ${unread} नए` : ''}</Text>
          <Text style={styles.hint}>नए नोटिफिकेशन रीयलटाइम में आएँगे; कनेक्शन टूटने पर बैकअप रीफ्रेश भी होगा।</Text>
        </View>
        <TouchableOpacity onPress={() => void loadNotifications()}><Text style={styles.link}>रीफ्रेश</Text></TouchableOpacity>
      </View>
      {unread > 0 && (
        <TouchableOpacity style={styles.markAll} onPress={markAllRead} disabled={marking}>
          {marking ? <ActivityIndicator color="#fff" /> : <Text style={styles.markText}>सभी पढ़े हुए करें</Text>}
        </TouchableOpacity>
      )}
      {loading ? <ActivityIndicator color="#c4b5fd" style={{ marginTop: 14 }} /> : items.length === 0 ? (
        <Text style={styles.hint}>अभी कोई नोटिफिकेशन नहीं है।</Text>
      ) : items.map((item) => (
        <TouchableOpacity key={item.id} style={[styles.item, !item.is_read && styles.unread]} onPress={() => !item.is_read && void markRead(item.id)}>
          <View style={styles.itemCopy}>
            <Text style={styles.kind}>{labels[item.kind] ?? '🔔 अपडेट'}</Text>
            <Text style={styles.body}>{item.body || 'आपके अकाउंट में नया अपडेट है।'}</Text>
            <Text style={styles.actor}>{item.actor_name} · {new Date(item.created_at).toLocaleString('hi-IN')}</Text>
          </View>
          {!item.is_read && <View style={styles.dot} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '700' },
  hint: { color: '#999', fontSize: 11, marginTop: 5 },
  link: { color: '#c4b5fd', fontWeight: '700', padding: 7 },
  markAll: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: '#514078', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  markText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#383847', paddingVertical: 11, gap: 10 },
  unread: { backgroundColor: '#292638', marginHorizontal: -5, paddingHorizontal: 5, borderRadius: 8 },
  itemCopy: { flex: 1 },
  kind: { color: '#c4b5fd', fontSize: 12, fontWeight: '700' },
  body: { color: '#fff', fontSize: 13, marginTop: 3 },
  actor: { color: '#999', fontSize: 10, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#a78bfa' },
});
