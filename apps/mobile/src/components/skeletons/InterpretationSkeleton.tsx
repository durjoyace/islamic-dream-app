import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { Skeleton } from 'moti/skeleton';
import { useColorScheme } from 'nativewind';

/**
 * Skeleton placeholder for interpretation detail view.
 */
export function InterpretationSkeleton() {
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
        {/* Header badges */}
        <View style={styles.headerRow}>
          <Skeleton colorMode={mode} width={90} height={26} radius={13} />
          <Skeleton colorMode={mode} width={70} height={26} radius={13} />
        </View>
        <View style={{ height: 16 }} />

        {/* Interpretation text lines */}
        <Skeleton colorMode={mode} width="100%" height={16} radius={4} />
        <View style={{ height: 8 }} />
        <Skeleton colorMode={mode} width="100%" height={16} radius={4} />
        <View style={{ height: 8 }} />
        <Skeleton colorMode={mode} width="100%" height={16} radius={4} />
        <View style={{ height: 8 }} />
        <Skeleton colorMode={mode} width="65%" height={16} radius={4} />
        <View style={{ height: 20 }} />

        {/* Citation section */}
        <View style={[styles.divider, colorScheme === 'dark' && styles.dividerDark]} />
        <View style={{ height: 12 }} />
        <Skeleton colorMode={mode} width={80} height={12} radius={4} />
        <View style={{ height: 8 }} />
        <Skeleton colorMode={mode} width="80%" height={12} radius={4} />
      </Skeleton.Group>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardDark: {
    backgroundColor: '#1f2937',
  },
  headerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerDark: {
    backgroundColor: '#374151',
  },
});
