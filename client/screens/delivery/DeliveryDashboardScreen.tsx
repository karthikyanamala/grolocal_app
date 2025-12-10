import React, { useState } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { apiRequest } from "@/lib/query-client";

interface OrderItem {
  id: string;
  mangoVarietyId: string;
  quantity: number;
  pricePerKg: string;
  mangoVariety?: {
    name: string;
  };
}

interface Order {
  id: string;
  status: string;
  totalAmount: string;
  paymentMethod?: string;
  paymentStatus?: string;
  createdAt: string;
  items?: OrderItem[];
  user?: {
    name: string;
    phone: string;
  };
  address?: {
    buildingNumber: string;
    floor: string;
    doorNumber: string;
    society?: {
      name: string;
      area: string;
    };
  };
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  razorpay: "Online Paid",
};

export default function DeliveryDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/delivery/orders", user?.id],
    queryFn: async () => {
      const response = await fetch(`${process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : ""}/api/delivery/orders/${user?.id}`);
      return response.json();
    },
    enabled: !!user?.id,
  });

  const deliverMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/deliver`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/delivery/orders"] });
      Alert.alert("Delivered", "Order marked as delivered successfully!");
    },
    onError: () => {
      Alert.alert("Error", "Failed to mark order as delivered.");
    },
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDeliver = (order: Order) => {
    const paymentInfo = order.paymentMethod === "cod" 
      ? `\n\nCollect Rs. ${order.totalAmount} (Cash on Delivery)`
      : "";
    
    Alert.alert(
      "Confirm Delivery",
      `Mark order #${order.id.slice(0, 8).toUpperCase()} as delivered?${paymentInfo}`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: () => deliverMutation.mutate(order.id) },
      ]
    );
  };

  const renderOrder = ({ item: order }: { item: Order }) => {
    const isExpanded = expandedOrderId === order.id;
    const isCOD = order.paymentMethod === "cod";

    return (
      <View style={[styles.orderCard, { backgroundColor: theme.cardBackground }]}>
        <Pressable
          onPress={() => setExpandedOrderId(isExpanded ? null : order.id)}
          style={styles.orderHeader}
        >
          <View style={styles.orderInfo}>
            <View style={styles.orderIdRow}>
              <ThemedText style={styles.orderId}>
                #{order.id.slice(0, 8).toUpperCase()}
              </ThemedText>
              {isCOD ? (
                <View style={[styles.codBadge, { backgroundColor: Colors.light.accent }]}>
                  <ThemedText style={styles.codText}>COD</ThemedText>
                </View>
              ) : (
                <View style={[styles.codBadge, { backgroundColor: "#66BB6A" }]}>
                  <ThemedText style={styles.codText}>PAID</ThemedText>
                </View>
              )}
            </View>
            {order.address?.society ? (
              <ThemedText style={styles.societyName}>
                {order.address.society.name}
              </ThemedText>
            ) : null}
            <ThemedText style={styles.orderDate}>{formatDate(order.createdAt)}</ThemedText>
          </View>
          <View style={styles.amountContainer}>
            <ThemedText style={styles.orderAmount}>Rs. {order.totalAmount}</ThemedText>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color={theme.textSecondary}
            />
          </View>
        </Pressable>

        {isExpanded ? (
          <View style={styles.expandedContent}>
            <View style={styles.divider} />
            
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Customer</ThemedText>
              {order.user ? (
                <>
                  <ThemedText style={styles.detailText}>{order.user.name || "No name"}</ThemedText>
                  <Pressable 
                    style={styles.phoneRow}
                    onPress={() => {
                      Alert.alert("Call Customer", `Call ${order.user?.phone}?`);
                    }}
                  >
                    <Feather name="phone" size={14} color={Colors.light.accent} />
                    <ThemedText style={[styles.detailText, { color: Colors.light.accent }]}>
                      {order.user.phone}
                    </ThemedText>
                  </Pressable>
                </>
              ) : null}
            </View>

            {order.address ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Delivery Address</ThemedText>
                <ThemedText style={styles.addressText}>
                  {order.address.society?.name}, {order.address.society?.area}
                </ThemedText>
                <ThemedText style={styles.addressHighlight}>
                  Building {order.address.buildingNumber}, Floor {order.address.floor}, Flat {order.address.doorNumber}
                </ThemedText>
              </View>
            ) : null}

            {order.items && order.items.length > 0 ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Items</ThemedText>
                {order.items.map((item) => (
                  <View key={item.id} style={styles.itemRow}>
                    <ThemedText style={styles.itemName}>
                      {item.mangoVariety?.name || "Mango"}
                    </ThemedText>
                    <ThemedText style={styles.itemQty}>
                      {item.quantity} kg
                    </ThemedText>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Payment</ThemedText>
              <ThemedText style={styles.paymentInfo}>
                {PAYMENT_METHOD_LABELS[order.paymentMethod || "cod"]}
              </ThemedText>
              {isCOD ? (
                <View style={styles.collectBox}>
                  <Feather name="dollar-sign" size={20} color={Colors.light.accent} />
                  <ThemedText style={styles.collectText}>
                    Collect Rs. {order.totalAmount}
                  </ThemedText>
                </View>
              ) : null}
            </View>

            <Pressable
              onPress={() => handleDeliver(order)}
              disabled={deliverMutation.isPending}
              style={[
                styles.deliverButton,
                { opacity: deliverMutation.isPending ? 0.5 : 1 },
              ]}
            >
              <Feather name="check-circle" size={20} color="#FFFFFF" />
              <ThemedText style={styles.deliverButtonText}>
                {deliverMutation.isPending ? "Marking..." : "Mark as Delivered"}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText style={styles.title}>My Deliveries</ThemedText>
        <ThemedText style={styles.subtitle}>
          {orders.length} {orders.length === 1 ? "order" : "orders"} to deliver
        </ThemedText>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.accent} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrder}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              colors={[Colors.light.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="check-circle" size={64} color={Colors.light.accent} />
              <ThemedText style={styles.emptyTitle}>All Done!</ThemedText>
              <ThemedText style={styles.emptyText}>
                No pending deliveries. Pull down to refresh.
              </ThemedText>
            </View>
          }
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: Spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  list: {
    paddingHorizontal: Spacing.lg,
  },
  orderCard: {
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
  },
  orderInfo: {
    flex: 1,
  },
  orderIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "600",
  },
  codBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  codText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  societyName: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: Spacing.xs,
  },
  orderDate: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  amountContainer: {
    alignItems: "flex-end",
    gap: Spacing.xs,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  expandedContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginBottom: Spacing.md,
  },
  section: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    opacity: 0.6,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
  },
  detailText: {
    fontSize: 14,
    marginBottom: 2,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  addressText: {
    fontSize: 14,
    marginBottom: 2,
  },
  addressHighlight: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.light.accent,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  itemName: {
    fontSize: 14,
  },
  itemQty: {
    fontSize: 14,
    fontWeight: "500",
  },
  paymentInfo: {
    fontSize: 14,
  },
  collectBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    backgroundColor: "rgba(255, 184, 0, 0.15)",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  collectText: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  deliverButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#66BB6A",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  deliverButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: Spacing.lg,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
});
