import React, { useEffect } from 'react';
import { ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  slideFrom?: 'bottom' | 'top' | 'left' | 'right' | 'none';
  slideDistance?: number;
  style?: ViewStyle;
}

/**
 * Wrapper component that fades in its children on mount.
 * Great for list items to create staggered entrance animations.
 *
 * @param delay - Delay before animation starts (ms)
 * @param duration - Animation duration (ms)
 * @param slideFrom - Direction to slide in from
 * @param slideDistance - Distance to slide (default: 20)
 */
export function FadeInView({
  children,
  delay = 0,
  duration = 400,
  slideFrom = 'bottom',
  slideDistance = 20,
  style,
}: FadeInViewProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(
    slideFrom === 'bottom' ? slideDistance : slideFrom === 'top' ? -slideDistance : 0
  );
  const translateX = useSharedValue(
    slideFrom === 'right' ? slideDistance : slideFrom === 'left' ? -slideDistance : 0
  );

  useEffect(() => {
    const timingConfig = {
      duration,
      easing: Easing.out(Easing.cubic),
    };

    opacity.value = withDelay(delay, withTiming(1, timingConfig));
    translateY.value = withDelay(delay, withTiming(0, timingConfig));
    translateX.value = withDelay(delay, withTiming(0, timingConfig));
  }, [delay, duration, opacity, translateY, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
    ],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}
