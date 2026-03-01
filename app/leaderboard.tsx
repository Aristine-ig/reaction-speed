import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
  TextInput,
  Modal,
  Animated,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import COLORS from "@/constants/colors";
import { useGame, LeaderboardEntry } from "@/context/GameContext";
import { LEVELS, TIER_COLORS_MAP } from "@/constants/levels";

type FilterMode = "best" | "all";

const AVATAR_PALETTE = [
  "#FF6EB4", "#00E5FF", "#00FF88", "#FFD600",
  "#FF8C00", "#B44FFF", "#FF3366", "#7CFC00",
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export default function LeaderboardScreen() {
  const insets = useSafeAreaInsets();
  const {
    leaderboard,
    levelProgress,
    bestOverall,
    totalGamesPlayed,
    playerName,
    playerTag,
    playerFullName,
    updatePlayerName,
    resetAll,
  } = useGame();

  const [filter, setFilter] = useState<FilterMode>("best");
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : Math.max(insets.bottom, 16);

  const entries: LeaderboardEntry[] =
    filter === "best" ? getBestPerLevel(leaderboard) : leaderboard.slice(0, 50);

  function getBestPerLevel(all: LeaderboardEntry[]): LeaderboardEntry[] {
    const bestMap: Record<number, LeaderboardEntry> = {};
    for (const entry of all) {
      if (!bestMap[entry.level] || entry.reactionTime < bestMap[entry.level].reactionTime) {
        bestMap[entry.level] = entry;
      }
    }
    return Object.values(bestMap).sort((a, b) => a.reactionTime - b.reactionTime);
  }

  function openEdit() {
    setEditName(playerName);
    setEditModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function saveEdit() {
    if (editName.trim()) {
      await updatePlayerName(editName.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setEditModalVisible(false);
  }

  function handleReset() {
    Alert.alert(
      "Reset All Data",
      "This will permanently delete all scores and progress.",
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
  const avatarColor = getAvatarColor(playerName || "X");
  const initial = (playerName || "?")[0].toUpperCase();

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Leaderboard</Text>
        <Pressable onPress={handleReset} style={styles.iconBtn} hitSlop={8}>
          <Ionicons name="trash-outline" size={20} color={COLORS.textMuted} />
        </Pressable>
      </View>

      <View style={styles.playerCard}>
        <LinearGradient
          colors={[avatarColor + "18", COLORS.bgCard]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <View style={styles.playerLeft}>
          <View style={[styles.avatar, { backgroundColor: avatarColor + "33", borderColor: avatarColor }]}>
            <Text style={[styles.avatarText, { color: avatarColor }]}>{initial}</Text>
          </View>
          <View style={styles.playerInfo}>
            <View style={styles.playerNameRow}>
              <Text style={styles.playerNameText}>{playerName}</Text>
              <Text style={styles.playerTagText}>#{playerTag}</Text>
            </View>
            <Text style={styles.playerSubText}>Your Profile</Text>
          </View>
        </View>
        <Pressable
          onPress={openEdit}
          style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.7 : 1 }]}
          hitSlop={8}
        >
          <Ionicons name="pencil" size={14} color={COLORS.accent} />
          <Text style={styles.editBtnText}>Edit</Text>
        </Pressable>
      </View>

      {bestOverall ? (
        <View style={styles.bestCard}>
          <View style={styles.bestLeft}>
            <Text style={styles.bestLabel}>Personal Best</Text>
            <View style={styles.bestTimeRow}>
              <Text style={styles.bestTime}>{bestOverall.reactionTime}</Text>
              <Text style={styles.bestMs}>ms</Text>
            </View>
            <Text style={styles.bestLevel}>
              Level {bestOverall.level} · {LEVELS[bestOverall.level - 1]?.tier}
            </Text>
          </View>
          <View style={styles.bestRight}>
            <MiniStat value={String(completedLevels)} label="Levels" color={COLORS.green} />
            <MiniStat value={String(totalGamesPlayed)} label="Games" color={COLORS.yellow} />
          </View>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={44} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No records yet</Text>
          <Text style={styles.emptySub}>Complete levels to see your scores here</Text>
          <Pressable
            style={({ pressed }) => [styles.playBtn, { opacity: pressed ? 0.8 : 1 }]}
            onPress={() => router.push("/levels")}
          >
            <Text style={styles.playBtnText}>Play Now</Text>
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
                onPress={() => {
                  setFilter(mode);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={[styles.filterText, filter === mode && styles.filterTextActive]}>
                  {mode === "best" ? "Best Per Level" : "Recent 50"}
                </Text>
              </Pressable>
            ))}
          </View>

          <FlatList
            data={entries}
            keyExtractor={(item, i) => `${item.level}-${item.reactionTime}-${i}`}
            contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 16 }]}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <LeaderboardRow entry={item} rank={index + 1} currentPlayerTag={playerTag} />
            )}
          />
        </>
      )}

      <EditNameModal
        visible={editModalVisible}
        value={editName}
        tag={playerTag}
        avatarColor={avatarColor}
        initial={initial}
        onChange={setEditName}
        onSave={saveEdit}
        onClose={() => setEditModalVisible(false)}
      />
    </View>
  );
}

function MiniStat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={[styles.miniStatValue, { color }]}>{value}</Text>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </View>
  );
}

function LeaderboardRow({
  entry,
  rank,
  currentPlayerTag,
}: {
  entry: LeaderboardEntry;
  rank: number;
  currentPlayerTag: string;
}) {
  const level = LEVELS[entry.level - 1];
  const tierColor = level ? TIER_COLORS_MAP[level.tier] : COLORS.accent;
  const date = new Date(entry.date);
  const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
  const isCurrentPlayer = entry.playerTag === currentPlayerTag;
  const avatarColor = getAvatarColor(entry.playerName || "X");
  const initial = (entry.playerName || "?")[0].toUpperCase();

  const rankColors: Record<number, string> = {
    1: COLORS.yellow,
    2: "#C0C0C0",
    3: "#CD7F32",
  };

  return (
    <View
      style={[
        styles.row,
        rank <= 3 && { borderColor: rankColors[rank] + "55" },
        isCurrentPlayer && { borderColor: COLORS.accent + "55", backgroundColor: COLORS.accent + "0A" },
      ]}
    >
      <View style={styles.rowRank}>
        {rank <= 3 ? (
          <Ionicons name="trophy" size={15} color={rankColors[rank]} />
        ) : (
          <Text style={styles.rankNum}>{rank}</Text>
        )}
      </View>

      <View style={[styles.rowAvatar, { backgroundColor: avatarColor + "22", borderColor: avatarColor + "55" }]}>
        <Text style={[styles.rowAvatarText, { color: avatarColor }]}>{initial}</Text>
      </View>

      <View style={styles.rowCenter}>
        <View style={styles.rowNameRow}>
          <Text style={[styles.rowName, isCurrentPlayer && { color: COLORS.accent }]}>
            {entry.playerName}
          </Text>
          <Text style={styles.rowTag}>#{entry.playerTag}</Text>
          {isCurrentPlayer && (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>YOU</Text>
            </View>
          )}
        </View>
        <View style={styles.rowMeta}>
          <View style={[styles.levelPill, { backgroundColor: tierColor + "22" }]}>
            <Text style={[styles.levelPillText, { color: tierColor }]}>Lv {entry.level}</Text>
          </View>
          <Text style={styles.rowMetaText}>{level?.name}</Text>
        </View>
      </View>

      <View style={styles.rowRight}>
        <Text style={[styles.rowTime, isCurrentPlayer && { color: COLORS.accent }]}>
          {entry.reactionTime}ms
        </Text>
        <Text style={styles.rowDate}>{dateStr}</Text>
      </View>
    </View>
  );
}

function EditNameModal({
  visible,
  value,
  tag,
  avatarColor,
  initial,
  onChange,
  onSave,
  onClose,
}: {
  visible: boolean;
  value: string;
  tag: string;
  avatarColor: string;
  initial: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 24) + 12 }]}>
          <View style={styles.modalHandle} />

          <Text style={styles.modalTitle}>Edit Your Name</Text>
          <Text style={styles.modalSub}>Your tag #{tag} stays the same</Text>

          <View style={styles.previewRow}>
            <View style={[styles.previewAvatar, { backgroundColor: avatarColor + "33", borderColor: avatarColor }]}>
              <Text style={[styles.previewAvatarText, { color: avatarColor }]}>
                {(value || "?")[0].toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.previewName}>{value || "..."}</Text>
              <Text style={styles.previewTag}>#{tag}</Text>
            </View>
          </View>

          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.nameInput}
              value={value}
              onChangeText={onChange}
              placeholder="Enter your name"
              placeholderTextColor={COLORS.textMuted}
              maxLength={20}
              autoFocus
              autoCorrect={false}
              autoCapitalize="words"
              selectionColor={COLORS.accent}
            />
            <Text style={styles.charCount}>{value.length}/20</Text>
          </View>

          <View style={styles.modalBtns}>
            <Pressable
              style={({ pressed }) => [styles.modalBtn, styles.modalBtnSec, { opacity: pressed ? 0.7 : 1 }]}
              onPress={onClose}
            >
              <Text style={styles.modalBtnSecText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalBtn, styles.modalBtnPrimary, { opacity: pressed ? 0.85 : 1 }]}
              onPress={onSave}
            >
              <Text style={styles.modalBtnPrimaryText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 4,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary },

  playerCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  playerLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontFamily: "Outfit_700Bold" },
  playerInfo: { gap: 3 },
  playerNameRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  playerNameText: { fontSize: 18, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary },
  playerTagText: { fontSize: 13, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },
  playerSubText: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular", letterSpacing: 0.5 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.accentDim,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editBtnText: { fontSize: 13, fontFamily: "Outfit_600SemiBold", color: COLORS.accent },

  bestCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.bgCard,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.accent + "33",
    marginBottom: 12,
  },
  bestLeft: { gap: 3 },
  bestLabel: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular", letterSpacing: 1, textTransform: "uppercase" },
  bestTimeRow: { flexDirection: "row", alignItems: "flex-end", gap: 3 },
  bestTime: { fontSize: 44, fontFamily: "Outfit_800ExtraBold", color: COLORS.accent, lineHeight: 48 },
  bestMs: { fontSize: 16, fontFamily: "Outfit_700Bold", color: COLORS.textSecondary, marginBottom: 4 },
  bestLevel: { fontSize: 12, color: COLORS.textSecondary, fontFamily: "Outfit_400Regular" },
  bestRight: { gap: 14, alignItems: "flex-end" },
  miniStat: { alignItems: "flex-end" },
  miniStatValue: { fontSize: 22, fontFamily: "Outfit_700Bold" },
  miniStatLabel: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },

  emptyState: {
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
  emptyTitle: { fontSize: 18, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary, marginTop: 8 },
  emptySub: { fontSize: 13, color: COLORS.textMuted, fontFamily: "Outfit_400Regular", textAlign: "center" },
  playBtn: { marginTop: 8, paddingVertical: 12, paddingHorizontal: 32, backgroundColor: COLORS.accent, borderRadius: 14 },
  playBtnText: { fontSize: 15, fontFamily: "Outfit_700Bold", color: COLORS.bg },

  filterRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: COLORS.bgCard,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  filterBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center" },
  filterBtnActive: { backgroundColor: COLORS.bgElevated },
  filterText: { fontSize: 13, fontFamily: "Outfit_600SemiBold", color: COLORS.textMuted },
  filterTextActive: { color: COLORS.textPrimary },

  list: { paddingHorizontal: 16, gap: 8 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgCard,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowRank: { width: 26, alignItems: "center" },
  rankNum: { fontSize: 13, fontFamily: "Outfit_700Bold", color: COLORS.textMuted },
  rowAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  rowAvatarText: { fontSize: 13, fontFamily: "Outfit_700Bold" },
  rowCenter: { flex: 1, gap: 3 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  rowName: { fontSize: 14, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary },
  rowTag: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },
  youBadge: {
    backgroundColor: COLORS.accent + "22",
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.accent + "55",
  },
  youBadgeText: { fontSize: 8, fontFamily: "Outfit_700Bold", color: COLORS.accent, letterSpacing: 0.5 },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  levelPill: { borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  levelPillText: { fontSize: 10, fontFamily: "Outfit_700Bold" },
  rowMetaText: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },
  rowRight: { alignItems: "flex-end", gap: 2 },
  rowTime: { fontSize: 15, fontFamily: "Outfit_700Bold", color: COLORS.accent },
  rowDate: { fontSize: 10, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.bgCard,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 20, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary, textAlign: "center" },
  modalSub: { fontSize: 13, color: COLORS.textMuted, fontFamily: "Outfit_400Regular", textAlign: "center", marginTop: -8 },

  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  previewAvatarText: { fontSize: 20, fontFamily: "Outfit_700Bold" },
  previewName: { fontSize: 18, fontFamily: "Outfit_700Bold", color: COLORS.textPrimary },
  previewTag: { fontSize: 12, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },

  inputWrapper: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.accent + "66",
    paddingHorizontal: 16,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
  },
  nameInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: COLORS.textPrimary,
    paddingVertical: 12,
  },
  charCount: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Outfit_400Regular" },

  modalBtns: { flexDirection: "row", gap: 10 },
  modalBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnSec: { backgroundColor: COLORS.bgElevated, borderWidth: 1, borderColor: COLORS.border },
  modalBtnSecText: { fontSize: 16, fontFamily: "Outfit_600SemiBold", color: COLORS.textPrimary },
  modalBtnPrimary: { backgroundColor: COLORS.accent },
  modalBtnPrimaryText: { fontSize: 16, fontFamily: "Outfit_700Bold", color: COLORS.bg },
});
