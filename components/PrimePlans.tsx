import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PrimePlans() {
  function showPaymentPending(plan: string) {
    Alert.alert(
      'Prime भुगतान अभी तैयार नहीं है',
      plan + ' प्लान की स्क्रीन तैयार है, लेकिन सुरक्षित ऑनलाइन भुगतान और भुगतान की पुष्टि अभी जोड़ी नहीं गई है। अभी कोई पैसा न भेजें।'
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.crown}><Text style={styles.crownText}>✦</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>Rajan Social Prime</Text>
          <Text style={styles.subheading}>खास सुविधाएँ · अकाउंट-व्यापी प्लान</Text>
        </View>
        <Text style={styles.badge}>PRIME</Text>
      </View>

      <View style={styles.plan}>
        <View style={styles.planTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.planName}>Prime Chat</Text>
            <Text style={styles.description}>3 महीने तक अनलिमिटेड मैसेज</Text>
          </View>
          <View style={styles.priceWrap}>
            <Text style={styles.price}>₹49</Text>
            <Text style={styles.duration}>/ 3 महीने</Text>
          </View>
        </View>
        <Text style={styles.bullet}>✓ मैसेज की दैनिक सीमा नहीं</Text>
        <Text style={styles.bullet}>✓ पूरे अकाउंट पर लागू</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => showPaymentPending('₹49 Prime Chat')}>
          <Text style={styles.buttonText}>Prime Chat चुनें</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.plan}>
        <View style={styles.planTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.planName}>Prime Plus</Text>
            <Text style={styles.description}>5 महीने का प्राइवेसी और ब्लॉक प्लान</Text>
          </View>
          <View style={styles.priceWrap}>
            <Text style={styles.price}>₹99</Text>
            <Text style={styles.duration}>/ 5 महीने</Text>
          </View>
        </View>
        <Text style={styles.bullet}>✓ Prime Chat की सुविधाएँ</Text>
        <Text style={styles.bullet}>✓ पूरे अकाउंट पर प्राइवेसी और ब्लॉक कंट्रोल</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => showPaymentPending('₹99 Prime Plus')}>
          <Text style={styles.buttonText}>Prime Plus चुनें</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.note}>ध्यान दें: दोनों प्लान पूरे अकाउंट पर लागू होंगे। ब्लॉक सभी के लिए मुफ्त है। कोई भी Prime प्लान किसी दूसरे व्यक्ति का लगाया हुआ ब्लॉक नहीं हटाएगा और न ही उसकी प्राइवेसी पार करेगा। प्लान की अवधि भुगतान की सफल पुष्टि के बाद शुरू होगी।</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, padding: 15, backgroundColor: '#211b32', borderRadius: 16, borderWidth: 1, borderColor: '#59418b' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  crown: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#7652b5', alignItems: 'center', justifyContent: 'center' },
  crownText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  heading: { color: '#fff', fontSize: 18, fontWeight: '800' },
  subheading: { color: '#c4b5fd', fontSize: 12, marginTop: 2 },
  badge: { color: '#f5d98b', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  plan: { backgroundColor: '#171522', borderRadius: 12, padding: 13, marginTop: 9, borderWidth: 1, borderColor: '#39314d' },
  planTop: { flexDirection: 'row', alignItems: 'center' },
  planName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  description: { color: '#aaa3bc', fontSize: 12, marginTop: 3 },
  priceWrap: { alignItems: 'flex-end' },
  price: { color: '#f5d98b', fontSize: 24, fontWeight: '900' },
  duration: { color: '#aaa3bc', fontSize: 10 },
  bullet: { color: '#e4def0', fontSize: 12, marginTop: 9 },
  primaryButton: { backgroundColor: '#7652b5', borderRadius: 9, padding: 12, alignItems: 'center', marginTop: 13 },
  secondaryButton: { backgroundColor: '#45405f', borderRadius: 9, padding: 12, alignItems: 'center', marginTop: 13 },
  buttonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  note: { color: '#aaa3bc', fontSize: 10, lineHeight: 15, marginTop: 12 },
});
