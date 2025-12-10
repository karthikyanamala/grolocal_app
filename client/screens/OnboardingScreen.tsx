import React, { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  FlatList,
  Pressable,
  ViewToken,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";

const { width, height } = Dimensions.get("window");

interface OnboardingItem {
  id: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  description: string;
  gradient: [string, string];
}

const onboardingData: OnboardingItem[] = [
  {
    id: "1",
    icon: "sun",
    title: "Farm Fresh Mangoes",
    description:
      "Direct from organic farms in Ratnagiri, Devgad & more. No cold storage, no chemicals - just pure, sun-ripened sweetness.",
    gradient: ["#FFB800", "#FF8C42"],
  },
  {
    id: "2",
    icon: "users",
    title: "Farmer Direct Pricing",
    description:
      "Cut out middlemen and get premium mangoes at fair prices. Support farmers while you enjoy the freshest produce.",
    gradient: ["#FF8C42", "#FF6B35"],
  },
  {
    id: "3",
    icon: "map-pin",
    title: "Society Delivery",
    description:
      "Convenient doorstep delivery to your society in Bangalore. Fresh mangoes, delivered right when you need them.",
    gradient: ["#4CAF50", "#2E7D32"],
  },
  {
    id: "4",
    icon: "shield",
    title: "Quality Guaranteed",
    description:
      "Handpicked and quality-checked mangoes. If you're not satisfied, we'll make it right - that's our promise.",
    gradient: ["#FF8C42", "#FFB800"],
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const handleNext = () => {
    if (currentIndex < onboardingData.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const renderItem = ({ item }: { item: OnboardingItem }) => (
    <View style={styles.slide}>
      <LinearGradient
        colors={item.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconContainer}
      >
        <Feather name={item.icon} size={64} color="#FFFFFF" />
      </LinearGradient>
      <ThemedText style={styles.title}>{item.title}</ThemedText>
      <ThemedText style={styles.description}>{item.description}</ThemedText>
    </View>
  );

  const isLastSlide = currentIndex === onboardingData.length - 1;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#FFFEF9", "#FFF8E7", "#FFE4B5"]}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        {!isLastSlide ? (
          <Pressable onPress={handleSkip} style={styles.skipButton}>
            <ThemedText style={styles.skipText}>Skip</ThemedText>
          </Pressable>
        ) : (
          <View style={styles.skipButton} />
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={onboardingData}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={styles.flatList}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <View style={styles.pagination}>
          {onboardingData.map((_, index) => (
            <View
              key={index}
              style={[
                styles.paginationDot,
                index === currentIndex && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>

        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.nextButton,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <LinearGradient
            colors={[Colors.light.primary, Colors.light.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nextButtonGradient}
          >
            <ThemedText style={styles.nextButtonText}>
              {isLastSlide ? "Get Started" : "Next"}
            </ThemedText>
            <Feather
              name={isLastSlide ? "check" : "arrow-right"}
              size={20}
              color="#FFFFFF"
            />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.backgroundRoot,
  },
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: Spacing.xl,
  },
  skipButton: {
    padding: Spacing.sm,
  },
  skipText: {
    fontSize: 16,
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  flatList: {
    flex: 1,
  },
  slide: {
    width: width,
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["3xl"],
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["4xl"],
  },
  title: {
    ...Typography.h1,
    fontSize: 28,
    textAlign: "center",
    marginBottom: Spacing.lg,
    color: Colors.light.text,
  },
  description: {
    fontSize: 16,
    textAlign: "center",
    color: Colors.light.textSecondary,
    lineHeight: 24,
    paddingHorizontal: Spacing.lg,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.border,
    marginHorizontal: 4,
  },
  paginationDotActive: {
    width: 24,
    backgroundColor: Colors.light.primary,
  },
  nextButton: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  nextButtonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["3xl"],
    gap: Spacing.sm,
  },
  nextButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
