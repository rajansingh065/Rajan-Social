import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import { supabase } from '../supabase';

type Report = { id: string; target_type: string; target_id: string; reason: string; status: string; created_at: string };

export default function AdminModeration() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setChecked(true);
        Alert.alert('एडमिन जाँच नहीं हुई', error.message);
        return;
      }
      const admin = data.session?.user.app_metadata?.role === 'admin';
      setIsAdmin(admin);
      setChecked(true);
      if (admin) void loadReports();
    }).catch((error: unknown) => {
      if (!active) return;
      setChecked(true);
      Alert.alert('एडमिन जाँच नहीं हुई', error instanceof Error ? error.message : 'कृपया फिर कोशिश करें।');
    });
    return () => { active = false; };
  }, []);

  async function loadReports() {
    setLoading(true);
    const { data, error } = await supabase.from('reports')
      .select('id,target_type,target_id,reason,status,created_at')
      .order('created_at', { ascending: false }).limit(100);
    setLoading(false);
    if (error) { Alert.alert('रिपोर्ट नहीं खुलीं', error.message); return; }
    setReports((data ?? []) as Report[]);
  }

  async function updateStatus(report: Report, status: 'reviewing' | 'resolved' | 'rejected') {
    const { data, error } = await supabase.from('reports').update({ status }).eq('id', report.id).select('id').maybeSingle();
    if (error) { Alert.alert('स्थिति अपडेट नहीं हुई', error.message); return; }
    if (!data) { Alert.alert('स्थिति अपडेट नहीं हुई', 'रिपोर्ट नहीं मिली या आपके पास इसे बदलने की अनुमति नहीं है।'); return; }
    setReports((current) => current.map((item) => item.id === report.id ? { ...item, status } : item));
  }

  if (!checked || !isAdmin) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.heading}>एडमिन रिपोर्ट मॉडरेशन</Text>
        <TouchableOpacity onPress={loadReports}><Text style={styles.link}>रिफ्रेश</Text></TouchableOpacity>
      </View>
      {loading && <ActivityIndicator color="#a78bfa" />}
      {!loading && reports.length === 0 && <Text style={styles.hint}>अभी कोई रिपोर्ट नहीं है।</Text>}
      {reports.map((report) => (
        <View key={report.id} style={styles.report}>
          <Text style={styles.title}>{report.target_type} · {report.reason}</Text>
          <Text style={styles.hint}>लक्ष्य ID: {report.target_id}</Text>
          <Text style={styles.hint}>स्थिति: {report.status} · {new Date(report.created_at).toLocaleString('hi-IN')}</Text>
          <View style={styles.actions}>
            <TouchableOpacity onPress={() => updateStatus(report, 'reviewing')}><Text style={styles.link}>जाँच में</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => updateStatus(report, 'resolved')}><Text style={styles.link}>समाधान</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => updateStatus(report, 'rejected')}><Text style={styles.link}>खारिज</Text></TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { margin: 16, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { color: '#fff', fontSize: 17, fontWeight: '700' },
  report: { borderTopWidth: 1, borderTopColor: '#383847', paddingTop: 10, marginTop: 10 },
  title: { color: '#fff', fontWeight: '700' },
  hint: { color: '#aaa', fontSize: 12, marginTop: 5 },
  link: { color: '#c4b5fd', fontWeight: '700', padding: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
});
