# MLUE

Metronome, tuner and intonation trainer for string players (iPhone, iPad, Android).
React Native + Expo + TypeScript · audio by react-native-audio-api.

## Folders

| Folder | What lives there |
|---|---|
| `src/core/` | Pure TypeScript music logic — notes, scales, spelling, ET/JI targets, scoring, YIN pitch detection. Tested with Jest in Node. |
| `src/audio/` | Thin adapter over the native audio engine (tones, clicks, metronome scheduler). |
| `src/ui/` | Screens, components and design tokens (`src/ui/theme/tokens.ts` mirrors the Figma variables). |

## Commands

```bash
npm install
npm test            # core music tests
npm run typecheck
npx expo start      # needs a development build (native audio module), not Expo Go
```

## Builds

Every push to `main` runs `.eas/workflows/android-preview.yml` on Expo, which builds an installable Android `.apk`
(expo.dev → project mlue.muse → Builds). iOS builds need an Apple Developer account.
