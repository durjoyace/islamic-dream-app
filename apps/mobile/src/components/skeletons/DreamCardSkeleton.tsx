import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { Skeleton } from 'moti/skeleton';
import { useColorScheme } from 'nativewind';

/**
 * Skeleton placeholder for dream cards in list views.
 * Matches the layout of actual dream cards.
 */
export function DreamCardSkeleton() {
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
        {/* Dream text lines */}
        <Skeleton colorMode={mode} width="100%" height={16} radius={4} />
        <View style={{ height: 8 }} />
        <Skeleton colorMode={mode} width="85%" height={16} radius={4} />
        <View style={{ height: 16 }} />

        {/* Bottom row: date and status */}
        <View style={styles.bottomRow}>
          <Skeleton colorMode={mode} width={100} height={14} radius={4} />
          <Skeleton colorMode={mode} width={70} height={24} radius={12} />
        </View>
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
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardDark: {
    backgroundColor: '#1f2937',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
