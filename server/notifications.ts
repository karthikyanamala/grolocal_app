import Expo, { ExpoPushMessage, ExpoPushTicket } from "expo-server-sdk";
import { storage } from "./storage";

const expo = new Expo();

function getOrderStatusMessage(status: string, orderId: string): { title: string; body: string } {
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
  userId: string,
  orderId: string,
  status: string
): Promise<void> {
  try {
    const tokens = await storage.getPushTokens(userId);
    
    if (tokens.length === 0) {
      console.log(`No push tokens found for user ${userId}`);
      return;
    }

    const { title, body } = getOrderStatusMessage(status, orderId);
    
    const messages: ExpoPushMessage[] = tokens
      .filter((token) => Expo.isExpoPushToken(token.token))
      .map((token) => ({
        to: token.token,
        sound: "default" as const,
        title,
        body,
        data: { orderId, status },
      }));

    if (messages.length === 0) {
      console.log("No valid Expo push tokens found");
      return;
    }

    const chunks = expo.chunkPushNotifications(messages);
    const tickets: ExpoPushTicket[] = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error("Error sending notification chunk:", error);
      }
    }

    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      if (ticket.status === "error") {
        console.error(`Push notification error: ${ticket.message}`);
        if (ticket.details?.error === "DeviceNotRegistered") {
          await storage.deactivatePushToken(messages[i].to as string);
        }
      }
    }

    console.log(`Sent ${tickets.length} push notifications for order ${orderId}`);
  } catch (error) {
    console.error("Error sending order status notification:", error);
  }
}
