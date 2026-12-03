import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

type CampaignRow = {
  campaign_id: string;
  campaign_name: string;
  agreed_budget: string | number;
  platform_fee_rate: string | number;
  total_billable_days: string | number;
  total_impressions: number;
  total_clicks: number;
  total_views: number;
  creator_agreed_fees: string | number;
  inbound_settled_rupees: string | number;
  outbound_settled_rupees: string | number;
  latest_status: string | null;
  created_at: string;
};

type CreatorRow = {
  campaign_id: string;
  campaign_name: string;
  agreed_fee: string | number;
  billable_days: string | number;
  impressions: number;
  clicks: number;
  views: number;
  submitted_expenses: string | number;
  approved_expenses: string | number;
  total_paid_rupees: string | number;
};

type AdvertiserRow = {
  display_name: string;
  campaigns_count: number;
  total_agreed_budget: string | number;
  total_paid_rupees: string | number;
  total_pending_rupees: string | number;
};

function amount(value: string | number | null | undefined) {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const exactFraction = fraction.replace(/0+$/, '');
  return `₹${negative ? '-' : ''}${grouped}${exactFraction ? '.' + exactFraction : ''}`;
}

function count(value: number | null | undefined) {
  return (value ?? 0).toLocaleString('en-IN');
}

export default function FinanceLedger({ userId }: { userId: string }) {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [creatorRows, setCreatorRows] = useState<CreatorRow[]>([]);
  const [advertiserRows, setAdvertiserRows] = useState<AdvertiserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorText('');
    const [campaignResult, creatorResult, advertiserResult] = await Promise.all([
      supabase.from('finance_campaign_financial_summary')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('finance_creator_account_summary')
        .select('*')
        .eq('creator_user_id', userId)
        .limit(50),
      supabase.from('finance_advertiser_account_summary')
        .select('*')
        .eq('owner_user_id', userId)
        .limit(50),
    ]);

    const firstError = campaignResult.error || creatorResult.error || advertiserResult.error;
    if (firstError) {
      setErrorText(firstError.message);
      setLoading(false);
      return;
    }

    setCampaigns((campaignResult.data ?? []) as CampaignRow[]);
    setCreatorRows((creatorResult.data ?? []) as CreatorRow[]);
    setAdvertiserRows((advertiserResult.data ?? []) as AdvertiserRow[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>RAJAN SOCIAL · AD ACCOUNTING</Text>
          <Text style={styles.title}>विज्ञापन और क्रिएटर हिसाब</Text>
          <Text style={styles.subtitle}>कैंपेन, डिलीवरी, खर्च और दर्ज भुगतान का रीड-ओनली रिकॉर्ड</Text>
        </View>
        <TouchableOpacity onPress={() => void load()} disabled={loading} style={styles.refresh}>
          <Text style={styles.refreshText}>रीफ्रेश</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#c4b5fd" style={{ marginVertical: 18 }} />
      ) : errorText ? (
        <Text style={styles.empty}>हिसाब लोड नहीं हुआ: {errorText}</Text>
      ) : (
        <>
          <Text style={styles.section}>आपके विज्ञापनदाता खाते</Text>
          {advertiserRows.length === 0 ? (
            <Text style={styles.empty}>अभी आपके नाम पर कोई विज्ञापनदाता खाता दर्ज नहीं है।</Text>
          ) : advertiserRows.map((row, index) => (
            <View key={row.display_name + index} style={styles.summaryCard}>
              <Text style={styles.cardTitle}>{row.display_name}</Text>
              <Text style={styles.line}>कैंपेन: {count(row.campaigns_count)}</Text>
              <Text style={styles.line}>कुल तय बजट: {amount(row.total_agreed_budget)}</Text>
              <Text style={styles.line}>दर्ज प्राप्त भुगतान: {amount(row.total_paid_rupees)}</Text>
              <Text style={styles.line}>दर्ज बाकी रकम: {amount(row.total_pending_rupees)}</Text>
            </View>
          ))}

          <Text style={styles.section}>आपकी क्रिएटर कैंपेन कमाई</Text>
          {creatorRows.length === 0 ? (
            <Text style={styles.empty}>अभी आपके लिए कोई ब्रांड कैंपेन असाइन नहीं हुआ है।</Text>
          ) : creatorRows.map((row) => (
            <View key={row.campaign_id} style={styles.summaryCard}>
              <Text style={styles.cardTitle}>{row.campaign_name}</Text>
              <Text style={styles.line}>तय क्रिएटर फीस: {amount(row.agreed_fee)}</Text>
              <Text style={styles.line}>दर्ज खर्च: {amount(row.submitted_expenses)}</Text>
              <Text style={styles.line}>मंजूर खर्च: {amount(row.approved_expenses)}</Text>
              <Text style={styles.line}>दर्ज भुगतान: {amount(row.total_paid_rupees)}</Text>
              <Text style={styles.line}>डिलीवरी दिन: {String(row.billable_days ?? '0')}</Text>
              <Text style={styles.line}>इम्प्रेशन / क्लिक / व्यू: {count(row.impressions)} / {count(row.clicks)} / {count(row.views)}</Text>
            </View>
          ))}

          <Text style={styles.section}>दिखने वाले कैंपेन रिकॉर्ड</Text>
          {campaigns.length === 0 ? (
            <Text style={styles.empty}>अभी कोई कैंपेन रिकॉर्ड उपलब्ध नहीं है।</Text>
          ) : campaigns.map((row) => (
            <View key={row.campaign_id} style={styles.campaignRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{row.campaign_name}</Text>
                <Text style={styles.meta}>स्थिति: {row.latest_status ?? 'स्थिति दर्ज नहीं'}</Text>
                <Text style={styles.meta}>डिलीवरी दिन: {String(row.total_billable_days ?? '0')} · व्यू: {count(row.total_views)}</Text>
                <Text style={styles.meta}>इम्प्रेशन: {count(row.total_impressions)} · क्लिक: {count(row.total_clicks)}</Text>
              </View>
              <View style={styles.amountColumn}>
                <Text style={styles.amountLabel}>बजट</Text>
                <Text style={styles.amountValue}>{amount(row.agreed_budget)}</Text>
                <Text style={styles.amountLabel}>प्राप्त / भेजा</Text>
                <Text style={styles.amountValue}>{amount(row.inbound_settled_rupees)} / {amount(row.outbound_settled_rupees)}</Text>
              </View>
            </View>
          ))}
        </>
      )}

      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          यह केवल दर्ज हिसाब दिखाता है। कोई बैंक भुगतान, UPI ट्रांसफर या क्रिएटर payout इस स्क्रीन से नहीं होता। वास्तविक भुगतान शुरू करने से पहले कानूनी वयस्क/व्यवसाय, पेमेंट प्रोवाइडर और अकाउंटेंट की जाँच जरूरी है।
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#171d2a', borderRadius: 16, borderWidth: 1, borderColor: '#34445f' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  eyebrow: { color: '#a5c8ff', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  title: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#aebbd0', fontSize: 10, marginTop: 3, lineHeight: 15 },
  refresh: { paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#2b3b55', borderRadius: 9 },
  refreshText: { color: '#e1edff', fontSize: 11, fontWeight: '800' },
  section: { color: '#b9d5ff', fontSize: 12, fontWeight: '900', marginTop: 14, marginBottom: 7 },
  summaryCard: { backgroundColor: '#111722', borderRadius: 11, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#29384c' },
  cardTitle: { color: '#fff', fontSize: 12, fontWeight: '900', marginBottom: 5 },
  line: { color: '#c5d0df', fontSize: 10, lineHeight: 16 },
  campaignRow: { flexDirection: 'row', gap: 8, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#29384c' },
  meta: { color: '#9eacc0', fontSize: 9, lineHeight: 15 },
  amountColumn: { alignItems: 'flex-end', justifyContent: 'center', maxWidth: 130 },
  amountLabel: { color: '#8293aa', fontSize: 8, marginTop: 3 },
  amountValue: { color: '#d6e7ff', fontSize: 10, fontWeight: '800', textAlign: 'right' },
  empty: { color: '#aebbd0', fontSize: 10, lineHeight: 16, paddingVertical: 8 },
  notice: { backgroundColor: '#2c2b27', borderRadius: 9, padding: 10, marginTop: 14 },
  noticeText: { color: '#f1d7a0', fontSize: 9, lineHeight: 14 },
});
