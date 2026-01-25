import { I18nManager, Alert } from 'react-native';
import * as Updates from 'expo-updates';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RTL_LANGUAGES = ['ar', 'ur'];
const LANGUAGE_STORAGE_KEY = '@islamic_dream_language';

/**
 * Check if a language code requires RTL layout
 */
export function isRTLLanguage(languageCode: string): boolean {
  return RTL_LANGUAGES.includes(languageCode);
}

/**
 * Get current RTL state
 */
export function isRTL(): boolean {
  return I18nManager.isRTL;
}

/**
 * Set language with RTL support.
 * If RTL direction changes, app will reload to apply layout change.
 *
 * @param languageCode - Language code (en, ar, ur)
 * @returns Promise that resolves when language is set (or reloads if RTL changed)
 */
export async function setLanguageWithRTL(languageCode: string): Promise<void> {
  const isRTLLang = isRTLLanguage(languageCode);
  const currentIsRTL = I18nManager.isRTL;

  // Save language preference
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, languageCode);

  // If RTL direction changed, need app reload
  if (isRTLLang !== currentIsRTL) {
    I18nManager.allowRTL(isRTLLang);
    I18nManager.forceRTL(isRTLLang);

    // Show alert before reload
    Alert.alert(
      'Language Changed',
      'The app will restart to apply the new layout direction.',
      [
        {
          text: 'OK',
          onPress: async () => {
            try {
              // Reload app to apply RTL change
              await Updates.reloadAsync();
            } catch (error) {
              // In development, Updates.reloadAsync may fail
              // User needs to manually restart
              Alert.alert(
                'Restart Required',
                'Please close and reopen the app to see the new layout.'
              );
            }
          },
        },
      ]
    );
    return;
  }

  // RTL direction same, no reload needed
}

/**
 * Get saved language preference
 */
export async function getSavedLanguage(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Initialize RTL on app startup based on saved language
 */
export async function initializeRTL(): Promise<void> {
  const savedLanguage = await getSavedLanguage();
  if (savedLanguage) {
    const shouldBeRTL = isRTLLanguage(savedLanguage);
    if (shouldBeRTL !== I18nManager.isRTL) {
      I18nManager.allowRTL(shouldBeRTL);
      I18nManager.forceRTL(shouldBeRTL);
    }
  }
}
