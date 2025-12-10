import React from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { apiRequest } from "@/lib/query-client";

interface Address {
  id: string;
  societyId: string;
  buildingNumber: string;
  floor: string;
  doorNumber: string;
  landmark: string | null;
  isDefault: boolean | null;
}

export default function ManageAddressesScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: addresses = [], isLoading } = useQuery<Address[]>({
    queryKey: ["/api/addresses", user?.id],
    enabled: !!user?.id,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/addresses/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses", user?.id] });
    },
  });

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Address",
      "Are you sure you want to delete this address?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(id) },
      ]
    );
  };

  const renderAddress = ({ item }: { item: Address }) => (
    <View style={[styles.addressCard, { backgroundColor: theme.cardBackground }]}>
      <View style={styles.addressInfo}>
        <ThemedText style={styles.addressLine}>
          {item.buildingNumber}, Floor {item.floor}, Flat {item.doorNumber}
        </ThemedText>
        {item.landmark ? (
          <ThemedText style={styles.landmark}>Near: {item.landmark}</ThemedText>
        ) : null}
        {item.isDefault ? (
          <View style={styles.defaultBadge}>
            <ThemedText style={styles.defaultText}>Default</ThemedText>
          </View>
        ) : null}
      </View>
      <Pressable onPress={() => handleDelete(item.id)} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
        <Feather name="trash-2" size={20} color={Colors.light.error} />
      </Pressable>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="map-pin" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyText}>No saved addresses</ThemedText>
      <ThemedText style={styles.emptySubtext}>Add an address to get started</ThemedText>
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
        data={addresses}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmpty}
        renderItem={renderAddress}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing["4xl"] },
        ]}
        showsVerticalScrollIndicator={false}
      />
      <View style={[styles.addButtonContainer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Pressable
          onPress={() => navigation.navigate("SocietySelection")}
          style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Feather name="plus" size={20} color="#FFFFFF" />
          <ThemedText style={styles.addButtonText}>Add New Address</ThemedText>
        </Pressable>
      </View>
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
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  addressInfo: {
    flex: 1,
  },
  addressLine: {
    fontSize: 15,
    fontWeight: "500",
  },
  landmark: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: Spacing.xs,
  },
  defaultBadge: {
    backgroundColor: Colors.light.success,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    marginTop: Spacing.sm,
    alignSelf: "flex-start",
  },
  defaultText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["4xl"],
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
  addButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    ...Shadows.button,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
});
