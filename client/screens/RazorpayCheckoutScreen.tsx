import React, { useState, useRef } from "react";
import { View, StyleSheet, ActivityIndicator, Alert, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { Colors, Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { getApiUrl } from "@/lib/query-client";

type RazorpayCheckoutRouteProp = RouteProp<RootStackParamList, "RazorpayCheckout">;

export default function RazorpayCheckoutScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RazorpayCheckoutRouteProp>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { clearCart } = useCart();
  const queryClient = useQueryClient();
  
  const [isLoading, setIsLoading] = useState(true);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const webViewRef = useRef<WebView>(null);

  const { razorpayOrderId, amount, keyId, appOrderId } = route.params;

  const handlePaymentSuccess = async () => {
    if (paymentCompleted) return;
    setPaymentCompleted(true);
    
    await clearCart();
    queryClient.invalidateQueries({ queryKey: ["/api/orders/user", user?.id] });
    queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    
    navigation.reset({
      index: 0,
      routes: [{ name: "Main" }, { name: "OrderConfirmation", params: { orderId: appOrderId } }],
    });
  };

  const handlePaymentFailure = (message: string) => {
    if (paymentCompleted) return;
    setPaymentCompleted(true);
    
    Alert.alert(
      "Payment Failed",
      message || "Your payment could not be processed. Please try again.",
      [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const handleMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === "PAYMENT_SUCCESS") {
        await handlePaymentSuccess();
      } else if (data.type === "PAYMENT_FAILED") {
        handlePaymentFailure(data.message);
      } else if (data.type === "PAYMENT_DISMISSED") {
        if (!paymentCompleted) {
          navigation.goBack();
        }
      }
    } catch (error) {
      console.error("Error parsing WebView message:", error);
    }
  };

  const baseUrl = getApiUrl();
  
  const checkoutHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #FFF8E7 0%, #FFE5B4 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      padding: 40px 30px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.15);
      text-align: center;
    }
    .logo {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, #FF8C42, #FFB800);
      border-radius: 20px;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      color: #1a1a1a;
      margin-bottom: 10px;
    }
    .subtitle {
      color: #666;
      margin-bottom: 30px;
    }
    .amount {
      font-size: 36px;
      font-weight: 700;
      color: #FF8C42;
      margin-bottom: 10px;
    }
    .amount-label {
      color: #999;
      font-size: 14px;
      margin-bottom: 30px;
    }
    .pay-btn {
      width: 100%;
      background: linear-gradient(135deg, #FF8C42, #FFB800);
      color: white;
      border: none;
      padding: 18px 30px;
      border-radius: 12px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      margin-bottom: 15px;
      transition: transform 0.2s, opacity 0.2s;
    }
    .pay-btn:active { transform: scale(0.98); }
    .pay-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .status {
      min-height: 50px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
    }
    .spinner {
      width: 20px;
      height: 20px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #FF8C42;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      display: inline-block;
      margin-right: 10px;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .success { color: #4CAF50; font-weight: 600; }
    .error { color: #f44336; font-weight: 600; }
    .secure-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      color: #666;
      font-size: 12px;
      margin-top: 20px;
    }
    .secure-badge svg { width: 16px; height: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">&#127817;</div>
    <div class="title">GroLocal</div>
    <div class="subtitle">Premium Mangoes Order</div>
    <div class="amount">Rs. ${(parseInt(amount) / 100).toFixed(2)}</div>
    <div class="amount-label">Total Amount</div>
    <button class="pay-btn" id="payBtn" onclick="openRazorpay()">
      Pay Securely
    </button>
    <div class="status" id="status"></div>
    <div class="secure-badge">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
      Secured by Razorpay
    </div>
  </div>

  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    function sendMessage(data) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
      }
    }

    function openRazorpay() {
      const options = {
        key: "${keyId}",
        amount: "${amount}",
        currency: "INR",
        name: "GroLocal",
        description: "Premium Mangoes Order",
        order_id: "${razorpayOrderId}",
        handler: async function(response) {
          document.getElementById('payBtn').disabled = true;
          document.getElementById('status').innerHTML = '<span class="spinner"></span>Verifying payment...';
          
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000);
            
            const verifyRes = await fetch('${baseUrl}/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: "${appOrderId}"
              }),
              signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!verifyRes.ok) {
              throw new Error('Server returned ' + verifyRes.status);
            }
            
            const result = await verifyRes.json();
            if (result && result.success === true) {
              document.getElementById('status').innerHTML = '<span class="success">Payment successful!</span>';
              sendMessage({ type: 'PAYMENT_SUCCESS' });
            } else {
              document.getElementById('status').innerHTML = '<span class="error">Payment verification failed.</span>';
              sendMessage({ type: 'PAYMENT_FAILED', message: result.message || 'Payment verification failed. Please contact support.' });
            }
          } catch (e) {
            const errorMsg = e.name === 'AbortError' ? 'Request timed out. Please check your order status.' : 'Error verifying payment. Please check your orders.';
            document.getElementById('status').innerHTML = '<span class="error">' + errorMsg + '</span>';
            document.getElementById('payBtn').disabled = false;
            sendMessage({ type: 'PAYMENT_FAILED', message: errorMsg });
          }
        },
        prefill: {
          contact: "${user?.phone || ''}",
          name: "${user?.name || ''}"
        },
        theme: { color: "#FF8C42" },
        modal: {
          ondismiss: function() {
            sendMessage({ type: 'PAYMENT_DISMISSED' });
          }
        }
      };
      
      const rzp = new Razorpay(options);
      rzp.on('payment.failed', function(response) {
        document.getElementById('status').innerHTML = '<span class="error">Payment failed.</span>';
        sendMessage({ 
          type: 'PAYMENT_FAILED', 
          message: response.error.description || 'Payment failed. Please try again.'
        });
      });
      rzp.open();
    }

    setTimeout(openRazorpay, 500);
  </script>
</body>
</html>
  `;

  if (Platform.OS === "web") {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Web checkout is handled differently.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.light.accent} />
          <ThemedText style={styles.loadingText}>Loading payment...</ThemedText>
        </View>
      ) : null}
      <WebView
        ref={webViewRef}
        source={{ html: checkoutHtml }}
        style={styles.webView}
        onLoadEnd={() => setIsLoading(false)}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
        mixedContentMode="always"
        originWhitelist={["*"]}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error("WebView error:", nativeEvent);
          handlePaymentFailure("Failed to load payment page. Please try again.");
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8E7",
  },
  webView: {
    flex: 1,
    backgroundColor: "transparent",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFF8E7",
    zIndex: 10,
  },
  loadingText: {
    marginTop: Spacing.md,
    color: Colors.light.accent,
    fontSize: 16,
  },
});
