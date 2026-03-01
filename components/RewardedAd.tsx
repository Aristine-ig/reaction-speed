/**
 * Simulated Rewarded Ad System
 *
 * This implements the full UX flow of AdMob rewarded ads without requiring a
 * native build. The interface is designed to be drop-in replaceable with
 * react-native-google-mobile-ads when building natively.
 *
 * Replace this module with real AdMob integration for production builds.
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import COLORS from "@/constants/colors";

type AdState = "loading" | "ready" | "watching" | "completed" | "failed";

interface RewardedAdProps {
  visible: boolean;
  onRewarded: () => void;
  onDismissed: () => void;
  onRetry: () => void;
  title?: string;
  subtitle?: string;
}

const AD_DURATION = 5;

export function RewardedAdModal({
  visible,
  onRewarded,
  onDismissed,
  onRetry,
  title = "Watch an ad to continue",
  subtitle = "Tap too early? Watch a short ad to keep your progress",
}: RewardedAdProps) {
  const insets = useSafeAreaInsets();
  const [adState, setAdState] = useState<AdState>("loading");
  const [countdown, setCountdown] = useState(AD_DURATION);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (visible) {
      setAdState("loading");
      setCountdown(AD_DURATION);
      progressAnim.setValue(0);

      const timer = setTimeout(() => {
        const adAvailable = Math.random() > 0.1;
        setAdState(adAvailable ? "ready" : "failed");
      }, 1200);

      return () => clearTimeout(timer);
    } else {
      cleanup();
    }
  }, [visible]);

  function cleanup() {
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (progressAnimation.current) progressAnimation.current.stop();
  }

  function startWatching() {
    setAdState("watching");
    setCountdown(AD_DURATION);

    progressAnimation.current = Animated.timing(progressAnim, {
      toValue: 1,
      duration: AD_DURATION * 1000,
      useNativeDriver: false,
    });
    progressAnimation.current.start();

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          setTimeout(() => {
            setAdState("completed");
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }, 200);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleClaim() {
    onRewarded();
  }

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.overlay]}>
        <View
          style={[
            styles.card,
            { paddingBottom: Math.max(insets.bottom, 24) + 16 },
          ]}
        >
          {adState === "loading" && (
            <LoadingState />
          )}

          {adState === "failed" && (
            <FailedState onRetry={onRetry} onDismiss={onDismissed} />
          )}

          {adState === "ready" && (
            <ReadyState
              title={title}
              subtitle={subtitle}
              onWatch={startWatching}
              onSkip={onDismissed}
            />
          )}

          {adState === "watching" && (
            <WatchingState countdown={countdown} barWidth={barWidth} />
          )}

          {adState === "completed" && (
            <CompletedState onClaim={handleClaim} />
          )}
        </View>
      </View>
    </Modal>
  );
}

function LoadingState() {
  const pulse = useRef(new Animated.Value(0.6)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.6, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.stateContainer}>
      <Animated.View style={[styles.iconCircle, { opacity: pulse }]}>
        <MaterialCommunityIcons name="advertisements" size={32} color={COLORS.accent} />
      </Animated.View>
      <Text style={styles.stateTitle}>Loading Ad...</Text>
      <Text style={styles.stateSubtitle}>Preparing your reward</Text>
    </View>
  );
}

function FailedState({ onRetry, onDismiss }: { onRetry: () => void; onDismiss: () => void }) {
  return (
    <View style={styles.stateContainer}>
      <View style={[styles.iconCircle, { backgroundColor: COLORS.redDim }]}>
        <Ionicons name="wifi-outline" size={32} color={COLORS.red} />
      </View>
      <Text style={styles.stateTitle}>Ad Not Available</Text>
      <Text style={styles.stateSubtitle}>No ad ready right now. Try again later or retry.</Text>
      <View style={styles.buttonRow}>
        <Pressable
          style={[styles.btn, styles.btnSecondary]}
          onPress={onDismiss}
        >
          <Text style={styles.btnSecondaryText}>Back to Menu</Text>
        </Pressable>
        <Pressable
          style={[styles.btn, styles.btnPrimary]}
          onPress={onRetry}
        >
          <Text style={styles.btnPrimaryText}>Retry Level</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ReadyState({
  title,
  subtitle,
  onWatch,
  onSkip,
}: {
  title: string;
  subtitle: string;
  onWatch: () => void;
  onSkip: () => void;
}) {
  return (
    <View style={styles.stateContainer}>
      <View style={[styles.iconCircle, { backgroundColor: COLORS.accentDim }]}>
        <Ionicons name="play-circle" size={36} color={COLORS.accent} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateSubtitle}>{subtitle}</Text>
      <View style={styles.adBadge}>
        <MaterialCommunityIcons name="advertisements" size={14} color={COLORS.yellow} />
        <Text style={styles.adBadgeText}>  5-second ad  •  Free continue</Text>
      </View>
      <Pressable
        style={({ pressed }) => [
          styles.btn,
          styles.btnPrimary,
          { opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={onWatch}
      >
        <Ionicons name="play" size={16} color={COLORS.bg} style={{ marginRight: 6 }} />
        <Text style={styles.btnPrimaryText}>Watch Ad & Continue</Text>
      </Pressable>
      <Pressable onPress={onSkip} style={styles.skipBtn}>
        <Text style={styles.skipText}>No thanks, back to menu</Text>
      </Pressable>
    </View>
  );
}

function WatchingState({
  countdown,
  barWidth,
}: {
  countdown: number;
  barWidth: Animated.AnimatedInterpolation<string>;
}) {
  return (
    <View style={styles.stateContainer}>
      <View style={[styles.adPreview]}>
        <MaterialCommunityIcons name="advertisements" size={48} color={COLORS.textMuted} />
        <Text style={[styles.stateSubtitle, { marginTop: 8 }]}>Ad Playing...</Text>
      </View>
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </View>
        <Text style={styles.countdownText}>{countdown}s</Text>
      </View>
      <Text style={styles.watchingHint}>Watch the full ad to earn your continue</Text>
    </View>
  );
}

function CompletedState({ onClaim }: { onClaim: () => void }) {
  const scale = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.stateContainer}>
      <Animated.View
        style={[
          styles.iconCircle,
          { backgroundColor: COLORS.greenDim, transform: [{ scale }] },
        ]}
      >
        <Ionicons name="checkmark-circle" size={40} color={COLORS.green} />
      </Animated.View>
      <Text style={styles.stateTitle}>Reward Earned!</Text>
      <Text style={styles.stateSubtitle}>You've earned a free continue. Good luck!</Text>
      <Pressable
        style={({ pressed }) => [
          styles.btn,
          styles.btnGreen,
          { opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={onClaim}
      >
        <Text style={styles.btnPrimaryText}>Continue Playing</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  stateContainer: {
    alignItems: "center",
    paddingTop: 16,
    gap: 12,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accentDim,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  stateTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    fontFamily: "Outfit_700Bold",
  },
  stateSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    fontFamily: "Outfit_400Regular",
  },
  adBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFD60022",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#FFD60044",
  },
  adBadgeText: {
    fontSize: 12,
    color: COLORS.yellow,
    fontFamily: "Outfit_600SemiBold",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginTop: 8,
  },
  btn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginTop: 8,
  },
  btnPrimary: {
    backgroundColor: COLORS.accent,
  },
  btnSecondary: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnGreen: {
    backgroundColor: COLORS.green,
  },
  btnPrimaryText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.bg,
    fontFamily: "Outfit_700Bold",
  },
  btnSecondaryText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textPrimary,
    fontFamily: "Outfit_600SemiBold",
  },
  skipBtn: {
    paddingVertical: 8,
    marginTop: 4,
  },
  skipText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  adPreview: {
    width: "100%",
    height: 160,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressContainer: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.accent,
    borderRadius: 3,
  },
  countdownText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.accent,
    width: 30,
    textAlign: "right",
    fontFamily: "Outfit_700Bold",
  },
  watchingHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
    fontFamily: "Outfit_400Regular",
  },
});
