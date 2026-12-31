# Integrate Timer and Stopwatch into Sutradhaar React App

Integrate the timer and stopwatch features from `sutradhaar-timer` into `sutradhaar-react` app inside the `src/` folder, adding required dependencies, routing/navigation integration, and verifying compilation and type safety.

## User Review Required

> [!IMPORTANT]
> - We will copy all timer and stopwatch components, screens, hooks, and utilities from `sutradhaar-timer/src` into `sutradhaar-react/src/timer/`.
> - We will install required Expo native modules (`expo-av`, `expo-file-system`, `expo-keep-awake`, `expo-screen-orientation`, `expo-sharing`, `expo-speech`) using `npx @expo/agent-cli install`.
> - We will wire up navigation so users can access Timer and Stopwatch via Expo Router (`src/app/timer.tsx`, `src/app/stopwatch.tsx`) and the dashboard tool router (`src/dashboard/tools/toolRouter.tsx`).

## Open Questions

- None. The feature parity and source files are fully available in `sutradhaar-timer`.

## Proposed Changes

### Dependencies & Setup

#### [MODIFY] [package.json](file:///C:/Users/aman9/Documents/my-app/sutradhaar-react/package.json)
- Add/verify dependencies needed for timer/stopwatch (`expo-av`, `expo-file-system`, `expo-keep-awake`, `expo-screen-orientation`, `expo-sharing`, `expo-speech`).

### Timer & Stopwatch Source Files

#### [NEW] [Timer Source & Components](file:///C:/Users/aman9/Documents/my-app/sutradhaar-react/src/timer/)
- Copy all files from `sutradhaar-timer/src/` into `sutradhaar-react/src/timer/`:
  - `components/Icons.tsx`
  - `components/TimerRing.tsx`
  - `components/BottomSheet.tsx`
  - `components/KeypadModal.tsx`
  - `components/FullscreenLedDisplay.tsx`
  - `screens/TimerScreen.tsx`
  - `screens/StopwatchScreen.tsx`
  - `hooks/useTimerStorage.ts`
  - `utils/theme.ts`
  - `utils/feedback.ts`
  - `utils/exportLaps.ts`
  - `utils/timeFormat.ts`

### Navigation & Routing Integration

#### [NEW] [timer.tsx](file:///C:/Users/aman9/Documents/my-app/sutradhaar-react/src/app/timer.tsx)
- Expo Router screen wrapping `TimerScreen`.

#### [NEW] [stopwatch.tsx](file:///C:/Users/aman9/Documents/my-app/sutradhaar-react/src/app/stopwatch.tsx)
- Expo Router screen wrapping `StopwatchScreen`.

#### [MODIFY] [toolRouter.tsx](file:///C:/Users/aman9/Documents/my-app/sutradhaar-react/src/dashboard/tools/toolRouter.tsx)
- Register Timer and Stopwatch tools in the dashboard tool router.

## Verification Plan

### Automated Tests
- Run `npx @expo/agent-cli typecheck`
- Run `npx @expo/agent-cli lint`

### Manual Verification
- Review file structure and integration.
