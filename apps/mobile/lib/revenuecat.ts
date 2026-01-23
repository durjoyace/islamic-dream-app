import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, {
  LOG_LEVEL,
  PurchasesPackage,
  CustomerInfo,
  PurchasesError,
} from 'react-native-purchases';

// Environment variables for platform-specific API keys
const REVENUECAT_IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY;
const REVENUECAT_ANDROID_KEY = process.env.EXPO_PUBLIC_RC_ANDROID_KEY;

/**
 * Hook to initialize RevenueCat SDK on app startup.
 * Call this in root _layout.tsx.
 */
export function useRevenueCatInit() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        // Enable verbose logging in dev
        if (__DEV__) {
          Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
        }

        const apiKey = Platform.OS === 'ios'
          ? REVENUECAT_IOS_KEY
          : REVENUECAT_ANDROID_KEY;

        if (!apiKey) {
          console.warn('RevenueCat API key not configured for', Platform.OS);
          setIsReady(true); // Continue without purchases in dev
          return;
        }

        await Purchases.configure({ apiKey });
        setIsReady(true);
      } catch (err) {
        console.error('RevenueCat init failed:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize purchases');
        setIsReady(true); // Don't block app on purchase init failure
      }
    };

    init();
  }, []);

  return { isReady, error };
}

/**
 * Get available interpretation credit package from offerings.
 */
export async function getInterpretationPackage(): Promise<PurchasesPackage | null> {
  try {
    const offerings = await Purchases.getOfferings();

    // Look for interpretation credit package in current offering
    const pkg = offerings.current?.availablePackages.find(
      p => p.identifier === '$rc_interpretation' ||
           p.product.identifier.includes('interpretation')
    );

    return pkg || null;
  } catch (err) {
    console.error('Failed to get offerings:', err);
    return null;
  }
}

/**
 * Purchase an interpretation credit.
 * Returns true if successful, false if user cancelled.
 * Throws on error.
 */
export async function purchaseInterpretation(): Promise<{
  success: boolean;
  customerInfo?: CustomerInfo;
}> {
  const pkg = await getInterpretationPackage();

  if (!pkg) {
    throw new Error('Interpretation credit not available');
  }

  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return { success: true, customerInfo };
  } catch (err) {
    const purchaseErr = err as PurchasesError;

    // User cancelled - not an error
    if (purchaseErr.userCancelled) {
      return { success: false };
    }

    throw err;
  }
}

/**
 * Restore previous purchases.
 */
export async function restorePurchases(): Promise<CustomerInfo> {
  return Purchases.restorePurchases();
}

/**
 * Identify user with RevenueCat (call after auth).
 */
export async function identifyUser(userId: string): Promise<void> {
  await Purchases.logIn(userId);
}
