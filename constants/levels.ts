export interface Level {
  id: number;
  name: string;
  tier: "Rookie" | "Challenger" | "Expert" | "Elite" | "Legend";
  minWait: number;
  maxWait: number;
  reactionLimit: number;
  tileColor: string;
  glowColor: string;
}

const TIER_TILE_COLORS: Record<string, { tile: string; glow: string }[]> = {
  Rookie: [
    { tile: "#FF6EB4", glow: "#FF6EB480" },
    { tile: "#7CFC00", glow: "#7CFC0080" },
    { tile: "#00BFFF", glow: "#00BFFF80" },
    { tile: "#FFD700", glow: "#FFD70080" },
  ],
  Challenger: [
    { tile: "#00E5FF", glow: "#00E5FF80" },
    { tile: "#FF8C00", glow: "#FF8C0080" },
    { tile: "#B44FFF", glow: "#B44FFF80" },
    { tile: "#00FF88", glow: "#00FF8880" },
  ],
  Expert: [
    { tile: "#FF3366", glow: "#FF336680" },
    { tile: "#FFD600", glow: "#FFD60080" },
    { tile: "#7C3AED", glow: "#7C3AED80" },
    { tile: "#00CFFF", glow: "#00CFFF80" },
  ],
  Elite: [
    { tile: "#FF4500", glow: "#FF450080" },
    { tile: "#FF0080", glow: "#FF008080" },
    { tile: "#00FF66", glow: "#00FF6680" },
    { tile: "#7B68EE", glow: "#7B68EE80" },
  ],
  Legend: [
    { tile: "#FF3366", glow: "#FF336680" },
    { tile: "#FF0080", glow: "#FF008080" },
    { tile: "#FF6600", glow: "#FF660080" },
    { tile: "#FFFFFF", glow: "#FFFFFF80" },
  ],
};

const TIER_NAMES: Record<Level["tier"], string[]> = {
  Rookie: [
    "Warm Up", "Casual", "Beginner", "Fresh", "Simple",
    "Basic", "Intro", "Chill", "Newbie", "Entry",
    "First Try", "Slow Poke", "Easy", "Gentle", "Relaxed",
    "Comfortable", "Mellow", "Smooth", "Steady", "Rookie",
    "Warm Up II", "Casual II", "Beginner II", "Fresh II", "Simple II",
    "Basic II", "Intro II", "Chill II", "Newbie II", "Entry II",
    "First Try II", "Slow Poke II", "Easy II", "Gentle II", "Relaxed II",
    "Comfortable II", "Mellow II", "Smooth II", "Steady II", "Rookie Pro",
  ],
  Challenger: [
    "Picking Up", "Getting Real", "Steady", "Focus", "Sharp",
    "Dialed", "Locked In", "Quick", "Nimble", "Active",
    "Alert", "Agile", "Fast", "Brisk", "Snappy",
    "Swift", "Precise", "Accurate", "Ready", "Challenger",
    "Picking Up II", "Getting Real II", "Steady II", "Focus II", "Sharp II",
    "Dialed II", "Locked In II", "Quick II", "Nimble II", "Active II",
    "Alert II", "Agile II", "Fast II", "Brisk II", "Snappy II",
    "Swift II", "Precise II", "Accurate II", "Ready II", "Challenger Pro",
  ],
  Expert: [
    "High Speed", "Rapid Fire", "Intense", "On Edge", "Fierce",
    "Critical", "Combat", "Reflexes", "Neural", "Synapse",
    "Flash", "Surge", "Bolt", "Strike", "Pulse",
    "Thrust", "Burst", "Rush", "Dash", "Expert",
    "High Speed II", "Rapid Fire II", "Intense II", "On Edge II", "Fierce II",
    "Critical II", "Combat II", "Reflexes II", "Neural II", "Synapse II",
    "Flash II", "Surge II", "Bolt II", "Strike II", "Pulse II",
    "Thrust II", "Burst II", "Rush II", "Dash II", "Expert Pro",
  ],
  Elite: [
    "Machine", "Cyborg", "Augmented", "Overclocked", "Turbo",
    "Accelerated", "Hyper", "Overdrive", "Warp", "Sonic",
    "Hypersonic", "Supersonic", "Quantum", "Zero Lag", "Nano",
    "Micro", "Atomic", "Photon", "Laser", "Elite",
    "Machine II", "Cyborg II", "Augmented II", "Overclocked II", "Turbo II",
    "Accelerated II", "Hyper II", "Overdrive II", "Warp II", "Sonic II",
    "Hypersonic II", "Supersonic II", "Quantum II", "Zero Lag II", "Nano II",
    "Micro II", "Atomic II", "Photon II", "Laser II", "Elite Pro",
  ],
  Legend: [
    "Godlike", "Mythic", "Transcendent", "Beyond", "Inhuman",
    "Supernatural", "Legendary", "Immortal", "Divine", "Infinite",
    "Eternal", "Absolute", "Perfect", "Flawless", "Ultimate",
    "Supreme", "Apex", "Pinnacle", "Zenith", "Legend",
    "Godlike II", "Mythic II", "Transcendent II", "Beyond II", "Inhuman II",
    "Supernatural II", "Legendary II", "Immortal II", "Divine II", "Infinite II",
    "Eternal II", "Absolute II", "Perfect II", "Flawless II", "Ultimate II",
    "Supreme II", "Apex II", "Pinnacle II", "Zenith II", "TRUE LEGEND",
  ],
};

function buildLevel(
  id: number,
  tier: Level["tier"],
  tierIndex: number,
  minWait: number,
  maxWait: number,
  reactionLimit: number
): Level {
  const colors = TIER_TILE_COLORS[tier];
  const colorIndex = tierIndex % colors.length;
  const { tile, glow } = colors[colorIndex];
  const names = TIER_NAMES[tier];

  return {
    id,
    name: names[tierIndex] ?? `Level ${id}`,
    tier,
    minWait,
    maxWait,
    reactionLimit,
    tileColor: tile,
    glowColor: glow,
  };
}

export const LEVELS: Level[] = Array.from({ length: 200 }, (_, i) => {
  const id = i + 1;

  if (id <= 40) {
    const ti = id - 1;
    const t = ti / 39;
    return buildLevel(id, "Rookie", ti, 2800 - t * 600, 5000 - t * 1000, 1100 - Math.floor(t * 200));
  } else if (id <= 80) {
    const ti = id - 41;
    const t = ti / 39;
    return buildLevel(id, "Challenger", ti, 2000 - t * 400, 3800 - t * 600, 850 - Math.floor(t * 150));
  } else if (id <= 120) {
    const ti = id - 81;
    const t = ti / 39;
    return buildLevel(id, "Expert", ti, 1400 - t * 300, 2800 - t * 400, 680 - Math.floor(t * 130));
  } else if (id <= 160) {
    const ti = id - 121;
    const t = ti / 39;
    return buildLevel(id, "Elite", ti, 900 - t * 200, 2000 - t * 300, 530 - Math.floor(t * 100));
  } else {
    const ti = id - 161;
    const t = ti / 39;
    return buildLevel(id, "Legend", ti, 600 - t * 100, 1400 - t * 200, 420 - Math.floor(t * 80));
  }
});

export const TIER_COLORS_MAP: Record<Level["tier"], string> = {
  Rookie: "#FF6EB4",
  Challenger: "#00E5FF",
  Expert: "#FFD600",
  Elite: "#FF8C00",
  Legend: "#FF3366",
};
