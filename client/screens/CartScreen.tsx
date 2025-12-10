import React from "react";
import { View, StyleSheet, FlatList, Pressable, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useCart } from "@/contexts/CartContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

interface CartItemCardProps {
  item: {
    id: string;
    name: string;
    pricePerKg: string;
    quantity: number;
    imageUrl: string | null;
  };
  onUpdateQuantity: (quantity: number) => void;
  onRemove: () => void;
}

function CartItemCard({ item, onUpdateQuantity, onRemove }: CartItemCardProps) {
  const { theme } = useTheme();
  const itemTotal = parseFloat(item.pricePerKg) * item.quantity;

  return (
    <View style={[styles.cartItem, { backgroundColor: theme.cardBackground }]}>
      <Image
        source={require("../../assets/images/icon.png")}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemDetails}>
        <ThemedText style={styles.itemName}>{item.name}</ThemedText>
        <ThemedText style={styles.itemPrice}>Rs. {item.pricePerKg}/kg</ThemedText>
        <View style={styles.quantityRow}>
          <Pressable
            onPress={() => onUpdateQuantity(item.quantity - 1)}
            style={({ pressed }) => [
              styles.quantityBtn,
              { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="minus" size={16} color={theme.text} />
          </Pressable>
          <ThemedText style={styles.quantity}>{item.quantity} kg</ThemedText>
          <Pressable
            onPress={() => onUpdateQuantity(item.quantity + 1)}
            style={({ pressed }) => [
              styles.quantityBtn,
              { backgroundColor: theme.backgroundSecondary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="plus" size={16} color={theme.text} />
          </Pressable>
        </View>
      </View>
      <View style={styles.itemRight}>
        <ThemedText style={styles.itemTotal}>Rs. {itemTotal.toFixed(2)}</ThemedText>
        <Pressable onPress={onRemove} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
          <Feather name="trash-2" size={18} color={Colors.light.error} />
        </Pressable>
      </View>
    </View>
  );
}

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { items, updateQuantity, removeItem, totalAmount, clearCart } = useCart();

  const deliveryFee = 50;
  const grandTotal = totalAmount + deliveryFee;

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="shopping-cart" size={64} color={theme.textSecondary} />
      <ThemedText style={styles.emptyText}>Your cart is empty</ThemedText>
      <ThemedText style={styles.emptySubtext}>Add some delicious mangoes!</ThemedText>
      <Pressable
        onPress={() => navigation.goBack()}
        style={({ pressed }) => [styles.browseButton, { opacity: pressed ? 0.8 : 1 }]}
      >
        <ThemedText style={styles.browseButtonText}>Browse Mangoes</ThemedText>
      </Pressable>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmpty}
        ListHeaderComponent={
          items.length > 0 ? (
            <View style={styles.headerRow}>
              <ThemedText style={styles.itemCount}>{items.length} item(s)</ThemedText>
              <Pressable onPress={clearCart} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
                <ThemedText style={styles.clearAll}>Clear All</ThemedText>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <CartItemCard
            item={item}
            onUpdateQuantity={(qty) => updateQuantity(item.id, qty)}
            onRemove={() => removeItem(item.id)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: items.length > 0 ? 180 : insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      />

      {items.length > 0 ? (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.lg, backgroundColor: theme.backgroundDefault }]}>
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
          <Pressable
            onPress={() => navigation.navigate("Checkout")}
            style={({ pressed }) => [styles.checkoutButton, { opacity: pressed ? 0.8 : 1 }]}
          >
            <ThemedText style={styles.checkoutButtonText}>Proceed to Checkout</ThemedText>
            <Feather name="arrow-right" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  itemCount: {
    fontSize: 14,
    opacity: 0.6,
  },
  clearAll: {
    fontSize: 14,
    color: Colors.light.error,
    fontWeight: "500",
  },
  cartItem: {
    flexDirection: "row",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.light.backgroundSecondary,
  },
  itemDetails: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: "center",
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  itemPrice: {
    fontSize: 13,
    opacity: 0.6,
    marginBottom: Spacing.sm,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  quantityBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  quantity: {
    fontSize: 14,
    fontWeight: "500",
    marginHorizontal: Spacing.md,
  },
  itemRight: {
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["5xl"],
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: Spacing.xl,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.6,
    marginTop: Spacing.sm,
  },
  browseButton: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.light.accent,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  browseButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    ...Shadows.card,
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
    paddingTop: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "600",
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  checkoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    ...Shadows.button,
  },
  checkoutButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginRight: Spacing.sm,
  },
});
