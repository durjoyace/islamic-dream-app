import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useRef, useState } from "react";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { useDreamById } from "@islamic-dream/api-client";
import type { FidelityLevel, Citation } from "@islamic-dream/types";
import { ShareCard } from "../../src/components/ShareCard";
import { InterpretationSkeleton } from "../../src/components/skeletons";
import { FadeInView, AnimatedPressable } from "../../src/components/animations";
import { useTheme } from "../../src/providers/ThemeProvider";

export default function DreamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: dream, isLoading, error } = useDreamById(id);
  const { resolvedTheme } = useTheme();
  const shareCardRef = useRef<View>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [citationsExpanded, setCitationsExpanded] = useState(false);

  const handleShare = async () => {
    if (!dream?.ai_interpretation || !shareCardRef.current) return;

    try {
      setIsSharing(true);

      // Capture the share card as an image
      const uri = await captureRef(shareCardRef, {
        format: "png",
        quality: 1,
      });

      // Check if sharing is available
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(
          "Sharing not available",
          "Sharing is not available on this device"
        );
        return;
      }

      // Share the image
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: "Share Dream Interpretation",
      });
    } catch (error) {
      console.error("Share failed:", error);
      Alert.alert("Share Failed", "Unable to share. Please try again.");
    } finally {
      setIsSharing(false);
    }
  };

  const getFidelityColor = (level?: FidelityLevel) => {
    const colors = {
      verified: "#16a34a",
      scholarly: "#2563eb",
      interpreted: "#d97706",
      speculative: "#6b7280",
    };
    return colors[level || "speculative"];
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      approved: "#16a34a",
      revised: "#16a34a",
      in_review: "#3b82f6",
      rejected: "#dc2626",
      pending: "#d97706",
    };
    return colors[status] || "#6b7280";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <View style={[
        styles.container,
        resolvedTheme === 'dark' && styles.containerDark,
      ]}>
        <View style={{ padding: 16 }}>
          <InterpretationSkeleton />
          <View style={{ height: 16 }} />
          <InterpretationSkeleton />
        </View>
      </View>
    );
  }

  if (error || !dream) {
    return (
      <View style={[
        styles.errorContainer,
        resolvedTheme === 'dark' && styles.containerDark,
      ]}>
        <Text style={styles.errorIcon}>O</Text>
        <Text style={[
          styles.errorTitle,
          resolvedTheme === 'dark' && styles.textDark,
        ]}>
          Dream not found
        </Text>
        <Text style={[
          styles.errorText,
          resolvedTheme === 'dark' && styles.textSecondaryDark,
        ]}>
          The dream you're looking for doesn't exist or has been removed.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const citations = (dream.citations as Citation[]) || [];

  return (
    <>
      <Stack.Screen
        options={{
          title: "Dream Details",
          headerBackTitle: "Back",
        }}
      />
      <ScrollView style={[
        styles.container,
        resolvedTheme === 'dark' && styles.containerDark,
      ]}>
        {/* Status and Date */}
        <View style={styles.metaRow}>
          <Text style={[
            styles.date,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {formatDate(dream.created_at)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  getStatusColor(dream.review_status) + "20",
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(dream.review_status) },
              ]}
            >
              {dream.review_status.replace("_", " ")}
            </Text>
          </View>
        </View>

        {/* Dream Text */}
        <FadeInView delay={0}>
          <View style={[
            styles.card,
            resolvedTheme === 'dark' && styles.cardDark,
          ]}>
            <Text style={[
              styles.cardTitle,
              resolvedTheme === 'dark' && styles.textDark,
            ]}>
              Your Dream
            </Text>
            <Text style={[
              styles.dreamText,
              resolvedTheme === 'dark' && styles.textDark,
            ]}>
              {dream.dream_text}
            </Text>
            {dream.context && (
              <View style={[
                styles.contextBox,
                resolvedTheme === 'dark' && styles.contextBoxDark,
              ]}>
                <Text style={[
                  styles.contextLabel,
                  resolvedTheme === 'dark' && styles.textSecondaryDark,
                ]}>
                  Context provided:
                </Text>
                <Text style={[
                  styles.contextText,
                  resolvedTheme === 'dark' && styles.textSecondaryDark,
                ]}>
                  {dream.context}
                </Text>
              </View>
            )}
          </View>
        </FadeInView>

        {/* AI Interpretation */}
        {dream.ai_interpretation && (
          <FadeInView delay={100}>
            <View style={[
              styles.card,
              resolvedTheme === 'dark' && styles.cardDark,
            ]}>
              <View style={styles.cardHeader}>
                <Text style={[
                  styles.cardTitle,
                  resolvedTheme === 'dark' && styles.textDark,
                ]}>
                  Interpretation
                </Text>
                {dream.fidelity_level && (
                  <View
                    style={[
                      styles.fidelityBadge,
                      {
                        backgroundColor:
                          getFidelityColor(dream.fidelity_level as FidelityLevel) + "20",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fidelityText,
                        {
                          color: getFidelityColor(
                            dream.fidelity_level as FidelityLevel
                          ),
                        },
                      ]}
                    >
                      {dream.fidelity_level}
                      {dream.fidelity_score && ` (${dream.fidelity_score}%)`}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={[
                styles.interpretationText,
                resolvedTheme === 'dark' && styles.textDark,
              ]}>
                {dream.ai_interpretation}
              </Text>

              {/* Citations - Expandable */}
              {citations.length > 0 && (
                <View style={styles.citationsContainer}>
                  <AnimatedPressable
                    style={styles.citationsHeader}
                    onPress={() => setCitationsExpanded(!citationsExpanded)}
                  >
                    <Text style={[
                      styles.citationsTitle,
                      resolvedTheme === 'dark' && styles.textSecondaryDark,
                    ]}>
                      Sources ({citations.length})
                    </Text>
                    <Text style={[
                      styles.expandIcon,
                      resolvedTheme === 'dark' && styles.textSecondaryDark,
                    ]}>
                      {citationsExpanded ? 'Hide' : 'Show'}
                    </Text>
                  </AnimatedPressable>

                  {citationsExpanded && (
                    <FadeInView slideFrom="top" slideDistance={10}>
                      {citations.map((citation, index) => (
                        <View key={index} style={styles.citation}>
                          <Text style={[
                            styles.citationNumber,
                            resolvedTheme === 'dark' && styles.textTertiaryDark,
                          ]}>
                            [{index + 1}]
                          </Text>
                          <View style={styles.citationContent}>
                            <Text style={[
                              styles.citationTitleText,
                              resolvedTheme === 'dark' && styles.textDark,
                            ]}>
                              {citation.source_title}
                            </Text>
                            <Text style={[
                              styles.citationAuthor,
                              resolvedTheme === 'dark' && styles.textSecondaryDark,
                            ]}>
                              by {citation.author}
                            </Text>
                            {citation.page && (
                              <Text style={[
                                styles.citationPage,
                                resolvedTheme === 'dark' && styles.textTertiaryDark,
                              ]}>
                                Page {citation.page}
                              </Text>
                            )}
                            {citation.quote && (
                              <Text style={[
                                styles.citationQuote,
                                resolvedTheme === 'dark' && styles.citationQuoteDark,
                              ]}>
                                "{citation.quote}"
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </FadeInView>
                  )}
                </View>
              )}

              {/* Share Button */}
              <AnimatedPressable
                onPress={handleShare}
                disabled={isSharing}
                style={[
                  styles.shareButton,
                  isSharing && styles.shareButtonDisabled,
                  resolvedTheme === 'dark' && styles.shareButtonDark,
                ]}
              >
                <Text style={[
                  styles.shareButtonText,
                  resolvedTheme === 'dark' && styles.shareButtonTextDark,
                ]}>
                  {isSharing ? "Sharing..." : "Share Interpretation"}
                </Text>
              </AnimatedPressable>
            </View>
          </FadeInView>
        )}

        {/* Scholar Review */}
        {dream.scholar_notes && (
          <FadeInView delay={200}>
            <View style={[
              styles.card,
              resolvedTheme === 'dark' && styles.cardDark,
            ]}>
              <Text style={[
                styles.cardTitle,
                resolvedTheme === 'dark' && styles.textDark,
              ]}>
                Scholar Notes
              </Text>
              <Text style={[
                styles.scholarNotes,
                resolvedTheme === 'dark' && styles.textSecondaryDark,
              ]}>
                {dream.scholar_notes}
              </Text>
            </View>
          </FadeInView>
        )}

        {/* Revised Interpretation */}
        {dream.revised_interpretation && (
          <FadeInView delay={300}>
            <View style={[styles.card, styles.revisedCard, resolvedTheme === 'dark' && styles.cardDark]}>
              <Text style={[styles.cardTitle, { color: resolvedTheme === 'dark' ? '#22c55e' : '#166534' }]}>
                Scholar's Revised Interpretation
              </Text>
              <Text style={[
                styles.interpretationText,
                resolvedTheme === 'dark' && styles.textDark,
              ]}>
                {dream.revised_interpretation}
              </Text>
            </View>
          </FadeInView>
        )}

        {/* Waiting for Review */}
        {dream.review_status === "pending" && (
          <FadeInView delay={200}>
            <View style={[
              styles.pendingCard,
              resolvedTheme === 'dark' && styles.pendingCardDark,
            ]}>
              <Text style={styles.pendingIcon}>T</Text>
              <Text style={[
                styles.pendingTitle,
                resolvedTheme === 'dark' && styles.pendingTitleDark,
              ]}>
                Awaiting Review
              </Text>
              <Text style={[
                styles.pendingText,
                resolvedTheme === 'dark' && styles.pendingTextDark,
              ]}>
                A qualified scholar will review this interpretation soon.
              </Text>
            </View>
          </FadeInView>
        )}

        <View style={styles.bottomPadding} />

        {/* Hidden share card for capture - positioned off-screen */}
        {dream.ai_interpretation && (
          <View style={styles.shareCardContainer}>
            <ShareCard
              ref={shareCardRef}
              dreamExcerpt={dream.dream_text}
              interpretation={dream.ai_interpretation}
              fidelityLevel={dream.fidelity_level || undefined}
              date={new Date(dream.created_at).toLocaleDateString()}
            />
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  containerDark: {
    backgroundColor: "#111827",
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
    color: "#9ca3af",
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
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: "#166534",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  date: {
    fontSize: 14,
    color: "#6b7280",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardDark: {
    backgroundColor: "#1f2937",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 12,
  },
  dreamText: {
    fontSize: 16,
    color: "#374151",
    lineHeight: 24,
  },
  contextBox: {
    marginTop: 16,
    padding: 12,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
  },
  contextBoxDark: {
    backgroundColor: "#374151",
  },
  contextLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#6b7280",
    marginBottom: 4,
  },
  contextText: {
    fontSize: 14,
    color: "#4b5563",
  },
  fidelityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  fidelityText: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  interpretationText: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 24,
  },
  citationsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  citationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  citationsTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
  },
  expandIcon: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  citation: {
    flexDirection: "row",
    marginBottom: 12,
  },
  citationNumber: {
    fontSize: 12,
    color: "#9ca3af",
    width: 28,
  },
  citationContent: {
    flex: 1,
  },
  citationTitleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  citationAuthor: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  citationPage: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  citationQuote: {
    fontSize: 13,
    color: '#6b7280',
    fontStyle: 'italic',
    marginTop: 8,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#e5e7eb',
  },
  citationQuoteDark: {
    color: '#9ca3af',
    borderLeftColor: '#4b5563',
  },
  scholarNotes: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 24,
    fontStyle: "italic",
  },
  revisedCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#166534",
  },
  pendingCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 24,
    backgroundColor: "#fef3c7",
    borderRadius: 12,
    alignItems: "center",
  },
  pendingCardDark: {
    backgroundColor: "#422006",
  },
  pendingIcon: {
    fontSize: 32,
    marginBottom: 8,
    color: "#92400e",
  },
  pendingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#92400e",
    marginBottom: 4,
  },
  pendingTitleDark: {
    color: "#fbbf24",
  },
  pendingText: {
    fontSize: 14,
    color: "#a16207",
    textAlign: "center",
  },
  pendingTextDark: {
    color: "#fcd34d",
  },
  bottomPadding: {
    height: 24,
  },
  shareButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: "#dcfce7",
    borderRadius: 8,
    alignItems: "center",
  },
  shareButtonDark: {
    backgroundColor: "#14532d",
  },
  shareButtonDisabled: {
    opacity: 0.6,
  },
  shareButtonText: {
    color: "#166534",
    fontWeight: "600",
    fontSize: 14,
  },
  shareButtonTextDark: {
    color: "#86efac",
  },
  shareCardContainer: {
    position: "absolute",
    left: -1000,
    top: 0,
  },
  textDark: {
    color: '#f9fafb',
  },
  textSecondaryDark: {
    color: '#9ca3af',
  },
  textTertiaryDark: {
    color: '#6b7280',
  },
});
