---
phase: 06-premium-polish-launch
plan: 03
subsystem: mobile-theming
tags: [dark-mode, rtl, i18n, async-storage, nativewind]

dependency-graph:
  requires:
    - 06-01: NativeWind v4 with colorScheme API
  provides:
    - Persistent dark mode with ThemeProvider
    - RTL layout switching for Arabic/Urdu
    - Theme toggle UI in profile settings
  affects:
    - 06-04: Animations can use theme-aware colors
    - 06-05: App Store build needs RTL testing

tech-stack:
  added:
    - "@react-native-async-storage/async-storage@^2.2.0": Theme/language persistence
    - "expo-updates": App reload for RTL direction changes
  patterns:
    - React Context for theme state management
    - AsyncStorage for cross-restart persistence
    - I18nManager.forceRTL with app reload for RTL

key-files:
  created:
    - apps/mobile/src/providers/ThemeProvider.tsx: Theme context with light/dark/system
    - apps/mobile/src/hooks/useTheme.ts: Re-export for cleaner imports
    - apps/mobile/src/utils/rtl.ts: RTL language switching with I18nManager
  modified:
    - apps/mobile/app.json: RTL plugin config, CFBundleAllowMixedLocalizations
    - apps/mobile/app/_layout.tsx: ThemeProvider wrapper, RTL initialization
    - apps/mobile/app/(tabs)/profile.tsx: Theme toggle UI, RTL-aware language switching

decisions:
  - id: theme-persistence-asyncstorage
    decision: Use AsyncStorage for theme persistence
    rationale: Standard React Native storage, works offline
  - id: rtl-requires-reload
    decision: RTL direction changes require app reload via Updates.reloadAsync
    rationale: I18nManager.forceRTL only takes effect on startup
  - id: theme-modes-three-way
    decision: Support light, dark, and system theme modes
    rationale: Bedtime users want dark, but some prefer system match

metrics:
  duration: "4 min"
  completed: "2026-01-25"
---

# Phase 6 Plan 3: Dark Mode & RTL Support Summary

Persistent dark mode via ThemeProvider with AsyncStorage, RTL switching for Arabic/Urdu with I18nManager reload.

## Completed Tasks

| # | Task | Commit | Key Files |
|---|------|--------|-----------|
| 1 | Install AsyncStorage, configure app.json for RTL | 0cf15b3 | package.json, app.json |
| 2 | Create ThemeProvider with persistent dark mode | c25cc93 | ThemeProvider.tsx, useTheme.ts |
| 3 | Create RTL utility and update profile settings | b72f7eb | rtl.ts, _layout.tsx, profile.tsx |

## Technical Implementation

### ThemeProvider Architecture

```typescript
// Context provides theme state and actions
interface ThemeContextValue {
  theme: 'light' | 'dark' | 'system';
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme) => Promise<void>;
  toggleTheme: () => Promise<void>;
  isLoading: boolean;
}

// Integrates with NativeWind colorScheme API
const { colorScheme, setColorScheme } = useNativeWindColorScheme();

// Persists to AsyncStorage on change
await AsyncStorage.setItem('@islamic_dream_theme', newTheme);
```

### RTL Switching Flow

1. User selects Arabic/Urdu in language picker
2. Profile saves preference to database
3. setLanguageWithRTL() called
4. If RTL direction changed (LTR->RTL or RTL->LTR):
   - I18nManager.allowRTL(true/false)
   - I18nManager.forceRTL(true/false)
   - Alert shown explaining restart
   - Updates.reloadAsync() reloads app
5. App starts with new layout direction

### Root Layout Integration

```typescript
export default function RootLayout() {
  // Initialize RTL before rendering
  useEffect(() => {
    initializeRTL().then(() => setRTLInitialized(true));
  }, []);

  if (!isRTLInitialized) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootLayoutContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
```

## App.json Configuration

```json
{
  "ios": {
    "infoPlist": {
      "CFBundleAllowMixedLocalizations": true
    }
  },
  "plugins": [
    ["expo-localization", { "supportsRTL": true }]
  ],
  "extra": {
    "supportsRTL": true
  }
}
```

## Profile Theme Toggle

Added Appearance section with three options:
- **Light**: Always use light theme
- **Dark**: Always use dark theme (for bedtime use)
- **System**: Match device settings

Theme changes apply immediately via NativeWind colorScheme and persist via AsyncStorage.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing expo-updates dependency**
- **Found during:** Task 3 verification
- **Issue:** rtl.ts imports expo-updates for Updates.reloadAsync() but it wasn't installed
- **Fix:** Added expo-updates to dependencies
- **Files modified:** package.json, pnpm-lock.yaml
- **Commit:** 8db0aca

## Testing Notes

1. **Theme persistence test**: Toggle theme, close app completely, reopen - theme should persist
2. **RTL test**: Switch to Arabic, app should show restart alert, after restart layout should be mirrored
3. **System theme test**: Set to System, change device dark mode - app should follow

## Dependencies Installed

- `@react-native-async-storage/async-storage@^2.2.0`
- `expo-updates` (for RTL reload)

## Next Phase Readiness

- ThemeProvider available for all screens
- useTheme hook ready for component-level theme access
- RTL-aware styles should use marginStart/End not marginLeft/Right
- Dark mode colors can use resolvedTheme for conditional styling
