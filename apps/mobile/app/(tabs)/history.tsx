import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useDreamHistory, useDreamStats, useDreamSearch } from "@islamic-dream/api-client";
import { DreamCardSkeleton } from "../../src/components/skeletons";
import { AnimatedPressable, FadeInView } from "../../src/components/animations";
import { useTheme } from "../../src/providers/ThemeProvider";

type DateFilter = "all" | "today" | "week" | "month";

const DATE_FILTERS: { key: DateFilter; label: string }[] = [
  { key: "all", label: "All Time" },
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
];

export default function HistoryScreen() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");

  // Calculate date range based on filter
  const getDateRange = useCallback(() => {
    const now = new Date();
    switch (dateFilter) {
      case "today":
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return { dateFrom: today, dateTo: undefined };
      case "week":
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return { dateFrom: weekAgo, dateTo: undefined };
      case "month":
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return { dateFrom: monthAgo, dateTo: undefined };
      default:
        return { dateFrom: undefined, dateTo: undefined };
    }
  }, [dateFilter]);

  const {
    data: dreamsData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDreamHistory();
  const { data: stats } = useDreamStats();

  // Search hook - only active when query is 2+ chars
  const { data: searchResults, isLoading: isSearching } = useDreamSearch(
    searchQuery,
    getDateRange()
  );

  const isSearchActive = searchQuery.trim().length >= 2;

  // Use search results if searching, otherwise use regular history
  const dreams = isSearchActive
    ? searchResults || []
    : dreamsData?.pages.flatMap((page) => page.dreams) || [];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
      case "revised":
        return "#16a34a";
      case "in_review":
        return "#3b82f6";
      case "rejected":
        return "#dc2626";
      default:
        return "#6b7280";
    }
  };

  const renderDream = ({ item, index }: { item: any; index: number }) => (
    <FadeInView delay={index * 50}>
      <AnimatedPressable
        style={[
          styles.dreamCard,
          resolvedTheme === 'dark' && styles.dreamCardDark,
        ]}
        onPress={() => router.push(`/dreams/${item.id}` as any)}
      >
        <Text
          style={[
            styles.dreamText,
            resolvedTheme === 'dark' && styles.textDark,
          ]}
          numberOfLines={2}
        >
          {item.dream_text}
        </Text>
        <View style={styles.dreamMeta}>
          <Text style={[
            styles.date,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {formatDate(item.created_at)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(item.review_status) + "20" },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(item.review_status) },
              ]}
            >
              {item.review_status}
            </Text>
          </View>
        </View>
        {item.ai_interpretation && (
          <Text
            style={[
              styles.interpretationPreview,
              resolvedTheme === 'dark' && styles.interpretationPreviewDark,
            ]}
            numberOfLines={2}
          >
            {item.ai_interpretation}
          </Text>
        )}
      </AnimatedPressable>
    </FadeInView>
  );

  return (
    <View style={[
      styles.container,
      resolvedTheme === 'dark' && styles.containerDark,
    ]}>
      {/* Search Bar */}
      <View style={[
        styles.searchContainer,
        resolvedTheme === 'dark' && styles.searchContainerDark,
      ]}>
        <TextInput
          style={[
            styles.searchInput,
            resolvedTheme === 'dark' && styles.searchInputDark,
          ]}
          placeholder="Search your dreams..."
          placeholderTextColor={resolvedTheme === 'dark' ? '#6b7280' : '#9ca3af'}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            style={[
              styles.clearButton,
              resolvedTheme === 'dark' && styles.clearButtonDark,
            ]}
            onPress={() => setSearchQuery("")}
          >
            <Text style={[
              styles.clearButtonText,
              resolvedTheme === 'dark' && styles.clearButtonTextDark,
            ]}>
              X
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Date Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {DATE_FILTERS.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              resolvedTheme === 'dark' && styles.filterChipDark,
              dateFilter === filter.key && styles.filterChipActive,
            ]}
            onPress={() => setDateFilter(filter.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                resolvedTheme === 'dark' && styles.filterChipTextDark,
                dateFilter === filter.key && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Search Status */}
      {isSearchActive && (
        <View style={styles.searchStatus}>
          <Text style={[
            styles.searchStatusText,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {isSearching
              ? "Searching..."
              : `${dreams.length} result${dreams.length !== 1 ? "s" : ""} for "${searchQuery}"`}
          </Text>
        </View>
      )}

      {/* Stats - only show when not searching */}
      {!isSearchActive && stats && (
        <View style={styles.statsContainer}>
          <View style={[
            styles.statCard,
            resolvedTheme === 'dark' && styles.statCardDark,
          ]}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={[
              styles.statLabel,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              Total
            </Text>
          </View>
          <View style={[
            styles.statCard,
            resolvedTheme === 'dark' && styles.statCardDark,
          ]}>
            <Text style={[styles.statValue, { color: "#eab308" }]}>
              {stats.pending}
            </Text>
            <Text style={[
              styles.statLabel,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              Pending
            </Text>
          </View>
          <View style={[
            styles.statCard,
            resolvedTheme === 'dark' && styles.statCardDark,
          ]}>
            <Text style={[styles.statValue, { color: "#16a34a" }]}>
              {stats.reviewed}
            </Text>
            <Text style={[
              styles.statLabel,
              resolvedTheme === 'dark' && styles.textSecondaryDark,
            ]}>
              Reviewed
            </Text>
          </View>
        </View>
      )}

      {/* Dreams List */}
      {(isLoading || isSearching) ? (
        <View style={styles.listContent}>
          {[1, 2, 3, 4, 5].map((i) => (
            <DreamCardSkeleton key={i} />
          ))}
        </View>
      ) : dreams.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[
            styles.emptyIcon,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {isSearchActive ? "O" : "Z"}
          </Text>
          <Text style={[
            styles.emptyTitle,
            resolvedTheme === 'dark' && styles.textDark,
          ]}>
            {isSearchActive ? "No results found" : "No dreams yet"}
          </Text>
          <Text style={[
            styles.emptyText,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
            {isSearchActive
              ? "Try a different search term or adjust filters"
              : "Submit your first dream to get started"}
          </Text>
          {!isSearchActive && (
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push("/submit")}
            >
              <Text style={styles.emptyButtonText}>Submit Dream</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={dreams}
          renderItem={renderDream}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onEndReached={() => !isSearchActive && hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage && !isSearchActive ? (
              <DreamCardSkeleton />
            ) : null
          }
        />
      )}
    </View>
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchContainerDark: {
    backgroundColor: "#1f2937",
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: "#1f2937",
  },
  searchInputDark: {
    color: "#f9fafb",
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#e5e7eb",
    justifyContent: "center",
    alignItems: "center",
  },
  clearButtonDark: {
    backgroundColor: "#374151",
  },
  clearButtonText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#6b7280",
  },
  clearButtonTextDark: {
    color: "#9ca3af",
  },
  filterScroll: {
    maxHeight: 44,
    marginBottom: 8,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  filterChipDark: {
    backgroundColor: "#1f2937",
    borderColor: "#374151",
  },
  filterChipActive: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  filterChipText: {
    fontSize: 14,
    color: "#6b7280",
  },
  filterChipTextDark: {
    color: "#9ca3af",
  },
  filterChipTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  searchStatus: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchStatusText: {
    fontSize: 14,
    color: "#6b7280",
    fontStyle: "italic",
  },
  statsContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  statCardDark: {
    backgroundColor: "#1f2937",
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
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  dreamCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dreamCardDark: {
    backgroundColor: "#1f2937",
  },
  dreamText: {
    fontSize: 16,
    color: "#1f2937",
    lineHeight: 22,
  },
  dreamMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  date: {
    fontSize: 12,
    color: "#6b7280",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  interpretationPreview: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    fontStyle: "italic",
  },
  interpretationPreviewDark: {
    color: "#9ca3af",
    borderTopColor: "#374151",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
    color: "#9ca3af",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 24,
    textAlign: "center",
  },
  emptyButton: {
    backgroundColor: "#166534",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  textDark: {
    color: "#f9fafb",
  },
  textSecondaryDark: {
    color: "#9ca3af",
  },
});
