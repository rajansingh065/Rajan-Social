import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { launchInstalledApp } from "./appLauncher";
import { loadIntegrations, saveIntegrations } from "./storage";
import {
  normalizeWebsiteUrl,
  validateAndroidPackageName,
  type SavedIntegration,
} from "./types";

type Props = { onClose?: () => void };

export default function AppWebsiteManager({ onClose }: Props) {
  const [items, setItems] = useState<SavedIntegration[]>([]);
  const [kind, setKind] = useState<"app" | "website">("website");
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    loadIntegrations()
      .then(setItems)
      .catch(() => Alert.alert("JARVIS", "Saved shortcuts लोड नहीं हो पाए।"))
      .finally(() => setLoading(false));
  }, []);

  async function persist(next: SavedIntegration[]) {
    setItems(next);
    try {
      await saveIntegrations(next);
    } catch {
      Alert.alert("JARVIS", "Shortcut सेव नहीं हो पाया।");
      setItems(items);
    }
  }

  async function addItem() {
    try {
      const cleanName = name.trim();
      if (!cleanName) throw new Error("नाम लिखें।");
      const entry: SavedIntegration =
        kind === "website"
          ? {
              id: `website-${Date.now()}`,
              kind,
              name: cleanName,
              url: normalizeWebsiteUrl(value),
            }
          : {
              id: `app-${Date.now()}`,
              kind,
              name: cleanName,
              packageName: validateAndroidPackageName(value),
            };
      await persist([entry, ...items]);
      setName("");
      setValue("");
      Alert.alert("JARVIS", "Shortcut सेव हो गया।");
    } catch (error) {
      Alert.alert("जानकारी जाँचें", error instanceof Error ? error.message : "जानकारी सही नहीं है।");
    }
  }

  async function openItem(item: SavedIntegration) {
    setBusyId(item.id);
    try {
      if (item.kind === "website") {
        await Linking.openURL(item.url);
      } else {
        if (Platform.OS !== "android") {
          throw new Error("App shortcut खोलना Android फोन पर उपलब्ध होगा।");
        }
        await launchInstalledApp(item.packageName);
      }
    } catch (error) {
      Alert.alert(
        "खोल नहीं पाए",
        error instanceof Error
          ? error.message
          : "ऐप इंस्टॉल नहीं है या उसका package ID सही नहीं है।",
      );
    } finally {
      setBusyId(null);
    }
  }

  function removeItem(item: SavedIntegration) {
    Alert.alert("Shortcut हटाएँ?", `क्या ${item.name} हटाना है?`, [
      { text: "रहने दें", style: "cancel" },
      {
        text: "हटाएँ",
        style: "destructive",
        onPress: () => void persist(items.filter((entry) => entry.id !== item.id)),
      },
    ]);
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>JARVIS CONNECTIONS</Text>
          <Text style={styles.heading}>Apps & Websites</Text>
          <Text style={styles.subheading}>अपने shortcuts जोड़ें और JARVIS से खोलें।</Text>
        </View>
        {onClose ? <Pressable onPress={onClose}><Text style={styles.close}>बंद करें</Text></Pressable> : null}
      </View>

      <View style={styles.tabs}>
        <Pressable style={[styles.tab, kind === "website" && styles.activeTab]} onPress={() => setKind("website")}>
          <Text style={[styles.tabText, kind === "website" && styles.activeTabText]}>Website</Text>
        </Pressable>
        <Pressable style={[styles.tab, kind === "app" && styles.activeTab]} onPress={() => setKind("app")}>
          <Text style={[styles.tabText, kind === "app" && styles.activeTabText]}>Android App</Text>
        </Pressable>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>नाम</Text>
        <TextInput value={name} onChangeText={setName} placeholder="जैसे YouTube" placeholderTextColor="#8290a8" style={styles.input} />
        <Text style={styles.label}>{kind === "website" ? "Website link" : "Android package ID"}</Text>
        <TextInput
          value={value}
          onChangeText={setValue}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={kind === "website" ? "url" : "default"}
          placeholder={kind === "website" ? "https://example.com" : "com.example.app"}
          placeholderTextColor="#8290a8"
          style={styles.input}
        />
        <Pressable style={styles.addButton} onPress={addItem}>
          <Text style={styles.addButtonText}>+ जोड़ें</Text>
        </Pressable>
        {kind === "app" ? (
          <Text style={styles.hint}>ऐप को जोड़ने के लिए उसका package ID चाहिए। JARVIS सभी इंस्टॉल ऐप अपने-आप सूची में नहीं दिखाता।</Text>
        ) : (
          <Text style={styles.hint}>सिर्फ सुरक्षित HTTP/HTTPS links सेव होंगे।</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>मेरे कनेक्शन ({items.length})</Text>
      {loading ? <ActivityIndicator color="#62a5ff" /> : (
        <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 28 }}>
          {items.length === 0 ? (
            <Text style={styles.empty}>अभी कोई shortcut नहीं है। ऊपर से वेबसाइट या ऐप जोड़ें।</Text>
          ) : items.map((item) => (
            <View key={item.id} style={styles.item}>
              <View style={styles.itemIcon}><Text style={styles.itemIconText}>{item.kind === "website" ? "↗" : "▣"}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta} numberOfLines={1}>{item.kind === "website" ? item.url : item.packageName}</Text>
              </View>
              <Pressable style={styles.openButton} onPress={() => void openItem(item)} disabled={busyId === item.id}>
                <Text style={styles.openText}>{busyId === item.id ? "..." : "खोलें"}</Text>
              </Pressable>
              <Pressable onPress={() => removeItem(item)} style={styles.removeButton}><Text style={styles.removeText}>×</Text></Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080d19", padding: 18, paddingTop: 24 },
  header: { flexDirection: "row", alignItems: "flex-start", marginBottom: 20 },
  eyebrow: { color: "#63a5ff", fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  heading: { color: "#f4f7ff", fontSize: 25, fontWeight: "800", marginTop: 5 },
  subheading: { color: "#9aa8bd", fontSize: 13, marginTop: 5 },
  close: { color: "#82b6ff", fontSize: 13, padding: 8 },
  tabs: { flexDirection: "row", backgroundColor: "#121b2c", borderRadius: 12, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 9 },
  activeTab: { backgroundColor: "#244b83" },
  tabText: { color: "#aab7cb", fontWeight: "700" },
  activeTabText: { color: "#ffffff" },
  form: { backgroundColor: "#101a2b", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#263750" },
  label: { color: "#dbe6f8", fontSize: 12, fontWeight: "700", marginBottom: 7, marginTop: 5 },
  input: { backgroundColor: "#080f1d", borderColor: "#30425d", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: "#ffffff", marginBottom: 9 },
  addButton: { backgroundColor: "#2874d0", borderRadius: 10, alignItems: "center", padding: 12, marginTop: 2 },
  addButtonText: { color: "#ffffff", fontWeight: "800" },
  hint: { color: "#8797af", fontSize: 11, lineHeight: 16, marginTop: 9 },
  sectionTitle: { color: "#e9f0fc", fontWeight: "800", fontSize: 15, marginTop: 20, marginBottom: 10 },
  list: { flex: 1 },
  empty: { color: "#8c9bb1", textAlign: "center", marginTop: 28, lineHeight: 20 },
  item: { flexDirection: "row", alignItems: "center", backgroundColor: "#111c2e", borderRadius: 13, padding: 10, marginBottom: 9, borderWidth: 1, borderColor: "#24354d" },
  itemIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#1d3d67", alignItems: "center", justifyContent: "center", marginRight: 10 },
  itemIconText: { color: "#8cc1ff", fontSize: 19, fontWeight: "800" },
  itemName: { color: "#f3f6fc", fontWeight: "700", fontSize: 13 },
  itemMeta: { color: "#8798b2", fontSize: 10, marginTop: 4 },
  openButton: { backgroundColor: "#1e579b", paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8, marginLeft: 7 },
  openText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
  removeButton: { paddingHorizontal: 9, paddingVertical: 4 },
  removeText: { color: "#e38a96", fontSize: 22 },
});
