import React, { useState } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from "react-native";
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

const STATUS_OPTIONS = ["pending", "confirmed", "processing", "out_for_delivery", "delivered", "cancelled"];

const STATUS_COLORS: Record<string, string> = {
  pending: "#FFA726",
  confirmed: "#42A5F5",
  processing: "#AB47BC",
  out_for_delivery: "#26A69A",
  delivered: "#66BB6A",
  cancelled: "#EF5350",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

type FilterStatus = "all" | string;

export default function AdminOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders", filterStatus],
    queryFn: async () => {
      const url = filterStatus === "all" ? "/api/orders" : `/api/orders?status=${filterStatus}`;
      const response = await fetch(`${process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : ""}${url}`);
      return response.json();
    },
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
              </View>
            ) : null}

            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Update Status</ThemedText>
              <View style={styles.statusButtons}>
                {STATUS_OPTIONS.map((status) => renderStatusButton(order, status))}
              </View>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText style={styles.title}>Order Management</ThemedText>
        <ThemedText style={styles.subtitle}>{orders.length} orders</ThemedText>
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
              <Feather name="inbox" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyText}>No orders found</ThemedText>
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
});
