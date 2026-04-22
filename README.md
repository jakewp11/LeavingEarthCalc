# Leaving Earth — Mission Calculator

A mobile companion app for the **Leaving Earth** board game (base game).  
Built with **Expo SDK 54** + **React Native** + **TypeScript**.

---

## Core Game Mechanics Implemented

- **thrust_required = ship_mass × difficulty** — the fundamental formula
- **Rockets are jettisoned** after each maneuver — they are permanently removed from the ship, reducing mass and thrust
- **Difficulty 0** maneuvers are free — no rocket needed
- **Ion thrusters** are never jettisoned (noted in UI)
- No fuel tanks (base game only)

---

## Features

### Ship Builder
- Add rockets, capsules, probes, and supplies from the real base game component list
- Live stats: total mass, total thrust, thrust/mass ratio, astronaut count, build cost
- Shows per-component subtotals and jettison notes

### Mission Planner
- Start at Earth, choose maneuvers step by step
- Each maneuver shows: destination, difficulty rating, thrust required (mass × difficulty)
- Infeasible maneuvers are greyed out
- When a maneuver is selected, a modal shows **only the rockets capable of performing it**
- Selecting a rocket jettisons it — mass and thrust update immediately
- Mission log tracks every step: route, rocket used, mass before/after jettison
- Undo last step or reset the entire mission

---

## Project Structure

```
LeavingEarthCalc/
├── app/
│   ├── _layout.tsx       # Tab navigation + ShipProvider
│   ├── index.tsx         # Redirects to /builder
│   ├── builder.tsx       # Ship Builder screen
│   └── planner.tsx       # Mission Planner screen
├── components/
│   └── UI.tsx            # Shared UI components
├── data/
│   └── gameData.ts       # All game data (real CSV data)
├── utils/
│   ├── shipCalc.ts       # Game logic & calculations
│   ├── ShipContext.tsx   # Global ship state
│   └── theme.ts          # Colors, spacing, typography
├── app.json
├── eas.json
├── package.json
└── tsconfig.json
```

---

## Setup & Running

### Prerequisites
- Node.js 18+
- Expo Go app on your phone (for instant testing)
- Xcode (Mac, for iOS simulator / App Store builds)

### Install & Run
```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone.

If you hit dependency issues:
```bash
npx expo install --fix
```

---

## Building for Production

### Login to EAS
```bash
npm install -g eas-cli
eas login
eas build:configure
```

### iOS (App Store)
```bash
eas build --platform ios --profile production
eas submit --platform ios
```

### Android (Google Play)
```bash
eas build --platform android --profile production
eas submit --platform android
```

Update `eas.json` with your Apple ID, Team ID, App Store Connect App ID, and Google Play service account key before submitting.

---

## Customization

- **Add components:** edit `data/gameData.ts` → `COMPONENTS`
- **Add maneuvers:** edit `data/gameData.ts` → `MANEUVERS`
- **Add Satellites expansion fuel tanks:** add `fuel` category back to `CATEGORIES` and re-add fuel logic to `shipCalc.ts`
- **Colors / spacing:** edit `utils/theme.ts`
