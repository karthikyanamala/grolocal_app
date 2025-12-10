import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";

export default function PhoneInputScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { sendOtp } = useAuth();
  const { theme } = useTheme();
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const success = await sendOtp(phone);
      if (success) {
        navigation.navigate("OtpVerification", { phone });
      } else {
        setError("Failed to send OTP. Please try again.");
      }
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#FFB800", "#FF8C42"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + Spacing["3xl"], paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <View style={styles.header}>
          <ThemedText style={styles.title}>Welcome to GroLocal</ThemedText>
          <ThemedText style={styles.subtitle}>India's Premium Mango Marketplace</ThemedText>
          <ThemedText style={styles.tagline}>Farm Fresh, Direct to You</ThemedText>
        </View>

        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={styles.cardTitle}>Enter your phone number</ThemedText>
          <ThemedText style={styles.cardSubtitle}>
            We'll send you a verification code
          </ThemedText>

          <View style={styles.phoneInputContainer}>
            <View style={[styles.prefixContainer, { borderColor: theme.border }]}>
              <ThemedText style={styles.prefix}>+91</ThemedText>
            </View>
            <TextInput
              style={[
                styles.phoneInput,
                { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text },
              ]}
              value={phone}
              onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, "").slice(0, 10))}
              placeholder="10-digit mobile number"
              placeholderTextColor={theme.textSecondary}
              keyboardType="phone-pad"
              maxLength={10}
              autoFocus
            />
          </View>

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

          <Pressable
            onPress={handleSendOtp}
            disabled={isLoading || phone.length !== 10}
            style={({ pressed }) => [
              styles.button,
              { opacity: pressed ? 0.8 : 1 },
              (isLoading || phone.length !== 10) && styles.buttonDisabled,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={styles.buttonText}>Send OTP</ThemedText>
            )}
          </Pressable>

          <ThemedText style={styles.terms}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </ThemedText>
        </View>

        <View style={styles.benefits}>
          <ThemedText style={styles.benefitTitle}>Why GroLocal?</ThemedText>
          <View style={styles.benefitItem}>
            <ThemedText style={styles.benefitIcon}>*</ThemedText>
            <ThemedText style={styles.benefitText}>Direct from farmers - Fair prices for all</ThemedText>
          </View>
          <View style={styles.benefitItem}>
            <ThemedText style={styles.benefitIcon}>*</ThemedText>
            <ThemedText style={styles.benefitText}>Premium organic mangoes</ThemedText>
          </View>
          <View style={styles.benefitItem}>
            <ThemedText style={styles.benefitIcon}>*</ThemedText>
            <ThemedText style={styles.benefitText}>Sun-protected, safe to eat</ThemedText>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#FFFFFF",
    opacity: 0.9,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  tagline: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.8,
    marginTop: Spacing.xs,
    fontStyle: "italic",
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  cardSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: Spacing.xl,
  },
  phoneInputContainer: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  prefixContainer: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    borderRightWidth: 0,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  prefix: {
    fontSize: 16,
    fontWeight: "500",
  },
  phoneInput: {
    flex: 1,
    height: Spacing.inputHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  error: {
    color: Colors.light.error,
    fontSize: 14,
    marginBottom: Spacing.md,
  },
  button: {
    height: Spacing.buttonHeight,
    backgroundColor: Colors.light.accent,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    ...Shadows.button,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  terms: {
    fontSize: 12,
    opacity: 0.6,
    textAlign: "center",
    marginTop: Spacing.lg,
  },
  benefits: {
    marginTop: Spacing["3xl"],
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: Spacing.md,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  benefitIcon: {
    color: "#FFFFFF",
    marginRight: Spacing.sm,
    fontSize: 16,
  },
  benefitText: {
    color: "#FFFFFF",
    fontSize: 14,
    opacity: 0.95,
  },
});
