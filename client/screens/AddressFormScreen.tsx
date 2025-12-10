import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";
import { apiRequest } from "@/lib/query-client";

type AddressFormRouteProp = RouteProp<RootStackParamList, "AddressForm">;

export default function AddressFormScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<AddressFormRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { societyId, societyName } = route.params;
  const { theme } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [buildingNumber, setBuildingNumber] = useState("");
  const [floor, setFloor] = useState("");
  const [doorNumber, setDoorNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");

  const createAddressMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/addresses", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/addresses", user?.id] });
      navigation.goBack();
      navigation.goBack();
    },
  });

  const handleSave = () => {
    if (!buildingNumber.trim() || !floor.trim() || !doorNumber.trim()) {
      return;
    }
    createAddressMutation.mutate({
      userId: user?.id,
      societyId,
      buildingNumber: buildingNumber.trim(),
      floor: floor.trim(),
      doorNumber: doorNumber.trim(),
      landmark: landmark.trim() || null,
      deliveryInstructions: deliveryInstructions.trim() || null,
    });
  };

  const isValid = buildingNumber.trim() && floor.trim() && doorNumber.trim();

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Society</ThemedText>
          <View style={[styles.disabledInput, { backgroundColor: theme.backgroundSecondary }]}>
            <ThemedText style={styles.disabledText}>{societyName}</ThemedText>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Building Number / Name *</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text }]}
            value={buildingNumber}
            onChangeText={setBuildingNumber}
            placeholder="e.g., Tower A, Block 5"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: Spacing.sm }]}>
            <ThemedText style={styles.label}>Floor *</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text }]}
              value={floor}
              onChangeText={setFloor}
              placeholder="e.g., 3rd"
              placeholderTextColor={theme.textSecondary}
              keyboardType="default"
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: Spacing.sm }]}>
            <ThemedText style={styles.label}>Door / Flat No. *</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text }]}
              value={doorNumber}
              onChangeText={setDoorNumber}
              placeholder="e.g., 302"
              placeholderTextColor={theme.textSecondary}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Landmark (Optional)</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text }]}
            value={landmark}
            onChangeText={setLandmark}
            placeholder="e.g., Near swimming pool"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Delivery Instructions (Optional)</ThemedText>
          <TextInput
            style={[styles.input, styles.multilineInput, { backgroundColor: theme.inputBackground, borderColor: theme.border, color: theme.text }]}
            value={deliveryInstructions}
            onChangeText={setDeliveryInstructions}
            placeholder="e.g., Ring doorbell twice, leave at door if not home"
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={3}
          />
        </View>

        <Pressable
          onPress={handleSave}
          disabled={!isValid || createAddressMutation.isPending}
          style={({ pressed }) => [
            styles.saveButton,
            { opacity: pressed ? 0.8 : 1 },
            (!isValid || createAddressMutation.isPending) && styles.buttonDisabled,
          ]}
        >
          {createAddressMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <ThemedText style={styles.saveButtonText}>Save Address</ThemedText>
          )}
        </Pressable>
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
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    height: Spacing.inputHeight,
    fontSize: 16,
  },
  multilineInput: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: Spacing.md,
  },
  disabledInput: {
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    height: Spacing.inputHeight,
    justifyContent: "center",
  },
  disabledText: {
    fontSize: 16,
    opacity: 0.7,
  },
  row: {
    flexDirection: "row",
  },
  saveButton: {
    height: Spacing.buttonHeight,
    backgroundColor: Colors.light.accent,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.lg,
    ...Shadows.button,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
