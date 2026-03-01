import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import COLORS from "@/constants/colors";
import { useGame } from "@/context/GameContext";
import { TIER_COLORS_MAP } from "@/constants/levels";

const AVATAR_PALETTE = [
  "#FF6EB4", "#00E5FF", "#00FF88", "#FFD600",
  "#FF8C00", "#B44FFF", "#FF3366", "#7CFC00",
];
function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { bestOverall, totalGamesPlayed, highestUnlockedLevel, playerName, playerTag } = useGame();

  const glowAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
          Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
        ])
      ),
    ]).start();
  }, []);

  const glowOpacity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.8] });

  function handlePlay() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/levels");
  }

  function handleLeaderboard() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/leaderboard");
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <LinearGradient
        colors={["#0A0A1F", "#0A0A0F", "#0A0A0F"]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.appName}>REACTION</Text>
          <Text style={styles.appNameX}>X</Text>
        </View>
        {playerName ? (
          <Pressable
            style={({ pressed }) => [styles.playerChip, { opacity: pressed ? 0.7 : 1 }]}
            onPress={handleLeaderboard}
          >
            <View style={[styles.chipAvatar, { backgroundColor: getAvatarColor(playerName) + "33", borderColor: getAvatarColor(playerName) }]}>
              <Text style={[styles.chipInitial, { color: getAvatarColor(playerName) }]}>
                {playerName[0].toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.chipName}>{playerName}</Text>
              <Text style={styles.chipTag}>#{playerTag}</Text>
            </View>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.heroContainer}>
        <Animated.View style={[styles.glowRing, { opacity: glowOpacity }]} />
        <Animated.View style={[styles.lightningWrapper, { transform: [{ scale: scaleAnim }] }]}>
          <LinearGradient
            colors={[COLORS.accent, "#0066FF"]}
            style={styles.lightningBg}
          >
            <MaterialCommunityIcons name="lightning-bolt" size={72} color={COLORS.bg} />
          </LinearGradient>
        </Animated.View>
        <Text style={styles.tagline}>Test Your Neural Speed</Text>
      </View>

      {bestOverall ? (
        <View style={styles.statsRow}>
          <StatCard label="Best Time" value={`${bestOverall.reactionTime}ms`} color={COLORS.accent} />
          <StatCard label="Level" value={`${bestOverall.level}`} color={COLORS.green} />
          <StatCard label="Games" value={`${totalGamesPlayed}`} color={COLORS.yellow} />
        </View>
      ) : (
        <View style={styles.noStatsContainer}>
          <Text style={styles.noStatsText}>No records yet. Start playing!</Text>
        </View>
      )}

      <View style={styles.buttons}>
        <Pressable
          style={({ pressed }) => [
            styles.playButton,
            { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
          onPress={handlePlay}
        >
          <LinearGradient
            colors={[COLORS.accent, "#0099CC"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.playGradient}
          >
            <Ionicons name="flash" size={22} color={COLORS.bg} />
            <Text style={styles.playText}>
              {highestUnlockedLevel > 1 ? `Continue — Level ${highestUnlockedLevel}` : "Start Playing"}
            </Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={handleLeaderboard}
        >
          <Ionicons name="trophy" size={18} color={COLORS.accent} />
          <Text style={styles.secondaryText}>Leaderboard</Text>
        </Pressable>
      </View>

      <View style={styles.levelInfo}>
        <Text style={styles.levelInfoText}>
          {highestUnlockedLevel > 1
            ? `${highestUnlockedLevel - 1} levels completed`
            : "200 levels from Rookie to Legend"}
        </Text>
      </View>
    </View>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.statCard, { borderColor: color + "33" }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 16,
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  appName: {
    fontSize: 36,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.textPrimary,
    letterSpacing: 6,
  },
  appNameX: {
    fontSize: 36,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.accent,
    letterSpacing: 0,
  },
  playerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.bgCard,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  chipInitial: {
    fontSize: 12,
    fontFamily: "Outfit_700Bold",
  },
  chipName: {
    fontSize: 12,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textPrimary,
  },
  chipTag: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  heroContainer: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 16,
  },
  glowRing: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.accent,
    opacity: 0.1,
  },
  lightningWrapper: {
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 20,
  },
  lightningBg: {
    width: 140,
    height: 140,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  tagline: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontFamily: "Outfit_400Regular",
    letterSpacing: 1,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
  },
  statValue: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
    marginTop: 2,
  },
  noStatsContainer: {
    width: "100%",
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  noStatsText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  buttons: {
    width: "100%",
    gap: 12,
    marginBottom: 16,
  },
  playButton: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  playGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    gap: 8,
  },
  playText: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: COLORS.bg,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.accent,
  },
  levelInfo: {
    marginBottom: 8,
  },
  levelInfoText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
});
