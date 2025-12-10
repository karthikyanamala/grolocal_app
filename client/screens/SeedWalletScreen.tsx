import React from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl } from "react-native";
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

interface SeedWallet {
  id: string;
  userId: string;
  availableSeeds: number;
  totalSeedsCollected: number;
  totalSeedsRedeemed: number;
  totalAmountSaved: string;
}

interface SeedTransaction {
  id: string;
  userId: string;
  orderId?: string;
  type: "credit" | "debit";
  seedCount: number;
  amountSaved: string;
  status: string;
  description: string;
  createdAt: string;
}

export default function SeedWalletScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  const { data: wallet, isLoading: walletLoading, refetch: refetchWallet } = useQuery<SeedWallet | null>({
    queryKey: ["/api/seed-wallet", user?.id],
    enabled: !!user?.id,
  });

  const { data: transactions = [], isLoading: transactionsLoading, refetch: refetchTransactions, isRefetching } = useQuery<SeedTransaction[]>({
    queryKey: ["/api/seed-wallet", user?.id, "transactions"],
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

  const refetch = () => {
    refetchWallet();
    refetchTransactions();
  };

  const renderTransaction = ({ item }: { item: SeedTransaction }) => {
    const isCredit = item.type === "credit";
    const iconName = isCredit ? "arrow-down-circle" : "arrow-up-circle";
    const iconColor = isCredit ? Colors.light.success : Colors.light.accent;
    
    return (
      <View style={[styles.transactionCard, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.transactionIcon}>
          <Feather name={iconName} size={24} color={iconColor} />
        </View>
        <View style={styles.transactionInfo}>
          <ThemedText style={styles.transactionDescription}>
            {item.description || (isCredit ? "Seeds collected" : "Seeds redeemed")}
          </ThemedText>
          <ThemedText style={styles.transactionDate}>
            {formatDate(item.createdAt)}
          </ThemedText>
          {item.status === "redeemed" && parseFloat(item.amountSaved) > 0 ? (
            <ThemedText style={[styles.savedAmount, { color: Colors.light.success }]}>
              Saved Rs. {item.amountSaved}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText style={[styles.transactionAmount, { color: isCredit ? Colors.light.success : Colors.light.accent }]}>
          {isCredit ? "+" : "-"}{item.seedCount}
        </ThemedText>
      </View>
    );
  };

  const isLoading = walletLoading || transactionsLoading;

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <ThemedText style={styles.title}>Seed Wallet</ThemedText>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.light.success} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => item.id}
          renderItem={renderTransaction}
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
          ListHeaderComponent={
            <>
              <View style={[styles.walletCard, { backgroundColor: Colors.light.success }]}>
                <View style={styles.walletIconContainer}>
                  <Feather name="sun" size={40} color="#FFFFFF" />
                </View>
                <ThemedText style={styles.walletLabel}>Available Seeds</ThemedText>
                <ThemedText style={styles.walletBalance}>
                  {wallet?.availableSeeds || 0}
                </ThemedText>
                <View style={styles.walletStats}>
                  <View style={styles.walletStat}>
                    <ThemedText style={styles.walletStatValue}>
                      {wallet?.totalSeedsCollected || 0}
                    </ThemedText>
                    <ThemedText style={styles.walletStatLabel}>Collected</ThemedText>
                  </View>
                  <View style={styles.walletStatDivider} />
                  <View style={styles.walletStat}>
                    <ThemedText style={styles.walletStatValue}>
                      {wallet?.totalSeedsRedeemed || 0}
                    </ThemedText>
                    <ThemedText style={styles.walletStatLabel}>Redeemed</ThemedText>
                  </View>
                  <View style={styles.walletStatDivider} />
                  <View style={styles.walletStat}>
                    <ThemedText style={styles.walletStatValue}>
                      Rs. {wallet?.totalAmountSaved || "0"}
                    </ThemedText>
                    <ThemedText style={styles.walletStatLabel}>Total Saved</ThemedText>
                  </View>
                </View>
              </View>

              <View style={[styles.infoCard, { backgroundColor: Colors.light.primary + "20" }]}>
                <Feather name="info" size={20} color={Colors.light.primary} />
                <View style={styles.infoContent}>
                  <ThemedText style={styles.infoTitle}>How to use your seeds</ThemedText>
                  <ThemedText style={styles.infoText}>
                    1 seed = 20% discount on 1 kg. Use seeds at checkout to save on your next order!
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.impactCard, { backgroundColor: theme.cardBackground }]}>
                <View style={styles.impactHeader}>
                  <Feather name="heart" size={20} color={Colors.light.success} />
                  <ThemedText style={styles.impactTitle}>Your Impact</ThemedText>
                </View>
                <ThemedText style={styles.impactText}>
                  You've returned {wallet?.totalSeedsCollected || 0} seeds. That's {wallet?.totalSeedsCollected || 0} new mango trees being planted!
                </ThemedText>
              </View>

              <Pressable 
                style={[styles.seedReturnsButton, { backgroundColor: theme.cardBackground }]}
                onPress={() => navigation.navigate("MySeedReturns")}
              >
                <View style={[styles.seedReturnsIcon, { backgroundColor: Colors.light.primary + "20" }]}>
                  <Feather name="package" size={20} color={Colors.light.primary} />
                </View>
                <View style={styles.seedReturnsContent}>
                  <ThemedText style={styles.seedReturnsTitle}>My Seed Returns</ThemedText>
                  <ThemedText style={styles.seedReturnsSubtitle}>View pickup schedule and status</ThemedText>
                </View>
                <Feather name="chevron-right" size={20} color={theme.textSecondary} />
              </Pressable>

              {transactions.length > 0 ? (
                <ThemedText style={styles.sectionTitle}>Transaction History</ThemedText>
              ) : null}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="sun" size={48} color={theme.textSecondary} />
              <ThemedText style={styles.emptyText}>
                No transactions yet
              </ThemedText>
              <ThemedText style={styles.emptySubtext}>
                Return seeds from your delivered orders to start earning!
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backButton: {
    marginRight: Spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  list: {
    paddingHorizontal: Spacing.lg,
  },
  walletCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  walletIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  walletLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginBottom: Spacing.xs,
  },
  walletBalance: {
    color: "#FFFFFF",
    fontSize: 56,
    fontWeight: "700",
    marginBottom: Spacing.lg,
  },
  walletStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  walletStat: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  walletStatValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  walletStatLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    marginTop: 2,
  },
  walletStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  infoCard: {
    flexDirection: "row",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  infoText: {
    fontSize: 13,
    opacity: 0.8,
  },
  impactCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  impactHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  impactTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  impactText: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 20,
  },
  seedReturnsButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  seedReturnsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  seedReturnsContent: {
    flex: 1,
  },
  seedReturnsTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  seedReturnsSubtitle: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  transactionIcon: {
    marginRight: Spacing.md,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: "500",
  },
  transactionDate: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  savedAmount: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: 16,
    fontWeight: "600",
  },
  emptySubtext: {
    marginTop: Spacing.xs,
    fontSize: 14,
    opacity: 0.6,
    textAlign: "center",
  },
});
