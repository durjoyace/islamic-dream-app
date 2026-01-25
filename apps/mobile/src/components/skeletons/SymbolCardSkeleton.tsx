import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { Skeleton } from 'moti/skeleton';
import { useColorScheme } from 'nativewind';

/**
 * Skeleton placeholder for symbol cards in dictionary view.
 */
export function SymbolCardSkeleton() {
  const { colorScheme } = useColorScheme();
  const mode = colorScheme === 'dark' ? 'dark' : 'light';

  return (
    <MotiView
      from={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ opacity: { type: 'timing', duration: 300 } }}
      style={[
        styles.card,
        colorScheme === 'dark' && styles.cardDark,
      ]}
    >
      <Skeleton.Group show>
        {/* Symbol name */}
        <Skeleton colorMode={mode} width="60%" height={20} radius={4} />
        <View style={{ height: 6 }} />

        {/* Arabic name */}
        <Skeleton colorMode={mode} width="40%" height={16} radius={4} />
        <View style={{ height: 12 }} />

        {/* Category badge */}
        <Skeleton colorMode={mode} width={80} height={24} radius={12} />
        <View style={{ height: 12 }} />

        {/* Description lines */}
        <Skeleton colorMode={mode} width="100%" height={14} radius={4} />
        <View style={{ height: 6 }} />
        <Skeleton colorMode={mode} width="75%" height={14} radius={4} />
      </Skeleton.Group>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardDark: {
    backgroundColor: '#1f2937',
  },
});
