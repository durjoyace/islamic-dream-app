import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  useAuth,
  useUserProfile,
  useUpdateProfile,
  useSchoolsOfThought,
} from "@islamic-dream/api-client";
import { ReferralInvite } from "../../src/components/ReferralInvite";
import { useTheme } from "../../src/providers/ThemeProvider";
import { setLanguageWithRTL } from "../../src/utils/rtl";

const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "ar", name: "Arabic", nativeName: "العربية" },
  { code: "ur", name: "Urdu", nativeName: "اردو" },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const { data: schools } = useSchoolsOfThought();
  const updateProfile = useUpdateProfile();
  const { theme, setTheme } = useTheme();

  const [selectedSchool, setSelectedSchool] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState("en");

  useEffect(() => {
    if (profile) {
      setSelectedSchool(profile.preferred_school_id);
      setSelectedLanguage(profile.preferred_language || "en");
    }
  }, [profile]);

  const handleUpdateSchool = async (schoolId: string | null) => {
    setSelectedSchool(schoolId);
    try {
      await updateProfile.mutateAsync({
        preferred_school_id: schoolId,
      });
    } catch (error) {
      console.error("Failed to update school:", error);
      Alert.alert("Error", "Failed to update school preference");
    }
  };

  const handleUpdateLanguage = async (langCode: string) => {
    setSelectedLanguage(langCode);
    try {
      await updateProfile.mutateAsync({
        preferred_language: langCode,
      });
      // Use RTL-aware language switching
      await setLanguageWithRTL(langCode);
    } catch (error) {
      console.error("Failed to update language:", error);
      Alert.alert("Error", "Failed to update language preference");
    }
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/login");
        },
      },
    ]);
  };

  if (profileLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#166534" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* User Info */}
      <View style={styles.section}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.display_name?.[0]?.toUpperCase() ||
                user?.email?.[0]?.toUpperCase() ||
                "?"}
            </Text>
          </View>
          <Text style={styles.displayName}>
            {profile?.display_name || "User"}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </View>

      {/* Referral Invite */}
      <View style={styles.section}>
        <ReferralInvite />
      </View>

      {/* Preferred School */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred School of Thought</Text>
        <Text style={styles.sectionDescription}>
          Choose your default school for interpretations
        </Text>

        <TouchableOpacity
          style={[
            styles.optionCard,
            selectedSchool === null && styles.optionCardSelected,
          ]}
          onPress={() => handleUpdateSchool(null)}
        >
          <Text
            style={[
              styles.optionText,
              selectedSchool === null && styles.optionTextSelected,
            ]}
          >
            No preference (show all)
          </Text>
          {selectedSchool === null && (
            <Text style={styles.checkmark}>OK</Text>
          )}
        </TouchableOpacity>

        {schools?.map((school) => (
          <TouchableOpacity
            key={school.id}
            style={[
              styles.optionCard,
              selectedSchool === school.id && styles.optionCardSelected,
            ]}
            onPress={() => handleUpdateSchool(school.id)}
          >
            <View style={styles.optionContent}>
              <Text
                style={[
                  styles.optionText,
                  selectedSchool === school.id && styles.optionTextSelected,
                ]}
              >
                {school.name_en}
              </Text>
              {school.name_ar && (
                <Text style={styles.optionSubtext}>{school.name_ar}</Text>
              )}
            </View>
            {selectedSchool === school.id && (
              <Text style={styles.checkmark}>OK</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Language Preference */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Language</Text>
        <Text style={styles.sectionDescription}>
          Choose your preferred display language
        </Text>

        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.code}
            style={[
              styles.optionCard,
              selectedLanguage === lang.code && styles.optionCardSelected,
            ]}
            onPress={() => handleUpdateLanguage(lang.code)}
          >
            <View style={styles.optionContent}>
              <Text
                style={[
                  styles.optionText,
                  selectedLanguage === lang.code && styles.optionTextSelected,
                ]}
              >
                {lang.name}
              </Text>
              <Text style={styles.optionSubtext}>{lang.nativeName}</Text>
            </View>
            {selectedLanguage === lang.code && (
              <Text style={styles.checkmark}>OK</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Theme Preference */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <Text style={styles.sectionDescription}>
          Choose your preferred theme
        </Text>

        {(['light', 'dark', 'system'] as const).map((themeOption) => (
          <TouchableOpacity
            key={themeOption}
            style={[
              styles.optionCard,
              theme === themeOption && styles.optionCardSelected,
            ]}
            onPress={() => setTheme(themeOption)}
          >
            <View style={styles.optionContent}>
              <Text
                style={[
                  styles.optionText,
                  theme === themeOption && styles.optionTextSelected,
                ]}
              >
                {themeOption === 'light' ? 'Light' : themeOption === 'dark' ? 'Dark' : 'System'}
              </Text>
              <Text style={styles.optionSubtext}>
                {themeOption === 'light'
                  ? 'Always use light theme'
                  : themeOption === 'dark'
                  ? 'Always use dark theme'
                  : 'Match device settings'}
              </Text>
            </View>
            {theme === themeOption && (
              <Text style={styles.checkmark}>OK</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>

        <TouchableOpacity
          style={styles.settingsRow}
          onPress={() => router.push("/settings/reminders")}
        >
          <View style={styles.settingsRowContent}>
            <Text style={styles.settingsRowIcon}>B</Text>
            <Text style={styles.settingsRowText}>Daily Reminders</Text>
          </View>
          <Text style={styles.settingsRowArrow}>{">"}</Text>
        </TouchableOpacity>
      </View>

      {/* Account Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>

        <TouchableOpacity style={styles.actionButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Islamic Dream Interpretation</Text>
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  section: {
    backgroundColor: "#fff",
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  avatarContainer: {
    alignItems: "center",
    paddingVertical: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#166534",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  displayName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: "#6b7280",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 16,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: "transparent",
  },
  optionCardSelected: {
    borderColor: "#166534",
    backgroundColor: "#f0fdf4",
  },
  optionContent: {
    flex: 1,
  },
  optionText: {
    fontSize: 16,
    color: "#374151",
  },
  optionTextSelected: {
    color: "#166534",
    fontWeight: "600",
  },
  optionSubtext: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  checkmark: {
    fontSize: 18,
    color: "#166534",
    fontWeight: "bold",
    marginStart: 12,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    marginBottom: 8,
  },
  settingsRowContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingsRowIcon: {
    fontSize: 18,
    marginEnd: 12,
    color: "#166534",
  },
  settingsRowText: {
    fontSize: 16,
    color: "#374151",
  },
  settingsRowArrow: {
    fontSize: 18,
    color: "#9ca3af",
  },
  actionButton: {
    padding: 16,
    backgroundColor: "#fef2f2",
    borderRadius: 12,
    alignItems: "center",
  },
  signOutText: {
    fontSize: 16,
    color: "#dc2626",
    fontWeight: "600",
  },
  footer: {
    alignItems: "center",
    padding: 32,
  },
  footerText: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 4,
  },
  versionText: {
    fontSize: 12,
    color: "#9ca3af",
  },
});
