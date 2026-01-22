import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useDreamHistory, useDreamStats } from "@islamic-dream/api-client";

export default function HistoryScreen() {
  const router = useRouter();
  const {
    data: dreamsData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDreamHistory();
  const { data: stats } = useDreamStats();

  const dreams = dreamsData?.pages.flatMap((page) => page.dreams) || [];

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

  const renderDream = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.dreamCard}
      onPress={() => router.push(`/dreams/${item.id}`)}
    >
      <Text style={styles.dreamText} numberOfLines={2}>
        {item.dream_text}
      </Text>
      <View style={styles.dreamMeta}>
        <Text style={styles.date}>{formatDate(item.created_at)}</Text>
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
        <Text style={styles.interpretationPreview} numberOfLines={2}>
          {item.ai_interpretation}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Stats */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#eab308" }]}>
              {stats.pending}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#16a34a" }]}>
              {stats.reviewed}
            </Text>
            <Text style={styles.statLabel}>Reviewed</Text>
          </View>
        </View>
      )}

      {/* Dreams List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#166534" />
        </View>
      ) : dreams.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💭</Text>
          <Text style={styles.emptyTitle}>No dreams yet</Text>
          <Text style={styles.emptyText}>
            Submit your first dream to get started
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => router.push("/submit")}
          >
            <Text style={styles.emptyButtonText}>Submit Dream</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={dreams}
          renderItem={renderDream}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.loadingMore} color="#166534" />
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  loadingMore: {
    padding: 20,
  },
});
