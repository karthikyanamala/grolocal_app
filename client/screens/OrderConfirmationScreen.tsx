import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type OrderConfirmationRouteProp = RouteProp<RootStackParamList, "OrderConfirmation">;

export default function OrderConfirmationScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<OrderConfirmationRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orderId } = route.params;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <LinearGradient
      colors={["#FFB800", "#FF8C42"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <View style={[styles.container, { paddingTop: insets.top + Spacing["3xl"], paddingBottom: insets.bottom + Spacing.xl }]}>
        <View style={styles.content}>
          <Animated.View style={[styles.checkCircle, { transform: [{ scale: scaleAnim }] }]}>
            <Feather name="check" size={64} color={Colors.light.success} />
          </Animated.View>

          <Animated.View style={{ opacity: fadeAnim }}>
            <ThemedText style={styles.title}>Order Placed!</ThemedText>
            <ThemedText style={styles.subtitle}>
              Thank you for your order. Our farmers are preparing your premium mangoes!
            </ThemedText>

            <View style={styles.orderIdContainer}>
              <ThemedText style={styles.orderIdLabel}>Order ID</ThemedText>
              <ThemedText style={styles.orderId}>#{orderId.slice(-8).toUpperCase()}</ThemedText>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Feather name="clock" size={20} color="#FFFFFF" />
                <ThemedText style={styles.infoText}>
                  Your order will be delivered within 24-48 hours
                </ThemedText>
              </View>
              <View style={styles.infoRow}>
                <Feather name="phone" size={20} color="#FFFFFF" />
                <ThemedText style={styles.infoText}>
                  You'll receive a call before delivery
                </ThemedText>
              </View>
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[styles.buttons, { opacity: fadeAnim }]}>
          <Pressable
            onPress={() => navigation.navigate("OrderDetail", { orderId })}
            style={({ pressed }) => [styles.viewOrderButton, { opacity: pressed ? 0.8 : 1 }]}
          >
            <ThemedText style={styles.viewOrderText}>View Order Details</ThemedText>
          </Pressable>

          <Pressable
            onPress={() => navigation.reset({ index: 0, routes: [{ name: "Main" }] })}
            style={({ pressed }) => [styles.continueButton, { opacity: pressed ? 0.9 : 1 }]}
          >
            <ThemedText style={styles.continueText}>Continue Shopping</ThemedText>
          </Pressable>
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["3xl"],
    ...Shadows.fab,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: Spacing.md,
  },
  subtitle: {
    fontSize: 16,
    color: "#FFFFFF",
    opacity: 0.9,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  orderIdContainer: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  orderIdLabel: {
    fontSize: 12,
    color: "#FFFFFF",
    opacity: 0.8,
    marginBottom: Spacing.xs,
  },
  orderId: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  infoCard: {
    backgroundColor: "rgba(255,255,255,0.15)",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    width: "100%",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  infoText: {
    fontSize: 14,
    color: "#FFFFFF",
    marginLeft: Spacing.md,
    flex: 1,
  },
  buttons: {
    paddingTop: Spacing.xl,
  },
  viewOrderButton: {
    backgroundColor: "#FFFFFF",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    marginBottom: Spacing.md,
    ...Shadows.button,
  },
  viewOrderText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.accent,
  },
  continueButton: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  continueText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
