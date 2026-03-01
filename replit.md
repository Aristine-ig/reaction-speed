# ReactionX — Reaction Speed Challenge

A polished mobile reaction speed game built with Expo React Native.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express.js on port 5000 (minimal — serves landing page + API stubs)
- **State**: AsyncStorage via GameContext for persistent scores and progress
- **Fonts**: Outfit (400, 600, 700, 800) via @expo-google-fonts/outfit

## Game Mechanics

- 3x3 grid of dark tiles; one random tile lights up after a randomized delay
- Player taps the lit tile as fast as possible
- Timer counts up in real-time (displayed as "00:00" centiseconds)
- Reaction time scored in milliseconds
- Early tap = lose an attempt (3 attempts per round)
- 0 attempts left → "Watch Ad to Continue" (simulated rewarded ad flow)

## 200 Levels

| Tier        | Levels   | Wait Range   | Reaction Limit |
|-------------|----------|-------------|----------------|
| Rookie      | 1–40     | 2.8s–5s     | 900–1100ms     |
| Challenger  | 41–80    | 1.6s–3.8s   | 700–850ms      |
| Expert      | 81–120   | 1.1s–2.8s   | 550–680ms      |
| Elite       | 121–160  | 0.7s–2s     | 430–530ms      |
| Legend      | 161–200  | 0.5s–1.4s   | 340–420ms      |

## Key Files

- `app/index.tsx` — Home/menu screen
- `app/levels.tsx` — 200-level selector with tier sections
- `app/game.tsx` — Main game screen (3x3 grid, timer, result card)
- `app/leaderboard.tsx` — Scores per level, best times
- `context/GameContext.tsx` — AsyncStorage-backed game state
- `components/RewardedAd.tsx` — Simulated rewarded ad (AdMob-compatible interface)
- `constants/levels.ts` — Level definitions (200 levels)
- `constants/colors.ts` — Dark theme color palette

## Ad System

`components/RewardedAd.tsx` simulates AdMob rewarded ads with full UX:
- Loading state → Ready state → 5s countdown watch → Reward
- Handles "ad not ready" gracefully with retry/back options
- Only rewards after full watch completion
- Interface designed for drop-in replacement with `react-native-google-mobile-ads`

## Workflows

- `Start Backend` — Express server on port 5000
- `Start Frontend` — Expo dev server on port 8081 (scan QR for Expo Go)
