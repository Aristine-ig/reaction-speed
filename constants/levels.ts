export interface Level {
  id: number;
  name: string;
  tier: "Rookie" | "Challenger" | "Expert" | "Elite" | "Legend";
  minWait: number;
  maxWait: number;
  reactionLimit: number;
  colors: string[];
}

const TIER_COLORS: Record<string, string[]> = {
  Rookie: ["#00FF88", "#00E5FF", "#FFD600", "#FF8C00"],
  Challenger: ["#00E5FF", "#7C3AED", "#FF8C00", "#00FF88"],
  Expert: ["#FF3366", "#00E5FF", "#7C3AED", "#FFD600"],
  Elite: ["#FF3366", "#FF8C00", "#7C3AED", "#00E5FF"],
  Legend: ["#FF3366", "#FF0080", "#7C3AED", "#FF8C00"],
};

function buildLevel(
  id: number,
  tier: Level["tier"],
  minWait: number,
  maxWait: number,
  reactionLimit: number
): Level {
  const tierNum = id % 20;
  const names: Record<Level["tier"], string[]> = {
    Rookie: [
      "Warm Up", "Casual", "Beginner", "Fresh Start", "Simple",
      "Basic", "Intro", "Chill", "Newbie", "Entry",
      "Level One", "First Try", "Slow Poke", "Easy Does It", "Gentle",
      "Relaxed", "Comfortable", "Mellow", "Smooth", "Rookie"
    ],
    Challenger: [
      "Picking Up", "Getting Real", "Steady", "Focus Up", "Sharp",
      "Dialed", "Locked In", "Quick", "Nimble", "Active",
      "Alert", "Agile", "Fast", "Brisk", "Snappy",
      "Swift", "Precise", "Accurate", "Ready", "Challenger"
    ],
    Expert: [
      "High Speed", "Rapid Fire", "Intense", "On Edge", "Fierce",
      "Critical", "Combat", "Reflexes", "Neural", "Synapse",
      "Flash", "Surge", "Bolt", "Strike", "Pulse",
      "Thrust", "Burst", "Rush", "Dash", "Expert"
    ],
    Elite: [
      "Machine", "Cyborg", "Augmented", "Overclocked", "Turbo",
      "Accelerated", "Hyper", "Overdrive", "Warp", "Sonic",
      "Hypersonic", "Supersonic", "Quantum", "Zero Lag", "Nano",
      "Micro", "Atomic", "Photon", "Laser", "Elite"
    ],
    Legend: [
      "Godlike", "Mythic", "Transcendent", "Beyond Human", "Inhuman",
      "Supernatural", "Legendary", "Immortal", "Divine", "Infinite",
      "Eternal", "Absolute", "Perfect", "Flawless", "Ultimate",
      "Supreme", "Apex", "Pinnacle", "Zenith", "Legend"
    ],
  };

  return {
    id,
    name: names[tier][tierNum] || `Level ${id}`,
    tier,
    minWait,
    maxWait,
    reactionLimit,
    colors: TIER_COLORS[tier],
  };
}

export const LEVELS: Level[] = Array.from({ length: 100 }, (_, i) => {
  const id = i + 1;
  if (id <= 20) {
    const t = (id - 1) / 19;
    return buildLevel(id, "Rookie", 2500 - t * 500, 4500 - t * 500, 1000);
  } else if (id <= 40) {
    const t = (id - 21) / 19;
    return buildLevel(id, "Challenger", 1800 - t * 300, 3500 - t * 500, 750);
  } else if (id <= 60) {
    const t = (id - 41) / 19;
    return buildLevel(id, "Expert", 1200 - t * 200, 2800 - t * 300, 600);
  } else if (id <= 80) {
    const t = (id - 61) / 19;
    return buildLevel(id, "Elite", 900 - t * 200, 2200 - t * 200, 500);
  } else {
    const t = (id - 81) / 19;
    return buildLevel(id, "Legend", 600 - t * 100, 1500 - t * 100, 400);
  }
});

export const TIER_COLORS_MAP: Record<Level["tier"], string> = {
  Rookie: "#00FF88",
  Challenger: "#00E5FF",
  Expert: "#FFD600",
  Elite: "#FF8C00",
  Legend: "#FF3366",
};
