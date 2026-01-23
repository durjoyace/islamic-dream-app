import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  useSubmitDream,
  useSchoolsOfThought,
  useUserProfile,
  useCanInterpret,
} from "@islamic-dream/api-client";
import type { SchoolOfThought } from "@islamic-dream/types";

export default function SubmitDreamScreen() {
  const router = useRouter();
  const { data: schools } = useSchoolsOfThought();
  const { data: profile } = useUserProfile();
  const submitDream = useSubmitDream();
  const { canInterpret, isLoading: creditsLoading, entitlements } = useCanInterpret();

  const [dreamText, setDreamText] = useState("");
  const [context, setContext] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    (profile?.preferred_school as SchoolOfThought) || null
  );
  const [requestReview, setRequestReview] = useState(false);

  // Redirect to purchase screen if user has no credits
  useEffect(() => {
    if (!creditsLoading && !canInterpret) {
      router.push("/purchase" as any);
    }
  }, [creditsLoading, canInterpret, router]);

  // Show loading while checking credits
  if (creditsLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#166534" />
        <Text style={styles.loadingText}>Checking credits...</Text>
      </View>
    );
  }

  // Don't render form if no credits (will redirect)
  if (!canInterpret) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#166534" />
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!dreamText || dreamText.length < 10) {
      Alert.alert("Error", "Please describe your dream in more detail");
      return;
    }

    if (!selectedSchool) {
      Alert.alert("Error", "Please select a school of thought");
      return;
    }

    try {
      const result = await submitDream.mutateAsync({
        dream_text: dreamText,
        context: context || undefined,
        preferred_school: selectedSchool,
        review_requested: requestReview,
      });

      Alert.alert("Success", "Your dream has been submitted!", [
        {
          text: "View Interpretation",
          onPress: () => router.push(`/dreams/${result.id}`),
        },
      ]);

      // Reset form
      setDreamText("");
      setContext("");
    } catch (error) {
      Alert.alert("Error", "Failed to submit dream. Please try again.");
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Share Your Dream</Text>
        <Text style={styles.subtitle}>
          Describe your dream and receive an AI-powered interpretation
        </Text>

        {/* Dream Text */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Describe your dream *</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Share the details of your dream. Include as much detail as you remember..."
            value={dreamText}
            onChangeText={setDreamText}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            placeholderTextColor="#9ca3af"
          />
        </View>

        {/* Context */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Context (optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Any relevant life context..."
            value={context}
            onChangeText={setContext}
            placeholderTextColor="#9ca3af"
          />
        </View>

        {/* School Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>School of Thought *</Text>
          <View style={styles.schoolGrid}>
            {schools?.map((school) => (
              <TouchableOpacity
                key={school.id}
                style={[
                  styles.schoolButton,
                  selectedSchool === school.slug && styles.schoolButtonActive,
                ]}
                onPress={() => setSelectedSchool(school.slug as SchoolOfThought)}
              >
                <Text
                  style={[
                    styles.schoolButtonText,
                    selectedSchool === school.slug &&
                      styles.schoolButtonTextActive,
                  ]}
                >
                  {school.name_en}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Request Review */}
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setRequestReview(!requestReview)}
        >
          <View
            style={[styles.checkbox, requestReview && styles.checkboxChecked]}
          >
            {requestReview && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <View style={styles.checkboxTextContainer}>
            <Text style={styles.checkboxLabel}>Request Scholar Review</Text>
            <Text style={styles.checkboxDescription}>
              A qualified scholar will review the interpretation
            </Text>
          </View>
        </TouchableOpacity>

        {/* Credit Warning */}
        {entitlements?.interpretation_credits === 1 && (
          <View style={styles.creditWarning}>
            <Text style={styles.creditWarningText}>
              This will use your last credit
            </Text>
          </View>
        )}

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            submitDream.isPending && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={submitDream.isPending}
        >
          {submitDream.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Get Interpretation</Text>
          )}
        </TouchableOpacity>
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
    backgroundColor: "#f3f4f6",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6b7280",
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1f2937",
  },
  textArea: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1f2937",
    minHeight: 150,
  },
  schoolGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  schoolButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#d1d5db",
    backgroundColor: "#fff",
  },
  schoolButtonActive: {
    borderColor: "#166534",
    backgroundColor: "#f0fdf4",
  },
  schoolButtonText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  schoolButtonTextActive: {
    color: "#166534",
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 24,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: "#d1d5db",
    borderRadius: 6,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  checkmark: {
    color: "#fff",
    fontWeight: "bold",
  },
  checkboxTextContainer: {
    flex: 1,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  checkboxDescription: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  submitButton: {
    backgroundColor: "#166534",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  creditWarning: {
    backgroundColor: "#fef3c7",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  creditWarningText: {
    color: "#92400e",
    fontSize: 14,
    textAlign: "center",
  },
});
