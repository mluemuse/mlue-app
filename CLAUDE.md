# MLUE — project notes for Claude

@AGENTS.md

MLUE is a metronome, tuner and intonation trainer for string players (iPhone, iPad, Android), built by a cellist and graphic designer with Claude. Plans and specs live in the claude.ai project "MLUE APP" (`claude/requirements.md`, `claude/design.md`, `claude/technology_decisions.md`, `claude/implementation_plan.md`, `claude/naming_conventions.md`).

## Layout
- `src/core/` — pure TypeScript music logic, tested with Jest (`npm test`)
- `src/audio/` — adapter over react-native-audio-api (tones, clicks, metronome, mic)
- `src/ui/` — screens, components, `theme/tokens.ts` (mirror of the Figma variables)

## Team (subagents in `.claude/agents/`)
- `music-core` — anything musical or audio in `src/core` and `src/audio`
- `figma-ui` — screens and components that must match the Figma design
- `reviewer` — independent read-only check before every push

Use them when a task falls clearly in one area; run `reviewer` before pushing to `main`, because every push to `main` starts an Android build on Expo.

## Musical units
`freqHz`, `targetHz`, `referenceAHz` (430–450), `cents` (signed, + = sharp), `midi`, `noteName` + `octave`, `bpm`, `*Sec` = audio-clock seconds.
