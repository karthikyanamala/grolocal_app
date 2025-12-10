import React from "react";
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface SeedReturn {
  id: string;
  orderId: string;
  requestedSeedCount: number;
  collectedSeedCount?: number;
  status: string;
  pickupDate?: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  requested: "#FFA726",
  picked_up: "#42A5F5",
  collected: "#66BB6A",
};

const STATUS_LABELS: Record<string, string> = {
  requested: "Pickup Pending",
  picked_up: "In Progress",
  collected: "Completed",
};

export default function MySeedReturnsScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { data: seedReturns = [], isLoading, refetch, isRefetching } = useQuery<SeedReturn[]>({
    queryKey: [`/api/seed-returns/user/${user?.id}`],
    enabled: !!user?.id,
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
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
        </View>

        <View style={styles.seedInfo}>
          <View style={[styles.seedIconContainer, { backgroundColor: Colors.light.success + "20" }]}>
            <Feather name="sun" size={20} color={Colors.light.success} />
          </View>
          <View>
            <ThemedText style={styles.seedCount}>
              {item.collectedSeedCount || item.requestedSeedCount} seeds
            </ThemedText>
            <ThemedText style={styles.seedSubtext}>
              {item.status === "collected" ? "Credited to wallet" : "Awaiting pickup"}
            </ThemedText>
          </View>
        </View>

        {item.pickupDate && item.status !== "collected" ? (
          <View style={[styles.pickupDateInfo, { backgroundColor: Colors.light.primary + "15" }]}>
            <Feather name="calendar" size={16} color={Colors.light.primary} />
            <ThemedText style={[styles.pickupDateText, { color: Colors.light.primary }]}>
              Pickup scheduled: {new Date(item.pickupDate).toLocaleDateString('en-IN', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'short' 
              })}
            </ThemedText>
          </View>
        ) : null}

        {item.status === "collected" ? (
          <View style={[styles.completedInfo, { backgroundColor: Colors.light.success + "15" }]}>
            <Feather name="check-circle" size={16} color={Colors.light.success} />
            <ThemedText style={[styles.completedText, { color: Colors.light.success }]}>
              Seeds credited to your wallet. Thank you for planting trees!
            </ThemedText>
          </View>
        ) : null}

        <ThemedText style={styles.dateText}>
          Requested on {formatDate(item.createdAt)}
        </ThemedText>
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <ThemedText style={styles.title}>My Seed Returns</ThemedText>
        <ThemedText style={styles.subtitle}>
          {seedReturns.length} return request{seedReturns.length !== 1 ? "s" : ""}
        </ThemedText>
      </View>

      <View style={[styles.infoCard, { backgroundColor: Colors.light.primary + "15" }]}>
        <Feather name="info" size={18} color={Colors.light.primary} />
        <ThemedText style={[styles.infoText, { color: Colors.light.primary }]}>
          Return your mango seeds and earn 20% off on future orders. Each seed helps plant a new mango tree!
        </ThemedText>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.success} />
        </View>
      ) : (
        <FlatList
          data={seedReturns}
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
              <Feather name="sun" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyText}>
                No seed returns yet
              </ThemedText>
              <ThemedText style={styles.emptySubtext}>
                After receiving your mangoes, you can request seed pickup from the order details page.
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
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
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
    marginBottom: Spacing.md,
  },
  orderInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderId: {
    fontSize: 16,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  seedInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  seedIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  seedCount: {
    fontSize: 18,
    fontWeight: "700",
  },
  seedSubtext: {
    fontSize: 13,
    opacity: 0.6,
  },
  pickupDateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  pickupDateText: {
    fontSize: 14,
    fontWeight: "600",
  },
  completedInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  completedText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  dateText: {
    fontSize: 12,
    opacity: 0.5,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 3,
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: Spacing.lg,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
    opacity: 0.6,
    marginTop: Spacing.sm,
  },
});
