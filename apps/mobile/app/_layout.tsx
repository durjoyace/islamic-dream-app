import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createQueryClient } from "@islamic-dream/api-client";
import { useState, useEffect } from "react";
import { useRevenueCatInit } from "../lib/revenuecat";
import { ThemeProvider, useTheme } from "../src/providers/ThemeProvider";
import { initializeRTL } from "../src/utils/rtl";

function RootLayoutContent() {
  const [queryClient] = useState(() => createQueryClient());
  const { resolvedTheme } = useTheme();

  // Initialize RevenueCat on app startup
  useRevenueCatInit();

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: "#166534",
          },
          headerTintColor: "#fff",
          headerTitleStyle: {
            fontWeight: "bold",
          },
          contentStyle: {
            backgroundColor: resolvedTheme === 'dark' ? '#111827' : '#f3f4f6',
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
            presentation: "modal",
          }}
        />
        <Stack.Screen
          name="dreams/[id]"
          options={{
            title: "Dream Details",
          }}
        />
        <Stack.Screen
          name="symbol/[slug]"
          options={{
            title: "Symbol Details",
          }}
        />
        <Stack.Screen
          name="purchase/index"
          options={{
            title: "Purchase",
            presentation: "modal",
          }}
        />
      </Stack>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'auto'} />
    </QueryClientProvider>
  );
}

export default function RootLayout() {
  const [isRTLInitialized, setRTLInitialized] = useState(false);

  useEffect(() => {
    initializeRTL().then(() => setRTLInitialized(true));
  }, []);

  // Wait for RTL to initialize before rendering
  if (!isRTLInitialized) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootLayoutContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
