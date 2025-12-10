import React from "react";
import { View, StyleSheet, FlatList, Pressable, Image, ActivityIndicator, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useCart } from "@/contexts/CartContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

interface MangoVariety {
  id: string;
  name: string;
  description: string | null;
  tasteProfile: string | null;
  pricePerKg: string;
  imageUrl: string | null;
  farmerName: string | null;
  isOrganic: boolean | null;
}

interface MangoCardProps {
  mango: MangoVariety;
  onPress: () => void;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

function MangoCard({ mango, onPress, quantity, onAdd, onIncrement, onDecrement }: MangoCardProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.mangoCard,
        { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={styles.mangoImageContainer}>
        <Image
          source={require("../../assets/images/icon.png")}
          style={styles.mangoImage}
          resizeMode="cover"
        />
        {mango.isOrganic ? (
          <View style={styles.organicBadge}>
            <ThemedText style={styles.organicText}>Organic</ThemedText>
          </View>
        ) : null}
      </View>
      <View style={styles.mangoInfo}>
        <ThemedText style={styles.mangoName}>{mango.name}</ThemedText>
        {mango.farmerName ? (
          <View style={styles.farmerRow}>
            <Feather name="user" size={12} color={Colors.light.success} />
            <ThemedText style={styles.farmerName}>{mango.farmerName}</ThemedText>
          </View>
        ) : null}
        <View style={styles.priceRow}>
          <ThemedText style={styles.price}>Rs. {mango.pricePerKg}/kg</ThemedText>
        </View>
        {quantity > 0 ? (
          <View style={styles.quantityControl}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onDecrement();
              }}
              style={({ pressed }) => [styles.quantityButton, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="minus" size={16} color="#FFFFFF" />
            </Pressable>
            <View style={styles.quantityDisplay}>
              <ThemedText style={styles.quantityText}>{quantity} kg</ThemedText>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onIncrement();
              }}
              style={({ pressed }) => [styles.quantityButton, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="plus" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <ThemedText style={styles.addButtonText}>Add</ThemedText>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { items, addItem, updateQuantity } = useCart();

  const { data: mangoes = [], isLoading, refetch, isRefetching } = useQuery<MangoVariety[]>({
    queryKey: ["/api/mangoes"],
  });

  const getQuantity = (mangoId: string) => {
    const item = items.find((i) => i.id === mangoId);
    return item?.quantity || 0;
  };

  const handleAddToCart = (mango: MangoVariety) => {
    addItem({
      id: mango.id,
      name: mango.name,
      pricePerKg: mango.pricePerKg,
      imageUrl: mango.imageUrl,
      farmerName: mango.farmerName,
    });
  };

  const handleIncrement = (mangoId: string) => {
    const currentQty = getQuantity(mangoId);
    updateQuantity(mangoId, currentQty + 1);
  };

  const handleDecrement = (mangoId: string) => {
    const currentQty = getQuantity(mangoId);
    updateQuantity(mangoId, currentQty - 1);
  };

  const renderHeader = () => (
    <View>
      <LinearGradient
        colors={["#FFB800", "#FF8C42"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroBanner}
      >
        <View style={styles.heroContent}>
          <ThemedText style={styles.heroTitle}>Fresh Alphonso Season!</ThemedText>
          <ThemedText style={styles.heroSubtitle}>
            Premium mangoes delivered fresh from our farms to your doorstep
          </ThemedText>
        </View>
      </LinearGradient>

      <View style={styles.benefitsSection}>
        <ThemedText style={styles.sectionTitle}>Why Buy Direct?</ThemedText>
        <View style={styles.benefitCards}>
          <View style={[styles.benefitCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="heart" size={20} color={Colors.light.success} />
            <ThemedText style={styles.benefitText}>Fair Farmer Prices</ThemedText>
          </View>
          <View style={[styles.benefitCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="sun" size={20} color={Colors.light.primary} />
            <ThemedText style={styles.benefitText}>Sun Protected</ThemedText>
          </View>
          <View style={[styles.benefitCard, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="check-circle" size={20} color={Colors.light.accent} />
            <ThemedText style={styles.benefitText}>100% Organic</ThemedText>
          </View>
        </View>
      </View>

      <Pressable 
        onPress={() => navigation.navigate("SeedWallet")}
        style={({ pressed }) => [styles.sustainabilityBanner, { opacity: pressed ? 0.9 : 1 }]}
      >
        <LinearGradient
          colors={["#4CAF50", "#2E7D32"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.sustainabilityGradient}
        >
          <View style={styles.sustainabilityHeader}>
            <View style={styles.sustainabilityIconContainer}>
              <Feather name="sun" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.sustainabilityHeaderText}>
              <ThemedText style={styles.sustainabilityTitle}>Your Purchase, Double Impact</ThemedText>
              <ThemedText style={styles.sustainabilitySubtitle}>1 Seed Returned = 1 New Tree Planted</ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color="#FFFFFF" />
          </View>
          <View style={styles.sustainabilityPoints}>
            <View style={styles.sustainabilityPoint}>
              <Feather name="users" size={16} color="#FFFFFF" />
              <ThemedText style={styles.sustainabilityPointText}>
                Support the Grower - Buy fresh, fair-priced mangoes
              </ThemedText>
            </View>
            <View style={styles.sustainabilityPoint}>
              <Feather name="gift" size={16} color="#FFFFFF" />
              <ThemedText style={styles.sustainabilityPointText}>
                Help Raise Trees - Return seeds to plant new saplings
              </ThemedText>
            </View>
          </View>
        </LinearGradient>
      </Pressable>

      <ThemedText style={[styles.sectionTitle, { marginTop: Spacing.xl, marginHorizontal: Spacing.lg }]}>
        Our Mango Collection
      </ThemedText>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Feather name="inbox" size={48} color={theme.textSecondary} />
      <ThemedText style={styles.emptyText}>No mangoes available right now</ThemedText>
      <ThemedText style={styles.emptySubtext}>Check back soon for fresh arrivals!</ThemedText>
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
        data={mangoes}
        keyExtractor={(item) => item.id}
        numColumns={2}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <MangoCard
            mango={item}
            onPress={() => navigation.navigate("MangoDetail", { mangoId: item.id })}
            quantity={getQuantity(item.id)}
            onAdd={() => handleAddToCart(item)}
            onIncrement={() => handleIncrement(item.id)}
            onDecrement={() => handleDecrement(item.id)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top, paddingBottom: tabBarHeight + Spacing["3xl"] },
        ]}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.light.accent} />
        }
      />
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
    paddingHorizontal: Spacing.sm,
  },
  row: {
    justifyContent: "space-between",
    paddingHorizontal: Spacing.sm,
  },
  heroBanner: {
    marginHorizontal: Spacing.sm,
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  heroContent: {
    alignItems: "center",
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
    textAlign: "center",
  },
  benefitsSection: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  benefitCards: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  benefitCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  benefitText: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  mangoCard: {
    width: "48%",
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: "hidden",
    ...Shadows.card,
  },
  mangoImageContainer: {
    width: "100%",
    height: 120,
    backgroundColor: Colors.light.backgroundSecondary,
  },
  mangoImage: {
    width: "100%",
    height: "100%",
  },
  organicBadge: {
    position: "absolute",
    top: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: Colors.light.success,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  organicText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  mangoInfo: {
    padding: Spacing.md,
  },
  mangoName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  farmerName: {
    fontSize: 12,
    color: Colors.light.success,
    marginLeft: Spacing.xs,
  },
  priceRow: {
    marginBottom: Spacing.sm,
  },
  price: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.accent,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: Spacing.xs,
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.accent,
    borderRadius: BorderRadius.xs,
    overflow: "hidden",
  },
  quantityButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  quantityDisplay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: Spacing.xs,
  },
  quantityText: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.light.accent,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["4xl"],
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: Spacing.lg,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: Spacing.sm,
  },
  sustainabilityBanner: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  sustainabilityGradient: {
    padding: Spacing.lg,
  },
  sustainabilityHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sustainabilityIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  sustainabilityHeaderText: {
    flex: 1,
  },
  sustainabilityTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  sustainabilitySubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    marginTop: 2,
  },
  sustainabilityPoints: {
    gap: Spacing.sm,
  },
  sustainabilityPoint: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  sustainabilityPointText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    flex: 1,
  },
});
