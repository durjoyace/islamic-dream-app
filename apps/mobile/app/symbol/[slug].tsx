import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { useSymbolBySlug } from "@islamic-dream/api-client";
import type { FidelityLevel } from "@islamic-dream/types";

export default function SymbolDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: symbol, isLoading, error } = useSymbolBySlug(slug);

  const getFidelityColor = (level?: FidelityLevel) => {
    const colors = {
      verified: "#16a34a",
      scholarly: "#2563eb",
      interpreted: "#d97706",
      speculative: "#6b7280",
    };
    return colors[level || "speculative"];
  };

  const getFidelityLabel = (level?: FidelityLevel) => {
    const labels = {
      verified: "Verified from Classical Sources",
      scholarly: "Scholarly Consensus",
      interpreted: "Interpreted",
      speculative: "Speculative",
    };
    return labels[level || "speculative"];
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#166534" />
      </View>
    );
  }

  if (error || !symbol) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>🔍</Text>
        <Text style={styles.errorTitle}>Symbol not found</Text>
        <Text style={styles.errorText}>
          We couldn't find this dream symbol in our database.
        </Text>
      </View>
    );
  }

  const interpretations = symbol.interpretations || [];

  return (
    <>
      <Stack.Screen
        options={{
          title: symbol.name_en,
          headerBackTitle: "Dictionary",
        }}
      />
      <ScrollView style={styles.container}>
        {/* Symbol Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>{symbol.emoji || "🔮"}</Text>
          <Text style={styles.nameEn}>{symbol.name_en}</Text>
          {symbol.name_ar && (
            <Text style={styles.nameAr}>{symbol.name_ar}</Text>
          )}
          {symbol.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{symbol.category}</Text>
            </View>
          )}
        </View>

        {/* Description */}
        {symbol.description && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Overview</Text>
            <Text style={styles.descriptionText}>{symbol.description}</Text>
          </View>
        )}

        {/* Interpretations */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Interpretations</Text>
          <Text style={styles.sectionSubtitle}>
            {interpretations.length} interpretation
            {interpretations.length !== 1 ? "s" : ""} from classical sources
          </Text>
        </View>

        {interpretations.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No interpretations available yet for this symbol.
            </Text>
          </View>
        ) : (
          interpretations.map((interp: any, index: number) => (
            <View key={interp.id || index} style={styles.interpretationCard}>
              {/* Fidelity Badge */}
              <View style={styles.interpretationHeader}>
                <View
                  style={[
                    styles.fidelityBadge,
                    {
                      backgroundColor:
                        getFidelityColor(interp.fidelity_level) + "15",
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.fidelityDot,
                      {
                        backgroundColor: getFidelityColor(interp.fidelity_level),
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.fidelityText,
                      { color: getFidelityColor(interp.fidelity_level) },
                    ]}
                  >
                    {getFidelityLabel(interp.fidelity_level)}
                  </Text>
                </View>
                {interp.school && (
                  <View style={styles.schoolBadge}>
                    <Text style={styles.schoolText}>
                      {interp.school.name_en}
                    </Text>
                  </View>
                )}
              </View>

              {/* Interpretation Text */}
              <Text style={styles.interpretationText}>
                {interp.interpretation_en}
              </Text>
              {interp.interpretation_ar && (
                <Text style={styles.interpretationAr}>
                  {interp.interpretation_ar}
                </Text>
              )}

              {/* Citation */}
              {interp.source && (
                <View style={styles.citation}>
                  <Text style={styles.citationLabel}>Source:</Text>
                  <Text style={styles.citationText}>
                    {interp.source.title_en} by {interp.source.author_en}
                    {interp.page_reference && ` (p. ${interp.page_reference})`}
                  </Text>
                </View>
              )}

              {/* Conditions */}
              {interp.conditions && (
                <View style={styles.conditions}>
                  <Text style={styles.conditionsLabel}>Note:</Text>
                  <Text style={styles.conditionsText}>{interp.conditions}</Text>
                </View>
              )}
            </View>
          ))
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </>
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f3f4f6",
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
  },
  header: {
    backgroundColor: "#fff",
    padding: 24,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  nameEn: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  nameAr: {
    fontSize: 20,
    color: "#6b7280",
    marginBottom: 12,
  },
  categoryBadge: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    color: "#6b7280",
    textTransform: "capitalize",
  },
  card: {
    backgroundColor: "#fff",
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 15,
    color: "#4b5563",
    lineHeight: 22,
  },
  sectionHeader: {
    padding: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: "#fff",
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
  },
  interpretationCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  interpretationHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  fidelityBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  fidelityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  fidelityText: {
    fontSize: 12,
    fontWeight: "500",
  },
  schoolBadge: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  schoolText: {
    fontSize: 12,
    color: "#6b7280",
  },
  interpretationText: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 24,
  },
  interpretationAr: {
    fontSize: 15,
    color: "#6b7280",
    lineHeight: 24,
    marginTop: 8,
    textAlign: "right",
  },
  citation: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  citationLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#9ca3af",
    marginBottom: 2,
  },
  citationText: {
    fontSize: 13,
    color: "#6b7280",
  },
  conditions: {
    marginTop: 12,
    padding: 12,
    backgroundColor: "#fffbeb",
    borderRadius: 8,
  },
  conditionsLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#92400e",
    marginBottom: 2,
  },
  conditionsText: {
    fontSize: 13,
    color: "#a16207",
  },
  bottomPadding: {
    height: 24,
  },
});
