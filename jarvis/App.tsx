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
import * as JarvisBackground from "jarvis-background";
import { askJarvisAI, isJarvisAIConfigured } from "./src/ai/chatGateway";

type ChatMessage = { id: number; from: "jarvis" | "user"; text: string };
type InstalledApp = { name: string; packageName: string };

const LANGUAGE_OPTIONS = [
  { label: "हिंदी", tag: "hi-IN" }, { label: "English", tag: "en-US" },
  { label: "भोजपुरी", tag: "bho-IN" }, { label: "मैथिली", tag: "mai-IN" },
  { label: "मगही", tag: "mag-IN" }, { label: "अंगिका", tag: "anp-IN" },
  { label: "बज्जिका (हिंदी पहचान)", tag: "hi-IN" }, { label: "सुरजापुरी", tag: "sjp-IN" },
  { label: "उर्दू", tag: "ur-IN" }, { label: "नेपाली", tag: "ne-IN" }, { label: "मराठी", tag: "mr-IN" },
  { label: "বাংলা", tag: "bn-IN" }, { label: "தமிழ்", tag: "ta-IN" },
  { label: "తెలుగు", tag: "te-IN" }, { label: "ગુજરાતી", tag: "gu-IN" },
  { label: "ਪੰਜਾਬੀ", tag: "pa-IN" }
];

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, from: "jarvis", text: "नमस्ते! मैं JARVIS हूँ। मैं मुखिया हूँ। SIMRAN मेरी उपमुखिया है। हम दोनों आपके आदेश पर काम करेंगे।" }
  ]);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [busy, setBusy] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [assistantName, setAssistantName] = useState<"JARVIS" | "SIMRAN">("JARVIS");
  const [personaVoices, setPersonaVoices] = useState<Speech.Voice[]>([]);
  const detectedLanguageRef = useRef("hi-IN");
  const [detectedLanguage, setDetectedLanguage] = useState("hi-IN");
  const [selectedLanguage, setSelectedLanguage] = useState("hi-IN");
  const selectedLanguageRef = useRef("hi-IN");
  const [autoLanguage, setAutoLanguage] = useState(Platform.OS === "android" && Number(Platform.Version) >= 34);
  const autoLanguageRef = useRef(Platform.OS === "android" && Number(Platform.Version) >= 34);
  const [handsfreeEnabled, setHandsfreeEnabled] = useState(false);
  const handsfreeRef = useRef(false);
  const pauseForSpeechRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const webRecognitionRef = useRef<any>(null);

  const refreshInstalledApps = () => {
    try {
      const apps = JarvisBackground.getLaunchableApps();
      setInstalledApps(apps);
      return apps;
    } catch {
      setInstalledApps([]);
      return [];
    }
  };

  useEffect(() => {
    refreshInstalledApps();
  }, []);

  useEffect(() => {
    let active = true;
    Speech.getAvailableVoicesAsync().then((voices) => {
      if (!active) return;
      setPersonaVoices(voices);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
      handsfreeRef.current = false;
      try { webRecognitionRef.current?.stop?.(); } catch { /* browser session may already be stopped */ }
      webRecognitionRef.current = null;
      try { ExpoSpeechRecognitionModule.stop(); } catch { /* no active session */ }
      try { JarvisBackground.stop(); } catch { /* service may already be stopped */ }
    };
  }, []);

  const startRecognitionSession = () => {
    const startingLocale = selectedLanguageRef.current || "hi-IN";
    const supportsAutoDetect = Platform.OS === "android" && Number(Platform.Version) >= 34 && autoLanguageRef.current;
    if (supportsAutoDetect) {
      ExpoSpeechRecognitionModule.start({
        interimResults: false,
        continuous: true,
        androidRecognitionServicePackage: "com.google.android.as",
        androidIntentOptions: ({
          EXTRA_ENABLE_LANGUAGE_DETECTION: true,
          EXTRA_ENABLE_LANGUAGE_SWITCH: true
        } as any)
      });
    } else {
      // Keep one foreground recognition session open for longer listening windows.
      // The library uses long silence thresholds on Android 11–12; Android 13+ uses its
      // continuous audio source path. A final result is stopped below before command handling.
      ExpoSpeechRecognitionModule.start({ lang: startingLocale, interimResults: false, continuous: true });
    }
  };

  const startWebRecognitionSession = () => {
    const browser = globalThis as any;
    const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Recognition) throw new Error("इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। Chrome में खोलकर माइक्रोफ़ोन अनुमति दें।");
    try { webRecognitionRef.current?.stop?.(); } catch { /* previous session may have ended */ }
    const recognition = new Recognition();
    recognition.lang = selectedLanguageRef.current || "hi-IN";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event: any) => {
      const parts: string[] = [];
      for (let i = event.resultIndex ?? 0; i < event.results.length; i += 1) {
        if (event.results[i]?.isFinal) parts.push(event.results[i][0]?.transcript ?? "");
      }
      const transcript = parts.join(" ").trim();
      if (transcript) {
        if (handsfreeRef.current) pauseForSpeechRef.current = true;
        setHeard(transcript);
        try { recognition.stop(); } catch { /* result session may already be closed */ }
      }
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      if (event?.error === "no-speech" || event?.error === "aborted") return;
      if (handsfreeRef.current) {
        handsfreeRef.current = false;
        pauseForSpeechRef.current = false;
        setHandsfreeEnabled(false);
      }
      Alert.alert("माइक्रोफ़ोन", event?.error === "not-allowed" ? "ब्राउज़र में माइक्रोफ़ोन अनुमति दें और पेज को HTTPS पर खोलें।" : `आवाज़ पहचान में समस्या: ${event?.error ?? "unknown"}`);
    };
    recognition.onend = () => {
      setListening(false);
      if (webRecognitionRef.current === recognition) webRecognitionRef.current = null;
      if (handsfreeRef.current && !pauseForSpeechRef.current) scheduleHandsfreeRestart();
    };
    webRecognitionRef.current = recognition;
    recognition.start();
  };

  const scheduleHandsfreeRestart = () => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = setTimeout(() => {
      restartTimerRef.current = null;
      if (!handsfreeRef.current || pauseForSpeechRef.current) return;
      try {
        if (Platform.OS === "web") startWebRecognitionSession();
        else startRecognitionSession();
      } catch {
        handsfreeRef.current = false;
        setHandsfreeEnabled(false);
        try { JarvisBackground.stop(); } catch { /* service may already be stopped */ }
        Alert.alert("Hands-free बंद", "आवाज़ पहचान दोबारा शुरू नहीं हो सकी। माइक्रोफ़ोन अनुमति और आवाज़ सेवा जाँचें।");
      }
    }, 700);
  };

  const resumeHandsfreeAfterSpeech = () => {
    if (!handsfreeRef.current) return;
    pauseForSpeechRef.current = false;
    scheduleHandsfreeRestart();
  };

  const stopHandsfree = () => {
    handsfreeRef.current = false;
    pauseForSpeechRef.current = false;
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = null;
    setHandsfreeEnabled(false);
    setListening(false);
    try { webRecognitionRef.current?.stop?.(); } catch { /* browser session may already be stopped */ }
    webRecognitionRef.current = null;
    try { ExpoSpeechRecognitionModule.stop(); } catch { /* no active session */ }
    try { JarvisBackground.stop(); } catch { /* service may already be stopped */ }
  };

  useEffect(() => {
    const subscription = JarvisBackground.addStoppedListener(() => {
      handsfreeRef.current = false;
      pauseForSpeechRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
      try { webRecognitionRef.current?.stop?.(); } catch { /* browser session may already be stopped */ }
      webRecognitionRef.current = null;
      try { ExpoSpeechRecognitionModule.stop(); } catch { /* notification already stopped service */ }
      setHandsfreeEnabled(false);
      setListening(false);
    });
    return () => subscription.remove();
  }, []);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    if (handsfreeRef.current && !pauseForSpeechRef.current) scheduleHandsfreeRestart();
  });
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    const errorText = (event.message || "").toLowerCase();
    if (handsfreeRef.current && /no[- ]speech|speech timeout|network timeout/.test(errorText)) {
      // A quiet room or temporary recognizer timeout should not force the user to re-enable hands-free.
      scheduleHandsfreeRestart();
      return;
    }
    if (handsfreeRef.current) {
      handsfreeRef.current = false;
      setHandsfreeEnabled(false);
      pauseForSpeechRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
      try { JarvisBackground.stop(); } catch { /* service may already be stopped */ }
    }
    Alert.alert("माइक्रोफ़ोन", event.message || "आवाज़ पहचानने में समस्या आई।");
  });
  useSpeechRecognitionEvent("languagedetection", (event) => {
    const locale = event.detectedLanguage?.trim();
    if (locale && (event.confidence ?? 0) >= 0.5) {
      detectedLanguageRef.current = locale;
      setDetectedLanguage(locale);
      selectedLanguageRef.current = locale;
      setSelectedLanguage(locale);
    }
  });

  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results?.[0]?.transcript ?? "";
    if (text) {
      if (handsfreeRef.current) {
        pauseForSpeechRef.current = true;
        // End this recognition session before speaking/processing to avoid overlapping
        // recognizers; the hands-free controller restarts it after the reply.
        if (Platform.OS === "web") {
          try { webRecognitionRef.current?.stop?.(); } catch { /* browser session may already have ended */ }
        } else {
          try { ExpoSpeechRecognitionModule.stop(); } catch { /* session may already have ended */ }
        }
      }
      setHeard(text);
    }
  });

  useEffect(() => {
    const transcript = heard.trim();
    if (!transcript) return;
    setHeard("");
    const simranWakeWord = /^(?:(?:hey|हे|ए|अरे)\s+)?(?:simran|सिमरन|सिमरनजी)(?=$|[\s,!.:-])/i;
    const jarvisWakeWord = /^(?:(?:hey|हे|ए|अरे)\s+)?(?:jarvis|जार्विस|जारविस|जार्विसजी)(?=$|[\s,!.:-])/i;
    const selectedName: "JARVIS" | "SIMRAN" | null = simranWakeWord.test(transcript)
      ? "SIMRAN"
      : jarvisWakeWord.test(transcript) ? "JARVIS" : null;
    if (!selectedName) {
      if (handsfreeRef.current) {
        // Ignore nearby conversation unless it starts with a wake name.
        pauseForSpeechRef.current = false;
        scheduleHandsfreeRestart();
      } else {
        setDraft(transcript);
      }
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
    const gender = persona === "SIMRAN"
      ? /female|woman|girl|fem/i
      : /^(?!.*(?:female|woman|girl|fem)).*(?:\bmale\b|\bman\b|\bboy\b|masculine)/i;
    const voice = matching.find((v) => gender.test(v.identifier + " " + v.name));
    Speech.speak(text, {
      language,
      rate: persona === "SIMRAN" ? 0.68 : 0.62,
      pitch: persona === "SIMRAN" ? 1.12 : 0.70,
      volume: 1.0,
      ...(voice?.identifier ? { voice: voice.identifier } : {}),
      onDone: resumeHandsfreeAfterSpeech,
      onError: resumeHandsfreeAfterSpeech
    });
  };

  const addMessage = (from: "jarvis" | "user", text: string) => {
    setMessages((old) => [...old, { id: Date.now() + Math.random(), from, text }]);
  };

  const replyFor = (text: string) => {
    const q = text.toLowerCase();
    const lang = (detectedLanguageRef.current || selectedLanguage || "hi-IN").split("-")[0].toLowerCase();
    const translations: Record<string, { time: string; youtube: string; whatsapp: string; search: string; fallback: string }> = {
      hi: { time: "मैं अभी आपके फ़ोन की घड़ी नहीं पढ़ पा रहा हूँ। स्टेटस बार में समय देख सकते हैं।", youtube: "मैं YouTube खोल रहा हूँ।", whatsapp: "मैं WhatsApp खोलने की कोशिश कर रहा हूँ।", search: "आपका सवाल वेब पर खोजने के लिए तैयार है।", fallback: "आपकी बात समझी। अभी AI सर्वर जुड़ा नहीं है, इसलिए सामान्य बातचीत सीमित है।" },
      en: { time: "I can't read your phone clock yet. Please check the status bar for the time.", youtube: "I'm opening YouTube.", whatsapp: "I'm trying to open WhatsApp.", search: "Your question is ready for a web search.", fallback: "I understood you. The AI server is not connected yet, so general conversation is limited." },
      mr: { time: "मी अजून तुमच्या फोनचे घड्याळ वाचू शकत नाही. स्टेटस बारमध्ये वेळ पाहा.", youtube: "मी YouTube उघडत आहे.", whatsapp: "मी WhatsApp उघडण्याचा प्रयत्न करत आहे.", search: "तुमचा प्रश्न वेबवर शोधण्यासाठी तयार आहे.", fallback: "तुमचे म्हणणे समजले. AI सर्व्हर अजून जोडलेला नाही, त्यामुळे सामान्य संभाषण मर्यादित आहे." },
      bn: { time: "আমি এখনও আপনার ফোনের ঘড়ি পড়তে পারছি না। স্ট্যাটাস বারে সময় দেখুন।", youtube: "আমি YouTube খুলছি।", whatsapp: "আমি WhatsApp খোলার চেষ্টা করছি।", search: "আপনার প্রশ্নটি ওয়েবে খোঁজার জন্য প্রস্তুত।", fallback: "আপনার কথা বুঝেছি। AI সার্ভার এখনও যুক্ত নয়, তাই সাধারণ কথোপকথন সীমিত।" },
      ta: { time: "உங்கள் கைபேசியின் நேரத்தை என்னால் இன்னும் படிக்க முடியவில்லை. நிலைப் பட்டியில் நேரத்தைப் பாருங்கள்.", youtube: "YouTube-ஐ திறக்கிறேன்.", whatsapp: "WhatsApp-ஐ திறக்க முயற்சிக்கிறேன்.", search: "உங்கள் கேள்வி இணையத்தில் தேடத் தயாராக உள்ளது.", fallback: "உங்கள் பேச்சைப் புரிந்துகொண்டேன். AI சேவையகம் இன்னும் இணைக்கப்படவில்லை; உரையாடல் குறைவாக இருக்கும்." },
      te: { time: "నేను ఇంకా మీ ఫోన్ గడియారాన్ని చదవలేను. స్టేటస్ బార్‌లో సమయం చూడండి.", youtube: "YouTube తెరుస్తున్నాను.", whatsapp: "WhatsApp తెరవడానికి ప్రయత్నిస్తున్నాను.", search: "మీ ప్రశ్న వెబ్‌లో వెతకడానికి సిద్ధంగా ఉంది.", fallback: "మీ మాట అర్థమైంది. AI సర్వర్ ఇంకా కనెక్ట్ కాలేదు, కాబట్టి సంభాషణ పరిమితంగా ఉంటుంది." },
      gu: { time: "હું હજી તમારા ફોનની ઘડિયાળ વાંચી શકતો નથી. સ્ટેટસ બારમાં સમય જુઓ.", youtube: "હું YouTube ખોલી રહ્યો છું.", whatsapp: "હું WhatsApp ખોલવાનો પ્રયાસ કરી રહ્યો છું.", search: "તમારો પ્રશ્ન વેબ પર શોધવા માટે તૈયાર છે.", fallback: "તમારી વાત સમજાઈ. AI સર્વર હજી જોડાયેલું નથી, તેથી સામાન્ય વાતચીત મર્યાદિત છે." },
      pa: { time: "ਮੈਂ ਹਾਲੇ ਤੁਹਾਡੇ ਫ਼ੋਨ ਦੀ ਘੜੀ ਨਹੀਂ ਪੜ੍ਹ ਸਕਦਾ। ਸਟੇਟਸ ਬਾਰ ਵਿੱਚ ਸਮਾਂ ਵੇਖੋ।", youtube: "ਮੈਂ YouTube ਖੋਲ੍ਹ ਰਿਹਾ ਹਾਂ।", whatsapp: "ਮੈਂ WhatsApp ਖੋਲ੍ਹਣ ਦੀ ਕੋਸ਼ਿਸ਼ ਕਰ ਰਿਹਾ ਹਾਂ।", search: "ਤੁਹਾਡਾ ਸਵਾਲ ਵੈੱਬ 'ਤੇ ਖੋਜਣ ਲਈ ਤਿਆਰ ਹੈ।", fallback: "ਤੁਹਾਡੀ ਗੱਲ ਸਮਝ ਆ ਗਈ। AI ਸਰਵਰ ਹਾਲੇ ਜੁੜਿਆ ਨਹੀਂ, ਇਸ ਲਈ ਗੱਲਬਾਤ ਸੀਮਿਤ ਹੈ।" },
      ur: { time: "میں ابھی آپ کے فون کی گھڑی نہیں پڑھ سکتا۔ اسٹیٹس بار میں وقت دیکھیں۔", youtube: "میں YouTube کھول رہا ہوں۔", whatsapp: "میں WhatsApp کھولنے کی کوشش کر رہا ہوں۔", search: "آپ کا سوال ویب پر تلاش کرنے کے لیے تیار ہے۔", fallback: "آپ کی بات سمجھ گیا۔ AI سرور ابھی منسلک نہیں ہے، اس لیے عام گفتگو محدود ہے۔" }
    };
    const t = translations[lang] ?? translations.en;
    if (q.includes("समय") || q.includes("time") || q.includes("वेळ") || q.includes("সময়")) {
      return "अभी समय " + new Date().toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" }) + " है।";
    }
    if (q.includes("तारीख") || q.includes("date") || q.includes("आज कौन सा दिन")) {
      return "आज " + new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " है।";
    }
    if (q.includes("youtube") || q.includes("यूट्यूब")) return t.youtube;
    if (q.includes("whatsapp") || q.includes("व्हाट्सऐप")) return t.whatsapp;
    if (q.includes("search") || q.includes("खोज") || q.includes("सर्च")) return t.search;
    return t.fallback;
  };

  const send = async (value = draft, persona: "JARVIS" | "SIMRAN" = assistantName) => {
    const text = value.trim();
    if (!text || busy) return;
    setDraft("");
    addMessage("user", text);
    setBusy(true);

    try {
    const q = text.toLowerCase().trim();
    let reply = "";
    const openTarget = async (url: string, fallback?: string) => {
      try {
        await Linking.openURL(url);
        return true;
      } catch {
        if (fallback) {
          try { await Linking.openURL(fallback); return true; } catch { return false; }
        }
        return false;
      }
    };

    const appAliases: Record<string, string> = {
      "इंस्टाग्राम": "instagram", "इंस्टा": "instagram", "फेसबुक": "facebook",
      "फेसबुक लाइट": "facebooklite", "टेलीग्राम": "telegram", "स्नैपचैट": "snapchat",
      "जीमेल": "gmail", "गूगल मैप्स": "googlemaps", "मैप्स": "maps",
      "कैमरा": "camera", "गैलरी": "gallery", "फोटो": "photos", "फोटोज": "photos",
      "सेटिंग": "settings", "सेटिंग्स": "settings", "प्ले स्टोर": "playstore",
      "फोन": "phone", "कैलकुलेटर": "calculator", "कॉन्टैक्ट": "contacts",
      "कॉन्टैक्ट्स": "contacts", "क्रोम": "chrome", "यूट्यूब": "youtube",
      "व्हाट्सएप": "whatsapp", "व्हाट्सऐप": "whatsapp", "म्यूजिक": "music"
    };
    const normalizedAppText = (input: string) => {
      const lower = input.toLocaleLowerCase("hi-IN").trim();
      const alias = appAliases[lower];
      return (alias ?? lower).replace(/[\s._-]+/g, "").replace(/[^a-z0-9\u0900-\u097f]/gi, "");
    };
    const wantsOpenApp = /(?:खोलो|खोल दो|खोलना|खोल|open|launch|चलाओ|चालू करो)/i.test(q);
    const appRefreshRequest = /(?:ऐप|apps?|application).*(?:फिर से|दोबारा|रीफ्रेश|refresh|reload|रीलोड|लोड)|(?:फिर से|दोबारा|रीफ्रेश|refresh|reload|रीलोड|लोड).*(?:ऐप|apps?|application)/i.test(q);
    const appListRequest = /(?:(?:कौन.?कौन|सभी|सारे|लिस्ट|सूची|list|show).*(?:ऐप|apps?)|(?:ऐप|apps?).*(?:लिस्ट|सूची|दिखाओ|list|show))/i.test(q);
    const exactInstalledApp = wantsOpenApp ? installedApps.find((item) => normalizedAppText(item.name) === normalizedAppText(text.replace(/(?:कृपया|जरा|मेरे फोन में|फोन में|खोलो|खोल दो|खोलना|खोल|open|launch|चलाओ|चालू करो|please|the)/gi, " ").replace(/(?:^|\s)ऐप(?=\s|$)/g, " ").replace(/\b(?:application|app)\b/gi, " "))) : undefined;
    const searchMatch = text.match(/(?:google\s*(?:पर|में)?\s*(?:search|सर्च|खोजो)?|(?:search|सर्च|खोजो)\s*(?:करो|कर)?|इंटरनेट पर खोजो)\s*(.+)$/i);
    const callMatch = text.match(/(?:call|कॉल|फोन करो|फोन लगाओ)\s*([+\d][\d\s-]{5,})/i);
    const smsMatch = text.match(/(?:sms|मैसेज|message)\s*(?:करो|भेजो)?\s*([+\d][\d\s-]{5,})/i);

    if (appRefreshRequest) {
      const refreshedApps = refreshInstalledApps();
      reply = refreshedApps.length
        ? "ऐप की सूची अपडेट हो गई। आपके फ़ोन में " + refreshedApps.length + " लॉन्च होने वाले ऐप मिले हैं।"
        : "अभी कोई लॉन्च होने वाला ऐप नहीं मिला। थोड़ी देर बाद फिर कोशिश करें।";
    } else if (appListRequest) {
      const currentApps = refreshInstalledApps();
      const names = currentApps.slice(0, 35).map((item) => item.name);
      reply = currentApps.length ? "आपके फ़ोन में " + currentApps.length + " ऐप मिले। कुछ ऐप: " + names.join(", ") + (currentApps.length > 35 ? " और भी हैं।" : "") : "ऐप की सूची अभी नहीं मिल पाई। ऐप दोबारा लोड करके कोशिश करें।";
    } else if (exactInstalledApp) {
      try {
        const opened = JarvisBackground.openApp(exactInstalledApp.packageName);
        reply = opened ? exactInstalledApp.name + " खोल रहा हूँ।" : exactInstalledApp.name + " इस फ़ोन पर नहीं खुल सका।";
      } catch { reply = exactInstalledApp.name + " खोलने में समस्या आई।" }
    } else if (searchMatch?.[1]?.trim()) {
      const query = searchMatch[1].trim().replace(/\s*(?:खोजो|सर्च करो|search करो)$/i, "");
      const ok = await openTarget("https://www.google.com/search?q=" + encodeURIComponent(query));
      reply = ok ? "मैंने Google पर आपका सवाल खोल दिया है।" : "Google खोज नहीं खुल सकी। इंटरनेट कनेक्शन जाँचें।";
    } else if (callMatch?.[1]) {
      const number = callMatch[1].replace(/[^+\d]/g, "");
      reply = "मैं डायलर खोलने से पहले आपकी अनुमति माँग रहा हूँ। कॉल आप खुद शुरू करेंगे।";
      Alert.alert("कॉल की पुष्टि", "क्या " + number + " नंबर डायलर में खोलना है? कॉल अपने-आप नहीं लगेगी।", [
        { text: "रद्द करें", style: "cancel" },
        { text: "डायलर खोलें", onPress: () => { void openTarget("tel:" + number); } }
      ]);
    } else if (smsMatch?.[1]) {
      const number = smsMatch[1].replace(/[^+\d]/g, "");
      reply = "SMS ऐप खोलने से पहले अनुमति चाहिए। संदेश आप जाँचकर खुद भेजेंगे।";
      Alert.alert("SMS की पुष्टि", "क्या " + number + " के लिए SMS ऐप खोलना है?", [
        { text: "रद्द करें", style: "cancel" },
        { text: "SMS खोलें", onPress: () => { void openTarget("sms:" + number); } }
      ]);
    } else if (/(youtube|यूट्यूब)/i.test(q) && /(खोल|open|चलाओ)/i.test(q)) {
      const ok = await openTarget("https://www.youtube.com");
      reply = ok ? "YouTube खोल दिया है।" : "YouTube नहीं खुल सका।";
    } else if (/(whatsapp|व्हाट्सऐप)/i.test(q) && /(खोल|open|चलाओ)/i.test(q)) {
      const ok = await openTarget("whatsapp://send", "https://www.whatsapp.com");
      reply = ok ? "WhatsApp खोलने की कोशिश की है।" : "WhatsApp नहीं खुल सका।";
    } else if (/(maps|map|मैप|नक्शा)/i.test(q) && /(खोल|open|दिखाओ|दिखा दो)/i.test(q)) {
      const mapsKeyword = /(?:google\\s*maps|maps|map|मैप्स?|नक्शा)/i;
      const keywordIndex = text.search(mapsKeyword);
      const beforeKeyword = keywordIndex >= 0 ? text.slice(0, keywordIndex) : "";
      const afterKeyword = keywordIndex >= 0 ? text.slice(keywordIndex).replace(mapsKeyword, "") : "";
      const destination = (afterKeyword.trim() ? afterKeyword : beforeKeyword)
        .replace(/^\\s*(?:में|पर|को|पे)\\s*/i, "")
        .replace(/\\s*(?:में|पर|को|पे)?\\s*(?:खोलो|खोल दो|दिखाओ|दिखा दो|open)$/i, "")
        .trim();
      const url = destination ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(destination) : "https://www.google.com/maps";
      const ok = await openTarget(url);
      reply = ok ? (destination ? destination + " Maps में दिखा रहा हूँ।" : "Maps खोल दिया है।") : "Maps नहीं खुल सका।";
    } else if (/(browser|chrome|इंटरनेट)/i.test(q) && /(खोल|open)/i.test(q)) {
      const ok = await openTarget("https://www.google.com");
      reply = ok ? "ब्राउज़र खोल दिया है।" : "ब्राउज़र नहीं खुल सका।";
    } else if (wantsOpenApp) {
      const cleaned = normalizedAppText(text.replace(/(?:कृपया|जरा|मेरे फोन में|फोन में|खोलो|खोल दो|खोलना|खोल|open|launch|चलाओ|चालू करो|please|the)/gi, " ").replace(/(?:^|\s)ऐप(?=\s|$)/g, " ").replace(/\b(?:application|app)\b/gi, " "));
      const match = installedApps.find((item) => normalizedAppText(item.name) === cleaned)
        ?? installedApps.find((item) => { const name = normalizedAppText(item.name); return name.length >= 3 && (cleaned.includes(name) || name.includes(cleaned)); });
      if (match) {
        try {
          const opened = JarvisBackground.openApp(match.packageName);
          reply = opened ? match.name + " खोल रहा हूँ।" : match.name + " इस फ़ोन पर नहीं खुल सका।";
        } catch { reply = match.name + " खोलने में समस्या आई।"; }
      } else {
        reply = installedApps.length ? "यह ऐप सूची में नहीं मिला। ऐप का नाम थोड़ा साफ़ बोलें या सही नाम टाइप करें।" : "फोन के ऐप अभी लोड नहीं हुए। ऐप सूची फिर से लोड करके कोशिश करें।";
      }
    } else if (/(update|अपडेट)/i.test(q)) {
      reply = "मैंने अपडेट सिस्टम की स्थिति जाँची है। अभी JARVIS का EAS अपडेट प्रोजेक्ट और expo-updates बिल्ड कॉन्फ़िगर नहीं है। इसलिए असली अपडेट डाउनलोड नहीं कर सकता। पहले सुरक्षित रिलीज़ सेटअप और नया Android बिल्ड चाहिए।";
    } else {
      if (isJarvisAIConfigured()) {
        const conversation = [
          {
            role: "system" as const,
            content: `You are ${persona}, a helpful voice assistant inside the user's app. Reply naturally and clearly in the language the user used. Keep spoken answers concise unless more detail is requested. Never claim to have performed a phone action unless the app confirms it.`,
          },
          ...messages.slice(-10).map((item) => ({
            role: item.from === "user" ? "user" as const : "assistant" as const,
            content: item.text,
          })),
          { role: "user" as const, content: text },
        ];
        try {
          reply = await askJarvisAI(conversation);
        } catch (error) {
          const reason = error instanceof Error ? error.message : "AI_SERVICE_ERROR";
          reply = reason === "AI_GATEWAY_AUTH_FAILED"
            ? "AI सर्वर का सुरक्षित लॉगिन पूरा नहीं हुआ है।"
            : reason === "AI_GATEWAY_NOT_CONFIGURED"
              ? "AI सर्वर का पता अभी सेट नहीं है।"
              : "AI सर्वर से जवाब नहीं मिला। इंटरनेट और सर्वर सेटिंग जाँचें।";
        }
      } else {
        reply = replyFor(text);
      }
    }

    addMessage("jarvis", reply);
    speak(reply, persona);
    } catch (error) {
      addMessage("jarvis", "कमांड पूरी नहीं हो सकी। कृपया फिर कोशिश करें।");
    } finally {
      setBusy(false);
    }
  };

  const startListening = async () => {
    try {
      if (Platform.OS === "web") {
        setHeard("");
        detectedLanguageRef.current = selectedLanguageRef.current || "hi-IN";
        setDetectedLanguage(detectedLanguageRef.current);
        handsfreeRef.current = true;
        pauseForSpeechRef.current = false;
        setHandsfreeEnabled(true);
        startWebRecognitionSession();
        return;
      }
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        Alert.alert(
          "आवाज़ सेवा उपलब्ध नहीं",
          "इस फ़ोन में Speech Recognition सेवा चालू नहीं है। Android 13 या नए फ़ोन में Speech Recognition & Synthesis सेवा और पुराने Android में Google ऐप की आवाज़ पहचान सुविधा चालू करके फिर कोशिश करें।"
        );
        return;
      }
      if (Platform.OS !== "android") {
        Alert.alert("डिवाइस सुविधा", "इस डिवाइस पर Hands-free सुनने की सुविधा उपलब्ध नहीं है।");
        return;
      }
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("अनुमति ज़रूरी है", "Hands-free आवाज़ कमांड के लिए माइक्रोफ़ोन की अनुमति दें।");
        return;
      }
      // In-app listening must not depend on notification permission or the optional
      // foreground service. If Android refuses the service, foreground recognition
      // can still work while the app remains open.
      try { JarvisBackground.start(); } catch { /* optional background notification service */ }
      setHeard("");
      const startingLocale = selectedLanguage || "hi-IN";
      detectedLanguageRef.current = startingLocale;
      setDetectedLanguage(startingLocale);
      handsfreeRef.current = true;
      pauseForSpeechRef.current = false;
      setHandsfreeEnabled(true);
      startRecognitionSession();
    } catch {
      handsfreeRef.current = false;
      setHandsfreeEnabled(false);
      try { JarvisBackground.stop(); } catch { /* service may not have started */ }
      Alert.alert("आवाज़ सुविधा", "इस डिवाइस पर स्पीच रिकग्निशन या Background Service शुरू नहीं हो सकी।");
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
            <Text style={styles.title}>{assistantName}</Text>
          </View>
          <View style={styles.online}><View style={styles.dot} /><Text style={styles.onlineText}>{handsfreeEnabled ? "HANDS-FREE" : "READY"}</Text></View>
        </View>
        <View style={styles.personaPicker}>
          {(["JARVIS", "SIMRAN"] as const).map((name) => (
            <TouchableOpacity key={name} accessibilityRole="button" style={[styles.personaButton, assistantName === name && styles.personaButtonActive]} onPress={() => setAssistantName(name)}>
              <Text style={[styles.personaButtonText, assistantName === name && styles.personaButtonTextActive]}>{name}</Text>
              <Text style={styles.personaSubtext}>{assistantName === name ? "चुना गया" : "बात करने के लिए चुनें"}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.orbWrap}>
            <View style={[styles.orbOuter, listening && styles.orbActive]}>
              <View style={styles.orbInner}>
                <Text style={styles.orbIcon}>{listening ? "◉" : "✦"}</Text>
                <Text style={styles.orbLabel}>{listening ? "सुन रहा हूँ…" : assistantName}</Text>
              </View>
            </View>
            <Text style={styles.hint}>{handsfreeEnabled ? "Hands-free चालू — “Hey Jarvis” या “Hey Simran” बोलें" : listening ? "अपनी बात बोलिए" : "एक बार नीचे माइक्रोफ़ोन दबाकर Hands-free चालू करें"}</Text>
            <Text style={styles.languageHint}>{autoLanguage ? "ऑटो भाषा पहचान" : "चुनी हुई भाषा"}: {detectedLanguage.toUpperCase()}</Text>
            <View style={styles.languagePicker}>
              {LANGUAGE_OPTIONS.map((item) => (
                <TouchableOpacity key={`${item.label}-${item.tag}`} style={[styles.languageChip, selectedLanguage === item.tag && styles.languageChipActive]} onPress={() => {
                  selectedLanguageRef.current = item.tag;
                  autoLanguageRef.current = false;
                  setSelectedLanguage(item.tag);
                  detectedLanguageRef.current = item.tag;
                  setDetectedLanguage(item.tag);
                  setAutoLanguage(false);
                  if (handsfreeRef.current) {
                    pauseForSpeechRef.current = true;
                    try { ExpoSpeechRecognitionModule.stop(); } catch { /* session may already have ended */ }
                    pauseForSpeechRef.current = false;
                    scheduleHandsfreeRestart();
                  }
                }}>
                  <Text style={[styles.languageChipText, selectedLanguage === item.tag && styles.languageChipTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
              {Platform.OS === "android" && Number(Platform.Version) >= 34 ? (
                <TouchableOpacity style={[styles.languageChip, autoLanguage && styles.languageChipActive]} onPress={() => {
                  autoLanguageRef.current = true;
                  setAutoLanguage(true);
                  if (handsfreeRef.current) {
                    pauseForSpeechRef.current = true;
                    try { ExpoSpeechRecognitionModule.stop(); } catch { /* session may already have ended */ }
                    pauseForSpeechRef.current = false;
                    scheduleHandsfreeRestart();
                  }
                }}>
                  <Text style={[styles.languageChipText, autoLanguage && styles.languageChipTextActive]}>Auto</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>बातचीत</Text>
            <Text style={styles.sectionMeta}>JARVIS = मुखिया • SIMRAN = उपमुखिया</Text>
          </View>
          {messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.from === "user" ? styles.userBubble : styles.jarvisBubble]}>
              <Text style={styles.bubbleLabel}>{m.from === "user" ? "आप" : assistantName}</Text>
              <Text style={styles.bubbleText}>{m.text}</Text>
            </View>
          ))}

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>फोन के काम</Text>
            <Text style={styles.sectionMeta}>{installedApps.length} ऐप मिले</Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.action} onPress={() => {
              const apps = refreshInstalledApps();
              Alert.alert("ऐप सूची अपडेट", apps.length + " लॉन्च होने वाले ऐप मिले।");
            }}>
              <Text style={styles.actionIcon}>↻</Text><Text style={styles.actionText}>ऐप रीफ्रेश</Text>
            </TouchableOpacity>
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
            <Text style={styles.noteText}>फोन में इंस्टॉल लॉन्चर ऐप की सूची पढ़ने, सूची रीफ्रेश करने और नाम बोलकर ऐप खोलने का कोड जोड़ा गया है। AI जवाब के लिए सुरक्षित सर्वर कनेक्शन, Android बिल्ड और असली फ़ोन पर परीक्षण बाकी है। फोन के काम Android की अनुमति और पुष्टि से ही होंगे।</Text>
          </View>
          <View style={styles.note}>
            <Text style={styles.noteTitle}>आवाज़ से कमांड के उदाहरण</Text>
            <Text style={styles.noteText}>नीचे माइक्रोफ़ोन को एक बार दबाकर Hands-free चालू करें। फिर ऐप खुला रहने पर हर कमांड से पहले “Hey Jarvis” या “Hey Simran” बोलें: “Hey Jarvis, YouTube खोलो”, “Hey Simran, Instagram खोलो”, “Hey Jarvis, मेरे फोन में कौन-कौन से ऐप हैं”, “Hey Simran, ऐप रीफ्रेश करो”, “Hey Simran, Google पर मौसम खोजो”, “Maps में Pune Station दिखाओ”, “समय बताओ” या “अपडेट चेक करो”। कॉल और SMS के लिए पुष्टि जरूरी होगी। बंद करने के लिए ■ दबाएँ। Android पर स्क्रीन लॉक में सुनने के लिए चालू Hands-free सत्र के साथ स्थायी माइक्रोफ़ोन सूचना दिखेगी। Notification के Stop बटन या ऐप के ■ बटन से इसे बंद करें। फोन पर परीक्षण अभी बाकी है।</Text>
          </View>
        </ScrollView>

        <View style={styles.composer}>
          <TouchableOpacity
            style={[styles.mic, handsfreeEnabled && styles.micOn]}
            onPress={handsfreeEnabled ? stopHandsfree : startListening}
            testID="handsfree-toggle"
            accessibilityLabel={handsfreeEnabled ? "Hands-free बंद करें" : "Hands-free चालू करें"}
          >
            <Text style={styles.micText}>{handsfreeEnabled ? "■" : "🎙"}</Text>
          </TouchableOpacity>
          <TextInput
            testID="message-input"
            value={draft}
            onChangeText={setDraft}
            placeholder="Jarvis या Simran बोलकर बुलाएँ…"
            placeholderTextColor="#7890A9"
            style={styles.input}
            multiline
          />
          <TouchableOpacity testID="send-message" style={styles.send} onPress={() => send()}>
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
  personaPicker: { flexDirection: "row", gap: 10, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 4 },
  personaButton: { flex: 1, minHeight: 54, borderRadius: 14, borderWidth: 1, borderColor: "#29445d", backgroundColor: "#101d2b", paddingVertical: 9, alignItems: "center", justifyContent: "center" },
  personaButtonActive: { borderColor: "#37c7ed", backgroundColor: "#102d43" },
  personaButtonText: { color: "#a9bbca", fontSize: 14, fontWeight: "800", letterSpacing: 1 },
  personaButtonTextActive: { color: "#62dafa" },
  personaSubtext: { color: "#8197aa", fontSize: 9, marginTop: 3 },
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