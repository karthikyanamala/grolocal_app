import React, { useState } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator, Pressable, Alert, Platform, Modal, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { apiRequest, getApiUrl } from "@/lib/query-client";
import { useAuth } from "@/contexts/AuthContext";

function getBaseUrl() {
  return getApiUrl();
}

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
  paymentMethod?: string;
  paymentStatus?: string;
  totalAmount: string;
  deliveryFee: string | null;
  createdAt: string;
  items: OrderItem[];
  totalMangoCount?: number;
  seedsReturned?: boolean;
}

interface SeedReturn {
  id: string;
  orderId: string;
  status: string;
  requestedSeedCount: number;
  collectedSeedCount?: number;
  pickupDate?: string;
}

const ORDER_STATUS_STEPS = [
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

function isPaymentPendingOrFailed(status: string): boolean {
  return status === "payment_pending" || status === "payment_failed";
}

export default function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<OrderDetailRouteProp>();
  const navigation = useNavigation();
  const { orderId } = route.params;
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isRetrying, setIsRetrying] = useState(false);
  const [seedReturnModalVisible, setSeedReturnModalVisible] = useState(false);
  const [seedCountToReturn, setSeedCountToReturn] = useState("");

  const { data: order, isLoading, refetch } = useQuery<Order>({
    queryKey: ["/api/orders", orderId],
  });

  const { data: seedReturn } = useQuery<SeedReturn | null>({
    queryKey: ["/api/orders", orderId, "seed-return"],
    enabled: !!orderId,
  });

  const requestSeedReturnMutation = useMutation({
    mutationFn: async (seedCount: number) => {
      const response = await apiRequest("POST", `/api/orders/${orderId}/seed-return`, {
        userId: user?.id,
        seedCount,
      });
      return response.json();
    },
    onSuccess: () => {
      setSeedReturnModalVisible(false);
      setSeedCountToReturn("");
      Alert.alert(
        "Seed Return Requested",
        "Your seed return request has been submitted. Our team will pick up the seeds from your address soon."
      );
      queryClient.invalidateQueries({ queryKey: ["/api/orders", orderId, "seed-return"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders", orderId] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to request seed return. Please try again.");
    },
  });

  const handleSeedReturnRequest = () => {
    const seedCount = order?.totalMangoCount || 0;
    if (seedCount < 1) {
      Alert.alert("No Seeds", "This order has no seeds to return.");
      return;
    }
    requestSeedReturnMutation.mutate(seedCount);
  };

  const closeSeedReturnModal = () => {
    setSeedReturnModalVisible(false);
    setSeedCountToReturn("");
  };

  const retryPaymentMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/orders/${orderId}/retry-payment`, {});
      return response.json();
    },
    onSuccess: async (data) => {
      const checkoutUrl = new URL("/razorpay-checkout", getApiUrl());
      checkoutUrl.searchParams.set("orderId", data.id);
      checkoutUrl.searchParams.set("amount", data.amount.toString());
      checkoutUrl.searchParams.set("keyId", data.keyId);
      checkoutUrl.searchParams.set("appOrderId", orderId);
      checkoutUrl.searchParams.set("phone", user?.phone || "");
      checkoutUrl.searchParams.set("name", encodeURIComponent(user?.name || ""));
      
      setIsRetrying(true);
      await WebBrowser.openBrowserAsync(checkoutUrl.toString());
      setIsRetrying(false);
      
      queryClient.invalidateQueries({ queryKey: ["/api/orders", orderId] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders/user", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      refetch();
    },
    onError: (error) => {
      Alert.alert("Error", "Failed to retry payment. Please try again.");
      console.error("Retry payment error:", error);
    },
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

  const handleRetryPayment = () => {
    retryPaymentMutation.mutate();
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

  const paymentMethod = order.paymentMethod || "cod";
  const paymentStatus = order.paymentStatus || "pending";
  const isRazorpay = paymentMethod === "razorpay";
  const needsPayment = isRazorpay && isPaymentPendingOrFailed(order.status);
  const isPaymentFailed = order.status === "payment_failed";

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
          
          <View style={styles.paymentInfoRow}>
            <View style={[styles.paymentMethodBadge, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather 
                name={paymentMethod === "cod" ? "dollar-sign" : "credit-card"} 
                size={12} 
                color={theme.text} 
              />
              <ThemedText style={styles.paymentMethodText}>
                {paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"}
              </ThemedText>
            </View>
            <View style={[
              styles.paymentStatusBadge, 
              { 
                backgroundColor: paymentStatus === "paid" 
                  ? Colors.light.success 
                  : paymentStatus === "failed" 
                    ? "#EF5350" 
                    : "#FFA726" 
              }
            ]}>
              <ThemedText style={styles.paymentStatusText}>
                {paymentStatus === "paid" ? "Paid" : paymentStatus === "failed" ? "Failed" : "Pending"}
              </ThemedText>
            </View>
          </View>
        </View>

        {needsPayment ? (
          <View style={styles.section}>
            <View style={[
              styles.paymentPendingCard, 
              { 
                backgroundColor: isPaymentFailed ? "#FFEBEE" : "#FFF3E0",
                borderColor: isPaymentFailed ? "#EF5350" : "#FFA726",
              }
            ]}>
              <View style={styles.paymentPendingHeader}>
                <Feather 
                  name={isPaymentFailed ? "x-circle" : "clock"} 
                  size={24} 
                  color={isPaymentFailed ? "#EF5350" : "#FFA726"} 
                />
                <ThemedText style={[
                  styles.paymentPendingTitle,
                  { color: isPaymentFailed ? "#C62828" : "#E65100" }
                ]}>
                  {isPaymentFailed ? "Payment Failed" : "Payment Pending"}
                </ThemedText>
              </View>
              <ThemedText style={[styles.paymentPendingText, { color: "#424242" }]}>
                {isPaymentFailed 
                  ? "Your payment was not successful. Please retry to complete your order."
                  : "Your order is waiting for payment. Please complete payment to confirm your order."
                }
              </ThemedText>
              <Pressable
                onPress={handleRetryPayment}
                disabled={retryPaymentMutation.isPending || isRetrying}
                style={[
                  styles.retryButton,
                  { opacity: retryPaymentMutation.isPending || isRetrying ? 0.6 : 1 }
                ]}
              >
                {retryPaymentMutation.isPending || isRetrying ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="refresh-cw" size={16} color="#FFFFFF" />
                    <ThemedText style={styles.retryButtonText}>
                      {isPaymentFailed ? "Retry Payment" : "Complete Payment"}
                    </ThemedText>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Order Status</ThemedText>
            <View style={[styles.timelineCard, { backgroundColor: theme.cardBackground }]}>
              {ORDER_STATUS_STEPS.map((step, index) => {
                const status = getStepStatus(order.status, step.key);
                const isLast = index === ORDER_STATUS_STEPS.length - 1;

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
        )}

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

        {order.status === "delivered" && order.totalMangoCount && order.totalMangoCount > 0 ? (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Seed Return</ThemedText>
            {seedReturn ? (
              <View style={[styles.seedReturnCard, { backgroundColor: Colors.light.success + "15" }]}>
                <View style={styles.seedReturnHeader}>
                  <View style={styles.seedReturnIconContainer}>
                    <Feather name="sun" size={24} color={Colors.light.success} />
                  </View>
                  <View style={styles.seedReturnInfo}>
                    <ThemedText style={styles.seedReturnTitle}>
                      {seedReturn.status === "collected" ? "Seeds Collected" : 
                       seedReturn.status === "picked_up" ? "Pickup in Progress" : "Return Requested"}
                    </ThemedText>
                    <ThemedText style={styles.seedReturnCount}>
                      {seedReturn.collectedSeedCount || seedReturn.requestedSeedCount} seeds
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={styles.seedReturnStatus}>
                  {seedReturn.status === "collected" 
                    ? "Your seeds have been collected and credited to your Seed Wallet!"
                    : seedReturn.status === "picked_up"
                    ? "Our team is on the way to collect your seeds."
                    : seedReturn.pickupDate 
                    ? `Pickup scheduled for ${new Date(seedReturn.pickupDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}`
                    : "Our team will pick up your seeds soon."}
                </ThemedText>
              </View>
            ) : (
              <View style={[styles.seedReturnCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.seedReturnHeader}>
                  <View style={[styles.seedReturnIconContainer, { backgroundColor: Colors.light.primary + "20" }]}>
                    <Feather name="sun" size={24} color={Colors.light.primary} />
                  </View>
                  <View style={styles.seedReturnInfo}>
                    <ThemedText style={styles.seedReturnTitle}>Return Your Seeds</ThemedText>
                    <ThemedText style={styles.seedReturnHint}>
                      You have {order.totalMangoCount} seeds to return
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={styles.seedReturnDescription}>
                  Return your mango seeds and earn 20% off on future orders. Each seed helps plant a new mango tree!
                </ThemedText>
                <Pressable
                  onPress={() => {
                    setSeedCountToReturn(String(order.totalMangoCount || 0));
                    setSeedReturnModalVisible(true);
                  }}
                  style={({ pressed }) => [
                    styles.requestSeedReturnButton,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Feather name="gift" size={16} color="#FFFFFF" />
                  <ThemedText style={styles.requestSeedReturnText}>Request Pickup</ThemedText>
                </Pressable>
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.helpSection}>
          <Feather name="help-circle" size={20} color={Colors.light.accent} />
          <ThemedText style={styles.helpText}>
            Need help with your order? Contact us at support@grolocal.in
          </ThemedText>
        </View>
      </ScrollView>

      <Modal
        visible={seedReturnModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeSeedReturnModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeSeedReturnModal}>
          <Pressable style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Feather name="sun" size={32} color={Colors.light.success} />
              <ThemedText style={styles.modalTitle}>Return Seeds</ThemedText>
            </View>
            <ThemedText style={styles.modalSubtitle}>
              You are requesting pickup for all {order?.totalMangoCount || 0} seeds from this order.
            </ThemedText>
            <View style={[styles.seedCountDisplay, { backgroundColor: Colors.light.success + "15" }]}>
              <Feather name="package" size={24} color={Colors.light.success} />
              <ThemedText style={[styles.seedCountValue, { color: Colors.light.success }]}>
                {order?.totalMangoCount || 0} seeds
              </ThemedText>
            </View>
            <ThemedText style={styles.seedReturnNote}>
              Each seed returned helps plant a new mango tree and earns you 20% discount on future orders!
            </ThemedText>
            <View style={styles.modalButtons}>
              <Pressable
                onPress={closeSeedReturnModal}
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                onPress={handleSeedReturnRequest}
                disabled={requestSeedReturnMutation.isPending}
                style={[
                  styles.modalButton,
                  { 
                    backgroundColor: Colors.light.success,
                    opacity: requestSeedReturnMutation.isPending ? 0.5 : 1,
                  },
                ]}
              >
                {requestSeedReturnMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <ThemedText style={[styles.modalButtonText, { color: "#FFFFFF" }]}>Request Pickup</ThemedText>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    marginBottom: Spacing.md,
  },
  paymentInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  paymentMethodBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    gap: 4,
  },
  paymentMethodText: {
    fontSize: 12,
    fontWeight: "500",
  },
  paymentStatusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  paymentStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  paymentPendingCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  paymentPendingHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  paymentPendingTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  paymentPendingText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.accent,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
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
  seedReturnCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.light.success + "30",
    ...Shadows.card,
  },
  seedReturnHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  seedReturnIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.success + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  seedReturnInfo: {
    flex: 1,
  },
  seedReturnTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  seedReturnCount: {
    fontSize: 14,
    color: Colors.light.success,
    fontWeight: "600",
  },
  seedReturnHint: {
    fontSize: 13,
    opacity: 0.7,
  },
  seedReturnStatus: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 20,
  },
  seedReturnDescription: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  requestSeedReturnButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.success,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  requestSeedReturnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: Spacing.sm,
  },
  modalSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: "center",
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  seedInputContainer: {
    marginBottom: Spacing.lg,
  },
  seedInputLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  seedInput: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  seedCountDisplay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  seedCountValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  seedReturnNote: {
    fontSize: 13,
    opacity: 0.7,
    textAlign: "center",
    marginBottom: Spacing.lg,
    lineHeight: 18,
  },
});
