import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari';
import { Text } from 'react-native';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ NotoSansDevanagari_400Regular });

  if (!fontsLoaded) return null;

  const TextWithDefaults = Text as unknown as { defaultProps?: { style?: unknown } };
  TextWithDefaults.defaultProps = {
    ...(TextWithDefaults.defaultProps ?? {}),
    style: [{ fontFamily: 'NotoSansDevanagari_400Regular' }, TextWithDefaults.defaultProps?.style],
  };

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#101018' }
        }}
      />
    </>
  );
}
