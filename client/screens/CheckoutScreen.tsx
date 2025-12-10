import React, { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, Platform } from "react-native";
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

interface SeedWallet {
  id: string;
  userId: string;
  availableSeeds: number;
  totalSeedsCollected: number;
  totalSeedsRedeemed: number;
  totalAmountSaved: string;
}

type PaymentMethod = "cod" | "razorpay";

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { items, totalAmount, clearCart } = useCart();
  const queryClient = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [appliedSeeds, setAppliedSeeds] = useState(0);

  const { data: addresses = [], isLoading: addressesLoading } = useQuery<Address[]>({
    queryKey: ["/api/addresses", user?.id],
    enabled: !!user?.id,
  });

  const { data: seedWallet } = useQuery<SeedWallet | null>({
    queryKey: ["/api/seed-wallet", user?.id],
    enabled: !!user?.id,
  });

  const totalKg = items.reduce((sum, item) => sum + item.quantity, 0);
  const maxRedeemableSeeds = Math.min(seedWallet?.availableSeeds || 0, totalKg);
  const avgPricePerKg = totalKg > 0 ? totalAmount / totalKg : 0;
  const maxDiscount = totalAmount * 0.20;
  const clampedAppliedSeeds = Math.min(appliedSeeds, maxRedeemableSeeds);
  const seedDiscount = Math.min(clampedAppliedSeeds * avgPricePerKg * 0.20, maxDiscount);

  useEffect(() => {
    if (appliedSeeds > maxRedeemableSeeds) {
      setAppliedSeeds(maxRedeemableSeeds);
    }
  }, [maxRedeemableSeeds, appliedSeeds]);

  const createOrderMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/orders", data);
      return response.json();
    },
    onSuccess: async (order) => {
      await clearCart();
      queryClient.invalidateQueries({ queryKey: ["/api/orders/user", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/seed-wallet", user?.id] });
      setAppliedSeeds(0);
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
  const grandTotal = totalAmount + deliveryFee - seedDiscount;

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const handleRazorpayPayment = async () => {
    if (!selectedAddress) {
      Alert.alert("Address Required", "Please add a delivery address first.");
      return;
    }

    setIsProcessingPayment(true);

    try {
      const orderItems = items.map((item) => ({
        mangoVarietyId: item.id,
        quantity: item.quantity,
        pricePerKg: item.pricePerKg,
      }));

      const orderResponse = await apiRequest("POST", "/api/orders", {
        userId: user?.id,
        addressId: selectedAddress.id,
        totalAmount: grandTotal.toFixed(2),
        deliveryFee: deliveryFee.toFixed(2),
        paymentMethod: "razorpay",
        items: orderItems,
        seedsRedeemed: clampedAppliedSeeds,
        seedDiscount: seedDiscount.toFixed(2),
      });
      const order = await orderResponse.json();

      const razorpayResponse = await apiRequest("POST", "/api/razorpay/create-order", {
        amount: grandTotal,
        orderId: order.id,
      });
      const razorpayOrder = await razorpayResponse.json();

      if (Platform.OS === "web") {
        await openRazorpayWeb(razorpayOrder, order.id);
      } else {
        await openRazorpayMobile(razorpayOrder, order.id);
      }
    } catch (error) {
      console.error("Payment error:", error);
      Alert.alert("Payment Error", "Failed to initiate payment. Please try again.");
      setIsProcessingPayment(false);
    }
  };

  const openRazorpayWeb = async (razorpayOrder: any, orderId: string) => {
    const options = {
      key: razorpayOrder.keyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "GroLocal",
      description: "Premium Mangoes Order",
      order_id: razorpayOrder.id,
      handler: async (response: any) => {
        try {
          const verifyResponse = await apiRequest("POST", "/api/razorpay/verify-payment", {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            orderId: orderId,
          });
          const result = await verifyResponse.json();
          
          if (result.success) {
            await clearCart();
            queryClient.invalidateQueries({ queryKey: ["/api/orders/user", user?.id] });
            queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
            navigation.reset({
              index: 0,
              routes: [{ name: "Main" }, { name: "OrderConfirmation", params: { orderId } }],
            });
          } else {
            Alert.alert("Payment Failed", "Payment verification failed. Please contact support.");
          }
        } catch (error) {
          Alert.alert("Error", "Payment verification failed.");
        }
        setIsProcessingPayment(false);
      },
      prefill: {
        contact: user?.phone || "",
        name: user?.name || "",
      },
      theme: {
        color: Colors.light.accent,
      },
      modal: {
        ondismiss: () => {
          setIsProcessingPayment(false);
        },
      },
    };

    if (typeof window !== "undefined" && (window as any).Razorpay) {
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } else {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      };
      document.body.appendChild(script);
    }
  };

  const openRazorpayMobile = async (razorpayOrder: any, orderId: string) => {
    setIsProcessingPayment(false);
    navigation.navigate("RazorpayCheckout", {
      razorpayOrderId: razorpayOrder.id,
      amount: String(razorpayOrder.amount),
      keyId: razorpayOrder.keyId,
      appOrderId: orderId,
    });
  };

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      Alert.alert("Address Required", "Please add a delivery address first.");
      return;
    }

    if (paymentMethod === "razorpay") {
      handleRazorpayPayment();
    } else {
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
        paymentMethod: "cod",
        items: orderItems,
        seedsRedeemed: clampedAppliedSeeds,
        seedDiscount: seedDiscount.toFixed(2),
      });
    }
  };

  if (addressesLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  const isLoading = createOrderMutation.isPending || isProcessingPayment;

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
            {appliedSeeds > 0 ? (
              <View style={styles.summaryRow}>
                <ThemedText style={[styles.summaryLabel, { color: Colors.light.success }]}>
                  Seed Discount ({appliedSeeds} seeds)
                </ThemedText>
                <ThemedText style={[styles.summaryValue, { color: Colors.light.success }]}>
                  - Rs. {seedDiscount.toFixed(2)}
                </ThemedText>
              </View>
            ) : null}
            <View style={[styles.summaryRow, styles.totalRow]}>
              <ThemedText style={styles.totalLabel}>Total</ThemedText>
              <ThemedText style={styles.totalValue}>Rs. {grandTotal.toFixed(2)}</ThemedText>
            </View>
          </View>
        </View>

        {maxRedeemableSeeds > 0 ? (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Seed Wallet</ThemedText>
            <View style={[styles.seedWalletCard, { backgroundColor: Colors.light.success + "15" }]}>
              <View style={styles.seedWalletHeader}>
                <View style={styles.seedWalletIconContainer}>
                  <Feather name="sun" size={20} color={Colors.light.success} />
                </View>
                <View style={styles.seedWalletInfo}>
                  <ThemedText style={styles.seedWalletBalance}>
                    {seedWallet?.availableSeeds || 0} seeds available
                  </ThemedText>
                  <ThemedText style={styles.seedWalletHint}>
                    1 seed = 20% off on 1 kg (max {maxRedeemableSeeds} for this order)
                  </ThemedText>
                </View>
              </View>
              
              {appliedSeeds > 0 ? (
                <View style={styles.appliedSeedsRow}>
                  <View style={styles.appliedSeedsInfo}>
                    <ThemedText style={styles.appliedSeedsText}>
                      Using {appliedSeeds} seeds
                    </ThemedText>
                    <ThemedText style={styles.appliedSeedsSaving}>
                      Saving Rs. {seedDiscount.toFixed(2)}
                    </ThemedText>
                  </View>
                  <Pressable
                    onPress={() => setAppliedSeeds(0)}
                    style={({ pressed }) => [
                      styles.removeSeedsButton,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <Feather name="x" size={16} color={Colors.light.error} />
                    <ThemedText style={styles.removeSeedsText}>Remove</ThemedText>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.seedRedeemControls}>
                  <View style={styles.seedCounterContainer}>
                    <Pressable
                      onPress={() => setAppliedSeeds(Math.max(0, appliedSeeds - 1))}
                      disabled={appliedSeeds === 0}
                      style={({ pressed }) => [
                        styles.seedCounterButton,
                        { opacity: pressed || appliedSeeds === 0 ? 0.5 : 1 },
                      ]}
                    >
                      <Feather name="minus" size={18} color={Colors.light.success} />
                    </Pressable>
                    <ThemedText style={styles.seedCounterValue}>{appliedSeeds}</ThemedText>
                    <Pressable
                      onPress={() => setAppliedSeeds(Math.min(maxRedeemableSeeds, appliedSeeds + 1))}
                      disabled={appliedSeeds >= maxRedeemableSeeds}
                      style={({ pressed }) => [
                        styles.seedCounterButton,
                        { opacity: pressed || appliedSeeds >= maxRedeemableSeeds ? 0.5 : 1 },
                      ]}
                    >
                      <Feather name="plus" size={18} color={Colors.light.success} />
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={() => setAppliedSeeds(maxRedeemableSeeds)}
                    style={({ pressed }) => [
                      styles.applyMaxButton,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <ThemedText style={styles.applyMaxText}>Apply Max ({maxRedeemableSeeds})</ThemedText>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Payment Method</ThemedText>
          
          <Pressable
            onPress={() => setPaymentMethod("razorpay")}
            style={({ pressed }) => [
              styles.paymentCard,
              { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1 },
              paymentMethod === "razorpay" && styles.selectedPayment,
            ]}
          >
            <View style={styles.radioOuter}>
              {paymentMethod === "razorpay" ? <View style={styles.radioInner} /> : null}
            </View>
            <View style={styles.paymentInfo}>
              <Feather name="credit-card" size={24} color={Colors.light.accent} />
              <View style={styles.paymentTextContainer}>
                <ThemedText style={styles.paymentText}>Pay Online</ThemedText>
                <ThemedText style={styles.paymentSubtext}>UPI, Cards, Net Banking</ThemedText>
              </View>
            </View>
            <View style={styles.razorpayBadge}>
              <ThemedText style={styles.razorpayBadgeText}>Razorpay</ThemedText>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setPaymentMethod("cod")}
            style={({ pressed }) => [
              styles.paymentCard,
              { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1, marginTop: Spacing.sm },
              paymentMethod === "cod" && styles.selectedPayment,
            ]}
          >
            <View style={styles.radioOuter}>
              {paymentMethod === "cod" ? <View style={styles.radioInner} /> : null}
            </View>
            <View style={styles.paymentInfo}>
              <Feather name="dollar-sign" size={24} color={Colors.light.success} />
              <View style={styles.paymentTextContainer}>
                <ThemedText style={styles.paymentText}>Cash on Delivery</ThemedText>
                <ThemedText style={styles.paymentSubtext}>Pay when you receive</ThemedText>
              </View>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.lg, backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.bottomTotal}>
          <ThemedText style={styles.bottomTotalLabel}>Total Amount</ThemedText>
          <ThemedText style={styles.bottomTotalValue}>Rs. {grandTotal.toFixed(2)}</ThemedText>
        </View>
        <Pressable
          onPress={handlePlaceOrder}
          disabled={isLoading || addresses.length === 0}
          style={({ pressed }) => [
            styles.placeOrderButton,
            { opacity: pressed ? 0.8 : 1 },
            (isLoading || addresses.length === 0) && styles.buttonDisabled,
          ]}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <ThemedText style={styles.placeOrderText}>
                {paymentMethod === "razorpay" ? "Pay Now" : "Place Order"}
              </ThemedText>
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
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: "transparent",
    ...Shadows.card,
  },
  selectedPayment: {
    borderColor: Colors.light.accent,
  },
  paymentInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  paymentTextContainer: {
    marginLeft: Spacing.md,
  },
  paymentText: {
    fontSize: 16,
    fontWeight: "500",
  },
  paymentSubtext: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  razorpayBadge: {
    backgroundColor: "#072654",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  razorpayBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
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
  seedWalletCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.success + "30",
  },
  seedWalletHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  seedWalletIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.light.success + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  seedWalletInfo: {
    flex: 1,
  },
  seedWalletBalance: {
    fontSize: 16,
    fontWeight: "600",
  },
  seedWalletHint: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  appliedSeedsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.success + "20",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  appliedSeedsInfo: {},
  appliedSeedsText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.success,
  },
  appliedSeedsSaving: {
    fontSize: 12,
    color: Colors.light.success,
    marginTop: 2,
  },
  removeSeedsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  removeSeedsText: {
    color: Colors.light.error,
    fontSize: 13,
  },
  seedRedeemControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  seedCounterContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.success,
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  seedCounterButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  seedCounterValue: {
    fontSize: 16,
    fontWeight: "600",
    paddingHorizontal: Spacing.lg,
  },
  applyMaxButton: {
    backgroundColor: Colors.light.success,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  applyMaxText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
});
