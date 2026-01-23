import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import {
  useSchoolsOfThought,
  useCompleteOnboarding,
} from "@islamic-dream/api-client";

export default function SchoolScreen() {
  const router = useRouter();
  const { data: schools, isLoading } = useSchoolsOfThought();
  const completeOnboarding = useCompleteOnboarding();
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);

  const handleComplete = async (schoolId: string | null) => {
    try {
      await completeOnboarding.mutateAsync({
        preferredSchool: schoolId ? { id: schoolId } : null,
        preferredLanguage: "en", // Default for now, could add language screen
      });
      router.replace("/(tabs)");
    } catch (err) {
      console.error("Failed to complete onboarding:", err);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Select Your School of Thought</Text>
      <Text style={styles.subtitle}>
        Choose the Islamic tradition you follow for personalized interpretations
      </Text>

      <View style={styles.schools}>
        {schools?.map((school) => (
          <TouchableOpacity
            key={school.id}
            style={[
              styles.schoolCard,
              selectedSchoolId === school.id && styles.schoolCardSelected,
            ]}
            onPress={() => setSelectedSchoolId(school.id)}
          >
            <Text
              style={[
                styles.schoolName,
                selectedSchoolId === school.id && styles.schoolNameSelected,
              ]}
            >
              {school.name_en}
            </Text>
            {school.name_ar && (
              <Text style={styles.schoolArabic}>{school.name_ar}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.button, !selectedSchoolId && styles.buttonDisabled]}
        onPress={() => handleComplete(selectedSchoolId)}
        disabled={!selectedSchoolId || completeOnboarding.isPending}
      >
        {completeOnboarding.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Continue</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.skipButton}
        onPress={() => handleComplete(null)}
        disabled={completeOnboarding.isPending}
      >
        <Text style={styles.skipText}>I prefer general interpretations</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1a1a1a",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  schools: {
    gap: 12,
    marginBottom: 32,
  },
  schoolCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
  },
  schoolCardSelected: {
    borderColor: "#2563eb",
    backgroundColor: "#f0f7ff",
  },
  schoolName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  schoolNameSelected: {
    color: "#2563eb",
  },
  schoolArabic: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  skipButton: {
    alignItems: "center",
    padding: 12,
  },
  skipText: {
    color: "#666",
    fontSize: 14,
  },
});
