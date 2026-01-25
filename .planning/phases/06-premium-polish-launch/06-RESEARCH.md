# Phase 6: Premium Polish & Launch - Research

**Researched:** 2026-01-25
**Domain:** React Native polish, animations, dark mode, RTL support, EAS Build
**Confidence:** MEDIUM (most findings verified with official documentation)

## Summary

This phase focuses on elevating the mobile app to premium wellness app quality (Calm/Headspace tier), implementing polished animations, full dark mode support, RTL layout for Arabic/Urdu, and configuring EAS Build for App Store submission.

The project currently uses Expo SDK 50 with NativeWind v2, has basic skeleton loaders in the shared UI package, and has i18n infrastructure with Arabic/Urdu translations. The mobile app uses StyleSheet instead of NativeWind classes. Key gaps include: no react-native-reanimated or lottie-react-native installed, no eas.json configuration, dark mode toggle exists in settings but app-wide theming is incomplete, and RTL support needs I18nManager integration.

**Primary recommendation:** Upgrade to NativeWind v4 with proper dark mode configuration, install react-native-reanimated 3.x and lottie-react-native 6.x for animations, implement skeleton loaders using Moti or a dedicated shimmer library, configure I18nManager with app restart for RTL switching, and create eas.json with development/preview/production profiles.

## Standard Stack

The established libraries/tools for premium mobile polish:

### Core Animation Libraries
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-native-reanimated | ~3.6.0 | Smooth UI-thread animations | Bundled with Expo SDK 50, powers 60fps animations |
| lottie-react-native | ~6.5.x | After Effects animations | Industry standard for complex animated assets |

### Skeleton/Loading Libraries
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| moti | ^0.28.x | Declarative animations + skeleton | Built on Reanimated, provides Skeleton component |
| expo-linear-gradient | ~12.3.0 | Gradient shimmer effects | Peer dependency for Moti skeleton |

### Dark Mode & Theming
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| nativewind | ^4.0.0 | Tailwind CSS for React Native | Already in use, v4 has improved dark mode |
| @react-native-async-storage/async-storage | ^1.21.0 | Persist theme preference | Standard for local storage |

### RTL & Internationalization
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| expo-localization | ~14.8.0 | Locale detection, RTL config | Expo's official localization solution |
| i18next | (already installed) | Translation management | Already configured in project |

### Build & Deployment
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| eas-cli | >=7.0.0 | EAS Build commands | Required for production builds |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Moti skeleton | react-native-auto-skeleton | Auto-generates skeletons but less control |
| Moti skeleton | react-native-fast-shimmer | Lighter weight, less ecosystem integration |
| NativeWind dark mode | Manual colorScheme context | More control but more boilerplate |

**Installation:**
```bash
# In apps/mobile directory
npx expo install react-native-reanimated expo-linear-gradient
npx expo install lottie-react-native
npm install moti
npm install @react-native-async-storage/async-storage

# Update NativeWind to v4
npm install nativewind@^4.0.0

# Install EAS CLI globally
npm install -g eas-cli
```

## Architecture Patterns

### Recommended Project Structure
```
apps/mobile/
├── app/                      # Expo Router pages
├── src/
│   ├── components/
│   │   ├── animations/       # Lottie + Reanimated components
│   │   │   ├── FadeIn.tsx
│   │   │   ├── SlideUp.tsx
│   │   │   └── PulseLoader.tsx
│   │   └── skeletons/        # Mobile-specific skeleton loaders
│   │       ├── SymbolCardSkeleton.tsx
│   │       └── InterpretationSkeleton.tsx
│   ├── hooks/
│   │   ├── useTheme.ts       # Dark mode management
│   │   └── useRTL.ts         # RTL detection/switching
│   ├── providers/
│   │   └── ThemeProvider.tsx # NativeWind theme context
│   └── utils/
│       └── i18n-rtl.ts       # I18nManager utilities
├── assets/
│   └── animations/           # Lottie JSON files
├── tailwind.config.js        # NativeWind configuration
└── metro.config.js           # Metro bundler with NativeWind
```

### Pattern 1: NativeWind v4 Dark Mode
**What:** Use NativeWind's built-in colorScheme API for theming
**When to use:** All UI components needing dark/light variants
**Example:**
```typescript
// Source: https://www.nativewind.dev/docs/core-concepts/dark-mode

// hooks/useTheme.ts
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

export function useTheme() {
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    // Load saved theme on mount
    AsyncStorage.getItem('theme').then((savedTheme) => {
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setColorScheme(savedTheme);
      }
    });
  }, []);

  const toggleTheme = async () => {
    const newTheme = colorScheme === 'dark' ? 'light' : 'dark';
    setColorScheme(newTheme);
    await AsyncStorage.setItem('theme', newTheme);
  };

  return { colorScheme, toggleTheme, setColorScheme };
}

// In components - use dark: prefix
<View className="bg-white dark:bg-gray-900">
  <Text className="text-gray-900 dark:text-gray-100">
    Hello
  </Text>
</View>
```

### Pattern 2: RTL Language Switching
**What:** Change layout direction when switching to Arabic/Urdu
**When to use:** Language picker, initial app load
**Example:**
```typescript
// Source: https://reactnative.dev/docs/i18nmanager

// utils/i18n-rtl.ts
import { I18nManager } from 'react-native';
import * as Updates from 'expo-updates';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RTL_LANGUAGES = ['ar', 'ur'];

export async function setLanguageWithRTL(languageCode: string) {
  const isRTL = RTL_LANGUAGES.includes(languageCode);
  const currentIsRTL = I18nManager.isRTL;

  // Save language preference
  await AsyncStorage.setItem('language', languageCode);

  // If RTL direction changed, need app reload
  if (isRTL !== currentIsRTL) {
    I18nManager.allowRTL(isRTL);
    I18nManager.forceRTL(isRTL);

    // Reload app to apply RTL change
    await Updates.reloadAsync();
  }

  // Just change language, no reload needed
  return languageCode;
}

// Use start/end instead of left/right in styles
const styles = StyleSheet.create({
  container: {
    paddingStart: 16,  // Not paddingLeft
    paddingEnd: 16,    // Not paddingRight
    marginStart: 8,    // Not marginLeft
  },
  textAligned: {
    textAlign: 'start', // Respects RTL automatically
  }
});
```

### Pattern 3: Animated Skeleton Loaders
**What:** Shimmer placeholders during loading states
**When to use:** All data-fetching screens
**Example:**
```typescript
// Source: https://moti.fyi/skeleton

import { Skeleton } from 'moti/skeleton';
import { MotiView } from 'moti';

// Skeleton wrapper with theme awareness
export function ThemedSkeleton({
  width,
  height,
  radius = 8
}: {
  width: number | string;
  height: number;
  radius?: number;
}) {
  const { colorScheme } = useColorScheme();

  return (
    <Skeleton
      colorMode={colorScheme === 'dark' ? 'dark' : 'light'}
      width={width}
      height={height}
      radius={radius}
    />
  );
}

// Card skeleton example
export function DreamCardSkeleton() {
  return (
    <MotiView
      from={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3"
    >
      <Skeleton.Group show>
        <ThemedSkeleton width="100%" height={16} />
        <Spacer height={8} />
        <ThemedSkeleton width="80%" height={16} />
        <Spacer height={12} />
        <ThemedSkeleton width={100} height={24} radius={12} />
      </Skeleton.Group>
    </MotiView>
  );
}
```

### Pattern 4: Lottie Animations for Premium Feel
**What:** Complex animations for onboarding, success states, empty states
**When to use:** Splash screen, celebration moments, loading
**Example:**
```typescript
// Source: https://docs.expo.dev/versions/v52.0.0/sdk/lottie/

import LottieView from 'lottie-react-native';
import { useRef, useEffect } from 'react';

export function SuccessAnimation({ onComplete }: { onComplete?: () => void }) {
  const animationRef = useRef<LottieView>(null);

  useEffect(() => {
    animationRef.current?.play();
  }, []);

  return (
    <LottieView
      ref={animationRef}
      source={require('../../assets/animations/success.json')}
      autoPlay
      loop={false}
      onAnimationFinish={onComplete}
      style={{ width: 200, height: 200 }}
    />
  );
}

// For loading states - loops
export function LoadingSpinner() {
  return (
    <LottieView
      source={require('../../assets/animations/loading.json')}
      autoPlay
      loop
      style={{ width: 80, height: 80 }}
    />
  );
}
```

### Pattern 5: Reanimated Micro-interactions
**What:** Smooth transitions and feedback animations
**When to use:** Button presses, card transitions, list items
**Example:**
```typescript
// Source: https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming
} from 'react-native-reanimated';

// Pressable with scale feedback
export function AnimatedPressable({
  children,
  onPress,
  ...props
}: PressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPressIn={() => {
          scale.value = withSpring(0.95);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={onPress}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

// Fade-in list items
export function FadeInView({
  children,
  delay = 0
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 400 });
    translateY.value = withTiming(0, { duration: 400 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}
```

### Anti-Patterns to Avoid
- **Hardcoded left/right values:** Use `start`/`end` for RTL compatibility
- **Using ActivityIndicator everywhere:** Replace with skeleton loaders for content areas
- **Inline StyleSheet with hardcoded colors:** Use NativeWind classes with dark: variants
- **Blocking animations:** Use `useNativeDriver: true` or Reanimated for 60fps
- **Multiple animation libraries:** Stick with Reanimated + Moti ecosystem

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Skeleton shimmer effect | Custom Animated.View loop | Moti Skeleton or react-native-fast-shimmer | Edge cases with performance, gradient handling |
| Dark mode context | Custom React context | NativeWind colorScheme | Already integrated with Tailwind classes |
| RTL text alignment | Manual style switching | I18nManager + start/end properties | System-level handling, automatic |
| Spring animations | Manual easing functions | Reanimated withSpring | Physics-based, natural feel |
| Lottie player | Custom animation parsing | lottie-react-native | Complex format, rendering optimization |
| Theme persistence | Custom storage logic | AsyncStorage + useEffect pattern | Race condition handling |
| App Store builds | Manual Xcode/Gradle | EAS Build | Credential management, CI/CD |

**Key insight:** Premium polish comes from consistent, battle-tested animation libraries. Custom animation code leads to jank, platform inconsistencies, and maintenance burden. Rely on Reanimated for micro-interactions and Lottie for complex visual effects.

## Common Pitfalls

### Pitfall 1: Moti Skeleton Not Animating on New Architecture
**What goes wrong:** Skeleton shows static gray box instead of shimmer animation
**Why it happens:** Known bug with Moti + React Native New Architecture (Fabric) in SDK 50
**How to avoid:**
1. Test skeleton animations in development build, not Expo Go
2. If broken, use react-native-dynamic-skeletons as fallback
3. Or disable New Architecture in app.json if not needed

**Warning signs:** Static gray rectangles where shimmer should be

### Pitfall 2: RTL Changes Require App Restart
**What goes wrong:** Switching to Arabic doesn't flip layout until restart
**Why it happens:** I18nManager.forceRTL is applied at app startup only
**How to avoid:**
1. Call Updates.reloadAsync() after changing RTL setting
2. Inform users the app will restart
3. Persist language choice in AsyncStorage before restart

**Warning signs:** Layout stays LTR after language switch

### Pitfall 3: Dark Mode Not Persisting
**What goes wrong:** App reverts to light mode on restart
**Why it happens:** NativeWind colorScheme defaults to system preference on each launch
**How to avoid:**
1. Load saved preference from AsyncStorage on mount
2. Apply via setColorScheme before first render
3. Use app.json userInterfaceStyle: "automatic" for system preference

**Warning signs:** Theme resets after closing app

### Pitfall 4: Lottie Version Mismatch with Expo SDK 50
**What goes wrong:** Animations don't render, no errors shown
**Why it happens:** lottie-react-native 6.5.1 had bugs with SDK 50
**How to avoid:**
1. Use `npx expo install lottie-react-native` to get correct version
2. If issues persist, try version 5.1.6 as fallback
3. Test in development build, not Expo Go

**Warning signs:** Empty space where animation should be

### Pitfall 5: EAS Build Fails on First Run
**What goes wrong:** Build fails with credential or configuration errors
**Why it happens:** Missing eas.json, Apple/Google credentials not configured
**How to avoid:**
1. Run `eas build:configure` first to generate eas.json
2. Set up credentials via `eas credentials` before building
3. Use development profile for initial testing

**Warning signs:** Error messages about missing bundleIdentifier or credentials

### Pitfall 6: Using left/right in StyleSheet Breaks RTL
**What goes wrong:** UI elements positioned incorrectly in Arabic/Urdu
**Why it happens:** left/right are absolute, don't flip with I18nManager
**How to avoid:**
1. Replace paddingLeft/Right with paddingStart/End
2. Replace marginLeft/Right with marginStart/End
3. Use textAlign: 'start' instead of 'left'
4. Audit all StyleSheet objects for directional properties

**Warning signs:** Text or icons misaligned in RTL mode

## Code Examples

Verified patterns from official sources:

### NativeWind v4 Metro Configuration
```javascript
// Source: https://www.nativewind.dev/docs/getting-started/installation

// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

### NativeWind v4 Tailwind Configuration
```javascript
// Source: https://www.nativewind.dev/docs/getting-started/installation

// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: 'class', // NativeWind handles this
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f0fdf4",
          // ... existing colors
          800: "#166534",
        },
        gold: {
          // ... existing colors
        },
      },
    },
  },
  plugins: [],
};
```

### EAS Build Configuration
```json
// Source: https://docs.expo.dev/build/eas-json/

// eas.json
{
  "cli": {
    "version": ">= 7.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false
      },
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your@email.com",
        "ascAppId": "YOUR_APP_STORE_CONNECT_APP_ID"
      }
    }
  }
}
```

### App.json RTL Configuration
```json
// Source: https://docs.expo.dev/guides/localization/

// In app.json expo object
{
  "expo": {
    "userInterfaceStyle": "automatic",
    "plugins": [
      [
        "expo-localization",
        {
          "supportsRTL": true
        }
      ]
    ],
    "extra": {
      "supportsRTL": true
    }
  }
}
```

### Theme Provider Setup
```typescript
// Source: Derived from NativeWind docs

// providers/ThemeProvider.tsx
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [theme, setThemeState] = useState<Theme>('system');

  useEffect(() => {
    AsyncStorage.getItem('theme').then((saved) => {
      if (saved === 'light' || saved === 'dark') {
        setThemeState(saved);
        setColorScheme(saved);
      }
    });
  }, []);

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    if (newTheme === 'system') {
      await AsyncStorage.removeItem('theme');
      setColorScheme('system');
    } else {
      await AsyncStorage.setItem('theme', newTheme);
      setColorScheme(newTheme);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme: colorScheme ?? 'light',
        setTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| NativeWind v2 manual dark mode | NativeWind v4 colorScheme API | 2024 | Simpler theming, automatic system sync |
| StyleSheet + Animated | NativeWind + Reanimated | 2023-2024 | Consistent styling, 60fps animations |
| expo build:android/ios | EAS Build | 2022 | Cloud builds, easier credentials |
| Manual skeleton components | Moti Skeleton | 2023 | Declarative, theme-aware |
| lottie-react-native 5.x | lottie-react-native 6.x/7.x | 2024 | Better Expo compatibility |

**Deprecated/outdated:**
- **NativeWind v2:** Use v4 for better dark mode and CSS variables support
- **expo build:** Replaced by EAS Build, no longer maintained
- **react-native-animated shimmer:** Use Reanimated-based solutions
- **Expo Go for production testing:** Use development builds for accurate behavior

## Premium Wellness App Design Principles

Based on analysis of Calm, Headspace, and similar apps:

### Visual Design
| Principle | Implementation |
|-----------|----------------|
| Soft, calming colors | Use muted primary-600/700, avoid harsh whites |
| Generous whitespace | padding: 20-24px, margins between cards: 16px |
| Rounded corners | borderRadius: 16-24px for cards |
| Subtle shadows | shadowOpacity: 0.05-0.1, low elevation |
| Sans-serif typography | Inter for English, Amiri for Arabic |

### Interaction Design
| Principle | Implementation |
|-----------|----------------|
| Micro-interactions | Scale on press (0.95-0.98), spring animations |
| Smooth transitions | 200-400ms durations, ease-out curves |
| Skeleton placeholders | Match actual content dimensions |
| No jarring state changes | Fade between states, avoid hard cuts |

### Color Recommendations
```css
/* Light mode - calming, professional */
--background: #fafafa or #f8fafc
--surface: #ffffff
--text-primary: #1f2937
--text-secondary: #6b7280
--primary: #166534 (existing)

/* Dark mode - restful, not harsh */
--background: #111827 or #0f172a
--surface: #1f2937
--text-primary: #f9fafb
--text-secondary: #9ca3af
--primary: #22c55e (brighter for contrast)
```

## Open Questions

Things that couldn't be fully resolved:

1. **Moti Skeleton + New Architecture compatibility**
   - What we know: Bug reported with SDK 50 + New Architecture
   - What's unclear: If fixed in later Moti versions (0.29+)
   - Recommendation: Test in development build first; have react-native-dynamic-skeletons as fallback

2. **Optimal Lottie version for SDK 50**
   - What we know: Issues with 6.5.1 specifically
   - What's unclear: Exact version that works reliably
   - Recommendation: Use `npx expo install` for auto-resolution, test thoroughly

3. **RTL without app restart**
   - What we know: Some workarounds exist using root component key changes
   - What's unclear: Reliability across all React Native components
   - Recommendation: Accept restart requirement, make it clear to users

## Sources

### Primary (HIGH confidence)
- [Expo Documentation - EAS Build](https://docs.expo.dev/build/eas-json/) - eas.json configuration
- [NativeWind Dark Mode](https://www.nativewind.dev/docs/core-concepts/dark-mode) - colorScheme API
- [React Native Reanimated Getting Started](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) - Setup guide
- [Expo Localization Guide](https://docs.expo.dev/guides/localization/) - RTL configuration
- [React Native I18nManager](https://reactnative.dev/docs/i18nmanager) - RTL API reference
- [Expo Submit iOS](https://docs.expo.dev/submit/ios/) - App Store submission

### Secondary (MEDIUM confidence)
- [NativeWind Installation](https://www.nativewind.dev/docs/getting-started/installation) - v4 setup
- [Moti Skeleton](https://moti.fyi/skeleton) - Skeleton component
- [Expo Lottie SDK 52 Docs](https://docs.expo.dev/versions/v52.0.0/sdk/lottie/) - Usage patterns
- [GeekyAnts RTL Guide](https://geekyants.com/blog/implementing-rtl-right-to-left-in-react-native-expo---a-step-by-step-guide) - RTL implementation

### Tertiary (LOW confidence - needs validation)
- Medium articles on wellness app design principles
- GitHub issues on Moti + New Architecture bugs
- Community reports on lottie-react-native version compatibility

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM - Versions verified against Expo SDK 50 compatibility
- Architecture: HIGH - Patterns from official documentation
- Pitfalls: MEDIUM - Mix of official docs and community reports
- Dark mode: HIGH - NativeWind official documentation
- RTL support: MEDIUM - Known limitations documented, workarounds exist
- EAS Build: HIGH - Official Expo documentation

**Research date:** 2026-01-25
**Valid until:** 2026-02-25 (30 days - stable technologies, but check Expo SDK updates)
