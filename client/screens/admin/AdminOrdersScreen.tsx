import React, { useState, useMemo, useCallback } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl, TextInput, Modal, Alert, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Print from "expo-print";
import DateTimePicker from "@react-native-community/datetimepicker";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { apiRequest, getApiUrl } from "@/lib/query-client";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { SeedReturn } from "@shared/schema";

type DatePreset = "today" | "yesterday" | "this_week" | "last_week" | "custom" | "all";

interface OrderAnalytics {
  totalOrders: number;
  totalRevenue: string;
  byPaymentMethod: { cod: number; razorpay: number };
  byStatus: { pending: number; confirmed: number; processing: number; out_for_delivery: number; delivered: number; cancelled: number };
  byPaymentStatus: { pending: number; paid: number; failed: number };
  dateRange: { start: string; end: string };
}

interface SocietyAnalytics {
  bySociety: Array<{
    societyId: string;
    name: string;
    area: string;
    orderCount: number;
    totalRevenue: string;
    codCount: number;
    razorpayCount: number;
  }>;
  dateRange: { start: string; end: string };
}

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

const getDateRange = (preset: DatePreset, customStart?: Date, customEnd?: Date): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  switch (preset) {
    case "today":
      return { startDate: today, endDate: tomorrow };
    case "yesterday": {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return { startDate: yesterday, endDate: today };
    }
    case "this_week": {
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      return { startDate: monday, endDate: tomorrow };
    }
    case "last_week": {
      const dayOfWeek = today.getDay();
      const thisMonday = new Date(today);
      thisMonday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      const lastMonday = new Date(thisMonday);
      lastMonday.setDate(thisMonday.getDate() - 7);
      return { startDate: lastMonday, endDate: thisMonday };
    }
    case "custom":
      return {
        startDate: customStart || today,
        endDate: new Date((customEnd || today).getTime() + 86400000),
      };
    default:
      return { startDate: new Date(2020, 0, 1), endDate: tomorrow };
  }
};

export default function AdminOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showSocietyAnalytics, setShowSocietyAnalytics] = useState(false);

  const { startDate, endDate } = useMemo(
    () => getDateRange(datePreset, customStartDate, customEndDate),
    [datePreset, customStartDate, customEndDate]
  );

  const dateQueryKey = useMemo(() => {
    if (datePreset === "all") return "all";
    if (datePreset === "custom") return `${customStartDate.toDateString()}-${customEndDate.toDateString()}`;
    return datePreset;
  }, [datePreset, customStartDate, customEndDate]);

  const { data: pendingSeedReturns = [] } = useQuery<SeedReturn[]>({
    queryKey: ["/api/seed-returns?status=requested"],
  });

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders", filterStatus, dateQueryKey],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus !== "all") params.set("status", filterStatus);
      if (datePreset !== "all") {
        params.set("startDate", startDate.toISOString());
        params.set("endDate", endDate.toISOString());
      }
      const url = `/api/orders${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(`${getApiUrl()}${url}`);
      return response.json();
    },
  });

  const { data: analytics } = useQuery<OrderAnalytics>({
    queryKey: ["/api/orders/analytics", dateQueryKey],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (datePreset !== "all") {
        params.set("startDate", startDate.toISOString());
        params.set("endDate", endDate.toISOString());
      }
      const url = `/api/orders/analytics${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(`${getApiUrl()}${url}`);
      return response.json();
    },
    enabled: showAnalytics,
  });

  const { data: societyAnalytics } = useQuery<SocietyAnalytics>({
    queryKey: ["/api/orders/by-society", dateQueryKey],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (datePreset !== "all") {
        params.set("startDate", startDate.toISOString());
        params.set("endDate", endDate.toISOString());
      }
      const url = `/api/orders/by-society${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(`${getApiUrl()}${url}`);
      return response.json();
    },
    enabled: showSocietyAnalytics,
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
    mutationFn: async ({ orderId, totalMangoCount }: { orderId: string; totalMangoCount: number }) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/process-mangoes`, { totalMangoCount });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setProcessMangoModalVisible(false);
      setProcessMangoOrderId(null);
      setMangoCountPerKg("");
      Alert.alert("Success", "Seed count updated successfully.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to update seed count.");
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
    if (!processMangoOrderId || !count || count < 1) {
      Alert.alert("Invalid Count", "Please enter a valid seed count (at least 1).");
      return;
    }
    processMangoMutation.mutate({ orderId: processMangoOrderId, totalMangoCount: count });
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

  const printOrders = async (ordersToPrint: Order[]) => {
    if (ordersToPrint.length === 0) {
      Alert.alert("No Orders", "No orders to print.");
      return;
    }

    const html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { text-align: center; color: #FF8C42; margin-bottom: 10px; }
            .print-date { text-align: center; color: #666; margin-bottom: 20px; }
            .order { border: 1px solid #ddd; padding: 15px; margin-bottom: 15px; page-break-inside: avoid; }
            .order-header { display: flex; justify-content: space-between; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 10px; }
            .order-id { font-weight: bold; font-size: 16px; }
            .status { padding: 4px 8px; border-radius: 4px; font-size: 12px; color: white; }
            .status-pending { background: #FFA726; }
            .status-confirmed { background: #42A5F5; }
            .customer { margin: 10px 0; }
            .address { color: #666; font-size: 14px; }
            .items { margin: 10px 0; }
            .item { display: flex; justify-content: space-between; padding: 5px 0; }
            .total { font-weight: bold; font-size: 16px; text-align: right; margin-top: 10px; border-top: 1px solid #eee; padding-top: 10px; }
            .seeds { color: #4CAF50; font-size: 14px; margin-top: 5px; }
          </style>
        </head>
        <body>
          <h1>GroLocal - Order List</h1>
          <p class="print-date">Printed on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
          ${ordersToPrint.map(order => `
            <div class="order">
              <div class="order-header">
                <span class="order-id">#${order.id.slice(-8).toUpperCase()}</span>
                <span class="status status-${order.status}">${STATUS_LABELS[order.status] || order.status}</span>
              </div>
              <div class="customer">
                <strong>${order.user?.name || 'Unknown'}</strong> - ${order.user?.phone || 'N/A'}
              </div>
              <div class="address">
                ${order.address?.society?.name || ''}, Bldg ${order.address?.buildingNumber || ''}, 
                Floor ${order.address?.floor || ''}, Flat ${order.address?.doorNumber || ''}
              </div>
              <div class="items">
                ${order.items?.map(item => `
                  <div class="item">
                    <span>${item.mangoVariety?.name || 'Mango'} - ${item.quantity} kg</span>
                    <span>Rs. ${(parseFloat(item.pricePerKg) * item.quantity).toFixed(2)}</span>
                  </div>
                `).join('') || ''}
              </div>
              ${order.totalMangoCount ? `<div class="seeds">Seeds: ${order.totalMangoCount}</div>` : ''}
              <div class="total">Total: Rs. ${order.totalAmount}</div>
            </div>
          `).join('')}
        </body>
      </html>
    `;

    try {
      await Print.printAsync({ html });
    } catch (error) {
      console.error("Print error:", error);
      Alert.alert("Print Error", "Failed to print orders.");
    }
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

            {(order.status === "pending" || order.status === "payment_pending" || order.status === "confirmed") ? (
              <View style={styles.section}>
                <Pressable
                  onPress={() => openProcessMangoModal(order.id)}
                  style={[styles.processButton, { backgroundColor: order.totalMangoCount ? Colors.light.accent : Colors.light.success }]}
                >
                  <Feather name={order.totalMangoCount ? "edit" : "check-circle"} size={18} color="#FFFFFF" />
                  <ThemedText style={styles.processButtonText}>
                    {order.totalMangoCount ? "Update Seed Count" : "Process and Confirm Order"}
                  </ThemedText>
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
        <View style={styles.headerTop}>
          <View>
            <ThemedText style={styles.title}>Order Management</ThemedText>
            <ThemedText style={styles.subtitle}>{filteredOrders.length} orders</ThemedText>
          </View>
          <View style={styles.printButtons}>
            <Pressable
              onPress={() => printOrders(filteredOrders.filter(o => o.status === "pending" || o.status === "payment_pending"))}
              style={[styles.printButton, { backgroundColor: STATUS_COLORS.pending }]}
            >
              <Feather name="printer" size={14} color="#FFFFFF" />
              <ThemedText style={styles.printButtonText}>Pending</ThemedText>
            </Pressable>
            <Pressable
              onPress={() => printOrders(filteredOrders.filter(o => o.status === "confirmed"))}
              style={[styles.printButton, { backgroundColor: STATUS_COLORS.confirmed }]}
            >
              <Feather name="printer" size={14} color="#FFFFFF" />
              <ThemedText style={styles.printButtonText}>Confirmed</ThemedText>
            </Pressable>
          </View>
        </View>
        
        <Pressable
          onPress={() => navigation.navigate("AdminSeedReturns")}
          style={[styles.seedReturnsButton, { backgroundColor: Colors.light.success }]}
        >
          <View style={styles.seedReturnsContent}>
            <Feather name="refresh-cw" size={18} color="#FFFFFF" />
            <ThemedText style={styles.seedReturnsText}>Seed Returns</ThemedText>
          </View>
          {pendingSeedReturns.length > 0 ? (
            <View style={styles.seedReturnsBadge}>
              <ThemedText style={styles.seedReturnsBadgeText}>
                {pendingSeedReturns.length}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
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

      <View style={styles.dateFilters}>
        <ThemedText style={styles.filterLabel}>Date:</ThemedText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateFilterScroll}>
          {([
            { key: "all", label: "All Time" },
            { key: "today", label: "Today" },
            { key: "yesterday", label: "Yesterday" },
            { key: "this_week", label: "This Week" },
            { key: "last_week", label: "Last Week" },
            { key: "custom", label: "Custom" },
          ] as const).map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setDatePreset(item.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    datePreset === item.key
                      ? Colors.light.primary
                      : theme.backgroundSecondary,
                },
              ]}
            >
              <ThemedText
                style={[
                  styles.filterText,
                  { color: datePreset === item.key ? "#FFFFFF" : theme.text },
                ]}
              >
                {item.label}
              </ThemedText>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {datePreset === "custom" ? (
        <View style={styles.customDateContainer}>
          <Pressable
            onPress={() => setShowStartPicker(true)}
            style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
          >
            <Feather name="calendar" size={14} color={theme.text} />
            <ThemedText style={styles.dateButtonText}>
              From: {customStartDate.toLocaleDateString("en-IN")}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => setShowEndPicker(true)}
            style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}
          >
            <Feather name="calendar" size={14} color={theme.text} />
            <ThemedText style={styles.dateButtonText}>
              To: {customEndDate.toLocaleDateString("en-IN")}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {showStartPicker ? (
        <DateTimePicker
          value={customStartDate}
          mode="date"
          onChange={(_, date) => {
            setShowStartPicker(false);
            if (date) setCustomStartDate(date);
          }}
        />
      ) : null}

      {showEndPicker ? (
        <DateTimePicker
          value={customEndDate}
          mode="date"
          onChange={(_, date) => {
            setShowEndPicker(false);
            if (date) setCustomEndDate(date);
          }}
        />
      ) : null}

      <View style={styles.analyticsButtons}>
        <Pressable
          onPress={() => setShowAnalytics(!showAnalytics)}
          style={[styles.analyticsButton, { backgroundColor: showAnalytics ? Colors.light.accent : theme.backgroundSecondary }]}
        >
          <Feather name="bar-chart-2" size={14} color={showAnalytics ? "#FFFFFF" : theme.text} />
          <ThemedText style={[styles.analyticsButtonText, { color: showAnalytics ? "#FFFFFF" : theme.text }]}>
            Summary
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setShowSocietyAnalytics(!showSocietyAnalytics)}
          style={[styles.analyticsButton, { backgroundColor: showSocietyAnalytics ? Colors.light.accent : theme.backgroundSecondary }]}
        >
          <Feather name="home" size={14} color={showSocietyAnalytics ? "#FFFFFF" : theme.text} />
          <ThemedText style={[styles.analyticsButtonText, { color: showSocietyAnalytics ? "#FFFFFF" : theme.text }]}>
            By Society
          </ThemedText>
        </Pressable>
      </View>

      {showAnalytics && analytics ? (
        <View style={[styles.analyticsCard, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.analyticsHeader}>
            <ThemedText style={styles.analyticsTitle}>Order Summary</ThemedText>
            <ThemedText style={styles.analyticsDateRange}>
              {datePreset === "all" ? "All Time" : `${startDate.toLocaleDateString("en-IN")} - ${endDate.toLocaleDateString("en-IN")}`}
            </ThemedText>
          </View>
          <View style={styles.analyticsGrid}>
            <View style={[styles.analyticsItem, { backgroundColor: Colors.light.primary + "20" }]}>
              <ThemedText style={[styles.analyticsValue, { color: Colors.light.primary }]}>{analytics.totalOrders}</ThemedText>
              <ThemedText style={styles.analyticsLabel}>Total Orders</ThemedText>
            </View>
            <View style={[styles.analyticsItem, { backgroundColor: Colors.light.success + "20" }]}>
              <ThemedText style={[styles.analyticsValue, { color: Colors.light.success }]}>Rs. {analytics.totalRevenue}</ThemedText>
              <ThemedText style={styles.analyticsLabel}>Revenue</ThemedText>
            </View>
          </View>
          <View style={styles.analyticsDivider} />
          <ThemedText style={styles.analyticsSubtitle}>Payment Method</ThemedText>
          <View style={styles.analyticsRow}>
            <View style={styles.analyticsRowItem}>
              <Feather name="dollar-sign" size={14} color={theme.textSecondary} />
              <ThemedText style={styles.analyticsRowLabel}>COD:</ThemedText>
              <ThemedText style={styles.analyticsRowValue}>{analytics.byPaymentMethod.cod}</ThemedText>
            </View>
            <View style={styles.analyticsRowItem}>
              <Feather name="credit-card" size={14} color={theme.textSecondary} />
              <ThemedText style={styles.analyticsRowLabel}>Online:</ThemedText>
              <ThemedText style={styles.analyticsRowValue}>{analytics.byPaymentMethod.razorpay}</ThemedText>
            </View>
          </View>
          <View style={styles.analyticsDivider} />
          <ThemedText style={styles.analyticsSubtitle}>Order Status</ThemedText>
          <View style={styles.statusGrid}>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.pending + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.pending }]}>{analytics.byStatus.pending}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Pending</ThemedText>
            </View>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.confirmed + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.confirmed }]}>{analytics.byStatus.confirmed}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Confirmed</ThemedText>
            </View>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.processing + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.processing }]}>{analytics.byStatus.processing}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Processing</ThemedText>
            </View>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.out_for_delivery + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.out_for_delivery }]}>{analytics.byStatus.out_for_delivery}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Out</ThemedText>
            </View>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.delivered + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.delivered }]}>{analytics.byStatus.delivered}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Delivered</ThemedText>
            </View>
            <View style={[styles.statusItem, { backgroundColor: STATUS_COLORS.cancelled + "20" }]}>
              <ThemedText style={[styles.statusItemValue, { color: STATUS_COLORS.cancelled }]}>{analytics.byStatus.cancelled}</ThemedText>
              <ThemedText style={styles.statusItemLabel}>Cancelled</ThemedText>
            </View>
          </View>
        </View>
      ) : null}

      {showSocietyAnalytics && societyAnalytics?.bySociety ? (
        <View style={[styles.analyticsCard, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.analyticsHeader}>
            <ThemedText style={styles.analyticsTitle}>Orders by Society</ThemedText>
            <ThemedText style={styles.analyticsDateRange}>
              {datePreset === "all" ? "All Time" : `${startDate.toLocaleDateString("en-IN")} - ${endDate.toLocaleDateString("en-IN")}`}
            </ThemedText>
          </View>
          {societyAnalytics.bySociety.length === 0 ? (
            <ThemedText style={styles.noDataText}>No orders in this period</ThemedText>
          ) : (
            societyAnalytics.bySociety.map((society, index) => (
              <View key={society.societyId} style={[styles.societyRow, index > 0 && styles.societyRowBorder]}>
                <View style={styles.societyInfo}>
                  <ThemedText style={styles.societyName}>{society.name}</ThemedText>
                  <ThemedText style={styles.societyArea}>{society.area}</ThemedText>
                </View>
                <View style={styles.societyStats}>
                  <ThemedText style={styles.societyOrders}>{society.orderCount} orders</ThemedText>
                  <ThemedText style={styles.societyRevenue}>Rs. {society.totalRevenue}</ThemedText>
                  <View style={styles.societyPayment}>
                    <ThemedText style={styles.societyPaymentText}>COD: {society.codCount}</ThemedText>
                    <ThemedText style={styles.societyPaymentText}>Online: {society.razorpayCount}</ThemedText>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}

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
              <Feather name="sun" size={32} color={Colors.light.success} />
              <ThemedText style={styles.modalTitle}>Update Seed Count</ThemedText>
            </View>
            <ThemedText style={styles.modalSubtitle}>
              Enter the total number of seeds for this entire order. This tracks how many seeds the customer can return.
            </ThemedText>
            <View style={styles.mangoInputContainer}>
              <ThemedText style={styles.mangoInputLabel}>Total seeds in order:</ThemedText>
              <TextInput
                value={mangoCountPerKg}
                onChangeText={setMangoCountPerKg}
                placeholder="e.g., 15 seeds for 5kg order"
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
                  {parseInt(mangoCountPerKg, 10) || 0} seeds can be returned for 20% discount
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
                  {processMangoMutation.isPending ? "Saving..." : "Save"}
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
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  printButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  printButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  printButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  seedReturnsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  seedReturnsContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  seedReturnsText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  seedReturnsBadge: {
    backgroundColor: Colors.light.error,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    minWidth: 24,
    alignItems: "center",
  },
  seedReturnsBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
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
  dateFilters: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  dateFilterScroll: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  customDateContainer: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  dateButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  dateButtonText: {
    fontSize: 12,
  },
  analyticsButtons: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  analyticsButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  analyticsButtonText: {
    fontSize: 12,
    fontWeight: "500",
  },
  analyticsCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  analyticsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  analyticsTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  analyticsDateRange: {
    fontSize: 11,
    opacity: 0.7,
  },
  analyticsGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  analyticsItem: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  analyticsValue: {
    fontSize: 20,
    fontWeight: "700",
  },
  analyticsLabel: {
    fontSize: 11,
    opacity: 0.7,
    marginTop: 2,
  },
  analyticsDivider: {
    height: 1,
    backgroundColor: "rgba(0,0,0,0.1)",
    marginVertical: Spacing.md,
  },
  analyticsSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  analyticsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  analyticsRowItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  analyticsRowLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  analyticsRowValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  statusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  statusItem: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    minWidth: 50,
  },
  statusItemValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  statusItemLabel: {
    fontSize: 9,
    opacity: 0.8,
  },
  noDataText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  societyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: Spacing.sm,
  },
  societyRowBorder: {
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  societyInfo: {
    flex: 1,
  },
  societyName: {
    fontSize: 14,
    fontWeight: "600",
  },
  societyArea: {
    fontSize: 11,
    opacity: 0.6,
  },
  societyStats: {
    alignItems: "flex-end",
  },
  societyOrders: {
    fontSize: 13,
    fontWeight: "600",
  },
  societyRevenue: {
    fontSize: 12,
    color: Colors.light.success,
  },
  societyPayment: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: 2,
  },
  societyPaymentText: {
    fontSize: 10,
    opacity: 0.6,
  },
});
