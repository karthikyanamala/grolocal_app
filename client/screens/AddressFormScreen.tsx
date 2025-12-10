import React, { useState, useMemo } from "react";
import { View, StyleSheet, TextInput, Pressable, ActivityIndicator, ScrollView, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import KeyboardAwareScrollViewCompat from "@/components/KeyboardAwareScrollViewCompat";
import { apiRequest } from "@/lib/query-client";

type AddressFormRouteProp = RouteProp<RootStackParamList, "AddressForm">;

interface Building {
  id: string;
  name: string;
  totalFloors: number | null;
}

const FLOOR_OPTIONS = [
  "Ground",
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
  "10th",
  "11th",
  "12th",
  "13th+",
];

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
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [floor, setFloor] = useState("");
  const [doorNumber, setDoorNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [showBuildingPicker, setShowBuildingPicker] = useState(false);
  const [showFloorPicker, setShowFloorPicker] = useState(false);

  const { data: buildings = [] } = useQuery<Building[]>({
    queryKey: [`/api/societies/${societyId}/buildings`],
  });

  const hasBuildings = buildings.length > 0;

  const selectedBuilding = useMemo(() => {
    return buildings.find((b) => b.id === selectedBuildingId);
  }, [buildings, selectedBuildingId]);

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
    const buildingValue = hasBuildings ? selectedBuilding?.name : buildingNumber.trim();
    if (!buildingValue || !floor.trim() || !doorNumber.trim()) {
      return;
    }
    createAddressMutation.mutate({
      userId: user?.id,
      societyId,
      buildingNumber: buildingValue,
      floor: floor.trim(),
      doorNumber: doorNumber.trim(),
      landmark: landmark.trim() || null,
      deliveryInstructions: deliveryInstructions.trim() || null,
    });
  };

  const isValid = (hasBuildings ? !!selectedBuildingId : buildingNumber.trim()) && floor.trim() && doorNumber.trim();

  const renderBuildingInput = () => {
    if (hasBuildings) {
      return (
        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Building / Tower *</ThemedText>
          <Pressable
            onPress={() => setShowBuildingPicker(true)}
            style={[styles.pickerButton, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}
          >
            <ThemedText style={[styles.pickerText, !selectedBuilding && { color: theme.textSecondary }]}>
              {selectedBuilding?.name || "Select Building"}
            </ThemedText>
            <Feather name="chevron-down" size={20} color={theme.textSecondary} />
          </Pressable>
        </View>
      );
    }

    return (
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
    );
  };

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

        {renderBuildingInput()}

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: Spacing.sm }]}>
            <ThemedText style={styles.label}>Floor *</ThemedText>
            <Pressable
              onPress={() => setShowFloorPicker(true)}
              style={[styles.pickerButton, { backgroundColor: theme.inputBackground, borderColor: theme.border }]}
            >
              <ThemedText style={[styles.pickerText, !floor && { color: theme.textSecondary }]}>
                {floor || "Select Floor"}
              </ThemedText>
              <Feather name="chevron-down" size={20} color={theme.textSecondary} />
            </Pressable>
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

      <Modal
        visible={showBuildingPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBuildingPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>Select Building</ThemedText>
              <Pressable onPress={() => setShowBuildingPicker(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>
            <ScrollView style={styles.optionsList}>
              {buildings.map((building) => (
                <Pressable
                  key={building.id}
                  onPress={() => {
                    setSelectedBuildingId(building.id);
                    setShowBuildingPicker(false);
                  }}
                  style={[
                    styles.optionItem,
                    selectedBuildingId === building.id && { backgroundColor: Colors.light.accent + "20" },
                  ]}
                >
                  <ThemedText style={[
                    styles.optionText,
                    selectedBuildingId === building.id && { color: Colors.light.accent, fontWeight: "600" },
                  ]}>
                    {building.name}
                  </ThemedText>
                  {selectedBuildingId === building.id ? (
                    <Feather name="check" size={20} color={Colors.light.accent} />
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showFloorPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFloorPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>Select Floor</ThemedText>
              <Pressable onPress={() => setShowFloorPicker(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>
            <ScrollView style={styles.optionsList}>
              {FLOOR_OPTIONS.map((floorOption) => (
                <Pressable
                  key={floorOption}
                  onPress={() => {
                    setFloor(floorOption);
                    setShowFloorPicker(false);
                  }}
                  style={[
                    styles.optionItem,
                    floor === floorOption && { backgroundColor: Colors.light.accent + "20" },
                  ]}
                >
                  <ThemedText style={[
                    styles.optionText,
                    floor === floorOption && { color: Colors.light.accent, fontWeight: "600" },
                  ]}>
                    {floorOption}
                  </ThemedText>
                  {floor === floorOption ? (
                    <Feather name="check" size={20} color={Colors.light.accent} />
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    height: Spacing.inputHeight,
  },
  pickerText: {
    fontSize: 16,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: "60%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  optionsList: {
    paddingBottom: Spacing.xl,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  optionText: {
    fontSize: 16,
  },
});
