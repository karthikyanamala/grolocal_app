import React from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type OrderDetailRouteProp = RouteProp<RootStackParamList, "OrderDetail">;

interface OrderItem {
  id: string;
  mangoVarietyId: string;
  quantity: number;
  pricePerKg: string;
}

interface Order {
  id: string;
  status: string;
  totalAmount: string;
  deliveryFee: string | null;
  createdAt: string;
  items: OrderItem[];
}

const STATUS_STEPS = [
  { key: "order_placed", label: "Order Placed", icon: "check-circle" as const },
  { key: "processing", label: "Processing", icon: "package" as const },
  { key: "out_for_delivery", label: "Out for Delivery", icon: "truck" as const },
  { key: "delivered", label: "Delivered", icon: "home" as const },
];

function getStepStatus(currentStatus: string, stepKey: string): "completed" | "current" | "pending" {
  const normalizedStatus = currentStatus === "confirmed" ? "order_placed" : 
                           currentStatus === "pending" ? "order_placed" : currentStatus;
  
  const statusOrder = ["order_placed", "processing", "out_for_delivery", "delivered"];
  const currentIndex = statusOrder.indexOf(normalizedStatus);
  const stepIndex = statusOrder.indexOf(stepKey);
  
  if (currentIndex === -1) return "pending";
  if (stepIndex < currentIndex) return "completed";
  if (stepIndex === currentIndex) return "completed";
  return "pending";
}

export default function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<OrderDetailRouteProp>();
  const { orderId } = route.params;
  const { theme } = useTheme();

  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["/api/orders", orderId],
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  if (!order) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText>Order not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.orderHeader, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.orderIdRow}>
            <ThemedText style={styles.orderIdLabel}>Order ID</ThemedText>
            <ThemedText style={styles.orderId}>#{order.id.slice(-8).toUpperCase()}</ThemedText>
          </View>
          <ThemedText style={styles.orderDate}>{formatDate(order.createdAt)}</ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Order Status</ThemedText>
          <View style={[styles.timelineCard, { backgroundColor: theme.cardBackground }]}>
            {STATUS_STEPS.map((step, index) => {
              const status = getStepStatus(order.status, step.key);
              const isLast = index === STATUS_STEPS.length - 1;

              return (
                <View key={step.key} style={styles.timelineStep}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.stepCircle,
                        status === "completed" && styles.stepCompleted,
                        status === "current" && styles.stepCurrent,
                      ]}
                    >
                      {status === "completed" ? (
                        <Feather name="check" size={14} color="#FFFFFF" />
                      ) : (
                        <Feather
                          name={step.icon}
                          size={14}
                          color={status === "current" ? "#FFFFFF" : theme.textSecondary}
                        />
                      )}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.stepLine,
                          { backgroundColor: status === "completed" ? Colors.light.success : theme.border },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.stepContent}>
                    <ThemedText
                      style={[
                        styles.stepLabel,
                        status === "pending" && { opacity: 0.5 },
                        status === "current" && { fontWeight: "600" },
                      ]}
                    >
                      {step.label}
                    </ThemedText>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Order Summary</ThemedText>
          <View style={[styles.summaryCard, { backgroundColor: theme.cardBackground }]}>
            {order.items?.map((item) => (
              <View key={item.id} style={styles.orderItem}>
                <View style={styles.itemInfo}>
                  <ThemedText style={styles.itemName}>Mango Variety</ThemedText>
                  <ThemedText style={styles.itemQty}>{item.quantity} kg @ Rs. {item.pricePerKg}/kg</ThemedText>
                </View>
                <ThemedText style={styles.itemTotal}>
                  Rs. {(parseFloat(item.pricePerKg) * item.quantity).toFixed(2)}
                </ThemedText>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <ThemedText style={styles.summaryLabel}>Subtotal</ThemedText>
              <ThemedText style={styles.summaryValue}>
                Rs. {(parseFloat(order.totalAmount) - parseFloat(order.deliveryFee || "0")).toFixed(2)}
              </ThemedText>
            </View>
            <View style={styles.summaryRow}>
              <ThemedText style={styles.summaryLabel}>Delivery Fee</ThemedText>
              <ThemedText style={styles.summaryValue}>Rs. {order.deliveryFee || "0.00"}</ThemedText>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <ThemedText style={styles.totalLabel}>Total Amount</ThemedText>
              <ThemedText style={styles.totalValue}>Rs. {order.totalAmount}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.helpSection}>
          <Feather name="help-circle" size={20} color={Colors.light.accent} />
          <ThemedText style={styles.helpText}>
            Need help with your order? Contact us at support@grolocal.in
          </ThemedText>
        </View>
      </ScrollView>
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
  content: {
    paddingHorizontal: Spacing.lg,
  },
  orderHeader: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    ...Shadows.card,
  },
  orderIdRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  orderIdLabel: {
    fontSize: 14,
    opacity: 0.6,
  },
  orderId: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  orderDate: {
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  timelineCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    ...Shadows.card,
  },
  timelineStep: {
    flexDirection: "row",
    minHeight: 50,
  },
  timelineLeft: {
    alignItems: "center",
    width: 30,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.border,
    justifyContent: "center",
    alignItems: "center",
  },
  stepCompleted: {
    backgroundColor: Colors.light.success,
  },
  stepCurrent: {
    backgroundColor: Colors.light.accent,
  },
  stepLine: {
    width: 2,
    flex: 1,
    marginVertical: Spacing.xs,
  },
  stepContent: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: "center",
    paddingBottom: Spacing.md,
  },
  stepLabel: {
    fontSize: 15,
  },
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    ...Shadows.card,
  },
  orderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "500",
  },
  itemQty: {
    fontSize: 13,
    opacity: 0.6,
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: "500",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginVertical: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "500",
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: 0,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  helpSection: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.backgroundSecondary,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  helpText: {
    fontSize: 14,
    marginLeft: Spacing.md,
    flex: 1,
    opacity: 0.8,
  },
});
