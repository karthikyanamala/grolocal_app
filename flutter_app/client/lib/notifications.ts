import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest, getApiUrl } from "@/lib/query-client";

const PUSH_TOKEN_KEY = "@grolocal_push_token";
const NOTIFICATIONS_ENABLED_KEY = "@grolocal_notifications_enabled";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(userId?: string): Promise<string | null> {
  let token: string | null = null;

  if (Platform.OS === "web") {
    console.log("Push notifications not supported on web");
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Failed to get push token for push notification!");
    return null;
  }

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.log("No project ID found for push notifications");
      return null;
    }
    
    const pushTokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    token = pushTokenData.data;
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    
    if (userId && token) {
      try {
        await apiRequest("POST", "/api/push-tokens", {
          userId,
          token,
          platform: Platform.OS,
        });
        console.log("Push token registered with server");
      } catch (error) {
        console.log("Failed to register token with server:", error);
      }
    }
  } catch (error) {
    console.log("Error getting push token:", error);
  }

  return token;
}

export async function unregisterPushToken(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    if (token) {
      await apiRequest("DELETE", `/api/push-tokens/${encodeURIComponent(token)}`);
      await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
    }
  } catch (error) {
    console.log("Error unregistering push token:", error);
  }
}

export async function getStoredPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function isNotificationsEnabled(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, enabled ? "true" : "false");
  } catch (error) {
    console.error("Error saving notifications preference:", error);
  }
}

export async function scheduleLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<string | null> {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null,
    });
    return notificationId;
  } catch (error) {
    console.error("Error scheduling notification:", error);
    return null;
  }
}

export function getOrderStatusMessage(status: string, orderId: string): { title: string; body: string } {
  const shortId = orderId.slice(0, 8).toUpperCase();
  
  switch (status) {
    case "confirmed":
      return {
        title: "Order Confirmed!",
        body: `Your order #${shortId} has been confirmed. We're preparing your fresh mangoes.`,
      };
    case "processing":
      return {
        title: "Order Processing",
        body: `Order #${shortId} is being packed with care. Quality check in progress.`,
      };
    case "out_for_delivery":
      return {
        title: "Out for Delivery!",
        body: `Great news! Order #${shortId} is on its way to your society.`,
      };
    case "delivered":
      return {
        title: "Order Delivered",
        body: `Order #${shortId} has been delivered. Enjoy your fresh mangoes!`,
      };
    case "cancelled":
      return {
        title: "Order Cancelled",
        body: `Order #${shortId} has been cancelled. Contact support for any queries.`,
      };
    default:
      return {
        title: "Order Update",
        body: `Order #${shortId} status has been updated.`,
      };
  }
}

export async function sendOrderStatusNotification(
  orderId: string,
  status: string
): Promise<void> {
  const enabled = await isNotificationsEnabled();
  if (!enabled) return;

  const { title, body } = getOrderStatusMessage(status, orderId);
  await scheduleLocalNotification(title, body, { orderId, status });
}
