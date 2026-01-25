import { View, Text, StyleSheet } from 'react-native';
import { forwardRef } from 'react';

interface ShareCardProps {
  dreamExcerpt: string;
  interpretation: string;
  fidelityLevel?: string;
  date: string;
}

/**
 * Shareable card component for social media.
 * Designed to be captured as an image via react-native-view-shot.
 *
 * IMPORTANT: Must use collapsable={false} on Android for capture to work.
 */
export const ShareCard = forwardRef<View, ShareCardProps>(
  ({ dreamExcerpt, interpretation, fidelityLevel, date }, ref) => {
    return (
      <View
        ref={ref}
        collapsable={false}
        style={styles.card}
      >
        {/* Header with branding */}
        <View style={styles.header}>
          <Text style={styles.logo}>Islamic Dream</Text>
          <Text style={styles.tagline}>Scholarly Dream Interpretation</Text>
        </View>

        {/* Dream excerpt */}
        <View style={styles.dreamSection}>
          <Text style={styles.dreamLabel}>My Dream</Text>
          <Text style={styles.dreamText}>
            "{dreamExcerpt.length > 120
              ? dreamExcerpt.substring(0, 120) + '...'
              : dreamExcerpt}"
          </Text>
        </View>

        {/* Interpretation */}
        <View style={styles.interpretationSection}>
          <Text style={styles.interpretationLabel}>Interpretation</Text>
          <Text style={styles.interpretationText}>
            {interpretation.length > 200
              ? interpretation.substring(0, 200) + '...'
              : interpretation}
          </Text>
        </View>

        {/* Footer with fidelity and date */}
        <View style={styles.footer}>
          {fidelityLevel && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{fidelityLevel}</Text>
            </View>
          )}
          <Text style={styles.date}>{date}</Text>
        </View>

        {/* Watermark */}
        <View style={styles.watermark}>
          <Text style={styles.watermarkText}>islamicdream.app</Text>
        </View>
      </View>
    );
  }
);

ShareCard.displayName = 'ShareCard';

const styles = StyleSheet.create({
  card: {
    width: 350,
    backgroundColor: '#f0fdf4', // green-50
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#bbf7d0', // green-200
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
  },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#166534', // green-800
  },
  tagline: {
    fontSize: 12,
    color: '#15803d', // green-700
    marginTop: 4,
  },
  dreamSection: {
    marginBottom: 16,
  },
  dreamLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dreamText: {
    fontSize: 14,
    color: '#374151', // gray-700
    fontStyle: 'italic',
    lineHeight: 20,
  },
  interpretationSection: {
    marginBottom: 16,
  },
  interpretationLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  interpretationText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  badge: {
    backgroundColor: '#dcfce7', // green-100
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  date: {
    fontSize: 11,
    color: '#9ca3af', // gray-400
  },
  watermark: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#bbf7d0',
  },
  watermarkText: {
    fontSize: 11,
    color: '#15803d',
    fontWeight: '500',
  },
});
