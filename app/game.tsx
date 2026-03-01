import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import COLORS from "@/constants/colors";
import { LEVELS, TIER_COLORS_MAP } from "@/constants/levels";
import { useGame } from "@/context/GameContext";
import { RewardedAdModal } from "@/components/RewardedAd";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

type GamePhase =
  | "waiting"
  | "countdown"
  | "ready"
  | "active"
  | "result"
  | "early"
  | "adprompt";

export default function GameScreen() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const id = parseInt(levelId ?? "1", 10);
  const level = LEVELS[id - 1] ?? LEVELS[0];
  const insets = useSafeAreaInsets();
  const { submitScore } = useGame();

  const [phase, setPhase] = useState<GamePhase>("waiting");
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [bgColor, setBgColor] = useState(COLORS.bgCard);
  const [adVisible, setAdVisible] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [isNewBest, setIsNewBest] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const tapStartRef = useRef<number>(0);
  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const resultAnim = useRef(new Animated.Value(0)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;

  const tierColor = TIER_COLORS_MAP[level.tier];

  useEffect(() => {
    return () => {
      clearTimeout(waitTimerRef.current!);
      clearInterval(countdownRef.current!);
    };
  }, []);

  function startCountdown() {
    setPhase("countdown");
    setCountdown(3);
    setBgColor(COLORS.bg);

    let count = 3;
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (count <= 0) {
        clearInterval(countdownRef.current!);
        beginWaitPhase();
      }
    }, 800);
  }

  function beginWaitPhase() {
    setPhase("ready");
    setBgColor(COLORS.bg);

    const wait =
      level.minWait + Math.random() * (level.maxWait - level.minWait);

    waitTimerRef.current = setTimeout(() => {
      activateTarget();
    }, wait);
  }

  function activateTarget() {
    const colors = level.colors;
    const color = colors[Math.floor(Math.random() * colors.length)];
    setBgColor(color);
    setPhase("active");
    tapStartRef.current = Date.now();

    Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.05, duration: 100, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }

  async function handleScreenTap() {
    if (phase === "waiting") {
      startCountdown();
      return;
    }

    if (phase === "countdown" || phase === "ready") {
      clearTimeout(waitTimerRef.current!);
      clearInterval(countdownRef.current!);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setPhase("early");
      setBgColor(COLORS.red);
      const remaining = attemptsLeft - 1;
      setAttemptsLeft(remaining);
      return;
    }

    if (phase === "active") {
      const reaction = Date.now() - tapStartRef.current;
      setReactionTime(reaction);

      const isFail = reaction > level.reactionLimit;

      Animated.spring(resultAnim, {
        toValue: 1,
        friction: 4,
        tension: 80,
        useNativeDriver: true,
      }).start();

      if (isFail) {
        setBgColor(COLORS.red);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setPhase("result");
      } else {
        setBgColor(COLORS.green);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPhase("result");
        await submitScore(level.id, reaction);
      }
    }
  }

  function handleRetry() {
    resultAnim.setValue(0);
    setReactionTime(null);
    setIsNewBest(false);
    setPhase("waiting");
    setBgColor(COLORS.bgCard);
  }

  function handleAdContinue() {
    setAdVisible(false);
    setAttemptsLeft(3);
    handleRetry();
  }

  function handleAdDismiss() {
    setAdVisible(false);
    handleRetry();
  }

  function handleRetryFromAd() {
    setAdVisible(false);
    setAttemptsLeft(Math.max(attemptsLeft, 1));
    handleRetry();
  }

  function handleShowAd() {
    setAdVisible(true);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  const isTappable = ["waiting", "countdown", "ready", "active"].includes(phase);

  return (
    <>
      <Pressable
        style={[styles.container, { backgroundColor: bgColor }]}
        onPress={isTappable ? handleScreenTap : undefined}
      >
        <View style={[styles.topBar, { paddingTop: topPad + 8 }]}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={16}
          >
            <Ionicons name="chevron-back" size={24} color="rgba(255,255,255,0.6)" />
          </Pressable>
          <View style={styles.levelBadge}>
            <Text style={[styles.levelTier, { color: tierColor }]}>{level.tier}</Text>
            <Text style={styles.levelNum}>Level {level.id}</Text>
          </View>
          <View style={styles.limitBadge}>
            <Text style={styles.limitText}>&lt;{level.reactionLimit}ms</Text>
          </View>
        </View>

        <View style={styles.centerContent}>
          {phase === "waiting" && <WaitingPhase levelName={level.name} tierColor={tierColor} />}
          {phase === "countdown" && <CountdownPhase count={countdown} />}
          {phase === "ready" && <ReadyPhase />}
          {phase === "active" && <ActivePhase color={bgColor} />}
          {phase === "early" && (
            <EarlyPhase
              attemptsLeft={attemptsLeft}
              onRetry={handleRetry}
              onShowAd={handleShowAd}
            />
          )}
          {phase === "result" && reactionTime !== null && (
            <ResultPhase
              reactionTime={reactionTime}
              limit={level.reactionLimit}
              levelId={level.id}
              tierColor={tierColor}
              anim={resultAnim}
              onRetry={handleRetry}
              onNextLevel={() =>
                router.replace({
                  pathname: "/game",
                  params: { levelId: Math.min(level.id + 1, 100) },
                })
              }
              onMenu={() => router.replace("/")}
            />
          )}
        </View>

        {(phase === "ready" || phase === "waiting" || phase === "countdown") && (
          <View style={[styles.attemptsRow, { paddingBottom: bottomPad + 8 }]}>
            {Array.from({ length: 3 }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.attemptDot,
                  i < attemptsLeft && { backgroundColor: tierColor },
                ]}
              />
            ))}
          </View>
        )}
      </Pressable>

      <RewardedAdModal
        visible={adVisible}
        onRewarded={handleAdContinue}
        onDismissed={handleAdDismiss}
        onRetry={handleRetryFromAd}
        title="Watch an ad to continue"
        subtitle="Tapped too early? Watch a short ad to restore your attempts and keep going."
      />
    </>
  );
}

function WaitingPhase({ levelName, tierColor }: { levelName: string; tierColor: string }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.phaseContainer}>
      <Text style={[styles.levelNameText, { color: tierColor }]}>{levelName}</Text>
      <Animated.View style={[styles.tapCircle, { transform: [{ scale: pulseAnim }], borderColor: tierColor + "66" }]}>
        <Ionicons name="hand-left-outline" size={40} color="rgba(255,255,255,0.5)" />
      </Animated.View>
      <Text style={styles.instructionText}>Tap to begin</Text>
      <Text style={styles.instructionSubText}>Tap when the screen changes color</Text>
    </View>
  );
}

function CountdownPhase({ count }: { count: number }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    scaleAnim.setValue(0);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [count]);

  return (
    <View style={styles.phaseContainer}>
      <Text style={styles.instructionText}>Get ready...</Text>
      <Animated.Text style={[styles.countdownBig, { transform: [{ scale: scaleAnim }] }]}>
        {count}
      </Animated.Text>
    </View>
  );
}

function ReadyPhase() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0.3, duration: 300, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.phaseContainer}>
      <Animated.Text style={[styles.waitText, { opacity: fadeAnim }]}>
        WAIT...
      </Animated.Text>
      <Text style={styles.instructionSubText}>Don't tap yet!</Text>
    </View>
  );
}

function ActivePhase({ color }: { color: string }) {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[styles.phaseContainer, { transform: [{ scale: scaleAnim }] }]}>
      <Text style={styles.tapNowText}>TAP NOW!</Text>
    </Animated.View>
  );
}

function EarlyPhase({
  attemptsLeft,
  onRetry,
  onShowAd,
}: {
  attemptsLeft: number;
  onRetry: () => void;
  onShowAd: () => void;
}) {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[styles.phaseContainer, { transform: [{ translateX: shakeAnim }] }]}
    >
      <Ionicons name="close-circle" size={64} color="rgba(255,255,255,0.9)" />
      <Text style={styles.earlyTitle}>Too Early!</Text>
      <Text style={styles.earlySubtitle}>You tapped before the color changed</Text>
      <Text style={styles.attemptsText}>
        {attemptsLeft > 0 ? `${attemptsLeft} attempt${attemptsLeft !== 1 ? "s" : ""} remaining` : "No attempts left"}
      </Text>

      <View style={styles.earlyButtons}>
        {attemptsLeft > 0 ? (
          <Pressable
            style={({ pressed }) => [styles.earlyBtn, { opacity: pressed ? 0.8 : 1 }]}
            onPress={onRetry}
          >
            <Ionicons name="refresh" size={18} color={COLORS.red} />
            <Text style={[styles.earlyBtnText, { color: COLORS.red }]}>Try Again</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              style={({ pressed }) => [styles.earlyBtnLarge, { opacity: pressed ? 0.8 : 1 }]}
              onPress={onShowAd}
            >
              <Ionicons name="play-circle" size={20} color="rgba(255,255,255,0.9)" />
              <Text style={styles.earlyBtnLargeText}>Watch Ad to Continue</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.earlyBtnSmall, { opacity: pressed ? 0.8 : 1 }]}
              onPress={onRetry}
            >
              <Text style={styles.earlyBtnSmallText}>Retry from scratch</Text>
            </Pressable>
          </>
        )}
      </View>
    </Animated.View>
  );
}

function ResultPhase({
  reactionTime,
  limit,
  levelId,
  tierColor,
  anim,
  onRetry,
  onNextLevel,
  onMenu,
}: {
  reactionTime: number;
  limit: number;
  levelId: number;
  tierColor: string;
  anim: Animated.Value;
  onRetry: () => void;
  onNextLevel: () => void;
  onMenu: () => void;
}) {
  const isPassed = reactionTime <= limit;
  const statusColor = isPassed ? COLORS.green : COLORS.red;

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const opacity = anim;

  function getRating(): string {
    if (!isPassed) return "Too slow";
    const ratio = reactionTime / limit;
    if (ratio < 0.4) return "GODLIKE";
    if (ratio < 0.55) return "Incredible";
    if (ratio < 0.7) return "Excellent";
    if (ratio < 0.85) return "Great";
    return "Passed";
  }

  return (
    <Animated.View style={[styles.resultContainer, { opacity, transform: [{ scale }] }]}>
      <Text style={[styles.resultRating, { color: isPassed ? COLORS.green : COLORS.red }]}>
        {getRating()}
      </Text>

      <View style={styles.resultTimeBlock}>
        <Text style={[styles.resultTime, { color: statusColor }]}>
          {reactionTime}
        </Text>
        <Text style={styles.resultMs}>ms</Text>
      </View>

      <Text style={styles.resultLimit}>
        {isPassed ? `${limit - reactionTime}ms under limit` : `${reactionTime - limit}ms over limit`}
      </Text>

      <View style={styles.resultBar}>
        <View style={styles.resultBarTrack}>
          <View
            style={[
              styles.resultBarFill,
              {
                width: `${Math.min((reactionTime / limit) * 100, 100)}%`,
                backgroundColor: statusColor,
              },
            ]}
          />
          <View style={[styles.resultBarLimit]} />
        </View>
        <View style={styles.resultBarLabels}>
          <Text style={styles.resultBarLabel}>0ms</Text>
          <Text style={styles.resultBarLabel}>{limit}ms limit</Text>
        </View>
      </View>

      <View style={styles.resultButtons}>
        {isPassed && levelId < 100 ? (
          <Pressable
            style={({ pressed }) => [
              styles.resultBtn,
              styles.resultBtnPrimary,
              { opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={onNextLevel}
          >
            <Text style={styles.resultBtnPrimaryText}>Next Level</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.bg} />
          </Pressable>
        ) : null}
        <Pressable
          style={({ pressed }) => [
            styles.resultBtn,
            styles.resultBtnSecondary,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={onRetry}
        >
          <Ionicons name="refresh" size={16} color={COLORS.textPrimary} />
          <Text style={styles.resultBtnSecondaryText}>Retry</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.resultBtn,
            styles.resultBtnSecondary,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={onMenu}
        >
          <Ionicons name="home" size={16} color={COLORS.textPrimary} />
          <Text style={styles.resultBtnSecondaryText}>Menu</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  levelBadge: {
    alignItems: "center",
  },
  levelTier: {
    fontSize: 11,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  levelNum: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    color: "rgba(255,255,255,0.9)",
  },
  limitBadge: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  limitText: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    color: "rgba(255,255,255,0.7)",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  attemptsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    paddingTop: 8,
  },
  attemptDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
  },
  phaseContainer: {
    alignItems: "center",
    gap: 16,
  },
  levelNameText: {
    fontSize: 13,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  tapCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  instructionText: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
    color: "rgba(255,255,255,0.9)",
  },
  instructionSubText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.4)",
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  countdownBig: {
    fontSize: 120,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.textPrimary,
    lineHeight: 130,
  },
  waitText: {
    fontSize: 48,
    fontFamily: "Outfit_800ExtraBold",
    color: "rgba(255,255,255,0.9)",
    letterSpacing: 4,
  },
  tapNowText: {
    fontSize: 56,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.bg,
    letterSpacing: 2,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  earlyTitle: {
    fontSize: 36,
    fontFamily: "Outfit_800ExtraBold",
    color: "rgba(255,255,255,0.95)",
  },
  earlySubtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.6)",
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  attemptsText: {
    fontSize: 13,
    color: "rgba(255,255,255,0.5)",
    fontFamily: "Outfit_600SemiBold",
  },
  earlyButtons: {
    gap: 12,
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  earlyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 16,
  },
  earlyBtnText: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
  },
  earlyBtnLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    width: "100%",
    justifyContent: "center",
  },
  earlyBtnLargeText: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    color: "rgba(255,255,255,0.9)",
  },
  earlyBtnSmall: {
    paddingVertical: 8,
  },
  earlyBtnSmallText: {
    fontSize: 13,
    color: "rgba(255,255,255,0.4)",
    fontFamily: "Outfit_400Regular",
  },
  resultContainer: {
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  resultRating: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  resultTimeBlock: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  resultTime: {
    fontSize: 72,
    fontFamily: "Outfit_800ExtraBold",
    lineHeight: 80,
  },
  resultMs: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    color: "rgba(255,255,255,0.6)",
    marginBottom: 8,
  },
  resultLimit: {
    fontSize: 14,
    color: "rgba(255,255,255,0.5)",
    fontFamily: "Outfit_400Regular",
  },
  resultBar: {
    width: "100%",
    gap: 6,
    marginTop: 4,
  },
  resultBarTrack: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
    overflow: "hidden",
    position: "relative",
  },
  resultBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  resultBarLimit: {
    position: "absolute",
    right: 0,
    top: -2,
    width: 2,
    height: 12,
    backgroundColor: "rgba(255,255,255,0.4)",
    borderRadius: 1,
  },
  resultBarLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  resultBarLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.35)",
    fontFamily: "Outfit_400Regular",
  },
  resultButtons: {
    width: "100%",
    gap: 10,
    marginTop: 12,
  },
  resultBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  resultBtnPrimary: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  resultBtnPrimaryText: {
    fontSize: 17,
    fontFamily: "Outfit_700Bold",
    color: COLORS.bg,
  },
  resultBtnSecondary: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  resultBtnSecondaryText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: "rgba(255,255,255,0.8)",
  },
});
