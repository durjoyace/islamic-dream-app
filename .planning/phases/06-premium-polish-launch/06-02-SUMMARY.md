---
phase: 06-premium-polish-launch
plan: 02
completed: 2026-01-26
duration: 4 min

subsystem: mobile-ui
tags: [animations, reanimated, moti, skeleton, lottie]

dependency-graph:
  requires: ["06-01"]
  provides: ["AnimatedPressable", "FadeInView", "ThemedSkeleton", "DreamCardSkeleton", "SymbolCardSkeleton", "InterpretationSkeleton"]
  affects: ["06-03", "06-04"]

tech-stack:
  added: ["react-native-reanimated ~3.6.2", "expo-linear-gradient ~12.7.2", "moti ^0.30.0", "lottie-react-native 6.5.1"]
  patterns: ["useSharedValue for spring animations", "MotiView for declarative animations", "Skeleton.Group for loading states"]

key-files:
  created:
    - apps/mobile/src/components/animations/AnimatedPressable.tsx
    - apps/mobile/src/components/animations/FadeInView.tsx
    - apps/mobile/src/components/animations/index.ts
    - apps/mobile/src/components/skeletons/ThemedSkeleton.tsx
    - apps/mobile/src/components/skeletons/DreamCardSkeleton.tsx
    - apps/mobile/src/components/skeletons/SymbolCardSkeleton.tsx
    - apps/mobile/src/components/skeletons/InterpretationSkeleton.tsx
    - apps/mobile/src/components/skeletons/index.ts
  modified:
    - apps/mobile/package.json
    - apps/mobile/babel.config.js

decisions:
  - id: "06-02-01"
    choice: "Moti transition requires property-specific config"
    rationale: "MotiView transition prop requires { opacity: { type, duration } } format instead of { type, duration }"
---

# Phase 6 Plan 2: Animations and Skeleton Loaders Summary

Spring scale feedback, fade-in views, and Moti skeleton components for premium feel.

## What Was Built

### Animation Libraries Installed
- **react-native-reanimated ~3.6.2**: UI-thread animations at 60fps
- **expo-linear-gradient ~12.7.2**: Gradient effects (Moti dependency)
- **moti ^0.30.0**: Declarative animations and skeleton components
- **lottie-react-native 6.5.1**: Complex After Effects animations

### Animation Components
1. **AnimatedPressable** (`apps/mobile/src/components/animations/AnimatedPressable.tsx`)
   - Spring scale animation on press (default: 0.97)
   - Configurable scale value
   - Uses useSharedValue and withSpring for smooth 60fps animations
   - Drop-in replacement for Pressable with tactile feedback

2. **FadeInView** (`apps/mobile/src/components/animations/FadeInView.tsx`)
   - Fade-in wrapper for mounting animations
   - Configurable slide direction (bottom, top, left, right, none)
   - Configurable delay for staggered list animations
   - Uses withTiming and Easing.out(Easing.cubic) for smooth entrance

### Skeleton Components
1. **ThemedSkeleton** (`apps/mobile/src/components/skeletons/ThemedSkeleton.tsx`)
   - Theme-aware skeleton primitive
   - Uses useColorScheme from NativeWind
   - Configurable width, height, radius

2. **DreamCardSkeleton** (`apps/mobile/src/components/skeletons/DreamCardSkeleton.tsx`)
   - Matches dream card layout
   - Two text lines + date/status row
   - Shimmer animation with dark mode support

3. **SymbolCardSkeleton** (`apps/mobile/src/components/skeletons/SymbolCardSkeleton.tsx`)
   - Matches symbol dictionary card layout
   - Symbol name, Arabic name, category badge, description

4. **InterpretationSkeleton** (`apps/mobile/src/components/skeletons/InterpretationSkeleton.tsx`)
   - Matches interpretation detail view
   - Header badges, text lines, citation section

## Decisions Made

### Moti Transition Property Format
- **Decision:** Use property-specific transition config `{ opacity: { type, duration } }`
- **Rationale:** Moti's TypeScript types require transitions to be keyed by animated property
- **Impact:** All MotiView components use this format for type safety

### Babel Plugin Order
- **Decision:** Reanimated plugin must be last in babel plugins array
- **Rationale:** Required by react-native-reanimated documentation
- **Impact:** Added comment in babel.config.js to prevent future reordering

## Commits

| Hash | Description |
|------|-------------|
| 4c617af | chore(06-02): install animation libraries |
| 1cca5d5 | feat(06-02): add animated interaction components |
| 4eb50bf | feat(06-02): add skeleton loader components |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Moti transition type error**
- **Found during:** Task 3
- **Issue:** `{ type: 'timing', duration: 300 }` doesn't match MotiTransitionProp type
- **Fix:** Changed to `{ opacity: { type: 'timing', duration: 300 } }`
- **Files modified:** DreamCardSkeleton.tsx, SymbolCardSkeleton.tsx, InterpretationSkeleton.tsx
- **Commit:** 4eb50bf

## Usage Examples

### AnimatedPressable
```tsx
import { AnimatedPressable } from '@/components/animations';

<AnimatedPressable onPress={handlePress} scaleValue={0.95}>
  <Text>Press Me</Text>
</AnimatedPressable>
```

### FadeInView with Stagger
```tsx
import { FadeInView } from '@/components/animations';

{items.map((item, index) => (
  <FadeInView key={item.id} delay={index * 100} slideFrom="bottom">
    <ItemCard item={item} />
  </FadeInView>
))}
```

### Skeleton Loading
```tsx
import { DreamCardSkeleton } from '@/components/skeletons';

{isLoading ? (
  <>
    <DreamCardSkeleton />
    <DreamCardSkeleton />
    <DreamCardSkeleton />
  </>
) : (
  <DreamList dreams={dreams} />
)}
```

## Next Phase Readiness

### Ready For
- **06-03:** Dark mode now has shimmer animations that respect theme
- **06-04:** Form components can use AnimatedPressable for buttons

### Blockers
None

### Testing Notes
- Reanimated requires cache clear on first run: `npx expo start --clear`
- Test skeleton animations in development build, not Expo Go (Moti + New Architecture bug)
- Pre-existing TypeScript errors in app/(tabs) are unrelated to this plan
