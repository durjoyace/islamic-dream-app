import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { useSymbolBySlug } from "@islamic-dream/api-client";
import type { FidelityLevel } from "@islamic-dream/types";
import { InterpretationSkeleton } from "../../src/components/skeletons";
import { FadeInView, AnimatedPressable } from "../../src/components/animations";
import { useTheme } from "../../src/providers/ThemeProvider";

interface GroupedInterpretations {
  schoolName: string;
  schoolNameAr?: string;
  interpretations: any[];
}

function groupBySchool(interpretations: any[]): GroupedInterpretations[] {
  const groups: Map<string, GroupedInterpretations> = new Map();

  interpretations.forEach((interp) => {
    const schoolId = interp.school?.id || 'general';
    const schoolName = interp.school?.name_en || 'General';
    const schoolNameAr = interp.school?.name_ar;

    if (!groups.has(schoolId)) {
      groups.set(schoolId, {
        schoolName,
        schoolNameAr,
        interpretations: [],
      });
    }
    groups.get(schoolId)!.interpretations.push(interp);
  });

  return Array.from(groups.values());
}

export default function SymbolDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: symbol, isLoading, error } = useSymbolBySlug(slug);
  const { resolvedTheme } = useTheme();
  const [expandedSchools, setExpandedSchools] = useState<Set<string>>(new Set());

  const toggleSchool = (schoolName: string) => {
    setExpandedSchools((prev) => {
      const next = new Set(prev);
      if (next.has(schoolName)) {
        next.delete(schoolName);
      } else {
        next.add(schoolName);
      }
      return next;
    });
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
      <View style={[
        styles.container,
        resolvedTheme === 'dark' && styles.containerDark,
      ]}>
        <View style={styles.skeletonHeader}>
          <InterpretationSkeleton />
        </View>
        <View style={{ padding: 16 }}>
          <InterpretationSkeleton />
          <View style={{ height: 16 }} />
          <InterpretationSkeleton />
        </View>
      </View>
    );
  }

  if (error || !symbol) {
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
          Symbol not found
        </Text>
        <Text style={[
          styles.errorText,
          resolvedTheme === 'dark' && styles.textSecondaryDark,
        ]}>
          We couldn't find this dream symbol in our database.
        </Text>
      </View>
    );
  }

  const interpretations = symbol.interpretations || [];
  const groupedInterpretations = groupBySchool(interpretations);

  return (
    <>
      <Stack.Screen
        options={{
          title: symbol.name_en,
          headerBackTitle: "Dictionary",
        }}
      />
      <ScrollView style={[
        styles.container,
        resolvedTheme === 'dark' && styles.containerDark,
      ]}>
        {/* Symbol Header */}
        <View style={[
          styles.header,
          resolvedTheme === 'dark' && styles.headerDark,
        ]}>
          <Text style={styles.emoji}>{symbol.emoji || "O"}</Text>
          <Text style={[
            styles.nameEn,
            resolvedTheme === 'dark' && styles.textDark,
          ]}>
            {symbol.name_en}
          </Text>
          {symbol.name_ar && (
            <Text style={[
              styles.nameAr,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              {symbol.name_ar}
            </Text>
          )}
          {symbol.category && (
            <View style={[
              styles.categoryBadge,
              resolvedTheme === 'dark' && styles.categoryBadgeDark,
            ]}>
              <Text style={[
                styles.categoryText,
                resolvedTheme === 'dark' && styles.textSecondaryDark,
              ]}>
                {symbol.category}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        {symbol.description && (
          <View style={[
            styles.card,
            resolvedTheme === 'dark' && styles.cardDark,
          ]}>
            <Text style={[
              styles.cardTitle,
              resolvedTheme === 'dark' && styles.textDark,
            ]}>
              Overview
            </Text>
            <Text style={[
              styles.descriptionText,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              {symbol.description}
            </Text>
          </View>
        )}

        {/* Interpretations by School */}
        <View style={styles.sectionHeader}>
          <Text style={[
            styles.sectionTitle,
            resolvedTheme === 'dark' && styles.textDark,
          ]}>
            Interpretations by School
          </Text>
          <Text style={[
            styles.sectionSubtitle,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {interpretations.length} interpretation{interpretations.length !== 1 ? 's' : ''} from{' '}
            {groupedInterpretations.length} school{groupedInterpretations.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {interpretations.length === 0 ? (
          <View style={[
            styles.emptyCard,
            resolvedTheme === 'dark' && styles.cardDark,
          ]}>
            <Text style={[
              styles.emptyText,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              No interpretations available yet for this symbol.
            </Text>
          </View>
        ) : (
          groupedInterpretations.map((group, groupIndex) => (
            <FadeInView key={group.schoolName} delay={groupIndex * 100}>
              <View style={[
                styles.schoolSection,
                resolvedTheme === 'dark' && styles.cardDark,
              ]}>
                {/* School Header - Expandable */}
                <AnimatedPressable
                  style={styles.schoolHeader}
                  onPress={() => toggleSchool(group.schoolName)}
                >
                  <View style={styles.schoolInfo}>
                    <Text style={[
                      styles.schoolName,
                      resolvedTheme === 'dark' && styles.textDark,
                    ]}>
                      {group.schoolName}
                    </Text>
                    {group.schoolNameAr && (
                      <Text style={[
                        styles.schoolNameAr,
                        resolvedTheme === 'dark' && styles.textSecondaryDark,
                      ]}>
                        {group.schoolNameAr}
                      </Text>
                    )}
                  </View>
                  <View style={styles.schoolMeta}>
                    <Text style={styles.interpretationCount}>
                      {group.interpretations.length}
                    </Text>
                    <Text style={[
                      styles.expandIcon,
                      resolvedTheme === 'dark' && styles.textSecondaryDark,
                    ]}>
                      {expandedSchools.has(group.schoolName) ? 'v' : '>'}
                    </Text>
                  </View>
                </AnimatedPressable>

                {/* Interpretations (collapsible) */}
                {(expandedSchools.has(group.schoolName) || groupedInterpretations.length === 1) && (
                  <View style={styles.interpretationsList}>
                    {group.interpretations.map((interp: any, index: number) => (
                      <View
                        key={interp.id || index}
                        style={[
                          styles.interpretationCard,
                          index > 0 && styles.interpretationCardBorder,
                          index > 0 && resolvedTheme === 'dark' && styles.interpretationCardBorderDark,
                        ]}
                      >
                        {/* Fidelity Badge */}
                        <View
                          style={[
                            styles.fidelityBadge,
                            { backgroundColor: getFidelityColor(interp.fidelity_level) + '15' },
                          ]}
                        >
                          <View
                            style={[
                              styles.fidelityDot,
                              { backgroundColor: getFidelityColor(interp.fidelity_level) },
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

                        {/* Interpretation Text */}
                        <Text style={[
                          styles.interpretationText,
                          resolvedTheme === 'dark' && styles.textDark,
                        ]}>
                          {interp.interpretation_en}
                        </Text>
                        {interp.interpretation_ar && (
                          <Text style={[
                            styles.interpretationAr,
                            resolvedTheme === 'dark' && styles.textSecondaryDark,
                          ]}>
                            {interp.interpretation_ar}
                          </Text>
                        )}

                        {/* Source Citation */}
                        {interp.source && (
                          <View style={styles.citation}>
                            <Text style={styles.citationLabel}>Source:</Text>
                            <Text style={[
                              styles.citationText,
                              resolvedTheme === 'dark' && styles.textSecondaryDark,
                            ]}>
                              {interp.source.title_en} by {interp.source.author_en}
                              {interp.page_reference && ` (p. ${interp.page_reference})`}
                            </Text>
                          </View>
                        )}

                        {/* Conditions */}
                        {interp.conditions && (
                          <View style={[
                            styles.conditions,
                            resolvedTheme === 'dark' && styles.conditionsDark,
                          ]}>
                            <Text style={[
                              styles.conditionsLabel,
                              resolvedTheme === 'dark' && styles.conditionsLabelDark,
                            ]}>
                              Note:
                            </Text>
                            <Text style={[
                              styles.conditionsText,
                              resolvedTheme === 'dark' && styles.conditionsTextDark,
                            ]}>
                              {interp.conditions}
                            </Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </FadeInView>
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
  },
  header: {
    backgroundColor: "#fff",
    padding: 24,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  headerDark: {
    backgroundColor: "#1f2937",
    borderBottomColor: "#374151",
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
  categoryBadgeDark: {
    backgroundColor: "#374151",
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
  cardDark: {
    backgroundColor: "#1f2937",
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
  schoolSection: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  schoolHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  schoolInfo: {
    flex: 1,
  },
  schoolName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  schoolNameAr: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  schoolMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  interpretationCount: {
    backgroundColor: '#f0fdf4',
    color: '#166534',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  expandIcon: {
    fontSize: 16,
    color: '#9ca3af',
  },
  interpretationsList: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  interpretationCard: {
    paddingTop: 0,
  },
  interpretationCardBorder: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    marginTop: 16,
    paddingTop: 16,
  },
  interpretationCardBorderDark: {
    borderTopColor: '#374151',
  },
  fidelityBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 12,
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
  conditionsDark: {
    backgroundColor: "#422006",
  },
  conditionsLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#92400e",
    marginBottom: 2,
  },
  conditionsLabelDark: {
    color: "#fbbf24",
  },
  conditionsText: {
    fontSize: 13,
    color: "#a16207",
  },
  conditionsTextDark: {
    color: "#fcd34d",
  },
  bottomPadding: {
    height: 24,
  },
  skeletonHeader: {
    padding: 16,
  },
  textDark: {
    color: '#f9fafb',
  },
  textSecondaryDark: {
    color: '#9ca3af',
  },
});
