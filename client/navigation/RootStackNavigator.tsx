import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/contexts/AuthContext";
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

export type RootStackParamList = {
  PhoneInput: undefined;
  OtpVerification: { phone: string };
  NameInput: undefined;
  Main: undefined;
  MangoDetail: { mangoId: string };
  Cart: undefined;
  Checkout: undefined;
  SocietySelection: undefined;
  AddressForm: { societyId: string; societyName: string };
  ManageAddresses: undefined;
  OrderConfirmation: { orderId: string };
  OrderDetail: { orderId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return null;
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
        </>
      )}
    </Stack.Navigator>
  );
}
