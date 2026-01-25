import { View, Text, Pressable, Share, StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { useReferralCode, getReferralLink } from '@islamic-dream/api-client';

export function ReferralInvite() {
  const { data: referralData, isLoading } = useReferralCode();
  const [copied, setCopied] = useState(false);

  if (isLoading || !referralData) return null;

  const link = getReferralLink(referralData.code);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join me on Islamic Dream Interpretation! Use my code ${referralData.code} to get a free interpretation. ${link}`,
      });
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Invite Friends</Text>
      <Text style={styles.description}>
        Share your code and you both get a free interpretation!
      </Text>

      {/* Code display */}
      <View style={styles.codeContainer}>
        <Text style={styles.code}>{referralData.code}</Text>
      </View>

      {/* Action buttons */}
      <View style={styles.buttonRow}>
        <Pressable onPress={handleCopy} style={styles.copyButton}>
          <Text style={styles.copyButtonText}>
            {copied ? 'Copied!' : 'Copy Link'}
          </Text>
        </Pressable>
        <Pressable onPress={handleShare} style={styles.shareButton}>
          <Text style={styles.shareButtonText}>Share</Text>
        </Pressable>
      </View>

      {/* Stats */}
      {referralData.total_referrals > 0 && (
        <Text style={styles.stats}>
          {referralData.successful_referrals} friends joined,{' '}
          {referralData.total_referrals - referralData.successful_referrals} pending
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f0fdf4', // primary-50
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#166534', // primary-800
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#15803d', // primary-600
    marginBottom: 12,
  },
  codeContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  code: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    color: '#15803d', // primary-700
    letterSpacing: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  copyButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#86efac', // primary-300
    borderRadius: 8,
    paddingVertical: 10,
  },
  copyButtonText: {
    textAlign: 'center',
    color: '#15803d', // primary-700
    fontSize: 14,
    fontWeight: '500',
  },
  shareButton: {
    flex: 1,
    backgroundColor: '#16a34a', // primary-600
    borderRadius: 8,
    paddingVertical: 10,
  },
  shareButtonText: {
    textAlign: 'center',
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  stats: {
    color: '#22c55e', // primary-500
    fontSize: 12,
    marginTop: 12,
    textAlign: 'center',
  },
});
