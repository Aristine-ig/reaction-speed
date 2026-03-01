import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import COLORS from "@/constants/colors";
import { LEVELS, Level, TIER_COLORS_MAP } from "@/constants/levels";
import { useGame } from "@/context/GameContext";

const TIER_ORDER: Level["tier"][] = ["Rookie", "Challenger", "Expert", "Elite", "Legend"];

const TIER_ICONS: Record<Level["tier"], string> = {
  Rookie: "leaf-outline",
  Challenger: "flash-outline",
  Expert: "flame-outline",
  Elite: "skull-outline",
  Legend: "infinite-outline",
};

export default function LevelsScreen() {
  const insets = useSafeAreaInsets();
  const { levelProgress, highestUnlockedLevel, getLevelBest } = useGame();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  function handleSelectLevel(level: Level) {
    const isLocked = level.id > highestUnlockedLevel;
    if (isLocked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/game", params: { levelId: level.id } });
  }

  const tiers = TIER_ORDER.map((tier) => ({
    tier,
    levels: LEVELS.filter((l) => l.tier === tier),
  }));

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Select Level</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={tiers}
        keyExtractor={(item) => item.tier}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad + 16 }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TierSection
            tier={item.tier}
            levels={item.levels}
            highestUnlocked={highestUnlockedLevel}
            levelProgress={levelProgress}
            getLevelBest={getLevelBest}
            onSelect={handleSelectLevel}
          />
        )}
      />
    </View>
  );
}

function TierSection({
  tier,
  levels,
  highestUnlocked,
  levelProgress,
  getLevelBest,
  onSelect,
}: {
  tier: Level["tier"];
  levels: Level[];
  highestUnlocked: number;
  levelProgress: Record<number, any>;
  getLevelBest: (level: number) => number | null;
  onSelect: (level: Level) => void;
}) {
  const tierColor = TIER_COLORS_MAP[tier];
  const iconName = TIER_ICONS[tier] as any;
  const allLocked = levels.every((l) => l.id > highestUnlocked);

  return (
    <View style={styles.tierSection}>
      <View style={styles.tierHeader}>
        <View style={[styles.tierIconBadge, { backgroundColor: tierColor + "22", borderColor: tierColor + "44" }]}>
          <Ionicons name={iconName} size={16} color={tierColor} />
        </View>
        <Text style={[styles.tierName, { color: tierColor }]}>{tier}</Text>
        <Text style={styles.tierRange}>Levels {levels[0].id}–{levels[levels.length - 1].id}</Text>
      </View>

      <View style={styles.levelsGrid}>
        {levels.map((level) => (
          <LevelCell
            key={level.id}
            level={level}
            isLocked={level.id > highestUnlocked}
            progress={levelProgress[level.id]}
            bestTime={getLevelBest(level.id)}
            onSelect={onSelect}
          />
        ))}
      </View>
    </View>
  );
}

function LevelCell({
  level,
  isLocked,
  progress,
  bestTime,
  onSelect,
}: {
  level: Level;
  isLocked: boolean;
  progress: any;
  bestTime: number | null;
  onSelect: (level: Level) => void;
}) {
  const tierColor = TIER_COLORS_MAP[level.tier];
  const isCompleted = progress?.completed;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.levelCell,
        isLocked && styles.levelCellLocked,
        isCompleted && { borderColor: tierColor + "55" },
        { opacity: pressed && !isLocked ? 0.8 : 1 },
      ]}
      onPress={() => onSelect(level)}
    >
      {isCompleted && !isLocked && (
        <View style={[styles.completedDot, { backgroundColor: tierColor }]} />
      )}
      <Text style={[styles.levelNumber, isLocked && styles.lockedText]}>
        {level.id}
      </Text>
      {bestTime && !isLocked ? (
        <Text style={[styles.levelBest, { color: tierColor }]}>{bestTime}ms</Text>
      ) : isLocked ? (
        <Ionicons name="lock-closed" size={10} color={COLORS.textMuted} />
      ) : null}
    </Pressable>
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
    marginBottom: 8,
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
  listContent: {
    paddingHorizontal: 16,
    gap: 24,
  },
  tierSection: {
    gap: 12,
  },
  tierHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tierIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tierName: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    flex: 1,
  },
  tierRange: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontFamily: "Outfit_400Regular",
  },
  levelsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  levelCell: {
    width: "18%",
    aspectRatio: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 2,
  },
  levelCellLocked: {
    opacity: 0.4,
  },
  completedDot: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  levelNumber: {
    fontSize: 14,
    fontFamily: "Outfit_700Bold",
    color: COLORS.textPrimary,
  },
  lockedText: {
    color: COLORS.textMuted,
  },
  levelBest: {
    fontSize: 9,
    fontFamily: "Outfit_600SemiBold",
  },
});
