import React, { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView, Image, Pressable, ActivityIndicator, Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useCart } from "@/contexts/CartContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type MangoDetailRouteProp = RouteProp<RootStackParamList, "MangoDetail">;

interface MangoVariety {
  id: string;
  name: string;
  description: string | null;
  tasteProfile: string | null;
  pricePerKg: string;
  imageUrl: string | null;
  farmerName: string | null;
  isOrganic: boolean | null;
  minOrderKg: number | null;
}

export default function MangoDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<MangoDetailRouteProp>();
  const { mangoId } = route.params;
  const { theme } = useTheme();
  const { items, addItem, updateQuantity } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [showAddedFeedback, setShowAddedFeedback] = useState(false);
  const [addedQuantity, setAddedQuantity] = useState(0);
  const fadeAnim = useState(new Animated.Value(0))[0];

  const cartItem = items.find((item) => item.id === mangoId);
  const cartQuantity = cartItem?.quantity || 0;

  const { data: mango, isLoading } = useQuery<MangoVariety>({
    queryKey: ["/api/mangoes", mangoId],
  });

  const handleAddToCart = () => {
    if (!mango) return;
    addItem({
      id: mango.id,
      name: mango.name,
      pricePerKg: mango.pricePerKg,
      imageUrl: mango.imageUrl,
      farmerName: mango.farmerName,
    }, quantity);
    
    setAddedQuantity(quantity);
    setShowAddedFeedback(true);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setShowAddedFeedback(false));
    
    setQuantity(1);
  };

  const handleIncrementCart = () => {
    if (cartItem) {
      updateQuantity(mangoId, cartQuantity + 1);
    }
  };

  const handleDecrementCart = () => {
    if (cartItem && cartQuantity > 1) {
      updateQuantity(mangoId, cartQuantity - 1);
    } else if (cartItem && cartQuantity === 1) {
      updateQuantity(mangoId, 0);
    }
  };

  const incrementQuantity = () => setQuantity((q) => q + 1);
  const decrementQuantity = () => setQuantity((q) => Math.max(1, q - 1));

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
      </ThemedView>
    );
  }

  if (!mango) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText>Mango not found</ThemedText>
      </ThemedView>
    );
  }

  const totalPrice = parseFloat(mango.pricePerKg) * quantity;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.imageContainer}>
          <Image
            source={require("../../assets/images/icon.png")}
            style={styles.image}
            resizeMode="cover"
          />
          {mango.isOrganic ? (
            <View style={styles.organicBadge}>
              <Feather name="check-circle" size={14} color="#FFFFFF" />
              <ThemedText style={styles.organicText}>100% Organic</ThemedText>
            </View>
          ) : null}
        </View>

        <View style={styles.detailsSection}>
          <ThemedText style={styles.name}>{mango.name}</ThemedText>
          <ThemedText style={styles.price}>Rs. {mango.pricePerKg} per kg</ThemedText>

          {mango.farmerName ? (
            <View style={[styles.farmerCard, { backgroundColor: theme.backgroundSecondary }]}>
              <View style={styles.farmerAvatar}>
                <Feather name="user" size={24} color={Colors.light.success} />
              </View>
              <View style={styles.farmerInfo}>
                <ThemedText style={styles.farmerLabel}>Grown by</ThemedText>
                <ThemedText style={styles.farmerName}>{mango.farmerName}</ThemedText>
              </View>
            </View>
          ) : null}

          {mango.description ? (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>About</ThemedText>
              <ThemedText style={styles.description}>{mango.description}</ThemedText>
            </View>
          ) : null}

          {mango.tasteProfile ? (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Taste Profile</ThemedText>
              <ThemedText style={styles.description}>{mango.tasteProfile}</ThemedText>
            </View>
          ) : null}

          <View style={styles.benefitsRow}>
            <View style={[styles.benefitItem, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="sun" size={20} color={Colors.light.primary} />
              <ThemedText style={styles.benefitText}>Sun Protected</ThemedText>
            </View>
            <View style={[styles.benefitItem, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="shield" size={20} color={Colors.light.success} />
              <ThemedText style={styles.benefitText}>Safe to Eat</ThemedText>
            </View>
            <View style={[styles.benefitItem, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="truck" size={20} color={Colors.light.accent} />
              <ThemedText style={styles.benefitText}>Fresh Delivery</ThemedText>
            </View>
          </View>

          {cartQuantity === 0 ? (
            <View style={styles.quantitySection}>
              <ThemedText style={styles.sectionTitle}>Select Quantity (kg)</ThemedText>
              <View style={styles.quantityRow}>
                <Pressable
                  onPress={decrementQuantity}
                  style={({ pressed }) => [
                    styles.quantityButton,
                    { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Feather name="minus" size={20} color={theme.text} />
                </Pressable>
                <ThemedText style={styles.quantityText}>{quantity} kg</ThemedText>
                <Pressable
                  onPress={incrementQuantity}
                  style={({ pressed }) => [
                    styles.quantityButton,
                    { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Feather name="plus" size={20} color={theme.text} />
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={[styles.inCartBanner, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="check-circle" size={20} color={Colors.light.success} />
              <ThemedText style={styles.inCartBannerText}>
                {cartQuantity} kg in your cart - adjust quantity below
              </ThemedText>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.lg, backgroundColor: theme.backgroundDefault }]}>
        {cartQuantity > 0 ? (
          <>
            <View style={styles.totalSection}>
              <ThemedText style={styles.inCartLabel}>In Cart</ThemedText>
              <ThemedText style={styles.totalPrice}>Rs. {(parseFloat(mango.pricePerKg) * cartQuantity).toFixed(2)}</ThemedText>
            </View>
            <View style={styles.cartQuantityControl}>
              <Pressable
                onPress={handleDecrementCart}
                style={({ pressed }) => [styles.cartQuantityButton, { opacity: pressed ? 0.8 : 1 }]}
              >
                <Feather name={cartQuantity === 1 ? "trash-2" : "minus"} size={18} color="#FFFFFF" />
              </Pressable>
              <View style={styles.cartQuantityDisplay}>
                <ThemedText style={styles.cartQuantityText}>{cartQuantity} kg</ThemedText>
              </View>
              <Pressable
                onPress={handleIncrementCart}
                style={({ pressed }) => [styles.cartQuantityButton, { opacity: pressed ? 0.8 : 1 }]}
              >
                <Feather name="plus" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.totalSection}>
              <ThemedText style={styles.totalLabel}>Total</ThemedText>
              <ThemedText style={styles.totalPrice}>Rs. {totalPrice.toFixed(2)}</ThemedText>
            </View>
            <Pressable
              onPress={handleAddToCart}
              style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="shopping-cart" size={20} color="#FFFFFF" />
              <ThemedText style={styles.addButtonText}>Add to Cart</ThemedText>
            </Pressable>
          </>
        )}
      </View>
      
      {showAddedFeedback ? (
        <Animated.View style={[styles.addedFeedback, { opacity: fadeAnim }]}>
          <Feather name="check-circle" size={20} color="#FFFFFF" />
          <ThemedText style={styles.addedFeedbackText}>Added {addedQuantity} kg to cart</ThemedText>
        </Animated.View>
      ) : null}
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
  imageContainer: {
    width: "100%",
    height: 250,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    backgroundColor: Colors.light.backgroundSecondary,
    marginBottom: Spacing.xl,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  organicBadge: {
    position: "absolute",
    top: Spacing.md,
    left: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.success,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  organicText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: Spacing.xs,
  },
  detailsSection: {},
  name: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: Spacing.sm,
  },
  price: {
    fontSize: 22,
    fontWeight: "600",
    color: Colors.light.accent,
    marginBottom: Spacing.xl,
  },
  farmerCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  farmerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.backgroundTertiary,
    justifyContent: "center",
    alignItems: "center",
  },
  farmerInfo: {
    marginLeft: Spacing.md,
  },
  farmerLabel: {
    fontSize: 12,
    opacity: 0.6,
  },
  farmerName: {
    fontSize: 16,
    fontWeight: "600",
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 15,
    opacity: 0.8,
    lineHeight: 22,
  },
  benefitsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  benefitItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginHorizontal: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  benefitText: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  quantitySection: {
    marginBottom: Spacing.xl,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityText: {
    fontSize: 20,
    fontWeight: "600",
    marginHorizontal: Spacing.xl,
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
  totalSection: {},
  totalLabel: {
    fontSize: 12,
    opacity: 0.6,
  },
  totalPrice: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.accent,
    paddingHorizontal: Spacing.xl,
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
  inCartLabel: {
    fontSize: 12,
    opacity: 0.6,
    color: Colors.light.success,
  },
  cartQuantityControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.accent,
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  cartQuantityButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  cartQuantityDisplay: {
    backgroundColor: "#FFFFFF",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  cartQuantityText: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  addedFeedback: {
    position: "absolute",
    bottom: 120,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.success,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    ...Shadows.button,
  },
  addedFeedbackText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  inCartBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  inCartBannerText: {
    fontSize: 14,
    fontWeight: "500",
    marginLeft: Spacing.sm,
    flex: 1,
  },
});
