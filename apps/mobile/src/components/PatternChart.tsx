import { View, Text, StyleSheet } from "react-native";
import { PatternInsight } from "@islamic-dream/api-client";

interface PatternChartProps {
  symbols: PatternInsight[];
  maxCount?: number;
}

/**
 * Simple horizontal bar chart showing symbol frequency.
 * Each bar represents a symbol with its occurrence count.
 * Uses NativeWind-compatible colors (matching app theme).
 */
export function PatternChart({ symbols, maxCount }: PatternChartProps) {
  // Calculate max from data if not provided
  const max = maxCount || Math.max(...symbols.map((s) => s.count), 1);

  if (symbols.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No symbols detected yet</Text>
        <Text style={styles.emptySubtext}>
          Submit dreams to see recurring patterns
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {symbols.map((symbol, index) => (
        <View key={`${symbol.symbol}-${index}`} style={styles.row}>
          <View style={styles.labelContainer}>
            <Text style={styles.symbolName} numberOfLines={1}>
              {symbol.symbol}
            </Text>
          </View>
          <View style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                { width: `${(symbol.count / max) * 100}%` },
              ]}
            />
            <Text style={styles.countLabel}>{symbol.count}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  labelContainer: {
    width: 80,
    marginRight: 12,
  },
  symbolName: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  barContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bar: {
    height: 24,
    backgroundColor: "#16a34a",
    borderRadius: 4,
    minWidth: 4,
  },
  countLabel: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 16,
    color: "#6b7280",
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#9ca3af",
  },
});
