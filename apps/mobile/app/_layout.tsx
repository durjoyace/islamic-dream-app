import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createQueryClient } from "@islamic-dream/api-client";
import { useState } from "react";
import { useRevenueCatInit } from "../lib/revenuecat";

export default function RootLayout() {
  const [queryClient] = useState(() => createQueryClient());

  // Initialize RevenueCat on app startup (don't block on this)
  useRevenueCatInit();

  return (
    <SafeAreaProvider>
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
        <StatusBar style="auto" />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
