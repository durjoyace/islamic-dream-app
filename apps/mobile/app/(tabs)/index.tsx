import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSymbolSearch } from "@islamic-dream/api-client";

export default function DictionaryScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: symbolsData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSymbolSearch({
    query: searchQuery || undefined,
  });

  const symbols = symbolsData?.pages.flatMap((page) => page.symbols) || [];

  const renderSymbol = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.symbolCard}
      onPress={() => router.push(`/dictionary/${item.slug}`)}
    >
      <Text style={styles.symbolName}>{item.name_en}</Text>
      {item.name_ar && (
        <Text style={styles.symbolArabic}>{item.name_ar}</Text>
      )}
      {item.category && (
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
      )}
      {item.description_en && (
        <Text style={styles.description} numberOfLines={2}>
          {item.description_en}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search symbols..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9ca3af"
        />
      </View>

      {/* Results */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#166534" />
        </View>
      ) : symbols.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyText}>
            {searchQuery
              ? `No symbols found for "${searchQuery}"`
              : "No symbols available"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={symbols}
          renderItem={renderSymbol}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator
                style={styles.loadingMore}
                color="#166534"
              />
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
  searchContainer: {
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  searchInput: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1f2937",
  },
  listContent: {
    padding: 16,
  },
  symbolCard: {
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
  symbolName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
  },
  symbolArabic: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "right",
    marginTop: 4,
  },
  categoryBadge: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginTop: 8,
  },
  categoryText: {
    fontSize: 12,
    color: "#92400e",
    fontWeight: "500",
  },
  description: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 8,
    lineHeight: 20,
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
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
  },
  loadingMore: {
    padding: 20,
  },
});
