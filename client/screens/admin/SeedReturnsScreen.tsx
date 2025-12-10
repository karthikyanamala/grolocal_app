import React, { useState } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl, Modal, Alert, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { apiRequest } from "@/lib/query-client";
import { useAuth } from "@/contexts/AuthContext";

interface SeedReturn {
  id: string;
  orderId: string;
  userId: string;
  requestedSeedCount: number;
  collectedSeedCount?: number;
  status: string;
  pickupDate?: string;
  collectedAt?: string;
  notes?: string;
  createdAt: string;
  order?: {
    id: string;
    totalAmount: string;
    totalMangoCount?: number;
    user?: { name: string; phone: string };
    address?: {
      buildingNumber: string;
      floor: string;
      doorNumber: string;
      society?: { name: string; area: string };
    };
  };
}

const STATUS_COLORS: Record<string, string> = {
  requested: "#FFA726",
  picked_up: "#42A5F5",
  collected: "#66BB6A",
};

const STATUS_LABELS: Record<string, string> = {
  requested: "Pending Pickup",
  picked_up: "In Progress",
  collected: "Collected",
};

type FilterStatus = "all" | "requested" | "picked_up" | "collected";

export default function SeedReturnsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [collectModalVisible, setCollectModalVisible] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<SeedReturn | null>(null);
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);
  const [scheduleReturn, setScheduleReturn] = useState<SeedReturn | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { data: seedReturns = [], isLoading, refetch, isRefetching } = useQuery<SeedReturn[]>({
    queryKey: filterStatus === "all" ? ["/api/seed-returns"] : [`/api/seed-returns?status=${filterStatus}`],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, collectedSeedCount }: { id: string; status: string; collectedSeedCount?: number }) => {
      const response = await apiRequest("PUT", `/api/seed-returns/${id}/status`, { 
        status, 
        collectedBy: user?.id,
        collectedSeedCount
      });
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/seed-returns"] });
      if (variables.status === "collected") {
        Alert.alert("Seeds Collected", "Seeds have been credited to the customer's wallet.");
      } else if (variables.status === "picked_up") {
        Alert.alert("Status Updated", "Marked as pickup in progress.");
      }
      setCollectModalVisible(false);
      setSelectedReturn(null);
    },
    onError: () => {
      Alert.alert("Error", "Failed to update status.");
    },
  });

  const schedulePickupMutation = useMutation({
    mutationFn: async ({ id, pickupDate }: { id: string; pickupDate: Date }) => {
      const response = await apiRequest("PUT", `/api/seed-returns/${id}/schedule-pickup`, { 
        pickupDate: pickupDate.toISOString(),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seed-returns"] });
      Alert.alert("Pickup Scheduled", "Customer will be notified about the pickup date.");
      setScheduleModalVisible(false);
      setScheduleReturn(null);
    },
    onError: () => {
      Alert.alert("Error", "Failed to schedule pickup.");
    },
  });

  const openScheduleModal = (seedReturn: SeedReturn) => {
    setScheduleReturn(seedReturn);
    setSelectedDate(seedReturn.pickupDate ? new Date(seedReturn.pickupDate) : new Date());
    setScheduleModalVisible(true);
    if (Platform.OS !== "web") {
      setShowDatePicker(true);
    }
  };

  const handleSchedulePickup = () => {
    if (!scheduleReturn) return;
    schedulePickupMutation.mutate({ id: scheduleReturn.id, pickupDate: selectedDate });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const filteredReturns = filterStatus === "all" 
    ? seedReturns 
    : seedReturns.filter(sr => sr.status === filterStatus);

  const openCollectModal = (seedReturn: SeedReturn) => {
    setSelectedReturn(seedReturn);
    setCollectModalVisible(true);
  };

  const renderSeedReturn = ({ item }: { item: SeedReturn }) => {
    const statusColor = STATUS_COLORS[item.status] || Colors.light.accent;
    
    return (
      <View style={[styles.card, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.cardHeader}>
          <View style={styles.orderInfo}>
            <ThemedText style={styles.orderId}>
              Order #{item.orderId.slice(-8).toUpperCase()}
            </ThemedText>
            <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
              <ThemedText style={styles.statusText}>
                {STATUS_LABELS[item.status] || item.status}
              </ThemedText>
            </View>
          </View>
          <ThemedText style={styles.seedCount}>
            {item.requestedSeedCount} seeds
          </ThemedText>
        </View>

        {item.order?.user ? (
          <View style={styles.customerInfo}>
            <Feather name="user" size={14} color={theme.textSecondary} />
            <ThemedText style={styles.customerText}>
              {item.order.user.name || "No name"} ({item.order.user.phone})
            </ThemedText>
          </View>
        ) : null}

        {item.order?.address ? (
          <View style={styles.addressInfo}>
            <Feather name="map-pin" size={14} color={theme.textSecondary} />
            <ThemedText style={styles.addressText}>
              {item.order.address.society?.name}, Bldg {item.order.address.buildingNumber}, 
              Floor {item.order.address.floor}, Flat {item.order.address.doorNumber}
            </ThemedText>
          </View>
        ) : null}

        <ThemedText style={styles.dateText}>
          Requested on {formatDate(item.createdAt)}
        </ThemedText>

        {item.pickupDate ? (
          <View style={[styles.pickupDateInfo, { backgroundColor: Colors.light.accent + "20" }]}>
            <Feather name="calendar" size={14} color={Colors.light.accent} />
            <ThemedText style={[styles.pickupDateText, { color: Colors.light.accent }]}>
              Pickup scheduled: {new Date(item.pickupDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </ThemedText>
          </View>
        ) : null}

        {item.status === "requested" ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => openScheduleModal(item)}
              style={[styles.actionButton, { backgroundColor: Colors.light.primary }]}
            >
              <Feather name="calendar" size={16} color="#FFFFFF" />
              <ThemedText style={styles.actionButtonText}>
                {item.pickupDate ? "Reschedule" : "Schedule Pickup"}
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => updateStatusMutation.mutate({ id: item.id, status: "picked_up" })}
              disabled={updateStatusMutation.isPending}
              style={[styles.actionButton, { backgroundColor: Colors.light.accent }]}
            >
              <Feather name="truck" size={16} color="#FFFFFF" />
              <ThemedText style={styles.actionButtonText}>Start Pickup</ThemedText>
            </Pressable>
          </View>
        ) : null}

        {item.status === "picked_up" ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => openCollectModal(item)}
              style={[styles.actionButton, { backgroundColor: Colors.light.success }]}
            >
              <Feather name="check-circle" size={16} color="#FFFFFF" />
              <ThemedText style={styles.actionButtonText}>Collect Seeds</ThemedText>
            </Pressable>
          </View>
        ) : null}

        {item.status === "collected" ? (
          <View style={[styles.collectedInfo, { backgroundColor: Colors.light.success + "20" }]}>
            <Feather name="check" size={16} color={Colors.light.success} />
            <ThemedText style={[styles.collectedText, { color: Colors.light.success }]}>
              {item.collectedSeedCount || item.requestedSeedCount} seeds credited to wallet
            </ThemedText>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText style={styles.title}>Seed Returns</ThemedText>
        <ThemedText style={styles.subtitle}>
          {filteredReturns.length} return requests
        </ThemedText>
      </View>

      <View style={styles.filters}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={["all", "requested", "picked_up", "collected"] as FilterStatus[]}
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
                      ? Colors.light.success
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
          <ActivityIndicator size="large" color={Colors.light.success} />
        </View>
      ) : (
        <FlatList
          data={filteredReturns}
          keyExtractor={(item) => item.id}
          renderItem={renderSeedReturn}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              colors={[Colors.light.success]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="package" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyText}>
                No seed return requests
              </ThemedText>
            </View>
          }
        />
      )}

      <Modal
        visible={collectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCollectModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.modalHeader}>
              <Feather name="check-circle" size={32} color={Colors.light.success} />
              <ThemedText style={styles.modalTitle}>Confirm Collection</ThemedText>
            </View>
            <ThemedText style={styles.modalSubtitle}>
              Confirm that you have collected {selectedReturn?.requestedSeedCount} seeds from the customer.
              These seeds will be credited to their wallet.
            </ThemedText>
            <View style={[styles.previewBox, { backgroundColor: Colors.light.success + "20" }]}>
              <ThemedText style={styles.previewText}>
                {selectedReturn?.requestedSeedCount} seeds will be added to customer's Seed Wallet
              </ThemedText>
            </View>
            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setCollectModalVisible(false)}
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (selectedReturn) {
                    updateStatusMutation.mutate({ 
                      id: selectedReturn.id, 
                      status: "collected",
                      collectedSeedCount: selectedReturn.requestedSeedCount
                    });
                  }
                }}
                disabled={updateStatusMutation.isPending}
                style={[
                  styles.modalButton,
                  { backgroundColor: Colors.light.success, opacity: updateStatusMutation.isPending ? 0.5 : 1 },
                ]}
              >
                <ThemedText style={[styles.modalButtonText, { color: "#FFFFFF" }]}>
                  {updateStatusMutation.isPending ? "Processing..." : "Confirm Collection"}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={scheduleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setScheduleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.modalHeader}>
              <Feather name="calendar" size={32} color={Colors.light.primary} />
              <ThemedText style={styles.modalTitle}>Schedule Pickup</ThemedText>
            </View>
            <ThemedText style={styles.modalSubtitle}>
              Select a date for seed pickup. The customer will be notified.
            </ThemedText>
            
            {Platform.OS === "web" ? (
              <View style={styles.webDatePicker}>
                <input
                  type="date"
                  value={selectedDate.toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(new Date(e.target.value))}
                  min={new Date().toISOString().split('T')[0]}
                  style={{ fontSize: 16, padding: 12, borderRadius: 8, border: '1px solid #ddd', width: '100%' }}
                />
              </View>
            ) : showDatePicker ? (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                minimumDate={new Date()}
                onChange={(event: DateTimePickerEvent, date?: Date) => {
                  setShowDatePicker(Platform.OS === "ios");
                  if (date) setSelectedDate(date);
                }}
              />
            ) : (
              <Pressable onPress={() => setShowDatePicker(true)} style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary }]}>
                <Feather name="calendar" size={18} color={theme.text} />
                <ThemedText>
                  {selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                </ThemedText>
              </Pressable>
            )}
            
            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setScheduleModalVisible(false)}
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText style={styles.modalButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                onPress={handleSchedulePickup}
                disabled={schedulePickupMutation.isPending}
                style={[
                  styles.modalButton,
                  { backgroundColor: Colors.light.primary, opacity: schedulePickupMutation.isPending ? 0.5 : 1 },
                ]}
              >
                <ThemedText style={[styles.modalButtonText, { color: "#FFFFFF" }]}>
                  {schedulePickupMutation.isPending ? "Scheduling..." : "Schedule"}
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
  card: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    alignSelf: "flex-start",
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  seedCount: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.light.success,
  },
  customerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  customerText: {
    fontSize: 13,
    opacity: 0.8,
  },
  addressInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  addressText: {
    fontSize: 12,
    opacity: 0.7,
    flex: 1,
  },
  dateText: {
    fontSize: 12,
    opacity: 0.5,
    marginBottom: Spacing.sm,
  },
  actions: {
    marginTop: Spacing.sm,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  collectedInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  collectedText: {
    fontSize: 13,
    fontWeight: "600",
  },
  pickupDateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  pickupDateText: {
    fontSize: 13,
    fontWeight: "600",
  },
  webDatePicker: {
    marginVertical: Spacing.lg,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginVertical: Spacing.lg,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 3,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
    opacity: 0.6,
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
    marginBottom: Spacing.md,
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
  },
  previewBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  previewText: {
    fontSize: 14,
    fontWeight: "600",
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
});
