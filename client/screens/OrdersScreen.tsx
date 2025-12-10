import React from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

interface Order {
  id: string;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  totalAmount: string;
  createdAt: string;
}

const STATUS_COLORS: { [key: string]: string } = {
  pending: Colors.light.pending,
  payment_pending: "#FFA726",
  payment_failed: "#EF5350",
  confirmed: "#42A5F5",
  processing: Colors.light.processing,
  out_for_delivery: Colors.light.outForDelivery,
  delivered: Colors.light.delivered,
  cancelled: "#EF5350",
};

const STATUS_LABELS: { [key: string]: string } = {
  pending: "Order Placed",
  payment_pending: "Payment Pending",
  payment_failed: "Payment Failed",
  confirmed: "Confirmed",
  processing: "Processing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function OrderCard({ order, onPress }: { order: Order; onPress: () => void }) {
  const { theme } = useTheme();
  const statusColor = STATUS_COLORS[order.status] || Colors.light.pending;
  const isPaymentIssue = order.status === "payment_pending" || order.status === "payment_failed";

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.orderCard,
        { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={styles.orderHeader}>
        <View>
          <ThemedText style={styles.orderId}>Order #{order.id.slice(-8).toUpperCase()}</ThemedText>
          <ThemedText style={styles.orderDate}>{formatDate(order.createdAt)}</ThemedText>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <ThemedText style={styles.statusText}>{STATUS_LABELS[order.status] || order.status}</ThemedText>
        </View>
      </View>
      
      {isPaymentIssue ? (
        <View style={[styles.paymentWarning, { backgroundColor: order.status === "payment_failed" ? "#FFEBEE" : "#FFF3E0" }]}>
          <Feather 
            name={order.status === "payment_failed" ? "alert-circle" : "clock"} 
            size={14} 
            color={order.status === "payment_failed" ? "#EF5350" : "#FFA726"} 
          />
          <ThemedText style={[styles.paymentWarningText, { color: order.status === "payment_failed" ? "#C62828" : "#E65100" }]}>
            {order.status === "payment_failed" ? "Payment failed - Tap to retry" : "Complete payment to confirm order"}
          </ThemedText>
        </View>
      ) : null}
      
      <View style={styles.orderFooter}>
        <ThemedText style={styles.totalAmount}>Rs. {order.totalAmount}</ThemedText>
        <View style={styles.viewDetails}>
          <ThemedText style={styles.viewDetailsText}>
            {isPaymentIssue ? "Retry Payment" : "View Details"}
          </ThemedText>
          <Feather name="chevron-right" size={16} color={Colors.light.accent} />
        </View>
      </View>
    </Pressable>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user } = useAuth();

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders/user", user?.id],
    enabled: !!user?.id,
  });

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="package" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyText}>No orders yet</ThemedText>
      <ThemedText style={styles.emptySubtext}>Your order history will appear here</ThemedText>
    </View>
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <ThemedText style={styles.header}>My Orders</ThemedText>
        }
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() => navigation.navigate("OrderDetail", { orderId: item.id })}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + Spacing.lg, paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.light.accent} />
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  header: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: Spacing.xl,
  },
  orderCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "600",
  },
  orderDate: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  paymentWarning: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  paymentWarningText: {
    fontSize: 12,
    fontWeight: "500",
    flex: 1,
  },
  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: Spacing.md,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  viewDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  viewDetailsText: {
    fontSize: 14,
    color: Colors.light.accent,
    marginRight: Spacing.xs,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["5xl"],
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "500",
    marginTop: Spacing.lg,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: Spacing.sm,
  },
});
