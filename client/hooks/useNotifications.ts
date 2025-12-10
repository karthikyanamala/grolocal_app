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
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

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
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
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
        if (Platform.OS === "web") {
          await setNotificationsEnabled(true);
          setEnabled(true);
        } else {
          const { status } = await Notifications.getPermissionsAsync();
          setPermissionStatus(status);
          
          if (status === "granted") {
            const token = await registerForPushNotificationsAsync(userId ?? undefined);
            await setNotificationsEnabled(true);
            setEnabled(true);
          } else {
            const { status: newStatus } = await Notifications.requestPermissionsAsync();
            setPermissionStatus(newStatus);
            
            if (newStatus === "granted") {
              await registerForPushNotificationsAsync(userId ?? undefined);
              await setNotificationsEnabled(true);
              setEnabled(true);
            }
          }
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
