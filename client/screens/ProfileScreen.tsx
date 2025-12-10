import React from "react";
import { View, StyleSheet, Pressable, Alert, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  onPress: () => void;
  showArrow?: boolean;
  danger?: boolean;
}

function MenuItem({ icon, title, onPress, showArrow = true, danger = false }: MenuItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        { backgroundColor: theme.cardBackground, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={styles.menuItemLeft}>
        <Feather name={icon} size={20} color={danger ? Colors.light.error : Colors.light.accent} />
        <ThemedText style={[styles.menuItemText, danger && { color: Colors.light.error }]}>{title}</ThemedText>
      </View>
      {showArrow ? <Feather name="chevron-right" size={20} color={theme.textSecondary} /> : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: () => logout() },
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <View style={[styles.profileCard, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.avatarContainer}>
            <Image
              source={require("../../assets/images/icon.png")}
              style={styles.avatar}
            />
          </View>
          <View style={styles.profileInfo}>
            <ThemedText style={styles.userName}>{user?.name || "GroLocal User"}</ThemedText>
            <ThemedText style={styles.userPhone}>+91 {user?.phone}</ThemedText>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Account</ThemedText>
          <MenuItem
            icon="map-pin"
            title="Manage Addresses"
            onPress={() => navigation.navigate("ManageAddresses")}
          />
          <MenuItem
            icon="package"
            title="Order History"
            onPress={() => {}}
          />
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Support</ThemedText>
          <MenuItem
            icon="help-circle"
            title="Help & Support"
            onPress={() => {}}
          />
          <MenuItem
            icon="info"
            title="About GroLocal"
            onPress={() => {}}
          />
          <MenuItem
            icon="file-text"
            title="Terms & Privacy"
            onPress={() => {}}
          />
        </View>

        <View style={styles.section}>
          <MenuItem
            icon="log-out"
            title="Logout"
            onPress={handleLogout}
            showArrow={false}
            danger
          />
        </View>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>GroLocal v1.0.0</ThemedText>
          <ThemedText style={styles.footerSubtext}>Made with love by farmers, for you</ThemedText>
        </View>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
    ...Shadows.card,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.light.backgroundSecondary,
    overflow: "hidden",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  profileInfo: {
    marginLeft: Spacing.lg,
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  userPhone: {
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    opacity: 0.6,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuItemText: {
    fontSize: 16,
    marginLeft: Spacing.md,
  },
  footer: {
    alignItems: "center",
    paddingTop: Spacing.xl,
  },
  footerText: {
    fontSize: 14,
    opacity: 0.5,
  },
  footerSubtext: {
    fontSize: 12,
    opacity: 0.4,
    marginTop: Spacing.xs,
  },
});
