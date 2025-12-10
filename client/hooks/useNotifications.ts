import { useState, useEffect, useRef, useCallback } from "react";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import {
  registerForPushNotificationsAsync,
  unregisterPushToken,
  isNotificationsEnabled,
  setNotificationsEnabled,
} from "@/lib/notifications";

interface UseNotificationsReturn {
  enabled: boolean;
  loading: boolean;
  permissionStatus: string | null;
  toggleNotifications: () => Promise<void>;
}

export function useNotifications(userId?: string | null): UseNotificationsReturn {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<string | null>(null);
  const notificationListener = useRef<Notifications.EventSubscription>();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    loadNotificationSettings();

    if (Platform.OS !== "web") {
      notificationListener.current = Notifications.addNotificationReceivedListener(
        (notification) => {
          console.log("Notification received:", notification);
        }
      );

      responseListener.current = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          console.log("Notification response:", response);
        }
      );
    }

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const loadNotificationSettings = async () => {
    try {
      const enabledValue = await isNotificationsEnabled();
      setEnabled(enabledValue);

      if (Platform.OS !== "web") {
        const { status } = await Notifications.getPermissionsAsync();
        setPermissionStatus(status);
      }
    } catch (error) {
      console.error("Error loading notification settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleNotifications = useCallback(async () => {
    setLoading(true);
    try {
      if (!enabled) {
        const token = await registerForPushNotificationsAsync(userId ?? undefined);
        if (token || Platform.OS === "web") {
          await setNotificationsEnabled(true);
          setEnabled(true);
        }
        
        if (Platform.OS !== "web") {
          const { status } = await Notifications.getPermissionsAsync();
          setPermissionStatus(status);
        }
      } else {
        await unregisterPushToken();
        await setNotificationsEnabled(false);
        setEnabled(false);
      }
    } catch (error) {
      console.error("Error toggling notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [enabled, userId]);

  return {
    enabled,
    loading,
    permissionStatus,
    toggleNotifications,
  };
}
