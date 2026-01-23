import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { useEntitlements } from "@islamic-dream/api-client";

export default function WelcomeScreen() {
  const router = useRouter();
  const { data: entitlements } = useEntitlements();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.icon}>{"\u{1F319}"}</Text>
        <Text style={styles.greeting}>Assalamu Alaikum</Text>
        <Text style={styles.title}>Welcome to Islamic Dream Interpretation</Text>
        <Text style={styles.subtitle}>
          Discover the meaning of your dreams through the wisdom of Islamic
          scholarship
        </Text>
      </View>

      <View style={styles.features}>
        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>{"\u{1F4D6}"}</Text>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Scholarly Interpretations</Text>
            <Text style={styles.featureDescription}>
              Based on classical works by Ibn Sirin, Al-Nabulsi, and other
              scholars
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>{"\u{1F3DB}"}</Text>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Your School of Thought</Text>
            <Text style={styles.featureDescription}>
              Interpretations aligned with your Islamic tradition
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureIcon}>{"\u{1F381}"}</Text>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>
              Your First Interpretation is Free
            </Text>
            <Text style={styles.featureDescription}>
              Experience the value before purchasing more credits
            </Text>
          </View>
        </View>
      </View>

      {entitlements && entitlements.interpretation_credits > 0 && (
        <View style={styles.creditBadge}>
          <Text style={styles.creditText}>
            You have {entitlements.interpretation_credits} free credit ready to
            use!
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/(onboarding)/school")}
      >
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  greeting: {
    fontSize: 18,
    color: "#666",
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    color: "#1a1a1a",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 24,
  },
  features: {
    gap: 16,
    marginBottom: 32,
  },
  featureCard: {
    flexDirection: "row",
    backgroundColor: "#f0f7ff",
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  featureIcon: {
    fontSize: 24,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  creditBadge: {
    backgroundColor: "#d1fae5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  creditText: {
    color: "#065f46",
    textAlign: "center",
    fontWeight: "500",
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
});
