import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  active: boolean;
  assistantName: "JARVIS" | "SIMRAN";
  speaking?: boolean;
  photo?: ImageSourcePropType;
};

/**
 * Live-call avatar stage. Motion is intentionally tied to active voice/live-call
 * state so the scene is completely still when the conversation is closed.
 * Supply the consented portrait through `photo` once the image assets are added.
 */
export default function LiveAvatarStage({
  active,
  assistantName,
  speaking = false,
  photo,
}: Props) {
  const breathe = useRef(new Animated.Value(0)).current;
  const gesture = useRef(new Animated.Value(0)).current;
  const head = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animations: Animated.CompositeAnimation[] = [];
    if (active) {
      const breathing = Animated.loop(
        Animated.sequence([
          Animated.timing(breathe, { toValue: 1, duration: 1900, useNativeDriver: true }),
          Animated.timing(breathe, { toValue: 0, duration: 1900, useNativeDriver: true }),
        ]),
      );
      const gestures = Animated.loop(
        Animated.sequence([
          Animated.delay(450),
          Animated.timing(gesture, { toValue: 1, duration: 520, useNativeDriver: true }),
          Animated.timing(gesture, { toValue: 0, duration: 720, useNativeDriver: true }),
          Animated.delay(900),
        ]),
      );
      const headMotion = Animated.loop(
        Animated.sequence([
          Animated.timing(head, { toValue: 1, duration: 1500, useNativeDriver: true }),
          Animated.timing(head, { toValue: -1, duration: 1900, useNativeDriver: true }),
          Animated.timing(head, { toValue: 0, duration: 1200, useNativeDriver: true }),
        ]),
      );
      const blinking = Animated.loop(
        Animated.sequence([
          Animated.delay(2300),
          Animated.timing(blink, { toValue: 0.12, duration: 90, useNativeDriver: true }),
          Animated.timing(blink, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.delay(3100),
        ]),
      );
      animations.push(breathing, gestures, headMotion, blinking);
      animations.forEach((animation) => animation.start());
    } else {
      [breathe, gesture, head].forEach((value) => value.stopAnimation());
      Animated.parallel([
        Animated.timing(breathe, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(gesture, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(head, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    }
    return () => animations.forEach((animation) => animation.stop());
  }, [active, breathe, gesture, head, blink]);

  const bodyScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] });
  const armRotate = gesture.interpolate({ inputRange: [0, 1], outputRange: ["-7deg", "20deg"] });
  const headRotate = head.interpolate({ inputRange: [-1, 0, 1], outputRange: ["-3deg", "0deg", "3deg"] });

  return (
    <View style={styles.scene}>
      <View style={styles.windowGlow} />
      <View style={styles.roomLight} />
      <View style={styles.topLine}>
        <View style={[styles.liveDot, active && styles.liveDotOn]} />
        <Text style={styles.liveLabel}>{active ? "LIVE CONVERSATION" : "LIVE AVATAR STANDBY"}</Text>
        <Text style={styles.persona}>{assistantName}</Text>
      </View>
      <View style={styles.avatarArea}>
        <Animated.View style={[styles.person, { transform: [{ scaleY: bodyScale }] }]}>
          <Animated.View style={[styles.head, { transform: [{ rotate: headRotate }] }]}>
            {photo ? (
              <Image source={photo} style={styles.portrait} resizeMode="cover" />
            ) : (
              <View style={styles.facePlaceholder}>
                <Text style={styles.faceInitial}>{assistantName === "JARVIS" ? "J" : "S"}</Text>
                <Text style={styles.photoHint}>PHOTO ASSET PENDING</Text>
              </View>
            )}
            <Animated.View style={[styles.blinkLine, { opacity: Animated.subtract(1, blink) }]} />
          </Animated.View>
          <View style={styles.neck} />
          <View style={styles.torso}>
            <View style={styles.shirtSeam} />
          </View>
          <Animated.View style={[styles.arm, styles.leftArm, { transform: [{ rotate: "-13deg" }, { rotate: armRotate }] }]} />
          <Animated.View style={[styles.arm, styles.rightArm, { transform: [{ rotate: "13deg" }, { rotate: Animated.multiply(gesture, -1).interpolate({ inputRange: [-1, 0], outputRange: ["-16deg", "5deg"] }) }] }]} />
        </Animated.View>
      </View>
      <View style={styles.callFooter}>
        <View style={styles.waveBars}>
          {[0, 1, 2, 3, 4, 5, 6].map((item) => (
            <View key={item} style={[styles.waveBar, { height: active ? 8 + ((item * 7 + (speaking ? 13 : 3)) % 22) : 4 }]} />
          ))}
        </View>
        <Text style={styles.callText}>{active ? (speaking ? "बात कर रहा/रही हूँ…" : "आपकी बात सुन रहा/रही हूँ…") : "बातचीत शुरू होने पर अवतार सक्रिय होगा"}</Text>
      </View>
      <Text style={styles.disclaimer}>AI AVATAR • वास्तविक व्यक्ति का लाइव वीडियो नहीं</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { minHeight: 330, borderRadius: 26, overflow: "hidden", backgroundColor: "#101d2b", borderWidth: 1, borderColor: "#29445d", marginBottom: 18, padding: 14, justifyContent: "space-between" },
  windowGlow: { position: "absolute", width: 230, height: 230, borderRadius: 120, backgroundColor: "#285a75", opacity: 0.28, top: -95, right: -50 },
  roomLight: { position: "absolute", width: 150, height: 240, backgroundColor: "#b6d9e9", opacity: 0.055, left: 20, top: 45, borderRadius: 80 },
  topLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#708397" },
  liveDotOn: { backgroundColor: "#54e0b3" },
  liveLabel: { color: "#b7c8d8", fontSize: 10, letterSpacing: 1.4, fontWeight: "700", flex: 1 },
  persona: { color: "#fff", fontWeight: "800", letterSpacing: 1 },
  avatarArea: { height: 230, alignItems: "center", justifyContent: "flex-end" },
  person: { width: 190, height: 220, alignItems: "center", justifyContent: "flex-end" },
  head: { width: 104, height: 118, borderRadius: 48, overflow: "hidden", backgroundColor: "#b7a18f", zIndex: 3, borderWidth: 2, borderColor: "#d6e2ea" },
  portrait: { width: "100%", height: "100%" },
  facePlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#33495e" },
  faceInitial: { color: "#f3f7fb", fontSize: 48, fontWeight: "300" },
  photoHint: { color: "#b7c8d8", fontSize: 7, letterSpacing: 1 },
  blinkLine: { position: "absolute", left: 22, right: 22, top: 48, height: 3, backgroundColor: "#1c2936", borderRadius: 4 },
  neck: { width: 35, height: 20, backgroundColor: "#a98570", marginTop: -3 },
  torso: { width: 154, height: 92, backgroundColor: "#263d55", borderTopLeftRadius: 55, borderTopRightRadius: 55, alignItems: "center", overflow: "hidden" },
  shirtSeam: { width: 2, height: 92, backgroundColor: "#68839b", opacity: 0.6 },
  arm: { position: "absolute", width: 35, height: 105, borderRadius: 20, backgroundColor: "#314d68", top: 126, zIndex: 1 },
  leftArm: { left: 5, transformOrigin: "top" } as any,
  rightArm: { right: 5, transformOrigin: "top" } as any,
  callFooter: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 28 },
  waveBars: { flexDirection: "row", alignItems: "center", gap: 3, height: 28 },
  waveBar: { width: 3, borderRadius: 3, backgroundColor: "#66c9d8" },
  callText: { color: "#e4edf4", fontSize: 11, flex: 1 },
  disclaimer: { color: "#8197aa", fontSize: 8, letterSpacing: 1.1, textAlign: "center" },
});
