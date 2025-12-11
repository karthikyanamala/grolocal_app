import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View, Text, Pressable } from "react-native";
import { useQuery } from "@tanstack/react-query";
import HomeScreen from "@/screens/HomeScreen";
import OrdersScreen from "@/screens/OrdersScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import AdminOrdersScreen from "@/screens/admin/AdminOrdersScreen";
import { useTheme } from "@/hooks/useTheme";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "./RootStackNavigator";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SeedReturn } from "@shared/schema";

export type MainTabParamList = {
  HomeTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
  AdminTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function CartFAB() {
  const { totalItems } = useCart();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();

  if (totalItems === 0) return null;

  return (
    <Pressable
      onPress={() => navigation.navigate("Cart")}
      style={({ pressed }) => [
        styles.fab,
        { bottom: 80 + insets.bottom, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Feather name="shopping-cart" size={24} color="#FFFFFF" />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{totalItems > 9 ? "9+" : totalItems}</Text>
      </View>
    </Pressable>
  );
}

function AdminTabIcon({ color, size }: { color: string; size: number }) {
  const { data: seedReturns = [] } = useQuery<SeedReturn[]>({
    queryKey: ["/api/seed-returns?status=requested"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });
  
  const pendingCount = seedReturns.length;
  
  return (
    <View>
      <Feather name="settings" size={size} color={color} />
      {pendingCount > 0 ? (
        <View style={styles.adminBadge}>
          <Text style={styles.adminBadgeText}>
            {pendingCount > 9 ? "9+" : pendingCount}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin === true;

  return (
    <>
      <Tab.Navigator
        initialRouteName="HomeTab"
        screenOptions={{
          tabBarActiveTintColor: Colors.light.accent,
          tabBarInactiveTintColor: theme.tabIconDefault,
          tabBarStyle: {
            position: "absolute",
            backgroundColor: Platform.select({
              ios: "transparent",
              android: theme.backgroundRoot,
            }),
            borderTopWidth: 0,
            elevation: 0,
          },
          tabBarBackground: () =>
            Platform.OS === "ios" ? (
              <BlurView
                intensity={100}
                tint={isDark ? "dark" : "light"}
                style={StyleSheet.absoluteFill}
              />
            ) : null,
          headerShown: false,
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeScreen}
          options={{
            title: "Home",
            tabBarIcon: ({ color, size }) => (
              <Feather name="home" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="OrdersTab"
          component={OrdersScreen}
          options={{
            title: "Orders",
            tabBarIcon: ({ color, size }) => (
              <Feather name="package" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="ProfileTab"
          component={ProfileScreen}
          options={{
            title: "Profile",
            tabBarIcon: ({ color, size }) => (
              <Feather name="user" size={size} color={color} />
            ),
          }}
        />
        {isAdmin ? (
          <Tab.Screen
            name="AdminTab"
            component={AdminOrdersScreen}
            options={{
              title: "Admin",
              tabBarIcon: ({ color, size }) => (
                <AdminTabIcon color={color} size={size} />
              ),
            }}
          />
        ) : null}
      </Tab.Navigator>
      <CartFAB />
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.accent,
    justifyContent: "center",
    alignItems: "center",
    ...Shadows.fab,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: Colors.light.error,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  adminBadge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: Colors.light.error,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  adminBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
