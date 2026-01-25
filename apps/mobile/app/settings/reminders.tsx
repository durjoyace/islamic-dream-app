import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Stack } from "expo-router";
import * as Notifications from "expo-notifications";
import {
  useNotificationPrefs,
  useUpdateNotificationPrefs,
} from "@islamic-dream/api-client";

// Configure notification handler for foreground display
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 15, 30, 45];

export default function RemindersScreen() {
  const { data: prefs, isLoading } = useNotificationPrefs();
  const updatePrefs = useUpdateNotificationPrefs();
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [localEnabled, setLocalEnabled] = useState(false);
  const [selectedHour, setSelectedHour] = useState(7);
  const [selectedMinute, setSelectedMinute] = useState(0);

  // Check permission status on mount
  useEffect(() => {
    (async () => {
      const { status } = await Notifications.getPermissionsAsync();
      setPermissionGranted(status === "granted");
    })();
  }, []);

  // Sync local state with server prefs
  useEffect(() => {
    if (prefs) {
      setLocalEnabled(prefs.daily_reminder_enabled);
      setSelectedHour(prefs.reminder_hour);
      setSelectedMinute(prefs.reminder_minute);
    }
  }, [prefs]);

  const requestPermission = async (): Promise<boolean> => {
    const { status } = await Notifications.requestPermissionsAsync();
    const granted = status === "granted";
    setPermissionGranted(granted);
    return granted;
  };

  const scheduleReminder = async (hour: number, minute: number) => {
    // Cancel existing reminders first
    await Notifications.cancelAllScheduledNotificationsAsync();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Record Your Dream",
        body: "Don't forget to log your dream while it's fresh!",
        sound: true,
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      },
    });
  };

  const toggleReminder = async (enabled: boolean) => {
    // If enabling, check/request permission first
    if (enabled) {
      if (permissionGranted === false) {
        const granted = await requestPermission();
        if (!granted) {
          Alert.alert(
            "Permission Required",
            "Please enable notifications in your device settings to use daily reminders.",
            [{ text: "OK" }]
          );
          return;
        }
      } else if (permissionGranted === null) {
        const granted = await requestPermission();
        if (!granted) return;
      }
    }

    // Update local state immediately for responsiveness
    setLocalEnabled(enabled);

    try {
      // Save to server
      await updatePrefs.mutateAsync({ daily_reminder_enabled: enabled });

      // Schedule or cancel notification
      if (enabled) {
        await scheduleReminder(selectedHour, selectedMinute);
      } else {
        await Notifications.cancelAllScheduledNotificationsAsync();
      }
    } catch (error) {
      // Revert on error
      setLocalEnabled(!enabled);
      Alert.alert("Error", "Failed to update reminder settings");
    }
  };

  const updateTime = async (hour: number, minute: number) => {
    setSelectedHour(hour);
    setSelectedMinute(minute);

    try {
      await updatePrefs.mutateAsync({
        reminder_hour: hour,
        reminder_minute: minute,
      });

      // Re-schedule if enabled
      if (localEnabled) {
        await scheduleReminder(hour, minute);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update reminder time");
    }
  };

  const formatTime = (hour: number, minute: number): string => {
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    const displayMinute = minute.toString().padStart(2, "0");
    return `${displayHour}:${displayMinute} ${period}`;
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Stack.Screen options={{ title: "Daily Reminders" }} />
        <ActivityIndicator size="large" color="#166534" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: "Daily Reminders" }} />

      {/* Permission Status Banner */}
      {permissionGranted === false && (
        <View style={styles.permissionBanner}>
          <Text style={styles.permissionText}>
            Notifications are disabled. Enable them to receive daily reminders.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Enable</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Enable Toggle */}
      <View style={styles.section}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={styles.toggleTitle}>Daily Reminder</Text>
            <Text style={styles.toggleDescription}>
              Get notified to record your dreams
            </Text>
          </View>
          <Switch
            value={localEnabled}
            onValueChange={toggleReminder}
            trackColor={{ false: "#d1d5db", true: "#86efac" }}
            thumbColor={localEnabled ? "#166534" : "#9ca3af"}
            disabled={updatePrefs.isPending}
          />
        </View>
      </View>

      {/* Time Selection */}
      <View style={[styles.section, !localEnabled && styles.sectionDisabled]}>
        <Text style={styles.sectionTitle}>Reminder Time</Text>
        <Text style={styles.sectionDescription}>
          Choose when you want to be reminded
        </Text>

        <View style={styles.currentTime}>
          <Text style={styles.currentTimeText}>
            {formatTime(selectedHour, selectedMinute)}
          </Text>
        </View>

        <Text style={styles.pickerLabel}>Hour</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.pickerScroll}
        >
          {HOURS.map((hour) => (
            <TouchableOpacity
              key={hour}
              style={[
                styles.pickerItem,
                selectedHour === hour && styles.pickerItemSelected,
              ]}
              onPress={() => localEnabled && updateTime(hour, selectedMinute)}
              disabled={!localEnabled}
            >
              <Text
                style={[
                  styles.pickerItemText,
                  selectedHour === hour && styles.pickerItemTextSelected,
                ]}
              >
                {hour.toString().padStart(2, "0")}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.pickerLabel}>Minute</Text>
        <View style={styles.minuteRow}>
          {MINUTES.map((minute) => (
            <TouchableOpacity
              key={minute}
              style={[
                styles.minuteItem,
                selectedMinute === minute && styles.minuteItemSelected,
              ]}
              onPress={() => localEnabled && updateTime(selectedHour, minute)}
              disabled={!localEnabled}
            >
              <Text
                style={[
                  styles.minuteItemText,
                  selectedMinute === minute && styles.minuteItemTextSelected,
                ]}
              >
                :{minute.toString().padStart(2, "0")}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Info Section */}
      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>About Daily Reminders</Text>
        <Text style={styles.infoText}>
          Recording dreams immediately after waking helps preserve details.
          Daily reminders can help build a consistent dream journaling habit.
        </Text>
        <Text style={styles.infoText}>
          We recommend setting your reminder for just after your usual wake-up
          time.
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
  },
  permissionBanner: {
    backgroundColor: "#fef3c7",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  permissionText: {
    flex: 1,
    fontSize: 14,
    color: "#92400e",
    marginRight: 12,
  },
  permissionButton: {
    backgroundColor: "#f59e0b",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  section: {
    backgroundColor: "#fff",
    marginTop: 16,
    padding: 16,
  },
  sectionDisabled: {
    opacity: 0.5,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleInfo: {
    flex: 1,
    marginRight: 16,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 4,
  },
  toggleDescription: {
    fontSize: 14,
    color: "#6b7280",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 16,
  },
  currentTime: {
    backgroundColor: "#f0fdf4",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  currentTimeText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#166534",
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  pickerScroll: {
    marginBottom: 16,
  },
  pickerItem: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    marginRight: 8,
  },
  pickerItemSelected: {
    backgroundColor: "#166534",
  },
  pickerItemText: {
    fontSize: 16,
    color: "#374151",
  },
  pickerItemTextSelected: {
    color: "#fff",
    fontWeight: "600",
  },
  minuteRow: {
    flexDirection: "row",
    gap: 12,
  },
  minuteItem: {
    flex: 1,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderRadius: 8,
  },
  minuteItemSelected: {
    backgroundColor: "#166534",
  },
  minuteItemText: {
    fontSize: 16,
    color: "#374151",
  },
  minuteItemTextSelected: {
    color: "#fff",
    fontWeight: "600",
  },
  infoSection: {
    padding: 16,
    marginTop: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6b7280",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#9ca3af",
    lineHeight: 20,
    marginBottom: 8,
  },
});
