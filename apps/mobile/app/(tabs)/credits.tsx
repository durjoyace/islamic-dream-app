import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

/**
 * Credits tab redirect component.
 * Immediately navigates to the purchase screen when tapped.
 */
export default function CreditsRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Navigate to purchase screen outside the tabs
    router.replace("/purchase" as any);
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#166534" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
  },
});
