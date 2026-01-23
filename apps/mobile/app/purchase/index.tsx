import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { PurchasesPackage } from 'react-native-purchases';
import {
  getInterpretationPackage,
  purchaseInterpretation,
  restorePurchases,
} from '../../lib/revenuecat';
import { useEntitlements } from '@islamic-dream/api-client';

export default function PurchaseScreen() {
  const router = useRouter();
  const { data: entitlements, refetch } = useEntitlements();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load product info
  useEffect(() => {
    getInterpretationPackage()
      .then(setPkg)
      .catch(err => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const handlePurchase = async () => {
    setIsPurchasing(true);
    setError(null);

    try {
      const result = await purchaseInterpretation();

      if (result.success) {
        // Refresh entitlements from database (webhook will have updated)
        await refetch();

        Alert.alert(
          'Purchase Complete!',
          'Your interpretation credit has been added.',
          [{ text: 'OK', onPress: () => router.push('/dreams/new') }]
        );
      }
      // If not success and no error, user cancelled - do nothing
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    setIsPurchasing(true);
    try {
      await restorePurchases();
      await refetch();
      Alert.alert('Restored', 'Your purchases have been restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setIsPurchasing(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dream Interpretation</Text>

      <View style={styles.card}>
        <Text style={styles.productName}>1 Interpretation Credit</Text>
        <Text style={styles.productDescription}>
          Get a scholarly interpretation of your dream based on Islamic tradition
        </Text>

        <Text style={styles.price}>
          {pkg?.product.priceString || '$4.99'}
        </Text>

        <View style={styles.features}>
          <Text style={styles.feature}>
            AI interpretation grounded in classical scholarship
          </Text>
          <Text style={styles.feature}>
            Citations from Ibn Sirin, Al-Nabulsi, and others
          </Text>
          <Text style={styles.feature}>Tailored to your school of thought</Text>
        </View>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.purchaseButton, isPurchasing && styles.buttonDisabled]}
        onPress={handlePurchase}
        disabled={isPurchasing || !pkg}
      >
        {isPurchasing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.purchaseButtonText}>
            Purchase - {pkg?.product.priceString || '$4.99'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.restoreButton}
        onPress={handleRestore}
        disabled={isPurchasing}
      >
        <Text style={styles.restoreButtonText}>Restore Purchases</Text>
      </TouchableOpacity>

      {entitlements && entitlements.interpretation_credits > 0 && (
        <Text style={styles.creditsInfo}>
          You have {entitlements.interpretation_credits} credit(s) remaining
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
    color: '#1a1a1a',
  },
  card: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  productName: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: '#1a1a1a',
  },
  productDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  price: {
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#2563eb',
    marginBottom: 16,
  },
  features: {
    gap: 8,
  },
  feature: {
    fontSize: 14,
    color: '#444',
    paddingLeft: 20,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    textAlign: 'center',
  },
  purchaseButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  purchaseButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  restoreButton: {
    padding: 12,
    alignItems: 'center',
  },
  restoreButtonText: {
    color: '#2563eb',
    fontSize: 14,
  },
  creditsInfo: {
    textAlign: 'center',
    color: '#666',
    marginTop: 24,
  },
});
