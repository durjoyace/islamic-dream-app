import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useSymbolSearch } from "@islamic-dream/api-client";
import { AnimatedPressable } from "../../src/components/animations";
import { SymbolCardSkeleton } from "../../src/components/skeletons";
import { useTheme } from "../../src/providers/ThemeProvider";

export default function DictionaryScreen() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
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
    <AnimatedPressable
      style={[
        styles.symbolCard,
        resolvedTheme === 'dark' && styles.symbolCardDark,
      ]}
      onPress={() => router.push(`/symbol/${item.slug}` as any)}
    >
      <Text style={[
        styles.symbolName,
        resolvedTheme === 'dark' && styles.textDark,
      ]}>
        {item.name_en}
      </Text>
      {item.name_ar && (
        <Text style={[
          styles.symbolArabic,
          resolvedTheme === 'dark' && styles.textSecondaryDark,
        ]}>
          {item.name_ar}
        </Text>
      )}
      {item.category && (
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
      )}
      {item.description_en && (
        <Text
          style={[
            styles.description,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}
          numberOfLines={2}
        >
          {item.description_en}
        </Text>
      )}
    </AnimatedPressable>
  );

  return (
    <View style={[styles.container, resolvedTheme === 'dark' && styles.containerDark]}>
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
          placeholder="Search symbols..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={resolvedTheme === 'dark' ? '#6b7280' : '#9ca3af'}
        />
      </View>

      {/* Results */}
      {isLoading ? (
        <View style={styles.listContent}>
          {[1, 2, 3, 4, 5].map((i) => (
            <SymbolCardSkeleton key={i} />
          ))}
        </View>
      ) : symbols.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>O</Text>
          <Text style={[
            styles.emptyText,
            resolvedTheme === 'dark' && styles.textSecondaryDark,
          ]}>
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
              <SymbolCardSkeleton />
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
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  searchContainerDark: {
    backgroundColor: "#1f2937",
    borderBottomColor: "#374151",
  },
  searchInput: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: "#1f2937",
  },
  searchInputDark: {
    backgroundColor: "#374151",
    color: "#f9fafb",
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
  symbolCardDark: {
    backgroundColor: "#1f2937",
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
    color: "#9ca3af",
  },
  emptyText: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
  },
  textDark: {
    color: "#f9fafb",
  },
  textSecondaryDark: {
    color: "#9ca3af",
  },
});
