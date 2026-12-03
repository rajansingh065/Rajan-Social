import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Alert,
  Image,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import Text from './components/AppText';
import TextInput from './components/AppTextInput';
import type { Session } from '@supabase/supabase-js';
import * as ImagePicker from 'expo-image-picker';
import Constants from 'expo-constants';
import * as ExpoNotifications from 'expo-notifications';
import { supabase } from './supabase';
import StoriesBar from './components/StoriesBar';
import PeopleSearch from './components/PeopleSearch';
import DirectMessages from './components/DirectMessages';
import AdminModeration from './components/AdminModeration';
import AccountSettings from './components/AccountSettings';
import PrimePlans from './components/PrimePlans';
import CreatorEarnings from './components/CreatorEarnings';
import FinanceLedger from './components/FinanceLedger';
import EmergencyCenter from './components/EmergencyCenter';
import Notifications from './components/Notifications';
import MediaVideo from './components/MediaVideo';
import { sendSocialPush } from './push';

if (Platform.OS !== 'web') {
  ExpoNotifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: true, shouldShowBanner: true, shouldShowList: true }),
  });
}

type Post = {
  id: string;
  user_id: string;
  caption: string;
  media_url: string | null;
  media_path?: string | null;
  media_type: 'image' | 'video' | 'text';
  created_at: string;
  likes: number;
  liked: boolean;
  author_name?: string | null;
  allow_comments_from?: string | null;
};

type Comment = { id: string; user_id: string; body: string; created_at: string };

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [otp, setOtp] = useState('');
  const [signupMode, setSignupMode] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [authMethod, setAuthMethod] = useState<'email' | 'sms' | 'whatsapp' | 'backup'>('email');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [caption, setCaption] = useState('');
  const [tagUsernames, setTagUsernames] = useState('');
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [feedCursor, setFeedCursor] = useState<{ created_at: string; id: string } | null>(null);
  const [profileName, setProfileName] = useState('');
  const [profileUsername, setProfileUsername] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const [profileAvatarPath, setProfileAvatarPath] = useState<string | null>(null);
  const [pickedAvatar, setPickedAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, Comment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [pushRegistrationVersion, setPushRegistrationVersion] = useState(0);
  const [currentPushToken, setCurrentPushToken] = useState<string | null>(null);
  const [dataSaverEnabled, setDataSaverEnabled] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) Alert.alert('Session error', error.message);
      setSession(data.session);
      setCheckingSession(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadPosts();
      loadProfile();
    } else {
      setPosts([]);
      setProfileName('');
      setCommentsByPost({});
    }
  }, [session?.user.id, pushRegistrationVersion]);

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || Platform.OS === 'web') return;
    const activeUserId = userId;
    let active = true;
    async function registerPushToken() {
      const { data: preferences } = await supabase.from('profiles')
        .select('notifications_enabled').eq('id', activeUserId).maybeSingle();
      if (preferences?.notifications_enabled === false) return;
      if (Platform.OS === 'android') {
        await ExpoNotifications.setNotificationChannelAsync('default', {
          name: 'Rajan Social', importance: ExpoNotifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250], lightColor: '#a78bfa',
        });
      }
      const current = await ExpoNotifications.getPermissionsAsync();
      const permission = current.status === 'granted' ? current : await ExpoNotifications.requestPermissionsAsync();
      if (permission.status !== 'granted') return;
      const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        console.warn('Push token registration skipped: EAS projectId is not configured.');
        return;
      }
      const token = (await ExpoNotifications.getExpoPushTokenAsync({ projectId })).data;
      if (!active) return;
      setCurrentPushToken(token);
      const { error } = await supabase.from('push_tokens').upsert({
        user_id: activeUserId, expo_push_token: token, device_label: Platform.OS,
      }, { onConflict: 'expo_push_token' });
      if (error) console.warn('Push token save failed:', error.message);
    }
    void registerPushToken().catch((error) => console.warn('Push registration failed:', error));
    return () => { active = false; };
  }, [session?.user.id]);

  const draftStorageKey = session?.user ? `rs-post-draft:${session.user.id}` : null;

  useEffect(() => {
    let active = true;
    async function loadDraft() {
      if (!draftStorageKey) return;
      setDraftLoading(true);
      try {
        const raw = await AsyncStorage.getItem(draftStorageKey);
        if (!active || !raw) return;
        const saved = JSON.parse(raw) as { caption?: string; tags?: string; savedAt?: string };
        setCaption(saved.caption ?? '');
        setTagUsernames(saved.tags ?? '');
        setDraftSavedAt(saved.savedAt ?? null);
      } catch (error) {
        console.warn('Could not load post draft:', error);
      } finally {
        if (active) setDraftLoading(false);
      }
    }
    void loadDraft();
    return () => { active = false; };
  }, [draftStorageKey]);

  async function savePostDraft() {
    if (!draftStorageKey) return;
    const savedAt = new Date().toISOString();
    try {
      await AsyncStorage.setItem(draftStorageKey, JSON.stringify({
        caption: caption.slice(0, 2200),
        tags: tagUsernames.slice(0, 300),
        savedAt,
      }));
      setDraftSavedAt(savedAt);
      Alert.alert('ड्राफ्ट सेव हो गया', 'आपका टेक्स्ट और टैग इसी डिवाइस पर सेव हैं। चुनी हुई फोटो/वीडियो सेव नहीं हुई है।');
    } catch (error: any) {
      Alert.alert('ड्राफ्ट सेव नहीं हुआ', error?.message ?? 'डिवाइस स्टोरेज उपलब्ध नहीं है।');
    }
  }

  async function clearPostDraft() {
    if (!draftStorageKey) return;
    try {
      await AsyncStorage.removeItem(draftStorageKey);
      setDraftSavedAt(null);
      setCaption('');
      setTagUsernames('');
      Alert.alert('ड्राफ्ट हट गया', 'सेव किया हुआ टेक्स्ट ड्राफ्ट हटा दिया गया।');
    } catch (error: any) {
      Alert.alert('ड्राफ्ट नहीं हटा', error?.message ?? 'कृपया फिर कोशिश करें।');
    }
  }

  async function loadProfile() {
    if (!session?.user) return;
    const { data, error } = await supabase.from('profiles').select('full_name,username,bio,avatar_url,data_saver_enabled').eq('id', session.user.id).maybeSingle();
    if (error) { Alert.alert('प्रोफाइल लोड नहीं हुई', error.message); return; }
    if (data) {
      setProfileName(data.full_name ?? data.username ?? '');
      setProfileUsername(data.username ?? '');
      setProfileBio(data.bio ?? '');
      setDataSaverEnabled(data.data_saver_enabled ?? false);
      setProfileAvatarPath(data.avatar_url ?? null);
      if (data.avatar_url) {
        const { data: signed } = await supabase.storage.from('avatars').createSignedUrl(data.avatar_url, 3600);
        setProfileAvatarUrl(signed?.signedUrl ?? null);
      } else setProfileAvatarUrl(null);
    }
    else {
      const suggested = (session.user.email ?? 'member').split('@')[0].slice(0, 40);
      const { error: createError } = await supabase.from('profiles').insert({ id: session.user.id, full_name: suggested });
      if (createError) Alert.alert('प्रोफाइल नहीं बनी', createError.message);
      else setProfileName(suggested);
    }
  }

  async function chooseProfileAvatar() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('अनुमति जरूरी है', 'प्रोफाइल फोटो चुनने के लिए फोटो लाइब्रेरी की अनुमति दें।'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: dataSaverEnabled ? 0.5 : 0.82 });
    if (!result.canceled && result.assets[0]) setPickedAvatar(result.assets[0]);
  }

  async function saveProfile() {
    if (!session?.user) return;
    const name = profileName.trim();
    const username = profileUsername.trim().toLowerCase().replace(/^@/, '');
    const bio = profileBio.trim();
    if (!name) { Alert.alert('नाम लिखें', 'प्रोफाइल नाम खाली नहीं हो सकता।'); return; }
    if (username && !/^[a-z0-9._]{3,30}$/.test(username)) { Alert.alert('यूज़रनेम जाँचें', 'यूज़रनेम 3–30 अक्षरों का हो; अंग्रेज़ी के छोटे अक्षर, अंक, डॉट और अंडरस्कोर इस्तेमाल करें।'); return; }
    if (bio.length > 160) { Alert.alert('बायो बहुत लंबा है', 'बायो अधिकतम 160 अक्षरों का रखें।'); return; }
    setProfileBusy(true);
    let avatarPath = profileAvatarPath;
    let newlyUploadedAvatarPath: string | null = null;
    if (pickedAvatar) {
      try {
        const response = await fetch(pickedAvatar.uri);
        const blob = await response.blob();
        const ext = (pickedAvatar.mimeType?.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
        avatarPath = `${session.user.id}/${Date.now()}.${ext}`;
        newlyUploadedAvatarPath = avatarPath;
        const { error: uploadError } = await supabase.storage.from('avatars').upload(avatarPath, blob, { contentType: pickedAvatar.mimeType ?? 'image/jpeg', upsert: false });
        if (uploadError) throw uploadError;
      } catch (uploadError: any) {
        setProfileBusy(false);
        Alert.alert('प्रोफाइल फोटो अपलोड नहीं हुई', uploadError?.message ?? 'कृपया फिर कोशिश करें।');
        return;
      }
    }
    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername && !/^[a-z0-9._]{3,30}$/.test(cleanUsername)) {
      Alert.alert('यूज़रनेम सही नहीं है', 'यूज़रनेम 3 से 30 अक्षरों का हो और उसमें केवल a-z, 0-9, dot या underscore हों।');
      return;
    }
    const { error } = await supabase.from('profiles').upsert({ id: session.user.id, full_name: name.trim(), username: cleanUsername || null, bio: bio.trim() || null, ...(pickedAvatar ? { avatar_url: avatarPath } : {}) }, { onConflict: 'id' });
    setProfileBusy(false);
    if (error) {
      if (newlyUploadedAvatarPath) await supabase.storage.from('avatars').remove([newlyUploadedAvatarPath]);
      Alert.alert('प्रोफाइल सेव नहीं हुई', error.message);
    } else {
      if (newlyUploadedAvatarPath && profileAvatarPath && profileAvatarPath !== newlyUploadedAvatarPath) {
        const { error: oldAvatarError } = await supabase.storage.from('avatars').remove([profileAvatarPath]);
        if (oldAvatarError) Alert.alert('प्रोफाइल सेव हो गई', 'पुरानी फोटो हटाने में समस्या आई: ' + oldAvatarError.message);
      }
      setProfileAvatarPath(avatarPath);
      setPickedAvatar(null);
      if (avatarPath) {
        const { data: signed } = await supabase.storage.from('avatars').createSignedUrl(avatarPath, 3600);
        setProfileAvatarUrl(signed?.signedUrl ?? null);
      }
      Alert.alert('सेव हो गया', 'आपकी प्रोफाइल अपडेट हो गई।');
    }
  }

  async function loadComments(postId: string) {
    const { data, error } = await supabase.from('comments').select('id,user_id,body,created_at').eq('post_id', postId).order('created_at', { ascending: false }).limit(50);
    if (error) Alert.alert('कमेंट लोड नहीं हुए', error.message);
    else setCommentsByPost((current) => ({ ...current, [postId]: [...(data ?? [])].reverse() }));
  }

  async function addComment(postId: string) {
    if (!session?.user) return;
    const targetPost = posts.find((item) => item.id === postId);
    if (targetPost && targetPost.user_id !== session.user.id && targetPost.allow_comments_from === 'none') {
      Alert.alert('कमेंट बंद हैं', 'इस पोस्ट के मालिक ने कमेंट की अनुमति बंद रखी है।');
      return;
    }
    const body = (commentDrafts[postId] ?? '').trim();
    if (!body) return;
    const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: session.user.id, body });
    if (error) Alert.alert('कमेंट नहीं हुआ', error.message);
    else {
      if (targetPost && targetPost.user_id !== session.user.id) void sendSocialPush(targetPost.user_id, 'comment', postId);
      setCommentDrafts((current) => ({ ...current, [postId]: '' }));
      loadComments(postId);
    }
  }

  async function sendCode() {
    const cleanEmail = email.trim().toLowerCase();
    setAuthMessage('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthMessage('कृपया सही ईमेल पता लिखें।');
      return;
    }
    setBusy(true);
    try {
      if (signupMode && (!signupName.trim() || !/^[a-z0-9._]{3,30}$/i.test(signupUsername.trim()))) {
        setAuthMessage('पूरा नाम भरें और यूज़रनेम 3 से 30 अक्षरों का रखें।');
        return;
      }
      if (signupMode) {
        const cleanUsername = signupUsername.trim().toLowerCase();
        const { data: existingUsername, error: usernameCheckError } = await supabase
          .from('profiles').select('id').eq('username', cleanUsername).maybeSingle();
        if (usernameCheckError) {
          setAuthMessage('यूज़रनेम जाँच नहीं हो पाई। थोड़ी देर बाद फिर कोशिश करें।');
          return;
        }
        if (existingUsername) {
          setAuthMessage('यह यूज़रनेम पहले से लिया जा चुका है। दूसरा यूज़रनेम चुनें।');
          return;
        }
      }
      const { error } = await supabase.auth.signInWithOtp({ email: cleanEmail, options: { data: signupMode ? { full_name: signupName.trim(), username: signupUsername.trim().toLowerCase() } : undefined } });
      if (error) {
        setAuthMessage(error.message.includes('535')
          ? 'ईमेल सर्वर की SMTP लॉगिन जानकारी अस्वीकार हुई (535)। OTP नहीं भेजा गया; सर्वर सेटिंग ठीक होने तक आगे नहीं बढ़ेगा।'
          : `OTP नहीं भेजा गया: ${error.message}`);
        return;
      }
      setEmail(cleanEmail);
      setOtp('');
      setOtpSent(true);
      setAuthMessage('OTP भेज दिया गया है। अपना ईमेल देखकर 6 अंकों का कोड डालें।');
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'OTP भेजते समय समस्या आई।');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setAuthMessage('');
    if (otp.trim().length < 6) {
      setAuthMessage('ईमेल पर आया 6 अंकों का  OTP डालें।');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp.trim(),
        type: 'email',
      });
      if (error) setAuthMessage(`लॉगिन नहीं हुआ: ${error.message}`);
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'OTP सत्यापित करते समय समस्या आई।');
    } finally {
      setBusy(false);
    }
  }

  async function sendPhoneCode() {
    setAuthMessage('');
    const rawPhone = phone.trim().replace(/[\s()-]/g, '');
    const cleanPhone = `${countryCode}${rawPhone}`.replace(/[\s()-]/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      setAuthMessage('सही मोबाइल नंबर लिखें। भारत के नंबर के लिए +91 लगाएँ।');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: cleanPhone,
        options: {
          ...(authMethod === 'whatsapp' ? { channel: 'whatsapp' as const } : { channel: 'sms' as const }),
          data: signupMode ? { full_name: signupName.trim(), username: signupUsername.trim().toLowerCase() } : undefined,
        },
      });
      if (error) {
        const normalizedError = error.message.toLowerCase().replace(/[_-]+/g, ' ');
        setAuthMessage(normalizedError.includes('phone provider') || normalizedError.includes('phone sms')
          ? 'मोबाइल OTP सेवा अभी Supabase में चालू नहीं है। नंबर सही है, लेकिन SMS प्रदाता जोड़कर सक्रिय किए बिना OTP नहीं भेजा जा सकता।'
          : `OTP नहीं भेजा गया: ${error.message}`);
      }
      else {
        setPendingPhone(cleanPhone);
        setOtp('');
        setOtpSent(true);
        setAuthMessage(`${authMethod === 'whatsapp' ? 'WhatsApp' : 'SMS'} OTP भेजने का अनुरोध सफल हुआ।`);
      }
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'OTP भेजते समय समस्या आई।');
    } finally {
      setBusy(false);
    }
  }

  async function verifyPhoneCode() {
    setAuthMessage('');
    if (otp.trim().length !== 6) {
      setAuthMessage('कृपया 6 अंकों का OTP डालें।');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ phone: pendingPhone, token: otp.trim(), type: 'sms' });
      if (error) setAuthMessage(`लॉगिन नहीं हुआ: ${error.message}`);
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'OTP सत्यापित करते समय समस्या आई।');
    } finally {
      setBusy(false);
    }
  }

  async function loadPosts(append = false) {
    if (append && (!feedCursor || loadingMorePosts || !hasMorePosts)) return;
    if (append) setLoadingMorePosts(true);
    else setLoadingPosts(true);
    const pageSize = dataSaverEnabled ? 12 : 40;
    let query = supabase
      .from('posts')
      .select('id,user_id,caption,media_url,media_type,created_at,profiles(full_name,username,allow_comments_from)')
      .in('visibility', ['public', 'followers'])
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
    if (append && feedCursor) {
      query = query.or(`created_at.lt.${feedCursor.created_at},and(created_at.eq.${feedCursor.created_at},id.lt.${feedCursor.id})`);
    }
    const { data, error } = await query.limit(pageSize);
    if (error) {
      Alert.alert('पोस्ट लोड नहीं हुए', error.message);
      setLoadingPosts(false);
      setLoadingMorePosts(false);
      return;
    }
    const postRows = data ?? [];
    if (!append) {
      setFeedCursor(null);
      setPosts([]);
    }
    if (postRows.length) {
      const last = postRows[postRows.length - 1];
      setFeedCursor({ created_at: last.created_at, id: last.id });
    }
    setHasMorePosts(postRows.length === pageSize);
    const ids = postRows.map((post) => post.id);
    let likeRows: { post_id: string; user_id: string }[] = [];
    if (ids.length) {
      const { data: likes, error: likesError } = await supabase
        .from('post_likes')
        .select('post_id,user_id')
        .in('post_id', ids);
      if (!likesError) likeRows = likes ?? [];
    }
    const signedUrls: Record<string, string> = {};
    await Promise.all(postRows.filter((post) => post.media_url && post.media_type !== 'text').map(async (post) => {
      const { data: signed } = await supabase.storage.from('post-media').createSignedUrl(post.media_url as string, 3600);
      if (signed?.signedUrl) signedUrls[post.id] = signed.signedUrl;
    }));
    const mappedPosts = postRows.map((post) => {
      const forPost = likeRows.filter((like) => like.post_id === post.id);
      return {
        ...post,
        media_type: (post.media_type === 'video' ? 'video' : post.media_type === 'text' ? 'text' : 'image') as Post['media_type'],
        media_path: post.media_url,
        media_url: signedUrls[post.id] ?? post.media_url,
        author_name: (post as any).profiles?.full_name ?? (post as any).profiles?.username ?? 'Rajan Social सदस्य',
        allow_comments_from: (post as any).profiles?.allow_comments_from ?? 'everyone',
        likes: forPost.length,
        liked: forPost.some((like) => like.user_id === session?.user.id),
      };
    });
    setPosts((current) => append ? [...current, ...mappedPosts.filter((post) => !current.some((existing) => existing.id === post.id))] : mappedPosts);
    setLoadingPosts(false);
    setLoadingMorePosts(false);
  }

  async function choosePostImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('अनुमति जरूरी है', 'फोटो चुनने के लिए फोटो लाइब्रेरी की अनुमति दें।');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsEditing: true, quality: dataSaverEnabled ? 0.5 : 0.82 });
    if (!result.canceled && result.assets[0]) setPickedImage(result.assets[0]);
  }

  async function publishPost() {
    const text = caption.trim();
    if (!text && !pickedImage) {
      Alert.alert('पोस्ट खाली है', 'कुछ लिखें या एक फोटो चुनें।');
      return;
    }
    if (!session?.user) return;
    if (pickedImage?.fileSize && pickedImage.fileSize > 100 * 1024 * 1024) {
      Alert.alert('मीडिया बहुत बड़ी है', 'पोस्ट के लिए 100 MB से छोटी फोटो या वीडियो चुनें।');
      return;
    }
    setBusy(true);
    let mediaPath: string | null = null;
    if (pickedImage) {
      setUploadingImage(true);
      try {
        const response = await fetch(pickedImage.uri);
        const blob = await response.blob();
        const ext = (pickedImage.mimeType?.split('/')[1] || (pickedImage.type === 'video' ? 'mp4' : 'jpg')).replace('jpeg', 'jpg');
        mediaPath = `${session.user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('post-media').upload(mediaPath, blob, { contentType: pickedImage.mimeType ?? (pickedImage.type === 'video' ? 'video/mp4' : 'image/jpeg'), upsert: false });
        if (uploadError) throw uploadError;
      } catch (uploadError: any) {
        setUploadingImage(false);
        setBusy(false);
        Alert.alert('मीडिया अपलोड नहीं हुई', uploadError?.message ?? 'कृपया फिर कोशिश करें।');
        return;
      }
      setUploadingImage(false);
    }
    const { data: createdPost, error } = await supabase.from('posts').insert({
      user_id: session.user.id,
      caption: text,
      media_url: mediaPath,
      media_type: pickedImage ? (pickedImage.type === 'video' ? 'video' : 'image') : 'text',
      visibility: 'public',
    }).select('id').single();
    setBusy(false);
    if (error) {
      if (mediaPath) await supabase.storage.from('post-media').remove([mediaPath]);
      Alert.alert('पोस्ट नहीं हुई', error.message);
    } else {
      if (createdPost?.id && tagUsernames.trim()) {
        const usernames = [...new Set(tagUsernames.split(',').map((name) => name.trim().replace(/^@/, '').toLowerCase()).filter(Boolean))].slice(0, 10);
        for (const username of usernames) {
          const { data: target, error: lookupError } = await supabase.from('profiles')
            .select('id,allow_tags').eq('username', username).maybeSingle();
          if (lookupError || !target) { Alert.alert('टैग नहीं मिला', '@' + username + ' को नहीं खोज पाए। पोस्ट प्रकाशित है।'); continue; }
          if (target.allow_tags === false) { Alert.alert('टैग की अनुमति नहीं', '@' + username + ' ने टैग बंद रखा है।'); continue; }
          const { error: tagError } = await supabase.from('post_tags').insert({
            post_id: createdPost.id, tagged_user_id: target.id, tagged_by: session.user.id,
          });
          if (tagError) Alert.alert('टैग सेव नहीं हुआ', '@' + username + ': ' + tagError.message);
        }
      }
      setCaption('');
      setTagUsernames('');
      setPickedImage(null);
      loadPosts();
    }
  }

  async function deletePost(post: Post) {
    if (!session?.user || post.user_id !== session.user.id) return;
    Alert.alert('पोस्ट डिलीट करें?', 'यह पोस्ट आपके अकाउंट से हट जाएगी।', [
      { text: 'रद्द करें', style: 'cancel' },
      { text: 'डिलीट करें', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('posts').delete().eq('id', post.id).eq('user_id', session.user.id);
        if (error) { Alert.alert('पोस्ट डिलीट नहीं हुई', error.message); return; }
        if (post.media_path && post.media_type !== 'text') {
          const { error: storageError } = await supabase.storage.from('post-media').remove([post.media_path]);
          if (storageError) Alert.alert('पोस्ट हट गई', 'मीडिया फ़ाइल हटाने में समस्या आई: ' + storageError.message);
        }
        setPosts((current) => current.filter((item) => item.id !== post.id));
        setCommentsByPost((current) => { const next = { ...current }; delete next[post.id]; return next; });
        Alert.alert('हो गया', 'आपकी पोस्ट डिलीट हो गई।');
      } },
    ]);
  }

  async function submitPostReport(post: Post, reason: string) {
    if (!session?.user || post.user_id === session.user.id) return;
    const { error } = await supabase.from('reports').insert({
      reporter_id: session.user.id,
      target_type: 'post',
      target_id: post.id,
      reason,
    });
    if (error) Alert.alert('रिपोर्ट नहीं भेजी गई', error.message);
    else Alert.alert('रिपोर्ट भेज दी गई', 'पोस्ट की समीक्षा की जाएगी।');
  }

  function reportPost(post: Post) {
    Alert.alert('पोस्ट रिपोर्ट करें', 'इस पोस्ट में क्या समस्या है?', [
      { text: 'स्पैम', onPress: () => void submitPostReport(post, 'spam') },
      { text: 'परेशान करना या बुलिंग', onPress: () => void submitPostReport(post, 'bullying_or_harassment') },
      { text: 'अनुचित सामग्री', onPress: () => void submitPostReport(post, 'inappropriate_content') },
      { text: 'रद्द करें', style: 'cancel' },
    ]);
  }

  async function toggleLike(post: Post) {
    if (!session?.user) return;
    const nextLiked = !post.liked;
    setPosts((current) => current.map((item) => item.id === post.id
      ? { ...item, liked: nextLiked, likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)) }
      : item));
    const result = nextLiked
      ? await supabase.from('post_likes').insert({ post_id: post.id, user_id: session.user.id })
      : await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', session.user.id);
    if (result.error) {
      Alert.alert('लाइक अपडेट नहीं हुआ', result.error.message);
      loadPosts();
    } else if (nextLiked && post.user_id !== session.user.id) {
      void sendSocialPush(post.user_id, 'like', post.id);
    }
  }

  async function signOut() {
    if (session?.user.id && currentPushToken) {
      const { error: tokenError } = await supabase.from('push_tokens').delete()
        .eq('user_id', session.user.id).eq('expo_push_token', currentPushToken);
      if (tokenError) console.warn('Could not unregister this device push token:', tokenError.message);
      setCurrentPushToken(null);
    }
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('लॉगआउट नहीं हुआ', error.message);
  }

  if (checkingSession) {
    return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color="#a78bfa" /></SafeAreaView>;
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.authWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Text style={styles.logo}>RAJAN SOCIAL</Text>
          <Text style={styles.tagline}>दुनिया से जुड़ने का नया अंदाज़ 🌍</Text>
          <View style={styles.panel}>
            <Text style={styles.heading}>{otpSent ? 'OTP डालें' : signupMode ? 'नया अकाउंट बनाएँ' : 'लॉगिन का तरीका चुनें'}</Text>
            {!otpSent && <TouchableOpacity onPress={() => { setSignupMode(!signupMode); setAuthMessage(''); }}><Text style={styles.link}>{signupMode ? 'पहले से अकाउंट है? लॉगिन करें' : 'नया अकाउंट बनाना है? साइन अप करें'}</Text></TouchableOpacity>}
            {!otpSent && signupMode && <>
              <TextInput style={styles.input} value={signupName} onChangeText={setSignupName} placeholder="पूरा नाम" autoCapitalize="words" />
              <TextInput style={styles.input} value={signupUsername} onChangeText={setSignupUsername} placeholder="यूज़रनेम (जैसे rajan123)" autoCapitalize="none" />
            </>}
            {!otpSent && <View style={styles.authMethods}>
              {([['email', 'ईमेल'], ['sms', 'मोबाइल SMS'], ['whatsapp', 'WhatsApp']] as const).map(([method, label]) => (
                <TouchableOpacity key={method} style={[styles.authMethodButton, authMethod === method && styles.authMethodActive]} onPress={() => { setAuthMethod(method); setOtpSent(false); setOtp(''); setAuthMessage(''); }}>
                  <Text style={[styles.authMethodText, authMethod === method && styles.authMethodTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>}
            <Text style={styles.muted}>
              {otpSent ? `${authMethod === 'email' ? email : phone} पर भेजा गया 6 अंकों का कोड डालें।` : authMethod === 'email' ? 'ईमेल से सुरक्षित लॉगिन या नया अकाउंट बनाएँ।' : authMethod === 'sms' ? 'मोबाइल नंबर पर SMS OTP मँगाएँ।' : 'WhatsApp पर OTP मँगाएँ।'}
            </Text>
            {!!authMessage && <Text accessibilityRole="alert" style={styles.authMessage}>{authMessage}</Text>}
            {!otpSent && authMethod === 'email' ? (
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="आपका ईमेल"
                placeholderTextColor="#888"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
            ) : !otpSent && (authMethod === 'sms' || authMethod === 'whatsapp') ? (
              <>
              <View style={styles.phoneRow}>
                <TextInput value={countryCode} onChangeText={(value) => setCountryCode(value.startsWith('+') ? value.replace(/[^+\d]/g, '') : '+' + value.replace(/\D/g, ''))} placeholder="+91" placeholderTextColor="#888" keyboardType="phone-pad" style={[styles.input, styles.countryCodeInput]} maxLength={5} />
                <TextInput value={phone} onChangeText={(value) => setPhone(value.replace(/\D/g, ''))} placeholder="मोबाइल नंबर" placeholderTextColor="#888" keyboardType="phone-pad" style={[styles.input, styles.phoneNumberInput]} />
              </View>
              <View style={styles.countryQuickRow}>
                {[['भारत','+91'],['अमेरिका/कनाडा','+1'],['यूके','+44'],['नेपाल','+977'],['बांग्लादेश','+880'],['UAE','+971']].map(([country, code]) => <TouchableOpacity key={code} onPress={() => setCountryCode(code)} style={[styles.countryQuickButton, countryCode === code && styles.authMethodActive]}><Text style={styles.authMethodText}>{country} {code}</Text></TouchableOpacity>)}
              </View>
              </>
            ) : (
              <TextInput
                value={otp}
                onChangeText={setOtp}
                placeholder="6 अंकों का OTP"
                placeholderTextColor="#888"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.input}
              />
            )}
            <TouchableOpacity
              style={[styles.primaryButton, busy && styles.disabled]}
              disabled={busy}
              onPress={otpSent ? (authMethod === 'email' ? verifyCode : verifyPhoneCode) : authMethod === 'email' ? sendCode : sendPhoneCode}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{otpSent ? 'OTP सत्यापित करें' : authMethod === 'email' ? 'ईमेल पर OTP भेजें' : authMethod === 'sms' ? 'SMS OTP भेजें' : 'WhatsApp OTP भेजें'}</Text>}
            </TouchableOpacity>
            {otpSent && (
              <TouchableOpacity onPress={() => { setOtpSent(false); setOtp(''); setAuthMessage(''); }}>
                <Text style={styles.link}>वापस जाएँ / तरीका बदलें</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.footer}>जारी रखकर आप हमारे उपयोग नियमों से सहमत होते हैं।</Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.logoSmall}>RAJAN SOCIAL</Text>
          <Text style={styles.muted}>नमस्ते, {session.user.email ?? 'दोस्त'} 👋</Text>
        </View>
        <TouchableOpacity onPress={signOut}><Text style={styles.link}>लॉगआउट</Text></TouchableOpacity>
      </View>
      <View style={styles.profilePanel}>
        <Text style={styles.heading}>आपकी प्रोफाइल</Text>
        {(pickedAvatar || profileAvatarUrl) ? <Image source={{ uri: pickedAvatar?.uri ?? profileAvatarUrl ?? undefined }} style={styles.profileAvatar} /> : <View style={styles.profileAvatarPlaceholder}><Text style={styles.profileAvatarInitial}>{(profileName || 'R').slice(0, 1).toUpperCase()}</Text></View>}
        <TouchableOpacity style={styles.secondaryButton} onPress={chooseProfileAvatar}><Text style={styles.buttonText}>{pickedAvatar ? 'फोटो बदलें' : '📷 प्रोफाइल फोटो चुनें'}</Text></TouchableOpacity>
        <TextInput value={profileName} onChangeText={setProfileName} placeholder="आपका नाम" placeholderTextColor="#888" style={styles.input} maxLength={60} />
        <TextInput value={profileUsername} onChangeText={setProfileUsername} placeholder="यूज़रनेम (जैसे rajan.singh)" placeholderTextColor="#888" autoCapitalize="none" style={styles.input} maxLength={30} />
        <TextInput value={profileBio} onChangeText={setProfileBio} placeholder="अपने बारे में लिखें (160 अक्षर तक)" placeholderTextColor="#888" multiline style={[styles.input, styles.captionInput]} maxLength={160} />
        <TouchableOpacity style={[styles.secondaryButton, profileBusy && styles.disabled]} disabled={profileBusy} onPress={saveProfile}>
          {profileBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>प्रोफाइल सेव करें</Text>}
        </TouchableOpacity>
      </View>
      <PrimePlans />
      <CreatorEarnings userId={session.user.id} />
      <FinanceLedger userId={session.user.id} />
      <EmergencyCenter userId={session.user.id} />
      <StoriesBar userId={session.user.id} dataSaverEnabled={dataSaverEnabled} />
      <PeopleSearch userId={session.user.id} />
      <AccountSettings userId={session.user.id} onNotificationsPreferenceChange={() => setPushRegistrationVersion((value) => value + 1)} onDataSaverPreferenceChange={setDataSaverEnabled} />
      <Notifications userId={session.user.id} />
      <DirectMessages userId={session.user.id} />
      <AdminModeration />
      <View style={styles.composer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={styles.heading}>कुछ नया साझा करें</Text>
          <Text style={{ color: '#a78bfa', fontSize: 10, fontWeight: '700' }}>📝 ड्राफ्ट</Text>
        </View>
        {draftSavedAt && <Text style={{ color: '#aaa', fontSize: 10, marginTop: 5 }}>आखिरी ड्राफ्ट: {new Date(draftSavedAt).toLocaleString('hi-IN')}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TouchableOpacity style={[styles.secondaryButton, { flex: 1 }]} onPress={savePostDraft} disabled={draftLoading}>
            <Text style={styles.buttonText}>{draftLoading ? 'लोड हो रहा है…' : 'ड्राफ्ट सेव करें'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.secondaryButton, { flex: 1 }]} onPress={clearPostDraft} disabled={!draftSavedAt || draftLoading}>
            <Text style={styles.buttonText}>ड्राफ्ट हटाएँ</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          value={caption}
          onChangeText={setCaption}
          placeholder="आपके मन में क्या है?"
          placeholderTextColor="#888"
          multiline
          style={[styles.input, styles.captionInput]}
        />
        <TouchableOpacity style={styles.secondaryButton} onPress={choosePostImage}><Text style={styles.buttonText}>{pickedImage ? 'मीडिया बदलें' : '📷 फोटो / वीडियो चुनें'}</Text></TouchableOpacity>
        <TextInput value={tagUsernames} onChangeText={setTagUsernames} placeholder="टैग करें: username1, username2" placeholderTextColor="#888" autoCapitalize="none" style={styles.input} maxLength={300} />
        {pickedImage && <View style={styles.selectedImageWrap}>{pickedImage.type === 'video' ? <MediaVideo uri={pickedImage.uri} style={styles.selectedImage} muted loop /> : <Image source={{ uri: pickedImage.uri }} style={styles.selectedImage} />}<TouchableOpacity onPress={() => setPickedImage(null)}><Text style={styles.link}>मीडिया हटाएँ</Text></TouchableOpacity></View>}
        <TouchableOpacity style={[styles.primaryButton, busy && styles.disabled]} disabled={busy} onPress={publishPost}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{uploadingImage ? 'मीडिया अपलोड हो रही है…' : 'पोस्ट करें'}</Text>}
        </TouchableOpacity>
      </View>
      <View style={styles.feedHeader}>
        <View><Text style={styles.heading}>नए पोस्ट</Text>{dataSaverEnabled && <Text style={{ color: "#a78bfa", fontSize: 10, marginTop: 2 }}>डेटा सेवर चालू · कम पोस्ट लोड होंगी</Text>}</View>
        <TouchableOpacity onPress={() => { void loadPosts(); }}><Text style={styles.link}>रीफ्रेश</Text></TouchableOpacity>
      </View>
      {loadingPosts ? (
        <View style={styles.center}><ActivityIndicator color="#a78bfa" /></View>
      ) : (
        <FlatList
          data={posts}
          initialNumToRender={dataSaverEnabled ? 4 : 8}
          maxToRenderPerBatch={dataSaverEnabled ? 3 : 8}
          windowSize={dataSaverEnabled ? 5 : 9}
          updateCellsBatchingPeriod={dataSaverEnabled ? 100 : 50}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feed}
          ListEmptyComponent={<Text style={styles.muted}>अभी कोई सार्वजनिक पोस्ट नहीं है। पहली पोस्ट आप करें!</Text>}
          ListFooterComponent={hasMorePosts ? <TouchableOpacity style={styles.secondaryButton} onPress={() => loadPosts(true)} disabled={loadingMorePosts}><Text style={styles.buttonText}>{loadingMorePosts ? 'और पोस्ट लोड हो रही हैं…' : 'और पोस्ट देखें'}</Text></TouchableOpacity> : posts.length > 0 ? <Text style={[styles.muted, { textAlign: 'center', paddingVertical: 12 }]}>अभी की सभी पोस्ट दिखाई गई हैं।</Text> : undefined}
          renderItem={({ item }) => (
            <View style={styles.postCard}>
              <Text style={styles.postAuthor}>{item.author_name || 'Rajan Social सदस्य'}</Text>
              <Text style={styles.postDate}>{new Date(item.created_at).toLocaleString('hi-IN')}</Text>
              {!!item.caption && <Text style={styles.postCaption}>{item.caption}</Text>}
              {item.media_type === 'image' && !!item.media_url && <Image source={{ uri: item.media_url }} style={styles.postImage} resizeMode="cover" />}
              {item.media_type === 'video' && !!item.media_url && <MediaVideo key={`${item.id}-${item.media_url}`} uri={item.media_url} style={styles.postImage} />}
              <View style={styles.postActions}>
                <TouchableOpacity onPress={() => toggleLike(item)} style={styles.actionButton}>
                  <Text style={styles.likeText}>{item.liked ? '❤️ पसंद' : '♡ पसंद'} · {item.likes}</Text>
                </TouchableOpacity>
                {(item.user_id === session.user.id || item.allow_comments_from !== 'none') && (
                  <TouchableOpacity onPress={() => { const opening = expandedComments === item.id ? null : item.id; setExpandedComments(opening); if (opening) loadComments(item.id); }} style={styles.actionButton}>
                    <Text style={styles.likeText}>💬 कमेंट</Text>
                  </TouchableOpacity>
                )}
                {item.user_id === session.user.id && (
                  <TouchableOpacity onPress={() => deletePost(item)} style={styles.actionButton}>
                    <Text style={[styles.likeText, { color: '#fca5a5' }]}>🗑 पोस्ट डिलीट</Text>
                  </TouchableOpacity>
                )}
                {item.user_id !== session.user.id && (
                  <TouchableOpacity onPress={() => reportPost(item)} style={styles.actionButton}>
                    <Text style={[styles.likeText, { color: '#fca5a5' }]}>रिपोर्ट</Text>
                  </TouchableOpacity>
                )}
              </View>
              {expandedComments === item.id && (
                <View style={styles.commentsArea}>
                  {(commentsByPost[item.id] ?? []).map((comment) => (
                    <View key={comment.id} style={styles.commentRow}>
                      <Text style={styles.commentText}>{comment.body}</Text>
                      <Text style={styles.postDate}>{new Date(comment.created_at).toLocaleString('hi-IN')}</Text>
                    </View>
                  ))}
                  <TextInput value={commentDrafts[item.id] ?? ''} onChangeText={(value) => setCommentDrafts((current) => ({ ...current, [item.id]: value }))} placeholder="कमेंट लिखें..." placeholderTextColor="#888" style={styles.input} maxLength={500} />
                  <TouchableOpacity style={styles.secondaryButton} onPress={() => addComment(item.id)}><Text style={styles.buttonText}>कमेंट भेजें</Text></TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#101018' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#101018' },
  authWrap: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', justifyContent: 'center', padding: 22, backgroundColor: '#ffffff' },
  logo: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: 1 },
  logoSmall: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 0.5 },
  tagline: { color: '#aaa', marginTop: 8, marginBottom: 32 },
  panel: { backgroundColor: '#20202c', borderRadius: 18, padding: 20 },
  heading: { color: '#fff', fontSize: 19, fontWeight: '700' },
  muted: { color: '#aaa', marginTop: 7, lineHeight: 20 },
  authMessage: { color: '#b42318', marginTop: 12, lineHeight: 20, fontSize: 14, fontWeight: '600' },
  authMethods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  authMethodButton: { borderWidth: 1, borderColor: '#dbdbdb', backgroundColor: '#fafafa', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12 },
  authMethodActive: { backgroundColor: '#e7f3ff', borderColor: '#3897f0' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countryCodeInput: { width: 82 },
  phoneNumberInput: { flex: 1 },
  countryQuickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  countryQuickButton: { borderWidth: 1, borderColor: '#dbdbdb', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#fafafa' },
  authMethodText: { color: '#555555', fontSize: 13, fontWeight: '600' },
  authMethodTextActive: { color: '#1877c9' },
  input: { backgroundColor: '#fafafa', color: '#262626', borderColor: '#dbdbdb', borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 13, marginTop: 12, fontSize: 16 },
  primaryButton: { backgroundColor: '#0095f6', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16, minHeight: 48, justifyContent: 'center' },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: '#c4b5fd', fontWeight: '600', paddingVertical: 10 },
  footer: { color: '#777', textAlign: 'center', marginTop: 25, fontSize: 12 },
  topBar: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomColor: '#292936', borderBottomWidth: 1 },
  profilePanel: { marginHorizontal: 16, marginTop: 14, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  profileAvatar: { width: 82, height: 82, borderRadius: 41, alignSelf: 'center', marginTop: 12, backgroundColor: '#39394b' },
  profileAvatarPlaceholder: { width: 82, height: 82, borderRadius: 41, alignSelf: 'center', marginTop: 12, backgroundColor: '#45405f', alignItems: 'center', justifyContent: 'center' },
  profileAvatarInitial: { color: '#fff', fontSize: 30, fontWeight: '800' },
  secondaryButton: { backgroundColor: '#45405f', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10, minHeight: 44, justifyContent: 'center' },
  composer: { margin: 16, marginTop: 12, padding: 15, backgroundColor: '#20202c', borderRadius: 15 },
  captionInput: { minHeight: 75, textAlignVertical: 'top' },
  selectedImageWrap: { marginTop: 10 },
  selectedImage: { width: '100%', height: 190, borderRadius: 10 },
  postImage: { width: '100%', height: 260, borderRadius: 10, marginTop: 12, backgroundColor: '#151520' },
  feedHeader: { paddingHorizontal: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feed: { padding: 16, paddingBottom: 30, gap: 12 },
  postCard: { backgroundColor: '#20202c', borderRadius: 14, padding: 16 },
  postAuthor: { color: '#fff', fontSize: 15, fontWeight: '700' },
  postDate: { color: '#888', fontSize: 11, marginTop: 3 },
  postCaption: { color: '#f3f3f7', fontSize: 16, lineHeight: 23, marginTop: 14 },
  postActions: { borderTopWidth: 1, borderTopColor: '#383847', marginTop: 15, paddingTop: 10, flexDirection: 'row', gap: 24 },
  actionButton: { paddingVertical: 4 },
  commentsArea: { marginTop: 10 },
  commentRow: { backgroundColor: '#171722', borderRadius: 9, padding: 10, marginTop: 7 },
  commentText: { color: '#eee', fontSize: 14 },
  likeText: { color: '#ddd', fontWeight: '600' },
});
