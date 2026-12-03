import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import { supabase } from '../supabase';

type LedgerRow = {
  amount: number | string;
  entry_type: string;
  description: string | null;
  created_at: string;
};

type CreatorStats = {
  posts: number;
  views: number;
  followers: number;
};

function formatAmount(value: string | number) {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const exactFraction = fraction.replace(/0+$/, '');
  return `₹${negative ? '-' : ''}${grouped}${exactFraction ? '.' + exactFraction : ''}`;
}

export default function CreatorEarnings({ userId }: { userId: string }) {
  const [stats, setStats] = useState<CreatorStats>({ posts: 0, views: 0, followers: 0 });
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState('');

  const loadCreatorData = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    try {
      const [postsResult, followersResult, ledgerResult] = await Promise.all([
        supabase.from('posts').select('id', { count: 'exact' }).eq('user_id', userId).limit(500),
        supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', userId),
        supabase.from('wallet_ledger')
          .select('amount,entry_type,description,created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const firstError = postsResult.error || followersResult.error || ledgerResult.error;
      if (firstError) {
        setErrorText(firstError.message);
        return;
      }

      const postIds = (postsResult.data ?? []).map((post) => post.id);
      let viewCount = 0;
      if (postIds.length) {
        const viewsResult = await supabase.from('post_views')
          .select('post_id', { count: 'exact', head: true })
          .in('post_id', postIds);
        if (viewsResult.error) {
          setErrorText(viewsResult.error.message);
          return;
        }
        viewCount = viewsResult.count ?? 0;
      }

      const rows = (ledgerResult.data ?? []) as LedgerRow[];
      setStats({
        posts: postsResult.count ?? postIds.length,
        views: viewCount,
        followers: followersResult.count ?? 0,
      });
      setLedger(rows);
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : 'नेटवर्क समस्या के कारण क्रिएटर डेटा लोड नहीं हुआ।');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadCreatorData();
  }, [loadCreatorData]);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>RAJAN SOCIAL</Text>
          <Text style={styles.heading}>Creator Studio · कमाई</Text>
          <Text style={styles.subheading}>आपकी पहुँच, दर्शक और कमाई का रिकॉर्ड</Text>
        </View>
        <TouchableOpacity onPress={() => void loadCreatorData()} disabled={loading} style={styles.refresh}>
          <Text style={styles.refreshText}>रीफ्रेश</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>पुराना वॉलेट रिकॉर्ड</Text>
        <Text style={styles.balance}>रीड-ओनली</Text>
        <Text style={styles.balanceNote}>
          {ledger.length ? 'नीचे केवल हाल की 20 पुरानी एंट्री दिखाई जाती हैं; इसे कुल बैलेंस न मानें।' : 'अभी कोई पुरानी कमाई एंट्री दर्ज नहीं है।'}
        </Text>
        <View style={styles.payoutDisabled}>
          <Text style={styles.payoutDisabledText}>बैंक निकासी अभी बंद है · भुगतान सत्यापन और वयस्क की कानूनी सहायता बाकी है</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{loading ? '—' : stats.posts}</Text>
          <Text style={styles.statLabel}>पोस्ट</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{loading ? '—' : stats.views.toLocaleString('en-IN')}</Text>
          <Text style={styles.statLabel}>पोस्ट व्यू</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{loading ? '—' : stats.followers.toLocaleString('en-IN')}</Text>
          <Text style={styles.statLabel}>फॉलोअर्स</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Creator कमाई के रास्ते</Text>
      {[
        { icon: '📺', title: 'विज्ञापन से कमाई', detail: 'योग्य पोस्ट और वीडियो पर विज्ञापन राजस्व साझा करना', status: 'अभी शुरू नहीं' },
        { icon: '🎁', title: 'लाइव गिफ्ट और बैज', detail: 'दर्शकों से मिलने वाले गिफ्ट का सुरक्षित हिसाब', status: 'लाइव सिस्टम बाकी' },
        { icon: '⭐', title: 'फैन सब्सक्रिप्शन', detail: 'फॉलोअर की वैकल्पिक मासिक सदस्यता', status: 'अभी शुरू नहीं' },
        { icon: '🤝', title: 'ब्रांड सहयोग', detail: 'क्रिएटर और ब्रांड के बीच पारदर्शी सहयोग', status: 'मार्केटप्लेस बाकी' },
        { icon: '🔗', title: 'एफिलिएट लिंक', detail: 'योग्य रेफरल से मिलने वाला कमीशन', status: 'ट्रैकिंग बाकी' },
        { icon: '🏆', title: 'Creator बोनस', detail: 'स्पष्ट नियमों वाले विशेष अभियान और बोनस', status: 'अभी शुरू नहीं' },
        { icon: '📊', title: 'Creator Insights', detail: 'पोस्ट, व्यू और फॉलोअर की बुनियादी रिपोर्ट', status: 'बेसिक रिपोर्ट उपलब्ध' },
      ].map((item) => (
        <View key={item.title} style={styles.programRow}>
          <Text style={styles.programIcon}>{item.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.programTitle}>{item.title}</Text>
            <Text style={styles.programDetail}>{item.detail}</Text>
          </View>
          <Text style={styles.programStatus}>{item.status}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>हाल की कमाई एंट्री</Text>
      {loading ? (
        <ActivityIndicator color="#c4b5fd" style={{ marginVertical: 16 }} />
      ) : errorText ? (
        <Text style={styles.empty}>{errorText}</Text>
      ) : ledger.length === 0 ? (
        <Text style={styles.empty}>अभी कोई कमाई या निकासी दर्ज नहीं है। जब वैध कमाई सिस्टम चालू होगा, तभी असली एंट्री यहाँ दिखेगी।</Text>
      ) : (
        ledger.map((row, index) => (
          <View key={row.created_at + '-' + index} style={styles.ledgerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.ledgerTitle}>{row.description || row.entry_type}</Text>
              <Text style={styles.ledgerDate}>{new Date(row.created_at).toLocaleString('hi-IN')}</Text>
            </View>
            <Text style={styles.ledgerAmount}>{formatAmount(row.amount)}</Text>
          </View>
        ))
      )}

      <Text style={styles.footer}>
        जरूरी: अभी RS पर विज्ञापन भुगतान, गिफ्ट खरीद, सब्सक्रिप्शन और बैंक पेआउट चालू नहीं हैं। यह स्क्रीन उपलब्ध आँकड़े और दर्ज लेजर दिखाती है; कोई अनुमानित कमाई असली कमाई नहीं मानी जाएगी। भुगतान सुविधा तभी खुलेगी जब कानूनी वयस्क प्रतिनिधि, प्रदाता सत्यापन और वास्तविक राजस्व व्यवस्था तैयार हो।
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#1c1b2a', borderRadius: 16, borderWidth: 1, borderColor: '#3c3655' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  eyebrow: { color: '#a78bfa', fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  heading: { color: '#fff', fontSize: 19, fontWeight: '900', marginTop: 3 },
  subheading: { color: '#aaa3bc', fontSize: 11, marginTop: 3 },
  refresh: { paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#39324e', borderRadius: 9 },
  refreshText: { color: '#e9ddff', fontSize: 11, fontWeight: '800' },
  balanceCard: { backgroundColor: '#171522', borderRadius: 13, padding: 14, borderWidth: 1, borderColor: '#51416f' },
  balanceLabel: { color: '#c4b5fd', fontSize: 11, fontWeight: '700' },
  balance: { color: '#f5d98b', fontSize: 30, fontWeight: '900', marginTop: 5 },
  balanceNote: { color: '#aaa3bc', fontSize: 10, marginTop: 3 },
  payoutDisabled: { backgroundColor: '#393044', borderRadius: 8, padding: 9, marginTop: 12 },
  payoutDisabledText: { color: '#f0d7a1', fontSize: 10, lineHeight: 15, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  statCard: { flex: 1, backgroundColor: '#171522', borderRadius: 10, padding: 11, alignItems: 'center' },
  statValue: { color: '#fff', fontSize: 18, fontWeight: '900' },
  statLabel: { color: '#aaa3bc', fontSize: 10, marginTop: 3 },
  sectionTitle: { color: '#f5d98b', fontSize: 13, fontWeight: '900', marginTop: 17, marginBottom: 7 },
  programRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#302a40' },
  programIcon: { fontSize: 20, width: 27 },
  programTitle: { color: '#fff', fontSize: 12, fontWeight: '800' },
  programDetail: { color: '#aaa3bc', fontSize: 10, lineHeight: 14, marginTop: 3 },
  programStatus: { color: '#c4b5fd', fontSize: 9, fontWeight: '800', maxWidth: 84, textAlign: 'right' },
  empty: { color: '#aaa3bc', fontSize: 11, lineHeight: 16, paddingVertical: 10 },
  ledgerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#302a40' },
  ledgerTitle: { color: '#eee', fontSize: 11, fontWeight: '700' },
  ledgerDate: { color: '#888', fontSize: 9, marginTop: 3 },
  ledgerAmount: { color: '#f5d98b', fontSize: 12, fontWeight: '900', marginLeft: 8 },
  footer: { color: '#9d96ac', fontSize: 9, lineHeight: 14, marginTop: 14 },
});
