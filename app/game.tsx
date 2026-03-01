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

const { width: SCREEN_W } = Dimensions.get("window");
const GRID_SIZE = 3;
const GRID_PADDING = 24;
const TILE_GAP = 10;
const GRID_W = Math.min(SCREEN_W - GRID_PADDING * 2, 360);
const TILE_SIZE = (GRID_W - TILE_GAP * (GRID_SIZE - 1)) / GRID_SIZE;

type GamePhase = "idle" | "waiting" | "active" | "result" | "early" | "wrongtile";

export default function GameScreen() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const id = parseInt(levelId ?? "1", 10);
  const level = LEVELS[id - 1] ?? LEVELS[0];
  const insets = useSafeAreaInsets();
  const { submitScore, getLevelBest } = useGame();

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [displayMs, setDisplayMs] = useState(0);
  const [adVisible, setAdVisible] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [roundScore, setRoundScore] = useState<number | null>(null);

  const activatedAtRef = useRef<number>(0);
  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tileAnims = useRef(
    Array.from({ length: GRID_SIZE * GRID_SIZE }, () => new Animated.Value(1))
  ).current;

  const timerScale = useRef(new Animated.Value(1)).current;
  const resultSlide = useRef(new Animated.Value(60)).current;
  const resultOpacity = useRef(new Animated.Value(0)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  useEffect(() => {
    return () => {
      clearTimeout(waitTimerRef.current!);
      clearInterval(timerIntervalRef.current!);
    };
  }, []);

  function startRound() {
    setPhase("waiting");
    setActiveTile(null);
    setReactionTime(null);
    setDisplayMs(0);
    resultSlide.setValue(60);
    resultOpacity.setValue(0);

    const wait = level.minWait + Math.random() * (level.maxWait - level.minWait);
    waitTimerRef.current = setTimeout(() => {
      flashTile();
    }, wait);
  }

  function flashTile() {
    const tile = Math.floor(Math.random() * GRID_SIZE * GRID_SIZE);
    setActiveTile(tile);
    setPhase("active");
    activatedAtRef.current = Date.now();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    Animated.sequence([
      Animated.timing(tileAnims[tile], { toValue: 1.06, duration: 80, useNativeDriver: true }),
      Animated.timing(tileAnims[tile], { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();

    timerIntervalRef.current = setInterval(() => {
      setDisplayMs(Date.now() - activatedAtRef.current);
    }, 16);
  }

  async function handleTileTap(index: number) {
    if (phase === "idle") {
      startRound();
      return;
    }

    if (phase === "waiting") {
      clearTimeout(waitTimerRef.current!);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const remaining = attemptsLeft - 1;
      setAttemptsLeft(remaining);
      setPhase("early");
      return;
    }

    if (phase === "active") {
      clearInterval(timerIntervalRef.current!);
      const reaction = Date.now() - activatedAtRef.current;

      if (index !== activeTile) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setReactionTime(reaction);
        setDisplayMs(reaction);
        setPhase("wrongtile");
        animateResult();
        return;
      }

      setReactionTime(reaction);
      setDisplayMs(reaction);
      const isPassed = reaction <= level.reactionLimit;

      if (isPassed) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }

      setPhase("result");
      animateResult();

      if (isPassed) {
        await submitScore(level.id, reaction);
      }
    }
  }

  function animateResult() {
    Animated.parallel([
      Animated.spring(resultSlide, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.timing(resultOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }

  function handleRetry() {
    setPhase("idle");
    setActiveTile(null);
    setReactionTime(null);
    setDisplayMs(0);
    resultSlide.setValue(60);
    resultOpacity.setValue(0);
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

  const isPassed = reactionTime !== null && reactionTime <= level.reactionLimit;
  const tierColor = TIER_COLORS_MAP[level.tier];
  const bestTime = getLevelBest(level.id);

  const timerDisplay = formatTime(displayMs);
  const isTimerRunning = phase === "active";

  return (
    <>
      <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color="rgba(255,255,255,0.5)" />
          </Pressable>
          <View style={styles.levelInfo}>
            <Text style={[styles.tierLabel, { color: tierColor }]}>{level.tier.toUpperCase()}</Text>
            <Text style={styles.levelName}>{level.name}</Text>
          </View>
          <View style={styles.limitBadge}>
            <Text style={styles.limitText}>&lt;{level.reactionLimit}ms</Text>
          </View>
        </View>

        <View style={styles.timerArea}>
          <View style={[styles.timerPill, isTimerRunning && { borderColor: tierColor + "88" }]}>
            <Text style={[styles.timerText, isTimerRunning && { color: tierColor }]}>
              {timerDisplay}
            </Text>
          </View>
          {bestTime && (
            <Text style={styles.bestTimeText}>Best: {bestTime}ms</Text>
          )}
        </View>

        <View style={styles.gridArea}>
          <View style={styles.grid}>
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => (
              <TileCell
                key={index}
                index={index}
                isActive={activeTile === index}
                phase={phase}
                tileColor={level.tileColor}
                glowColor={level.glowColor}
                anim={tileAnims[index]}
                onPress={() => handleTileTap(index)}
              />
            ))}
          </View>
        </View>

        <View style={styles.statusArea}>
          {phase === "idle" && (
            <View style={styles.hintContainer}>
              <Text style={styles.hintText}>Tap any tile to start</Text>
            </View>
          )}

          {phase === "waiting" && (
            <View style={styles.hintContainer}>
              <WaitingDots />
              <Text style={styles.hintTextWait}>Wait for it...</Text>
            </View>
          )}

          {(phase === "result" || phase === "wrongtile") && (
            <Animated.View
              style={[
                styles.resultCard,
                { transform: [{ translateY: resultSlide }], opacity: resultOpacity },
              ]}
            >
              <ResultCard
                reactionTime={reactionTime!}
                limit={level.reactionLimit}
                isPassed={isPassed && phase === "result"}
                isTooSlow={!isPassed && phase === "result"}
                isWrongTile={phase === "wrongtile"}
                levelId={level.id}
                tierColor={tierColor}
                onRetry={handleRetry}
                onNextLevel={() =>
                  router.replace({
                    pathname: "/game",
                    params: { levelId: Math.min(level.id + 1, 200) },
                  })
                }
                onMenu={() => router.replace("/")}
              />
            </Animated.View>
          )}

          {phase === "early" && (
            <EarlyCard
              attemptsLeft={attemptsLeft}
              onRetry={handleRetry}
              onShowAd={() => setAdVisible(true)}
            />
          )}

          {phase === "active" && (
            <View style={styles.hintContainer}>
              <Text style={[styles.tapNowHint, { color: tierColor }]}>TAP IT!</Text>
            </View>
          )}
        </View>

        <View style={styles.attemptDots}>
          {Array.from({ length: 3 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i < attemptsLeft && { backgroundColor: tierColor },
              ]}
            />
          ))}
        </View>
      </View>

      <RewardedAdModal
        visible={adVisible}
        onRewarded={handleAdContinue}
        onDismissed={handleAdDismiss}
        onRetry={() => {
          setAdVisible(false);
          setAttemptsLeft(Math.max(attemptsLeft, 1));
          handleRetry();
        }}
        title="Watch an ad to continue"
        subtitle="Restore your attempts and keep playing!"
      />
    </>
  );
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const centis = Math.floor((ms % 1000) / 10);
  return `${String(s).padStart(2, "0")}:${String(centis).padStart(2, "0")}`;
}

function TileCell({
  index,
  isActive,
  phase,
  tileColor,
  glowColor,
  anim,
  onPress,
}: {
  index: number;
  isActive: boolean;
  phase: GamePhase;
  tileColor: string;
  glowColor: string;
  anim: Animated.Value;
  onPress: () => void;
}) {
  const pressAnim = useRef(new Animated.Value(1)).current;

  function handlePressIn() {
    Animated.timing(pressAnim, { toValue: 0.93, duration: 80, useNativeDriver: true }).start();
  }
  function handlePressOut() {
    Animated.spring(pressAnim, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }

  const canTap = ["idle", "waiting", "active"].includes(phase);

  return (
    <Pressable
      onPress={canTap ? onPress : undefined}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ width: TILE_SIZE, height: TILE_SIZE }}
    >
      <Animated.View
        style={[
          styles.tile,
          { transform: [{ scale: Animated.multiply(anim, pressAnim) }] },
          isActive && {
            backgroundColor: tileColor,
            shadowColor: tileColor,
            shadowOpacity: 0.8,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            elevation: 12,
          },
        ]}
      >
        {isActive && (
          <View style={styles.tileRing}>
            <View style={[styles.tileRingInner, { borderColor: "rgba(255,255,255,0.7)" }]} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

function WaitingDots() {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    function animDot(dot: Animated.Value, delay: number) {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 300, useNativeDriver: true }),
        ])
      );
    }
    Animated.parallel([
      animDot(dot1, 0),
      animDot(dot2, 200),
      animDot(dot3, 400),
    ]).start();
  }, []);

  return (
    <View style={styles.waitDots}>
      {[dot1, dot2, dot3].map((d, i) => (
        <Animated.View key={i} style={[styles.waitDot, { opacity: d }]} />
      ))}
    </View>
  );
}

function EarlyCard({
  attemptsLeft,
  onRetry,
  onShowAd,
}: {
  attemptsLeft: number;
  onRetry: () => void;
  onShowAd: () => void;
}) {
  return (
    <View style={styles.earlyCard}>
      <View style={styles.earlyHeader}>
        <Ionicons name="warning" size={20} color={COLORS.red} />
        <Text style={styles.earlyTitle}>Too Early!</Text>
      </View>
      <Text style={styles.earlySubtitle}>
        {attemptsLeft > 0
          ? `${attemptsLeft} attempt${attemptsLeft !== 1 ? "s" : ""} left`
          : "No attempts left — watch an ad to continue"}
      </Text>
      <View style={styles.earlyBtns}>
        {attemptsLeft > 0 ? (
          <Pressable
            style={({ pressed }) => [styles.earlyBtn, styles.earlyBtnRetry, { opacity: pressed ? 0.8 : 1 }]}
            onPress={onRetry}
          >
            <Ionicons name="refresh" size={14} color={COLORS.red} />
            <Text style={[styles.earlyBtnText, { color: COLORS.red }]}>Try Again</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              style={({ pressed }) => [styles.earlyBtn, styles.earlyBtnAd, { opacity: pressed ? 0.8 : 1 }]}
              onPress={onShowAd}
            >
              <Ionicons name="play-circle" size={14} color={COLORS.bg} />
              <Text style={[styles.earlyBtnText, { color: COLORS.bg }]}>Watch Ad</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.earlyBtn, styles.earlyBtnRetry, { opacity: pressed ? 0.8 : 1 }]}
              onPress={onRetry}
            >
              <Text style={[styles.earlyBtnText, { color: COLORS.textSecondary }]}>Restart</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

function ResultCard({
  reactionTime,
  limit,
  isPassed,
  isTooSlow,
  isWrongTile,
  levelId,
  tierColor,
  onRetry,
  onNextLevel,
  onMenu,
}: {
  reactionTime: number;
  limit: number;
  isPassed: boolean;
  isTooSlow: boolean;
  isWrongTile: boolean;
  levelId: number;
  tierColor: string;
  onRetry: () => void;
  onNextLevel: () => void;
  onMenu: () => void;
}) {
  function getRating(): string {
    if (isWrongTile) return "Wrong Tile";
    if (!isPassed) return "Too Slow";
    const ratio = reactionTime / limit;
    if (ratio < 0.35) return "INHUMAN";
    if (ratio < 0.5) return "Godlike";
    if (ratio < 0.65) return "Incredible";
    if (ratio < 0.8) return "Excellent";
    return "Passed";
  }

  const statusColor = isPassed ? COLORS.green : COLORS.red;
  const rating = getRating();

  const barPercent = Math.min((reactionTime / limit) * 100, 100);

  return (
    <View style={styles.resultCardInner}>
      <View style={styles.resultTop}>
        <Text style={[styles.resultRating, { color: statusColor }]}>{rating}</Text>
        <View style={styles.resultTimeRow}>
          <Text style={[styles.resultTime, { color: statusColor }]}>{reactionTime}</Text>
          <Text style={styles.resultMsLabel}>ms</Text>
        </View>
        {!isWrongTile && (
          <Text style={styles.resultDiff}>
            {isPassed
              ? `${limit - reactionTime}ms under limit`
              : `${reactionTime - limit}ms over limit`}
          </Text>
        )}
        {isWrongTile && (
          <Text style={styles.resultDiff}>Tapped the wrong tile</Text>
        )}
      </View>

      {!isWrongTile && (
        <View style={styles.resultBarWrap}>
          <View style={styles.resultBarTrack}>
            <View style={[styles.resultBarFill, { width: `${barPercent}%`, backgroundColor: statusColor }]} />
          </View>
          <View style={styles.resultBarLabels}>
            <Text style={styles.resultBarLabel}>0</Text>
            <Text style={[styles.resultBarLabel, { color: statusColor }]}>{limit}ms</Text>
          </View>
        </View>
      )}

      <View style={styles.resultBtns}>
        {isPassed && levelId < 200 && (
          <Pressable
            style={({ pressed }) => [styles.resultBtn, { backgroundColor: tierColor, opacity: pressed ? 0.85 : 1 }]}
            onPress={onNextLevel}
          >
            <Text style={styles.resultBtnPrimaryText}>Next</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.bg} />
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [styles.resultBtn, styles.resultBtnSec, { opacity: pressed ? 0.7 : 1 }]}
          onPress={onRetry}
        >
          <Ionicons name="refresh" size={15} color={COLORS.textPrimary} />
          <Text style={styles.resultBtnSecText}>Retry</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.resultBtn, styles.resultBtnSec, { opacity: pressed ? 0.7 : 1 }]}
          onPress={onMenu}
        >
          <Ionicons name="home-outline" size={15} color={COLORS.textPrimary} />
          <Text style={styles.resultBtnSecText}>Menu</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  levelInfo: {
    alignItems: "center",
    gap: 2,
  },
  tierLabel: {
    fontSize: 10,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 3,
  },
  levelName: {
    fontSize: 15,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textPrimary,
  },
  limitBadge: {
    backgroundColor: COLORS.bgCard,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  limitText: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.textSecondary,
  },
  timerArea: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
    gap: 6,
  },
  timerPill: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    minWidth: 120,
    alignItems: "center",
  },
  timerText: {
    fontSize: 28,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.textPrimary,
    letterSpacing: 3,
    fontVariant: ["tabular-nums"],
  },
  bestTimeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  gridArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    width: GRID_W,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: TILE_GAP,
  },
  tile: {
    width: "100%",
    height: "100%",
    backgroundColor: "#1C1C28",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2A2A3A",
  },
  tileRing: {
    width: "55%",
    height: "55%",
    alignItems: "center",
    justifyContent: "center",
  },
  tileRingInner: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    borderWidth: 2.5,
  },
  statusArea: {
    width: "100%",
    paddingHorizontal: 20,
    minHeight: 140,
    justifyContent: "flex-start",
    paddingTop: 12,
  },
  hintContainer: {
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
  },
  hintText: {
    fontSize: 16,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  hintTextWait: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: "Outfit_600SemiBold",
  },
  tapNowHint: {
    fontSize: 28,
    fontFamily: "Outfit_800ExtraBold",
    letterSpacing: 3,
  },
  waitDots: {
    flexDirection: "row",
    gap: 8,
  },
  waitDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textSecondary,
  },
  attemptDots: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  earlyCard: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.red + "44",
    gap: 10,
    alignItems: "center",
  },
  earlyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  earlyTitle: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: COLORS.red,
  },
  earlySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  earlyBtns: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  earlyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  earlyBtnRetry: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  earlyBtnAd: {
    backgroundColor: COLORS.accent,
  },
  earlyBtnText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
  },
  resultCard: {
    width: "100%",
  },
  resultCardInner: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  resultTop: {
    alignItems: "center",
    gap: 4,
  },
  resultRating: {
    fontSize: 13,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  resultTimeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  resultTime: {
    fontSize: 52,
    fontFamily: "Outfit_800ExtraBold",
    lineHeight: 58,
  },
  resultMsLabel: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  resultDiff: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  resultBarWrap: {
    gap: 4,
  },
  resultBarTrack: {
    height: 6,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 3,
    overflow: "hidden",
  },
  resultBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  resultBarLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  resultBarLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  resultBtns: {
    flexDirection: "row",
    gap: 8,
  },
  resultBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 14,
    gap: 6,
  },
  resultBtnPrimaryText: {
    fontSize: 15,
    fontFamily: "Outfit_700Bold",
    color: COLORS.bg,
  },
  resultBtnSec: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultBtnSecText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.textPrimary,
  },
});
