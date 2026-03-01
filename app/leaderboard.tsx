import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import COLORS from "@/constants/colors";
import { useGame, LeaderboardEntry } from "@/context/GameContext";
import { LEVELS, TIER_COLORS_MAP } from "@/constants/levels";

type FilterMode = "all" | "best";

export default function LeaderboardScreen() {
  const insets = useSafeAreaInsets();
  const { leaderboard, levelProgress, bestOverall, totalGamesPlayed, resetAll } = useGame();
  const [filter, setFilter] = useState<FilterMode>("best");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  const entries: LeaderboardEntry[] = filter === "best"
    ? getBestPerLevel(leaderboard)
    : leaderboard.slice(0, 50);

  function getBestPerLevel(entries: LeaderboardEntry[]): LeaderboardEntry[] {
    const bestMap: Record<number, LeaderboardEntry> = {};
    for (const entry of entries) {
      if (!bestMap[entry.level] || entry.reactionTime < bestMap[entry.level].reactionTime) {
        bestMap[entry.level] = entry;
      }
    }
    return Object.values(bestMap).sort((a, b) => a.reactionTime - b.reactionTime);
  }

  function handleReset() {
    Alert.alert(
      "Reset All Data",
      "This will delete all your scores and progress permanently.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await resetAll();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  const completedLevels = Object.values(levelProgress).filter((p) => p.completed).length;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Leaderboard</Text>
        <Pressable onPress={handleReset} style={styles.resetBtn} hitSlop={8}>
          <Ionicons name="trash-outline" size={20} color={COLORS.textMuted} />
        </Pressable>
      </View>

      {bestOverall ? (
        <View style={styles.heroCard}>
          <LinearGradient
            colors={[COLORS.accent + "22", COLORS.bgCard]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          <View style={styles.heroLeft}>
            <Text style={styles.heroLabel}>Personal Best</Text>
            <View style={styles.heroTimeRow}>
              <Text style={styles.heroTime}>{bestOverall.reactionTime}</Text>
              <Text style={styles.heroMs}>ms</Text>
            </View>
            <Text style={styles.heroLevel}>
              Level {bestOverall.level} • {LEVELS[bestOverall.level - 1]?.tier}
            </Text>
          </View>
          <View style={styles.heroRight}>
            <StatsBlock value={String(completedLevels)} label="Levels" color={COLORS.green} />
            <StatsBlock value={String(totalGamesPlayed)} label="Games" color={COLORS.yellow} />
          </View>
        </View>
      ) : (
        <View style={styles.emptyHero}>
          <Ionicons name="trophy-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No records yet</Text>
          <Text style={styles.emptySubText}>Complete levels to see your scores here</Text>
          <Pressable
            style={({ pressed }) => [styles.playNowBtn, { opacity: pressed ? 0.8 : 1 }]}
            onPress={() => router.push("/levels")}
          >
            <Text style={styles.playNowText}>Play Now</Text>
          </Pressable>
        </View>
      )}

      {leaderboard.length > 0 && (
        <>
          <View style={styles.filterRow}>
            {(["best", "all"] as FilterMode[]).map((mode) => (
              <Pressable
                key={mode}
                style={[styles.filterBtn, filter === mode && styles.filterBtnActive]}
                onPress={() => setFilter(mode)}
              >
                <Text style={[styles.filterText, filter === mode && styles.filterTextActive]}>
                  {mode === "best" ? "Best Per Level" : "Recent 50"}
                </Text>
              </Pressable>
            ))}
          </View>

          <FlatList
            data={entries}
            keyExtractor={(item, index) => `${item.level}-${item.reactionTime}-${index}`}
            contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad + 16 }]}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <LeaderboardRow entry={item} rank={index + 1} />
            )}
          />
        </>
      )}
    </View>
  );
}

function StatsBlock({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.statsBlock}>
      <Text style={[styles.statsValue, { color }]}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </View>
  );
}

function LeaderboardRow({ entry, rank }: { entry: LeaderboardEntry; rank: number }) {
  const level = LEVELS[entry.level - 1];
  const tierColor = level ? TIER_COLORS_MAP[level.tier] : COLORS.accent;
  const date = new Date(entry.date);
  const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;

  const rankColors: Record<number, string> = {
    1: COLORS.yellow,
    2: "#C0C0C0",
    3: "#CD7F32",
  };

  return (
    <View style={[styles.row, rank <= 3 && { borderColor: rankColors[rank] + "44" }]}>
      <View style={styles.rowRank}>
        {rank <= 3 ? (
          <Ionicons name="trophy" size={16} color={rankColors[rank]} />
        ) : (
          <Text style={styles.rankNum}>{rank}</Text>
        )}
      </View>

      <View style={[styles.rowLevelBadge, { backgroundColor: tierColor + "22", borderColor: tierColor + "44" }]}>
        <Text style={[styles.rowLevelText, { color: tierColor }]}>{entry.level}</Text>
      </View>

      <View style={styles.rowCenter}>
        <Text style={styles.rowTier}>{level?.tier ?? "—"}</Text>
        <Text style={styles.rowLevelName}>{level?.name ?? `Level ${entry.level}`}</Text>
      </View>

      <View style={styles.rowRight}>
        <Text style={styles.rowTime}>{entry.reactionTime}ms</Text>
        <Text style={styles.rowDate}>{dateStr}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 4,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textPrimary,
  },
  resetBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.accent + "33",
    overflow: "hidden",
    marginBottom: 16,
  },
  heroLeft: {
    gap: 4,
  },
  heroLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: "Outfit_400Regular",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  heroTimeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  heroTime: {
    fontSize: 48,
    fontFamily: "Outfit_800ExtraBold",
    color: COLORS.accent,
    lineHeight: 52,
  },
  heroMs: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  heroLevel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontFamily: "Outfit_400Regular",
  },
  heroRight: {
    gap: 16,
    alignItems: "flex-end",
  },
  statsBlock: {
    alignItems: "flex-end",
  },
  statsValue: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
  },
  statsLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  emptyHero: {
    marginHorizontal: 16,
    backgroundColor: COLORS.bgCard,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  playNowBtn: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 32,
    backgroundColor: COLORS.accent,
    borderRadius: 14,
  },
  playNowText: {
    fontSize: 15,
    fontFamily: "Outfit_700Bold",
    color: COLORS.bg,
  },
  filterRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: COLORS.bgCard,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  filterBtnActive: {
    backgroundColor: COLORS.bgElevated,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.textMuted,
  },
  filterTextActive: {
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgCard,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowRank: {
    width: 28,
    alignItems: "center",
  },
  rankNum: {
    fontSize: 14,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textMuted,
  },
  rowLevelBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLevelText: {
    fontSize: 14,
    fontFamily: "Outfit_700Bold",
  },
  rowCenter: {
    flex: 1,
    gap: 2,
  },
  rowTier: {
    fontSize: 10,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textMuted,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  rowLevelName: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.textPrimary,
  },
  rowRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  rowTime: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    color: COLORS.accent,
  },
  rowDate: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
});
