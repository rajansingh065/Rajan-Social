import AsyncStorage from "@react-native-async-storage/async-storage";
import { INTEGRATIONS_STORAGE_KEY, type SavedIntegration } from "./types";

export async function loadIntegrations(): Promise<SavedIntegration[]> {
  const raw = await AsyncStorage.getItem(INTEGRATIONS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedIntegration[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveIntegrations(items: SavedIntegration[]): Promise<void> {
  await AsyncStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(items));
}
