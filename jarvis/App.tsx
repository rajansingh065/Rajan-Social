import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Linking, SafeAreaView, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View, KeyboardAvoidingView, Platform
} from "react-native";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from "expo-speech-recognition";
import { StatusBar } from "expo-status-bar";

type ChatMessage = { id: number; from: "jarvis" | "user"; text: string };

const LANGUAGE_OPTIONS = [
  { label: "हिंदी", tag: "hi-IN" }, { label: "English", tag: "en-US" },
  { label: "मराठी", tag: "mr-IN" }, { label: "বাংলা", tag: "bn-IN" },
  { label: "தமிழ்", tag: "ta-IN" }, { label: "తెలుగు", tag: "te-IN" },
  { label: "ગુજરાતી", tag: "gu-IN" }, { label: "ਪੰਜਾਬੀ", tag: "pa-IN" },
  { label: "اردو", tag: "ur-PK" }
];

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, from: "jarvis", text: "नमस्ते! मैं JARVIS हूँ। आप मुझसे हिंदी में बात कर सकते हैं।" }
  ]);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [busy, setBusy] = useState(false);
  const [assistantName, setAssistantName] = useState<"JARVIS" | "SIMRAN">("JARVIS");
  const [personaVoices, setPersonaVoices] = useState<Speech.Voice[]>([]);
  const detectedLanguageRef = useRef("hi-IN");
  const [detectedLanguage, setDetectedLanguage] = useState("hi-IN");
  const [selectedLanguage, setSelectedLanguage] = useState("hi-IN");
  const [autoLanguage, setAutoLanguage] = useState(Platform.OS === "android" && Number(Platform.Version) >= 34);

  useEffect(() => {
    let active = true;
    Speech.getAvailableVoicesAsync().then((voices) => {
      if (!active) return;
      setPersonaVoices(voices);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => setListening(false));
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    Alert.alert("माइक्रोफ़ोन", event.message || "आवाज़ पहचानने में समस्या आई।");
  });
  useSpeechRecognitionEvent("languagedetection", (event) => {
    const locale = event.detectedLanguage?.trim();
    if (locale && (event.confidence ?? 0) >= 0.5) {
      detectedLanguageRef.current = locale;
      setDetectedLanguage(locale);
      setSelectedLanguage(locale);
    }
  });

  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results?.[0]?.transcript ?? "";
    if (text) setHeard(text);
  });

  useEffect(() => {
    const transcript = heard.trim();
    if (!transcript) return;
    setHeard("");
    const simranWakeWord = /^(?:hey\s+)?(?:simran|सिमरन)(?=$|[\s,!.:-])/i;
    const jarvisWakeWord = /^(?:hey\s+)?(?:jarvis|जार्विस|जारविस)(?=$|[\s,!.:-])/i;
    const selectedName: "JARVIS" | "SIMRAN" | null = simranWakeWord.test(transcript)
      ? "SIMRAN"
      : jarvisWakeWord.test(transcript) ? "JARVIS" : null;
    if (!selectedName) {
      setDraft(transcript);
      return;
    }
    setAssistantName(selectedName);
    const command = transcript.replace(selectedName === "SIMRAN" ? simranWakeWord : jarvisWakeWord, "").trim();
    if (!command) {
      const greeting = selectedName === "SIMRAN" ? "जी, मैं सिमरन हूँ। बताइए, मैं सुन रही हूँ।" : "जी, मैं Jarvis हूँ। बताइए, मैं सुन रहा हूँ।";
      addMessage("jarvis", greeting);
      speak(greeting, selectedName);
      return;
    }
    void send(command, selectedName);
  }, [heard]);

  const speak = (text: string, persona: "JARVIS" | "SIMRAN" = assistantName) => {
    Speech.stop();
    const language = (detectedLanguageRef.current || selectedLanguage || "hi-IN").replace("_", "-");
    const prefix = language.split("-")[0].toLowerCase();
    const matching = personaVoices.filter((v) => v.language?.toLowerCase().startsWith(prefix));
    const gender = persona === "SIMRAN" ? /female|woman/i : /male|man/i;
    const voice = matching.find((v) => gender.test(v.identifier + " " + v.name)) ?? matching[0];
    Speech.speak(text, {
      language,
      rate: persona === "SIMRAN" ? 0.92 : 0.90,
      pitch: persona === "SIMRAN" ? 1.08 : 0.96,
      volume: 1.0,
      ...(voice?.identifier ? { voice: voice.identifier } : {})
    });
  };

  const addMessage = (from: "jarvis" | "user", text: string) => {
    setMessages((old) => [...old, { id: Date.now() + Math.random(), from, text }]);
  };

  const replyFor = (text: string) => {
    const q = text.toLowerCase();
    if (q.includes("समय") || q.includes("time")) return "मैं अभी आपके फ़ोन की घड़ी नहीं पढ़ पा रहा हूँ। अपने फ़ोन के स्टेटस बार में समय देख सकते हैं।";
    if (q.includes("यूट्यूब") || q.includes("youtube")) return "मैं YouTube खोल रहा हूँ।";
    if (q.includes("व्हाट्सऐप") || q.includes("whatsapp")) return "मैं WhatsApp खोलने की कोशिश कर रहा हूँ।";
    if (q.includes("खोज") || q.includes("सर्च") || q.includes("search")) return "आपका सवाल वेब पर खोजने के लिए तैयार है।";
    return "आपकी बात समझी। अभी AI सर्वर कनेक्ट नहीं है, इसलिए सामान्य चैट सीमित है। सेटिंग्स में सुरक्षित AI सर्वर जोड़ने के बाद मैं बेहतर जवाब दे पाऊँगा।";
  };

  const send = async (value = draft, persona: "JARVIS" | "SIMRAN" = assistantName) => {
    const text = value.trim();
    if (!text || busy) return;
    setDraft("");
    addMessage("user", text);
    setBusy(true);
    const reply = replyFor(text);
    addMessage("jarvis", reply);
    speak(reply, persona);
    setBusy(false);
  };

  const startListening = async () => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("अनुमति ज़रूरी है", "आवाज़ से बात करने के लिए माइक्रोफ़ोन की अनुमति दें।");
        return;
      }
      setHeard("");
      const startingLocale = selectedLanguage || "hi-IN";
      detectedLanguageRef.current = startingLocale;
      setDetectedLanguage(startingLocale);
      const supportsAutoDetect = Platform.OS === "android" && Number(Platform.Version) >= 34 && autoLanguage;
      if (supportsAutoDetect) {
        ExpoSpeechRecognitionModule.start({
          interimResults: false,
          continuous: false,
          androidRecognitionServicePackage: "com.google.android.as",
          androidIntentOptions: {
            EXTRA_ENABLE_LANGUAGE_DETECTION: true,
            EXTRA_ENABLE_LANGUAGE_SWITCH: true
          }
        });
      } else {
        ExpoSpeechRecognitionModule.start({ lang: startingLocale, interimResults: false, continuous: false });
      }
    } catch {
      Alert.alert("आवाज़ सुविधा", "इस डिवाइस पर स्पीच रिकग्निशन उपलब्ध नहीं है।");
    }
  };

  const openApp = async (label: string, url: string) => {
    try {
      const ok = await Linking.canOpenURL(url);
      if (!ok) {
        Alert.alert("ऐप उपलब्ध नहीं", label + " इस फ़ोन पर नहीं खुल सका।");
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert("समस्या", label + " खोलना संभव नहीं हुआ।");
    }
  };

  const confirmCall = () => Alert.alert(
    "कॉल करने की पुष्टि",
    "JARVIS फ़ोन का डायलर खोलेगा। कॉल आप खुद शुरू करेंगे।",
    [{ text: "रद्द करें", style: "cancel" }, { text: "डायलर खोलें", onPress: () => openApp("डायलर", "tel:") }]
  );

  const confirmSms = () => Alert.alert(
    "मैसेज की पुष्टि",
    "JARVIS SMS ऐप खोलेगा। मैसेज आप जाँचकर खुद भेजेंगे।",
    [{ text: "रद्द करें", style: "cancel" }, { text: "SMS खोलें", onPress: () => openApp("SMS", "sms:") }]
  );

  const searchWeb = () => {
    const query = draft.trim();
    if (!query) {
      Alert.alert("क्या खोजें?", "पहले नीचे अपना सवाल लिखें।");
      return;
    }
    const url = "https://www.google.com/search?q=" + encodeURIComponent(query);
    Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>PERSONAL VOICE ASSISTANT</Text>
            <Text style={styles.title}>JARVIS</Text>
          </View>
          <View style={styles.online}><View style={styles.dot} /><Text style={styles.onlineText}>READY</Text></View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.orbWrap}>
            <View style={[styles.orbOuter, listening && styles.orbActive]}>
              <View style={styles.orbInner}>
                <Text style={styles.orbIcon}>{listening ? "◉" : "✦"}</Text>
                <Text style={styles.orbLabel}>{listening ? "सुन रहा हूँ…" : assistantName}</Text>
              </View>
            </View>
            <Text style={styles.hint}>{listening ? "अपनी बात बोलिए" : "माइक्रोफ़ोन दबाकर बोलें"}</Text>
            <Text style={styles.languageHint}>{autoLanguage ? "ऑटो भाषा पहचान" : "चुनी हुई भाषा"}: {detectedLanguage.toUpperCase()}</Text>
            <View style={styles.languagePicker}>
              {LANGUAGE_OPTIONS.map((item) => (
                <TouchableOpacity key={item.tag} style={[styles.languageChip, selectedLanguage === item.tag && styles.languageChipActive]} onPress={() => {
                  setSelectedLanguage(item.tag);
                  detectedLanguageRef.current = item.tag;
                  setDetectedLanguage(item.tag);
                  setAutoLanguage(false);
                }}>
                  <Text style={[styles.languageChipText, selectedLanguage === item.tag && styles.languageChipTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
              {Platform.OS === "android" && Number(Platform.Version) >= 34 ? (
                <TouchableOpacity style={[styles.languageChip, autoLanguage && styles.languageChipActive]} onPress={() => setAutoLanguage(true)}>
                  <Text style={[styles.languageChipText, autoLanguage && styles.languageChipTextActive]}>Auto</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>बातचीत</Text>
            <Text style={styles.sectionMeta}>JARVIS = LOW PITCH • SIMRAN = HIGH PITCH</Text>
          </View>
          {messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.from === "user" ? styles.userBubble : styles.jarvisBubble]}>
              <Text style={styles.bubbleLabel}>{m.from === "user" ? "आप" : assistantName}</Text>
              <Text style={styles.bubbleText}>{m.text}</Text>
            </View>
          ))}

          <Text style={styles.sectionTitle}>फोन के काम</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.action} onPress={() => openApp("YouTube", "https://www.youtube.com")}>
              <Text style={styles.actionIcon}>▶</Text><Text style={styles.actionText}>YouTube</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.action} onPress={() => openApp("WhatsApp", "whatsapp://send")}>
              <Text style={styles.actionIcon}>◉</Text><Text style={styles.actionText}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.action} onPress={confirmCall}>
              <Text style={styles.actionIcon}>☎</Text><Text style={styles.actionText}>कॉल</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.action} onPress={confirmSms}>
              <Text style={styles.actionIcon}>✉</Text><Text style={styles.actionText}>SMS</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.note}>
            <Text style={styles.noteTitle}>अभी की स्थिति</Text>
            <Text style={styles.noteText}>हिंदी आवाज़ और टेक्स्ट इंटरफ़ेस तैयार किया जा रहा है। AI जवाब के लिए सुरक्षित सर्वर कनेक्शन और असली फ़ोन पर परीक्षण बाकी है। फोन के काम Android की अनुमति और पुष्टि से ही होंगे।</Text>
          </View>
        </ScrollView>

        <View style={styles.composer}>
          <TouchableOpacity style={[styles.mic, listening && styles.micOn]} onPress={startListening}>
            <Text style={styles.micText}>🎙</Text>
          </TouchableOpacity>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Jarvis या Simran बोलकर बुलाएँ…"
            placeholderTextColor="#7890A9"
            style={styles.input}
            multiline
          />
          <TouchableOpacity style={styles.send} onPress={() => send()}>
            <Text style={styles.sendText}>➤</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.searchBtn} onPress={searchWeb}>
          <Text style={styles.searchText}>⌕  लिखे हुए सवाल को इंटरनेट पर खोजें</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#050D1B" },
  flex: { flex: 1 },
  header: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#142943" },
  kicker: { color: "#5B8EB8", fontSize: 9, letterSpacing: 2.5, fontWeight: "700" },
  title: { color: "#EAF7FF", fontSize: 28, fontWeight: "900", letterSpacing: 5 },
  online: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#1B5270", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#39D6FF", marginRight: 7 },
  onlineText: { color: "#6CCFFF", fontSize: 9, letterSpacing: 1.5, fontWeight: "800" },
  content: { padding: 18, paddingBottom: 22 },
  orbWrap: { alignItems: "center", paddingVertical: 20 },
  orbOuter: { width: 158, height: 158, borderRadius: 100, borderWidth: 1, borderColor: "#1B86B7", alignItems: "center", justifyContent: "center", backgroundColor: "#071A30", shadowColor: "#00BFFF", shadowOpacity: 0.25, shadowRadius: 22, elevation: 8 },
  orbActive: { borderColor: "#64E7FF", backgroundColor: "#0B2D49" },
  orbInner: { width: 126, height: 126, borderRadius: 80, borderWidth: 2, borderColor: "#276D9A", alignItems: "center", justifyContent: "center", backgroundColor: "#0A2039" },
  orbIcon: { color: "#72DFFF", fontSize: 35 },
  orbLabel: { color: "#D9F6FF", fontSize: 13, fontWeight: "800", letterSpacing: 3, marginTop: 5 },
  hint: { color: "#75A9C9", fontSize: 12, marginTop: 13 },
  languageHint: { color: "#4F91B7", fontSize: 10, marginTop: 5, letterSpacing: 1 },
  languagePicker: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 12, maxWidth: 330 },
  languageChip: { borderWidth: 1, borderColor: "#1A3D59", borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: "#09182A" },
  languageChipActive: { borderColor: "#36BDEB", backgroundColor: "#103451" },
  languageChipText: { color: "#8AAAC0", fontSize: 10 },
  languageChipTextActive: { color: "#DDF7FF", fontWeight: "800" },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, marginBottom: 10 },
  sectionTitle: { color: "#DDF3FF", fontSize: 15, fontWeight: "800", marginTop: 12, marginBottom: 10 },
  sectionMeta: { color: "#4D7798", fontSize: 9, letterSpacing: 1 },
  bubble: { borderRadius: 14, padding: 13, marginBottom: 9, maxWidth: "92%", borderWidth: 1 },
  jarvisBubble: { alignSelf: "flex-start", backgroundColor: "#0A1B30", borderColor: "#16476A" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#0B2942", borderColor: "#17618A" },
  bubbleLabel: { color: "#62BEE8", fontSize: 9, fontWeight: "900", letterSpacing: 1.5, marginBottom: 5 },
  bubbleText: { color: "#E0EDF7", fontSize: 14, lineHeight: 21 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  action: { width: "48%", minHeight: 76, borderRadius: 13, borderWidth: 1, borderColor: "#1A3C5A", backgroundColor: "#09182B", alignItems: "center", justifyContent: "center" },
  actionIcon: { color: "#64D5FF", fontSize: 22, marginBottom: 5 },
  actionText: { color: "#C5D9E9", fontSize: 12, fontWeight: "700" },
  note: { marginTop: 20, padding: 13, backgroundColor: "#0A1727", borderRadius: 12, borderLeftWidth: 2, borderLeftColor: "#2B8DBB" },
  noteTitle: { color: "#75CFFF", fontSize: 11, fontWeight: "800", marginBottom: 5 },
  noteText: { color: "#91A8BB", fontSize: 11, lineHeight: 17 },
  composer: { flexDirection: "row", alignItems: "center", paddingHorizontal: 13, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: "#17304A" },
  mic: { width: 43, height: 43, borderRadius: 24, backgroundColor: "#0D3552", alignItems: "center", justifyContent: "center" },
  micOn: { backgroundColor: "#155B7A" },
  micText: { fontSize: 19 },
  input: { flex: 1, minHeight: 43, maxHeight: 90, borderWidth: 1, borderColor: "#1A3D59", borderRadius: 13, color: "#E5F4FF", paddingHorizontal: 12, paddingTop: 11, fontSize: 13, backgroundColor: "#09182A" },
  send: { width: 43, height: 43, borderRadius: 24, backgroundColor: "#087CA9", alignItems: "center", justifyContent: "center" },
  sendText: { color: "#FFFFFF", fontSize: 20 },
  searchBtn: { alignItems: "center", paddingVertical: 10 },
  searchText: { color: "#69B9DC", fontSize: 11 }
});