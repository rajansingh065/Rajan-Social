import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useState } from 'react';

export default function HomeScreen() {
  const [likes, setLikes] = useState(0);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.logo}>RAJAN SOCIAL</Text>
      <Text style={styles.subtitle}>दुनिया से जुड़ने का नया अंदाज़ 🌍</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {['आपकी स्टोरी', 'Rajan', 'दोस्त', 'दुनिया', 'क्रिएटर'].map((name, i) => (
          <View style={styles.story} key={i}>
            <View style={styles.circle}>
              <Text style={styles.storyIcon}>👤</Text>
            </View>
            <Text style={styles.storyName}>{name}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.card}>
        <Text style={styles.name}>Rajan Singh</Text>
        <Text style={styles.time}>अभी-अभी · सार्वजनिक</Text>
        <Text style={styles.post}>
          नमस्कार दोस्तों! स्वागत है Rajan Social में। ❤️
        </Text>
        <View style={styles.imagePlaceholder}>
          <Text style={styles.imageText}>📸 पोस्ट की तस्वीर यहाँ दिखेगी</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => setLikes(likes + 1)}>
            <Text style={styles.action}>❤️ पसंद {likes}</Text>
          </TouchableOpacity>
          <Text style={styles.action}>💬 टिप्पणी</Text>
          <Text style={styles.action}>↗ साझा करें</Text>
        </View>
      </View>

      <Text style={styles.footer}>Rajan Social — आपका अपना मंच 🌟</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#101018', padding: 16 },
  logo: { color: '#ffffff', fontSize: 27, fontWeight: 'bold', marginTop: 25 },
  subtitle: { color: '#aaa', marginBottom: 25 },
  story: { alignItems: 'center', marginRight: 16 },
  circle: { width: 65, height: 65, borderRadius: 35, borderWidth: 3, borderColor: '#a855f7', justifyContent: 'center', alignItems: 'center' },
  storyIcon: { fontSize: 28 },
  storyName: { color: 'white', marginTop: 6 },
  card: { backgroundColor: '#20202c', borderRadius: 15, padding: 15, marginTop: 25 },
  name: { color: 'white', fontSize: 17, fontWeight: 'bold' },
  time: { color: '#999', marginTop: 4 },
  post: { color: 'white', fontSize: 16, marginVertical: 18 },
  imagePlaceholder: { height: 180, backgroundColor: '#303044', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  imageText: { color: '#ccc' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  action: { color: 'white', fontSize: 13 },
  footer: { color: '#999', textAlign: 'center', marginVertical: 30 }
});
