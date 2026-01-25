import React from 'react';
import { Skeleton } from 'moti/skeleton';
import { useColorScheme } from 'nativewind';

interface ThemedSkeletonProps {
  width: number | string;
  height: number;
  radius?: number;
}

/**
 * Theme-aware skeleton component that automatically
 * adjusts colors based on light/dark mode.
 */
export function ThemedSkeleton({
  width,
  height,
  radius = 8,
}: ThemedSkeletonProps) {
  const { colorScheme } = useColorScheme();

  return (
    <Skeleton
      colorMode={colorScheme === 'dark' ? 'dark' : 'light'}
      width={typeof width === 'number' ? width : '100%'}
      height={height}
      radius={radius}
    />
  );
}

/**
 * Spacer component for skeleton layouts.
 * Use to add vertical spacing between skeleton elements.
 */
export function SkeletonSpacer({ height = 8 }: { height?: number }) {
  return <Skeleton height={height} width={0} />;
}
