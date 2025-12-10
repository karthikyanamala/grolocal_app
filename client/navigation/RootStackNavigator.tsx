import React, { useState, useEffect } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/contexts/AuthContext";
import OnboardingScreen from "@/screens/OnboardingScreen";
import PhoneInputScreen from "@/screens/auth/PhoneInputScreen";
import OtpVerificationScreen from "@/screens/auth/OtpVerificationScreen";
import NameInputScreen from "@/screens/auth/NameInputScreen";
import MangoDetailScreen from "@/screens/MangoDetailScreen";
import CartScreen from "@/screens/CartScreen";
import CheckoutScreen from "@/screens/CheckoutScreen";
import OrderConfirmationScreen from "@/screens/OrderConfirmationScreen";
import OrderDetailScreen from "@/screens/OrderDetailScreen";
import SocietySelectionScreen from "@/screens/SocietySelectionScreen";
import AddressFormScreen from "@/screens/AddressFormScreen";
import ManageAddressesScreen from "@/screens/ManageAddressesScreen";
import RazorpayCheckoutScreen from "@/screens/RazorpayCheckoutScreen";
import SeedWalletScreen from "@/screens/SeedWalletScreen";
import MySeedReturnsScreen from "@/screens/MySeedReturnsScreen";
import SeedReturnsScreen from "@/screens/admin/SeedReturnsScreen";

const ONBOARDING_COMPLETE_KEY = "@grolocal_onboarding_complete";

export type RootStackParamList = {
  Onboarding: undefined;
  PhoneInput: undefined;
  OtpVerification: { phone: string };
  NameInput: undefined;
  Main: undefined;
  MangoDetail: { mangoId: string };
  Cart: undefined;
  Checkout: undefined;
  RazorpayCheckout: { razorpayOrderId: string; amount: string; keyId: string; appOrderId: string };
  SocietySelection: undefined;
  AddressForm: { societyId: string; societyName: string };
  ManageAddresses: undefined;
  OrderConfirmation: { orderId: string };
  OrderDetail: { orderId: string };
  SeedWallet: undefined;
  MySeedReturns: undefined;
  AdminSeedReturns: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const value = await AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY);
      setHasSeenOnboarding(value === "true");
    } catch {
      setHasSeenOnboarding(false);
    }
  };

  const handleOnboardingComplete = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true");
      setHasSeenOnboarding(true);
    } catch (error) {
      console.error("Error saving onboarding status:", error);
    }
  };

  if (isLoading || hasSeenOnboarding === null) {
    return null;
  }

  if (!hasSeenOnboarding) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen
            name="PhoneInput"
            component={PhoneInputScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="OtpVerification"
            component={OtpVerificationScreen}
            options={{ headerTitle: "" }}
          />
        </>
      ) : !user?.name ? (
        <Stack.Screen
          name="NameInput"
          component={NameInputScreen}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="MangoDetail"
            component={MangoDetailScreen}
            options={{ headerTitle: "" }}
          />
          <Stack.Screen
            name="Cart"
            component={CartScreen}
            options={{ headerTitle: "My Cart" }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{ headerTitle: "Checkout" }}
          />
          <Stack.Screen
            name="RazorpayCheckout"
            component={RazorpayCheckoutScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="SocietySelection"
            component={SocietySelectionScreen}
            options={{ headerTitle: "Select Society" }}
          />
          <Stack.Screen
            name="AddressForm"
            component={AddressFormScreen}
            options={{ headerTitle: "Add Address" }}
          />
          <Stack.Screen
            name="ManageAddresses"
            component={ManageAddressesScreen}
            options={{ headerTitle: "Manage Addresses" }}
          />
          <Stack.Screen
            name="OrderConfirmation"
            component={OrderConfirmationScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="OrderDetail"
            component={OrderDetailScreen}
            options={{ headerTitle: "Order Details" }}
          />
          <Stack.Screen
            name="SeedWallet"
            component={SeedWalletScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="MySeedReturns"
            component={MySeedReturnsScreen}
            options={{ headerTitle: "My Seed Returns" }}
          />
          <Stack.Screen
            name="AdminSeedReturns"
            component={SeedReturnsScreen}
            options={{ headerTitle: "Seed Returns" }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
