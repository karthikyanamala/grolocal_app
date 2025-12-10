import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";

export default function NameInputScreen() {
  const insets = useSafeAreaInsets();
  const { updateProfile } = useAuth();
  const { theme } = useTheme();
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    if (name.trim().length < 2) {
      setError("Please enter your name");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const success = await updateProfile(name.trim());
      if (!success) {
        setError("Failed to save. Please try again.");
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
          { paddingTop: insets.top + Spacing["4xl"], paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <View style={styles.header}>
          <ThemedText style={styles.welcome}>Welcome to the GroLocal Family!</ThemedText>
          <ThemedText style={styles.subtitle}>
            We're thrilled to have you. Let's get to know you better.
          </ThemedText>
        </View>

        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={styles.label}>What should we call you?</ThemedText>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text },
            ]}
            value={name}
            onChangeText={setName}
            placeholder="Enter your name"
            placeholderTextColor={theme.textSecondary}
            autoFocus
            autoCapitalize="words"
          />

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

          <Pressable
            onPress={handleContinue}
            disabled={isLoading || name.trim().length < 2}
            style={({ pressed }) => [
              styles.button,
              { opacity: pressed ? 0.8 : 1 },
              (isLoading || name.trim().length < 2) && styles.buttonDisabled,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={styles.buttonText}>Let's Go!</ThemedText>
            )}
          </Pressable>
        </View>

        <View style={styles.farmerMessage}>
          <ThemedText style={styles.farmerText}>
            "Thank you for supporting local farmers. Together, we can make agriculture sustainable."
          </ThemedText>
          <ThemedText style={styles.farmerName}>- The GroLocal Farmers</ThemedText>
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
    justifyContent: "center",
  },
  header: {
    marginBottom: Spacing["3xl"],
  },
  welcome: {
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: "#FFFFFF",
    opacity: 0.9,
    textAlign: "center",
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: Spacing.md,
  },
  input: {
    height: Spacing.inputHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    marginBottom: Spacing.lg,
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
  farmerMessage: {
    marginTop: Spacing["3xl"],
    paddingHorizontal: Spacing.md,
  },
  farmerText: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
    textAlign: "center",
    fontStyle: "italic",
    marginBottom: Spacing.sm,
  },
  farmerName: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.8,
    textAlign: "center",
    fontWeight: "500",
  },
});
