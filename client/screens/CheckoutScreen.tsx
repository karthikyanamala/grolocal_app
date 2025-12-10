import React, { useState } from "react";
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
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
import { useCart } from "@/contexts/CartContext";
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

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { items, totalAmount, clearCart } = useCart();
  const queryClient = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  const { data: addresses = [], isLoading: addressesLoading } = useQuery<Address[]>({
    queryKey: ["/api/addresses", user?.id],
    enabled: !!user?.id,
  });

  const createOrderMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/orders", data);
      return response.json();
    },
    onSuccess: (order) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ["/api/orders/user", user?.id] });
      navigation.reset({
        index: 0,
        routes: [{ name: "Main" }, { name: "OrderConfirmation", params: { orderId: order.id } }],
      });
    },
    onError: () => {
      Alert.alert("Error", "Failed to place order. Please try again.");
    },
  });

  const deliveryFee = 50;
  const grandTotal = totalAmount + deliveryFee;

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      Alert.alert("Address Required", "Please add a delivery address first.");
      return;
    }

    const orderItems = items.map((item) => ({
      mangoVarietyId: item.id,
      quantity: item.quantity,
      pricePerKg: item.pricePerKg,
    }));

    createOrderMutation.mutate({
      userId: user?.id,
      addressId: selectedAddress.id,
      totalAmount: grandTotal.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      items: orderItems,
    });
  };

  if (addressesLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: 140 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText style={styles.sectionTitle}>Delivery Address</ThemedText>
            <Pressable
              onPress={() => navigation.navigate("SocietySelection")}
              style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
            >
              <ThemedText style={styles.addNewText}>+ Add New</ThemedText>
            </Pressable>
          </View>

          {addresses.length === 0 ? (
            <Pressable
              onPress={() => navigation.navigate("SocietySelection")}
              style={[styles.emptyAddressCard, { backgroundColor: theme.backgroundSecondary }]}
            >
              <Feather name="map-pin" size={24} color={Colors.light.accent} />
              <ThemedText style={styles.emptyAddressText}>Add Delivery Address</ThemedText>
            </Pressable>
          ) : (
            addresses.map((address) => (
              <Pressable
                key={address.id}
                onPress={() => setSelectedAddressId(address.id)}
                style={({ pressed }) => [
                  styles.addressCard,
                  { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1 },
                  (selectedAddressId === address.id || (!selectedAddressId && address === addresses[0])) && styles.selectedAddress,
                ]}
              >
                <View style={styles.radioOuter}>
                  {(selectedAddressId === address.id || (!selectedAddressId && address === addresses[0])) ? (
                    <View style={styles.radioInner} />
                  ) : null}
                </View>
                <View style={styles.addressDetails}>
                  <ThemedText style={styles.addressLine}>
                    {address.buildingNumber}, Floor {address.floor}, Flat {address.doorNumber}
                  </ThemedText>
                  {address.landmark ? (
                    <ThemedText style={styles.landmark}>Near: {address.landmark}</ThemedText>
                  ) : null}
                </View>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Order Summary</ThemedText>
          <View style={[styles.summaryCard, { backgroundColor: theme.cardBackground }]}>
            {items.map((item) => (
              <View key={item.id} style={styles.orderItem}>
                <View style={styles.orderItemInfo}>
                  <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                  <ThemedText style={styles.itemQty}>{item.quantity} kg</ThemedText>
                </View>
                <ThemedText style={styles.itemPrice}>
                  Rs. {(parseFloat(item.pricePerKg) * item.quantity).toFixed(2)}
                </ThemedText>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <ThemedText style={styles.summaryLabel}>Subtotal</ThemedText>
              <ThemedText style={styles.summaryValue}>Rs. {totalAmount.toFixed(2)}</ThemedText>
            </View>
            <View style={styles.summaryRow}>
              <ThemedText style={styles.summaryLabel}>Delivery Fee</ThemedText>
              <ThemedText style={styles.summaryValue}>Rs. {deliveryFee.toFixed(2)}</ThemedText>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <ThemedText style={styles.totalLabel}>Total</ThemedText>
              <ThemedText style={styles.totalValue}>Rs. {grandTotal.toFixed(2)}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Payment Method</ThemedText>
          <View style={[styles.paymentCard, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.paymentInfo}>
              <Feather name="credit-card" size={24} color={Colors.light.accent} />
              <ThemedText style={styles.paymentText}>Cash on Delivery</ThemedText>
            </View>
            <Feather name="check-circle" size={20} color={Colors.light.success} />
          </View>
          <ThemedText style={styles.paymentNote}>
            Online payment with Razorpay coming soon!
          </ThemedText>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.lg, backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.bottomTotal}>
          <ThemedText style={styles.bottomTotalLabel}>Total Amount</ThemedText>
          <ThemedText style={styles.bottomTotalValue}>Rs. {grandTotal.toFixed(2)}</ThemedText>
        </View>
        <Pressable
          onPress={handlePlaceOrder}
          disabled={createOrderMutation.isPending || addresses.length === 0}
          style={({ pressed }) => [
            styles.placeOrderButton,
            { opacity: pressed ? 0.8 : 1 },
            (createOrderMutation.isPending || addresses.length === 0) && styles.buttonDisabled,
          ]}
        >
          {createOrderMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <ThemedText style={styles.placeOrderText}>Place Order</ThemedText>
              <Feather name="arrow-right" size={20} color="#FFFFFF" />
            </>
          )}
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
  content: {
    paddingHorizontal: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  addNewText: {
    fontSize: 14,
    color: Colors.light.accent,
    fontWeight: "500",
  },
  emptyAddressCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.light.accent,
  },
  emptyAddressText: {
    fontSize: 16,
    color: Colors.light.accent,
    marginLeft: Spacing.sm,
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: "transparent",
    ...Shadows.card,
  },
  selectedAddress: {
    borderColor: Colors.light.accent,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.light.accent,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.accent,
  },
  addressDetails: {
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
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    ...Shadows.card,
  },
  orderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  orderItemInfo: {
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
  itemPrice: {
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
  paymentCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    ...Shadows.card,
  },
  paymentInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  paymentText: {
    fontSize: 16,
    fontWeight: "500",
    marginLeft: Spacing.md,
  },
  paymentNote: {
    fontSize: 13,
    opacity: 0.6,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    ...Shadows.card,
  },
  bottomTotal: {},
  bottomTotalLabel: {
    fontSize: 12,
    opacity: 0.6,
  },
  bottomTotalValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  placeOrderButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.accent,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    ...Shadows.button,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  placeOrderText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginRight: Spacing.sm,
  },
});
