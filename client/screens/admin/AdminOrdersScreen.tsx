import React, { useState, useMemo } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl, TextInput, Modal, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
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
  userId: string;
  status: string;
  totalAmount: string;
  paymentMethod?: string;
  paymentStatus?: string;
  cancelledReason?: string;
  cancelledAt?: string;
  deliveryAssigneeId?: string | null;
  totalMangoCount?: number | null;
  mangoCountPerKg?: number | null;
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
  deliveryAssignee?: {
    id: string;
    name: string;
    phone: string;
  };
}

interface DeliveryStaff {
  id: string;
  name: string;
  phone: string;
}

const STATUS_OPTIONS = ["pending", "confirmed", "processing", "out_for_delivery", "delivered", "cancelled"];
const PAYMENT_METHOD_OPTIONS = ["all", "cod", "razorpay"];

const STATUS_COLORS: Record<string, string> = {
  pending: "#FFA726",
  payment_pending: "#FFA726",
  payment_failed: "#EF5350",
  confirmed: "#42A5F5",
  processing: "#AB47BC",
  out_for_delivery: "#26A69A",
  delivered: "#66BB6A",
  cancelled: "#EF5350",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  payment_pending: "Payment Pending",
  payment_failed: "Payment Failed",
  confirmed: "Confirmed",
  processing: "Processing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: "#FFA726",
  paid: "#66BB6A",
  failed: "#EF5350",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  razorpay: "Razorpay",
};

type FilterStatus = "all" | string;

export default function AdminOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null);
  const [processMangoModalVisible, setProcessMangoModalVisible] = useState(false);
  const [processMangoOrderId, setProcessMangoOrderId] = useState<string | null>(null);
  const [mangoCountPerKg, setMangoCountPerKg] = useState("");

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders", filterStatus],
    queryFn: async () => {
      const url = filterStatus === "all" ? "/api/orders" : `/api/orders?status=${filterStatus}`;
      const response = await fetch(`${process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : ""}${url}`);
      return response.json();
    },
  });

  const { data: deliveryStaff = [] } = useQuery<DeliveryStaff[]>({
    queryKey: ["/api/delivery-staff"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
  });

  const cancelOrderMutation = useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: string; reason: string }) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/cancel`, { reason });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setCancelModalVisible(false);
      setCancelOrderId(null);
      setCancelReason("");
      Alert.alert("Order Cancelled", "The order has been cancelled and the customer has been notified.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to cancel order. Please try again.");
    },
  });

  const assignStaffMutation = useMutation({
    mutationFn: async ({ orderId, staffId }: { orderId: string; staffId: string }) => {
      await apiRequest("PUT", `/api/orders/${orderId}/assign`, { deliveryAssigneeId: staffId });
      await apiRequest("PUT", `/api/orders/${orderId}/status`, { status: "out_for_delivery" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setAssignModalVisible(false);
      setAssignOrderId(null);
      Alert.alert("Assigned", "Order has been assigned for delivery.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to assign delivery staff.");
    },
  });

  const processMangoMutation = useMutation({
    mutationFn: async ({ orderId, mangoCount }: { orderId: string; mangoCount: number }) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/process-mangoes`, { mangoCountPerKg: mangoCount });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setProcessMangoModalVisible(false);
      setProcessMangoOrderId(null);
      setMangoCountPerKg("");
      Alert.alert("Order Confirmed", "Mango count recorded and order confirmed successfully.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to process mango count.");
    },
  });

  const filteredOrders = useMemo(() => {
    let result = orders;
    
    if (filterPaymentMethod !== "all") {
      result = result.filter((order) => order.paymentMethod === filterPaymentMethod);
    }
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter((order) =>
        order.id.toLowerCase().includes(query) ||
        order.user?.name?.toLowerCase().includes(query) ||
        order.user?.phone?.includes(query)
      );
    }
    
    return result;
  }, [orders, searchQuery, filterPaymentMethod]);

  const openCancelModal = (orderId: string) => {
    setCancelOrderId(orderId);
    setCancelReason("");
    setCancelModalVisible(true);
  };

  const openProcessMangoModal = (orderId: string) => {
    setProcessMangoOrderId(orderId);
    setMangoCountPerKg("");
    setProcessMangoModalVisible(true);
  };

  const handleProcessMango = () => {
    const count = parseInt(mangoCountPerKg, 10);
    if (!processMangoOrderId || !count || count < 1 || count > 20) {
      Alert.alert("Invalid Count", "Please enter a valid mango count between 1 and 20.");
      return;
    }
    processMangoMutation.mutate({ orderId: processMangoOrderId, mangoCount: count });
  };

  const handleCancelOrder = () => {
    if (!cancelOrderId || !cancelReason.trim()) {
      Alert.alert("Reason Required", "Please enter a reason for cancellation.");
      return;
    }
    cancelOrderMutation.mutate({ orderId: cancelOrderId, reason: cancelReason.trim() });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderStatusButton = (order: Order, status: string) => {
    const isActive = order.status === status;
    const isUpdating = updateStatusMutation.isPending;

    return (
      <Pressable
        key={status}
        onPress={() => !isActive && updateStatusMutation.mutate({ orderId: order.id, status })}
        disabled={isActive || isUpdating}
        style={[
          styles.statusButton,
          { 
            backgroundColor: isActive ? STATUS_COLORS[status] : theme.backgroundSecondary,
            opacity: isUpdating ? 0.5 : 1,
          },
        ]}
      >
        <ThemedText
          style={[styles.statusButtonText, { color: isActive ? "#FFFFFF" : theme.text }]}
        >
          {STATUS_LABELS[status]}
        </ThemedText>
      </Pressable>
    );
  };

  const renderOrder = ({ item: order }: { item: Order }) => {
    const isExpanded = expandedOrderId === order.id;
    const paymentMethod = order.paymentMethod || "cod";
    const paymentStatus = order.paymentStatus || "pending";

    return (
      <View style={[styles.orderCard, { backgroundColor: theme.cardBackground }]}>
        <Pressable
          onPress={() => setExpandedOrderId(isExpanded ? null : order.id)}
          style={styles.orderHeader}
        >
          <View style={styles.orderInfo}>
            <View style={styles.orderIdRow}>
              <ThemedText style={styles.orderId}>
                #{order.id.slice(-8).toUpperCase()}
              </ThemedText>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: STATUS_COLORS[order.status] || Colors.light.accent },
                ]}
              >
                <ThemedText style={styles.statusText}>
                  {STATUS_LABELS[order.status] || order.status}
                </ThemedText>
              </View>
            </View>
            <View style={styles.paymentRow}>
              <View style={[styles.paymentBadge, { backgroundColor: theme.backgroundSecondary }]}>
                <ThemedText style={styles.paymentMethodText}>
                  {PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod}
                </ThemedText>
              </View>
              <View
                style={[
                  styles.paymentStatusBadge,
                  { backgroundColor: PAYMENT_STATUS_COLORS[paymentStatus] },
                ]}
              >
                <ThemedText style={styles.paymentStatusText}>
                  {PAYMENT_STATUS_LABELS[paymentStatus] || paymentStatus}
                </ThemedText>
              </View>
            </View>
            <ThemedText style={styles.orderDate}>{formatDate(order.createdAt)}</ThemedText>
            <ThemedText style={styles.orderAmount}>Rs. {order.totalAmount}</ThemedText>
          </View>
          <Feather
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={24}
            color={theme.textSecondary}
          />
        </Pressable>

        {isExpanded ? (
          <View style={styles.expandedContent}>
            <View style={styles.divider} />
            
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Customer Details</ThemedText>
              {order.user ? (
                <>
                  <ThemedText style={styles.detailText}>{order.user.name || "No name"}</ThemedText>
                  <ThemedText style={styles.detailText}>{order.user.phone}</ThemedText>
                </>
              ) : null}
            </View>

            {order.address ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Delivery Address</ThemedText>
                <ThemedText style={styles.detailText}>
                  {order.address.society?.name}, {order.address.society?.area}
                </ThemedText>
                <ThemedText style={styles.detailText}>
                  Building {order.address.buildingNumber}, Floor {order.address.floor}, Flat {order.address.doorNumber}
                </ThemedText>
              </View>
            ) : null}

            {order.items && order.items.length > 0 ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Order Items</ThemedText>
                {order.items.map((item) => (
                  <View key={item.id} style={styles.itemRow}>
                    <ThemedText style={styles.itemName}>
                      {item.mangoVariety?.name || "Unknown Mango"}
                    </ThemedText>
                    <ThemedText style={styles.itemQty}>
                      {item.quantity} kg x Rs. {item.pricePerKg}
                    </ThemedText>
                  </View>
                ))}
                {order.totalMangoCount ? (
                  <View style={[styles.mangoCountBadge, { backgroundColor: Colors.light.success + "20" }]}>
                    <Feather name="package" size={14} color={Colors.light.success} />
                    <ThemedText style={[styles.mangoCountText, { color: Colors.light.success }]}>
                      {order.totalMangoCount} mangoes ({order.mangoCountPerKg} per kg)
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            ) : null}

            {(order.status === "pending" || order.status === "payment_pending") && !order.totalMangoCount ? (
              <View style={styles.section}>
                <Pressable
                  onPress={() => openProcessMangoModal(order.id)}
                  style={[styles.processButton, { backgroundColor: Colors.light.success }]}
                >
                  <Feather name="check-circle" size={18} color="#FFFFFF" />
                  <ThemedText style={styles.processButtonText}>Process and Confirm Order</ThemedText>
                </Pressable>
              </View>
            ) : null}

            {order.status === "cancelled" && order.cancelledReason ? (
              <View style={[styles.section, styles.cancelledSection]}>
                <ThemedText style={styles.sectionTitle}>Cancellation Reason</ThemedText>
                <ThemedText style={styles.cancelledReason}>{order.cancelledReason}</ThemedText>
              </View>
            ) : null}

            {order.deliveryAssignee ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Assigned To</ThemedText>
                <View style={styles.assigneeRow}>
                  <Feather name="user" size={16} color={theme.textSecondary} />
                  <ThemedText style={styles.detailText}>
                    {order.deliveryAssignee.name} ({order.deliveryAssignee.phone})
                  </ThemedText>
                </View>
              </View>
            ) : null}

            {order.status !== "cancelled" && order.status !== "delivered" ? (
              <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>Update Status</ThemedText>
                <View style={styles.statusButtons}>
                  {STATUS_OPTIONS.filter(s => s !== "cancelled").map((status) => renderStatusButton(order, status))}
                </View>
                
                {(order.status === "confirmed" || order.status === "processing") && deliveryStaff.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setAssignOrderId(order.id);
                      setAssignModalVisible(true);
                    }}
                    style={[styles.assignButton, { backgroundColor: Colors.light.accent }]}
                  >
                    <Feather name="truck" size={16} color="#FFFFFF" />
                    <ThemedText style={styles.assignButtonText}>Assign for Delivery</ThemedText>
                  </Pressable>
                ) : null}
                
                <Pressable
                  onPress={() => openCancelModal(order.id)}
                  style={[styles.cancelButton, { backgroundColor: STATUS_COLORS.cancelled }]}
                >
                  <Feather name="x-circle" size={16} color="#FFFFFF" />
                  <ThemedText style={styles.cancelButtonText}>Cancel Order</ThemedText>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText style={styles.title}>Order Management</ThemedText>
        <ThemedText style={styles.subtitle}>{filteredOrders.length} orders</ThemedText>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather name="search" size={18} color={theme.textSecondary} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by Order ID, name, or phone..."
          placeholderTextColor={theme.textSecondary}
          style={[styles.searchInput, { color: theme.text }]}
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery("")}>
            <Feather name="x" size={18} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.paymentMethodFilters}>
        <ThemedText style={styles.filterLabel}>Payment:</ThemedText>
        {PAYMENT_METHOD_OPTIONS.map((method) => (
          <Pressable
            key={method}
            onPress={() => setFilterPaymentMethod(method)}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  filterPaymentMethod === method
                    ? Colors.light.success
                    : theme.backgroundSecondary,
              },
            ]}
          >
            <ThemedText
              style={[
                styles.filterText,
                { color: filterPaymentMethod === method ? "#FFFFFF" : theme.text },
              ]}
            >
              {method === "all" ? "All" : method === "cod" ? "COD" : "Razorpay"}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <View style={styles.filters}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={["all", ...STATUS_OPTIONS]}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setFilterStatus(item)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    filterStatus === item
                      ? Colors.light.accent
                      : theme.backgroundSecondary,
                },
              ]}
            >
              <ThemedText
                style={[
                  styles.filterText,
                  { color: filterStatus === item ? "#FFFFFF" : theme.text },
                ]}
              >
                {item === "all" ? "All" : STATUS_LABELS[item]}
              </ThemedText>
            </Pressable>
          )}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.accent} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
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
              <Feather name="inbox" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyText}>
                {searchQuery ? "No matching orders found" : "No orders found"}
              </ThemedText>
            </View>
          }
        />
      )}

      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={styles.modalTitle}>Cancel Order</ThemedText>
            <ThemedText style={styles.modalSubtitle}>
              Please enter a reason for cancellation. This will be shown to the customer.
            </ThemedText>
            <TextInput
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="e.g., Out of stock, Unable to deliver..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
              style={[
                styles.cancelReasonInput,
                { backgroundColor: theme.backgroundSecondary, color: theme.text },
              ]}
            />
            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setCancelModalVisible(false)}
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText style={styles.modalButtonText}>Go Back</ThemedText>
              </Pressable>
              <Pressable
                onPress={handleCancelOrder}
                disabled={cancelOrderMutation.isPending}
                style={[
                  styles.modalButton,
                  { backgroundColor: STATUS_COLORS.cancelled, opacity: cancelOrderMutation.isPending ? 0.5 : 1 },
                ]}
              >
                <ThemedText style={[styles.modalButtonText, { color: "#FFFFFF" }]}>
                  {cancelOrderMutation.isPending ? "Cancelling..." : "Confirm Cancel"}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={assignModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={styles.modalTitle}>Assign Delivery</ThemedText>
            <ThemedText style={styles.modalSubtitle}>
              Select a delivery partner to assign this order.
            </ThemedText>
            <View style={styles.staffList}>
              {deliveryStaff.map((staff) => (
                <Pressable
                  key={staff.id}
                  onPress={() => {
                    if (assignOrderId) {
                      assignStaffMutation.mutate({ orderId: assignOrderId, staffId: staff.id });
                    }
                  }}
                  disabled={assignStaffMutation.isPending}
                  style={[styles.staffItem, { backgroundColor: theme.backgroundSecondary }]}
                >
                  <View style={styles.staffInfo}>
                    <Feather name="user" size={20} color={theme.text} />
                    <View>
                      <ThemedText style={styles.staffName}>{staff.name || "Unnamed"}</ThemedText>
                      <ThemedText style={styles.staffPhone}>{staff.phone}</ThemedText>
                    </View>
                  </View>
                  <Feather name="chevron-right" size={20} color={theme.textSecondary} />
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setAssignModalVisible(false)}
              style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary, marginTop: Spacing.md }]}
            >
              <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={processMangoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProcessMangoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.modalHeader}>
              <Feather name="package" size={32} color={Colors.light.success} />
              <ThemedText style={styles.modalTitle}>Process Mangoes</ThemedText>
            </View>
            <ThemedText style={styles.modalSubtitle}>
              Enter how many mangoes are in 1 kg for this order. This helps track seed returns.
            </ThemedText>
            <View style={styles.mangoInputContainer}>
              <ThemedText style={styles.mangoInputLabel}>Mangoes per kg:</ThemedText>
              <View style={styles.mangoCountPicker}>
                {[3, 4, 5, 6, 7, 8].map((count) => (
                  <Pressable
                    key={count}
                    onPress={() => setMangoCountPerKg(count.toString())}
                    style={[
                      styles.mangoCountOption,
                      { 
                        backgroundColor: mangoCountPerKg === count.toString() 
                          ? Colors.light.success 
                          : theme.backgroundSecondary 
                      },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.mangoCountOptionText,
                        { color: mangoCountPerKg === count.toString() ? "#FFFFFF" : theme.text },
                      ]}
                    >
                      {count}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={mangoCountPerKg}
                onChangeText={setMangoCountPerKg}
                placeholder="Or type a number (1-20)"
                placeholderTextColor={theme.textSecondary}
                keyboardType="number-pad"
                style={[
                  styles.mangoInput,
                  { backgroundColor: theme.backgroundSecondary, color: theme.text },
                ]}
              />
            </View>
            {mangoCountPerKg ? (
              <View style={[styles.previewBox, { backgroundColor: Colors.light.primary + "20" }]}>
                <ThemedText style={styles.previewText}>
                  Total order: {(() => {
                    const order = orders.find(o => o.id === processMangoOrderId);
                    const totalKg = order?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
                    const count = parseInt(mangoCountPerKg, 10) || 0;
                    return `${totalKg} kg = ${totalKg * count} mangoes`;
                  })()}
                </ThemedText>
              </View>
            ) : null}
            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setProcessMangoModalVisible(false)}
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                onPress={handleProcessMango}
                disabled={processMangoMutation.isPending || !mangoCountPerKg}
                style={[
                  styles.modalButton,
                  { 
                    backgroundColor: Colors.light.success, 
                    opacity: processMangoMutation.isPending || !mangoCountPerKg ? 0.5 : 1 
                  },
                ]}
              >
                <ThemedText style={[styles.modalButtonText, { color: "#FFFFFF" }]}>
                  {processMangoMutation.isPending ? "Processing..." : "Confirm Order"}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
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
  filters: {
    marginBottom: Spacing.md,
  },
  paymentMethodFilters: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginRight: Spacing.xs,
  },
  filterList: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.xs,
  },
  filterText: {
    fontSize: 13,
    fontWeight: "500",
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
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  orderDate: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: Spacing.xs,
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.accent,
    marginTop: Spacing.xs,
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
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.sm,
    opacity: 0.8,
  },
  detailText: {
    fontSize: 14,
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "500",
  },
  itemQty: {
    fontSize: 13,
    opacity: 0.7,
  },
  statusButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  statusButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  statusButtonText: {
    fontSize: 12,
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    marginTop: Spacing.md,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: Spacing.xs,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  paymentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  paymentMethodText: {
    fontSize: 10,
    fontWeight: "500",
  },
  paymentStatusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  paymentStatusText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  cancelledSection: {
    backgroundColor: "rgba(239, 83, 80, 0.1)",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  cancelledReason: {
    fontSize: 14,
    fontStyle: "italic",
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  cancelButtonText: {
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
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: Spacing.sm,
  },
  modalSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: Spacing.lg,
  },
  cancelReasonInput: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: Spacing.lg,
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
  assigneeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  assignButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  assignButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  staffList: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  staffItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  staffInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  staffName: {
    fontSize: 14,
    fontWeight: "600",
  },
  staffPhone: {
    fontSize: 12,
    opacity: 0.7,
  },
  mangoCountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  mangoCountText: {
    fontSize: 13,
    fontWeight: "600",
  },
  processButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  processButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  mangoInputContainer: {
    marginBottom: Spacing.lg,
  },
  mangoInputLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  mangoCountPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  mangoCountOption: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  mangoCountOptionText: {
    fontSize: 18,
    fontWeight: "700",
  },
  mangoInput: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: 16,
    textAlign: "center",
  },
  previewBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  previewText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
