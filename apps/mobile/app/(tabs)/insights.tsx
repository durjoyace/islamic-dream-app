import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import {
  usePatternInsights,
  useProgressData,
  useStreaks,
} from "@islamic-dream/api-client";
import { PatternChart } from "../../src/components/PatternChart";

type Period = "week" | "month" | "year";

const PERIOD_OPTIONS: { key: Period; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

export default function InsightsScreen() {
  const [period, setPeriod] = useState<Period>("month");

  const {
    data: patterns,
    isLoading: patternsLoading,
    refetch: refetchPatterns,
  } = usePatternInsights();
  const {
    data: progress,
    isLoading: progressLoading,
    refetch: refetchProgress,
  } = useProgressData(period);
  const { data: streaks, isLoading: streaksLoading } = useStreaks();

  const isLoading = patternsLoading || progressLoading || streaksLoading;
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchPatterns(), refetchProgress()]);
    setRefreshing(false);
  };

  // Format timeline period for display
  const formatPeriodLabel = (periodStr: string) => {
    const date = new Date(periodStr);
    if (period === "week") {
      return date.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
    } else if (period === "month") {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } else {
      return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    }
  };

  if (isLoading && !patterns && !progress) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#166534" />
        <Text style={styles.loadingText}>Loading insights...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#166534"
        />
      }
    >
      {/* Streak Achievement Banner */}
      {streaks && streaks.longest_streak > 0 && (
        <View style={styles.achievementBanner}>
          <Text style={styles.achievementIcon}>*</Text>
          <View style={styles.achievementText}>
            <Text style={styles.achievementTitle}>Longest Streak</Text>
            <Text style={styles.achievementValue}>
              {streaks.longest_streak} day{streaks.longest_streak !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>
      )}

      {/* Progress Overview */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Journey</Text>

        {/* Period Selector */}
        <View style={styles.periodSelector}>
          {PERIOD_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.periodButton,
                period === option.key && styles.periodButtonActive,
              ]}
              onPress={() => setPeriod(option.key)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  period === option.key && styles.periodButtonTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{progress?.total_dreams || 0}</Text>
            <Text style={styles.statLabel}>Total Dreams</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#3b82f6" }]}>
              {progress?.period_dreams || 0}
            </Text>
            <Text style={styles.statLabel}>This {period}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#f59e0b" }]}>
              {streaks?.current_streak || 0}
            </Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>

        {/* Timeline */}
        {progress?.timeline && progress.timeline.length > 0 && (
          <View style={styles.timelineContainer}>
            <Text style={styles.subsectionTitle}>Activity Timeline</Text>
            <View style={styles.timeline}>
              {progress.timeline.map((entry, index) => {
                const maxCount = Math.max(
                  ...progress.timeline.map((t) => t.count),
                  1
                );
                const heightPercent = (entry.count / maxCount) * 100;
                return (
                  <View key={index} style={styles.timelineBar}>
                    <View style={styles.barWrapper}>
                      <View
                        style={[
                          styles.barFill,
                          { height: `${Math.max(heightPercent, 5)}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.timelineLabel}>
                      {formatPeriodLabel(entry.period)}
                    </Text>
                    <Text style={styles.timelineCount}>{entry.count}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Empty State for Timeline */}
        {(!progress?.timeline || progress.timeline.length === 0) && (
          <View style={styles.emptyTimeline}>
            <Text style={styles.emptyText}>No activity this {period}</Text>
            <Text style={styles.emptySubtext}>
              Submit dreams to see your progress
            </Text>
          </View>
        )}
      </View>

      {/* Recurring Symbols Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recurring Symbols</Text>
        <Text style={styles.sectionSubtitle}>
          Symbols that appear frequently in your dreams
          {patterns?.period_days && ` (last ${patterns.period_days} days)`}
        </Text>

        <View style={styles.chartContainer}>
          <PatternChart symbols={patterns?.top_symbols || []} />
        </View>
      </View>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoIcon}>i</Text>
        <Text style={styles.infoText}>
          Pattern insights help you discover recurring themes in your dreams.
          The more dreams you submit, the more accurate your patterns become.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
  },
  loadingText: {
    marginTop: 12,
    color: "#6b7280",
    fontSize: 16,
  },
  achievementBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  achievementIcon: {
    fontSize: 32,
    marginRight: 12,
    color: "#f59e0b",
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 14,
    color: "#92400e",
    fontWeight: "500",
  },
  achievementValue: {
    fontSize: 20,
    color: "#78350f",
    fontWeight: "bold",
  },
  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 16,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 12,
  },
  periodSelector: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 6,
  },
  periodButtonActive: {
    backgroundColor: "#166534",
  },
  periodButtonText: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "500",
  },
  periodButtonTextActive: {
    color: "#fff",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#166534",
  },
  statLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
  timelineContainer: {
    marginTop: 8,
  },
  timeline: {
    flexDirection: "row",
    justifyContent: "space-between",
    height: 120,
  },
  timelineBar: {
    flex: 1,
    alignItems: "center",
    maxWidth: 50,
  },
  barWrapper: {
    flex: 1,
    width: 20,
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    justifyContent: "flex-end",
    marginBottom: 4,
  },
  barFill: {
    width: "100%",
    backgroundColor: "#16a34a",
    borderRadius: 4,
  },
  timelineLabel: {
    fontSize: 10,
    color: "#6b7280",
    textAlign: "center",
  },
  timelineCount: {
    fontSize: 10,
    color: "#374151",
    fontWeight: "600",
  },
  emptyTimeline: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 12,
    color: "#9ca3af",
  },
  chartContainer: {
    marginTop: 8,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    padding: 16,
    alignItems: "flex-start",
  },
  infoIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#3b82f6",
    color: "#fff",
    textAlign: "center",
    lineHeight: 24,
    fontSize: 14,
    fontWeight: "bold",
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: "#1e40af",
    lineHeight: 20,
  },
});
