import React, { useState, useRef, useEffect } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";
import { useHeaderHeight } from "@react-navigation/elements";

type OtpVerificationRouteProp = RouteProp<RootStackParamList, "OtpVerification">;

export default function OtpVerificationScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<OtpVerificationRouteProp>();
  const { phone } = route.params;
  const { verifyOtp, sendOtp } = useAuth();
  const { theme } = useTheme();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(30);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fullOtp = otp.join("");
    if (fullOtp.length === 6) {
      handleVerify(fullOtp);
    }
  }, [otp]);

  const handleVerify = async (code: string) => {
    setError("");
    setIsLoading(true);
    try {
      const success = await verifyOtp(phone, code);
      if (!success) {
        setError("Invalid OTP. Please try again.");
        setOtp(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setResendTimer(30);
    await sendOtp(phone);
  };

  const handleChange = (text: string, index: number) => {
    if (text.length > 1) {
      const digits = text.replace(/[^0-9]/g, "").split("").slice(0, 6);
      const newOtp = [...otp];
      digits.forEach((digit, i) => {
        if (index + i < 6) {
          newOtp[index + i] = digit;
        }
      });
      setOtp(newOtp);
      const nextIndex = Math.min(index + digits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const digit = text.replace(/[^0-9]/g, "");
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const maskedPhone = phone.slice(0, 3) + "XX XXX X" + phone.slice(-3);

  return (
    <ThemedView style={styles.root}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.container,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <ThemedText style={styles.title}>Verify Your Number</ThemedText>
        <ThemedText style={styles.subtitle}>
          Code sent to +91 {maskedPhone}
        </ThemedText>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputRefs.current[index] = ref)}
              style={[
                styles.otpInput,
                { backgroundColor: theme.inputBackground, borderColor: digit ? Colors.light.primary : theme.border, color: theme.text },
              ]}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus={index === 0}
              selectTextOnFocus
            />
          ))}
        </View>

        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

        {isLoading ? (
          <ActivityIndicator size="large" color={Colors.light.accent} style={styles.loader} />
        ) : null}

        <Pressable
          onPress={handleResend}
          disabled={resendTimer > 0}
          style={({ pressed }) => [{ opacity: pressed && resendTimer === 0 ? 0.7 : 1 }]}
        >
          <ThemedText style={[styles.resend, resendTimer > 0 && styles.resendDisabled]}>
            {resendTimer > 0 ? `Resend OTP in 0:${resendTimer.toString().padStart(2, "0")}` : "Resend OTP"}
          </ThemedText>
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: Spacing["3xl"],
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderRadius: BorderRadius.sm,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "600",
  },
  error: {
    color: Colors.light.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: Spacing.md,
  },
  loader: {
    marginVertical: Spacing.xl,
  },
  resend: {
    fontSize: 16,
    color: Colors.light.accent,
    textAlign: "center",
    fontWeight: "500",
  },
  resendDisabled: {
    opacity: 0.5,
  },
});
