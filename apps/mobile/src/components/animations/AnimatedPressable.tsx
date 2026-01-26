import React from 'react';
import { Pressable, PressableProps, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

const AnimatedPressableView = Animated.createAnimatedComponent(Pressable);

interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  scaleValue?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Pressable component with spring scale animation feedback.
 * Use this for buttons, cards, and interactive list items.
 *
 * @param scaleValue - How much to scale down on press (default: 0.97)
 */
export function AnimatedPressable({
  children,
  onPress,
  scaleValue = 0.97,
  style,
  disabled,
  ...props
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressableView
      onPressIn={() => {
        if (!disabled) {
          scale.value = withSpring(scaleValue, {
            damping: 15,
            stiffness: 400,
          });
        }
      }}
      onPressOut={() => {
        scale.value = withSpring(1, {
          damping: 15,
          stiffness: 400,
        });
      }}
      onPress={onPress}
      disabled={disabled}
      style={[animatedStyle, style]}
      {...props}
    >
      {children}
    </AnimatedPressableView>
  );
}
