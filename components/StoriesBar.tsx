import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from './AppText';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../supabase';
import MediaVideo from './MediaVideo';

type Story = { id: string; user_id: string; media_url: string; media_type: 'image' | 'video'; created_at: string; author_name: string; signed_url: string };

export default function StoriesBar({ userId, dataSaverEnabled = false }: { userId: string; dataSaverEnabled?: boolean }) {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeStory, setActiveStory] = useState<Story | null>(null);

  const loadStories = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('stories')
      .select('id,user_id,media_url,media_type,created_at,profiles(full_name,username)')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) {
      Alert.alert('स्टोरी लोड नहीं हुई', error.message);
      setLoading(false);
      return;
    }
    const rows = data ?? [];
    const ready = await Promise.all(rows.map(async (row: any) => {
      const { data: signed } = await supabase.storage.from('stories').createSignedUrl(row.media_url, 3600);
      if (!signed?.signedUrl) return null;
      return {
        id: row.id,
        user_id: row.user_id,
        media_url: row.media_url,
        media_type: row.media_type === 'video' ? 'video' : 'image',
        created_at: row.created_at,
        author_name: row.profiles?.full_name ?? row.profiles?.username ?? 'सदस्य',
        signed_url: signed.signedUrl,
      } as Story;
    }));
    setStories(ready.filter((item): item is Story => item !== null));
    setLoading(false);
  }, []);

  useEffect(() => { loadStories(); }, [loadStories]);

  async function deleteStory(story: Story) {
    if (story.user_id !== userId) return;
    Alert.alert('स्टोरी डिलीट करें?', 'यह स्टोरी तुरंत हट जाएगी।', [
      { text: 'रद्द करें', style: 'cancel' },
      { text: 'डिलीट करें', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('stories').delete().eq('id', story.id).eq('user_id', userId);
        if (error) { Alert.alert('स्टोरी डिलीट नहीं हुई', error.message); return; }
        const { error: storageError } = await supabase.storage.from('stories').remove([story.media_url]);
        setStories((current) => current.filter((item) => item.id !== story.id));
        setActiveStory(null);
        if (storageError) Alert.alert('स्टोरी हट गई', 'मीडिया फ़ाइल हटाने में समस्या आई: ' + storageError.message);
        else Alert.alert('हो गया', 'आपकी स्टोरी डिलीट हो गई।');
      } },
    ]);
  }

  async function addStory() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('अनुमति जरूरी है', 'स्टोरी लगाने के लिए फोटो लाइब्रेरी की अनुमति दें।');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsEditing: true, quality: dataSaverEnabled ? 0.5 : 0.82 });
    if (result.canceled || !result.assets[0]) return;
    setUploading(true);
    try {
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 100 * 1024 * 1024) throw new Error('स्टोरी के लिए 100 MB से छोटी फोटो या वीडियो चुनें।');
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const ext = (asset.mimeType?.split('/')[1] || (asset.type === 'video' ? 'mp4' : 'jpg')).replace('jpeg', 'jpg');
      const path = `${userId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('stories').upload(path, blob, { contentType: asset.mimeType ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg'), upsert: false });
      if (uploadError) throw uploadError;
      const expiresAt = new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString();
      const { error: insertError } = await supabase.from('stories').insert({ user_id: userId, media_url: path, media_type: asset.type === 'video' ? 'video' : 'image', expires_at: expiresAt });
      if (insertError) {
        await supabase.storage.from('stories').remove([path]);
        throw insertError;
      }
      await loadStories();
      Alert.alert('स्टोरी लग गई', 'यह स्टोरी 26 घंटे बाद अपने-आप एक्सपायर होगी।');
    } catch (error: any) {
      Alert.alert('स्टोरी अपलोड नहीं हुई', error?.message ?? 'कृपया फिर कोशिश करें।');
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>स्टोरी</Text>
        <TouchableOpacity onPress={loadStories}><Text style={styles.refresh}>रीफ्रेश</Text></TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        <TouchableOpacity style={styles.storyItem} onPress={addStory} disabled={uploading}>
          <View style={styles.addCircle}>{uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.plus}>＋</Text>}</View>
          <Text style={styles.name}>आपकी स्टोरी</Text>
        </TouchableOpacity>
        {loading && stories.length === 0 ? <ActivityIndicator color="#a78bfa" /> : stories.map((story) => (
          <TouchableOpacity key={story.id} style={styles.storyItem} onPress={() => setActiveStory(story)}>
            {story.media_type === 'video' ? <View style={styles.videoCircle}><Text style={styles.videoPlay}>▶</Text></View> : <Image source={{ uri: story.signed_url }} style={styles.circleImage} />}
            <Text style={styles.name} numberOfLines={1}>{story.author_name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <Modal visible={!!activeStory} transparent animationType="fade" onRequestClose={() => setActiveStory(null)}>
        <View style={styles.viewer}>
          {!!activeStory && (activeStory.media_type === 'video' ? <MediaVideo key={activeStory.id} uri={activeStory.signed_url} style={styles.fullImage} autoPlay={!dataSaverEnabled} loop /> : <Image source={{ uri: activeStory.signed_url }} style={styles.fullImage} resizeMode="contain" />)}
          <TouchableOpacity style={styles.close} onPress={() => setActiveStory(null)}><Text style={styles.closeText}>बंद करें ✕</Text></TouchableOpacity>
          {!!activeStory && <Text style={styles.viewerName}>{activeStory.author_name}</Text>}
          {!!activeStory && activeStory.user_id === userId && (
            <TouchableOpacity style={styles.deleteStoryButton} onPress={() => deleteStory(activeStory)}>
              <Text style={styles.closeText}>🗑 स्टोरी डिलीट</Text>
            </TouchableOpacity>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 12, marginBottom: 10, paddingVertical: 12, backgroundColor: '#20202c', borderRadius: 14 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, marginBottom: 10 },
  heading: { color: '#fff', fontSize: 17, fontWeight: '700' },
  refresh: { color: '#c4b5fd', fontWeight: '600' },
  list: { paddingHorizontal: 10, gap: 14, alignItems: 'center' },
  storyItem: { width: 66, alignItems: 'center' },
  addCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#45405f', borderWidth: 2, borderColor: '#a78bfa', alignItems: 'center', justifyContent: 'center' },
  plus: { color: '#fff', fontSize: 30, lineHeight: 34 },
  circleImage: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#a78bfa' },
  videoCircle: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#a78bfa', backgroundColor: '#39334f', alignItems: 'center', justifyContent: 'center' },
  videoPlay: { color: '#fff', fontSize: 18 },
  name: { color: '#ddd', fontSize: 10, marginTop: 5, maxWidth: 66 },
  viewer: { flex: 1, backgroundColor: '#08080d', justifyContent: 'center', alignItems: 'center' },
  fullImage: { width: '100%', height: '82%' },
  close: { position: 'absolute', top: 48, right: 18, backgroundColor: '#292936', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  closeText: { color: '#fff', fontWeight: '700' },
  viewerName: { color: '#fff', position: 'absolute', top: 52, left: 18, fontWeight: '700' },
  deleteStoryButton: { position: 'absolute', bottom: 42, alignSelf: 'center', backgroundColor: '#7f1d1d', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 22 },
});
