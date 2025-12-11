import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/auth_provider.dart';
import '../../providers/cart_provider.dart';
import '../../providers/order_provider.dart';
import '../../services/api_service.dart';
import 'package:grolocal/services/api_service.dart';
class RazorpayCheckoutScreen extends ConsumerStatefulWidget {
  final String razorpayOrderId;
  final int amount;
  final String keyId;
  final String appOrderId;

  const RazorpayCheckoutScreen({
    super.key,
    required this.razorpayOrderId,
    required this.amount,
    required this.keyId,
    required this.appOrderId,
  });

  @override
  ConsumerState<RazorpayCheckoutScreen> createState() => _RazorpayCheckoutScreenState();
}

class _RazorpayCheckoutScreenState extends ConsumerState<RazorpayCheckoutScreen> {
  late WebViewController _controller;
  bool _isLoading = true;
  bool _paymentCompleted = false;

  @override
  void initState() {
    super.initState();
    _initWebView();
  }

  void _initWebView() {
    final user = ref.read(authProvider).user;
    final baseUrl = ref.read(apiServiceProvider).baseUrl;

    final checkoutHtml = _buildCheckoutHtml(
      keyId: widget.keyId,
      razorpayOrderId: widget.razorpayOrderId,
      amount: widget.amount,
      appOrderId: widget.appOrderId,
      userName: user?.name ?? '',
      userPhone: user?.phone ?? '',
      baseUrl: baseUrl,
    );

    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFFFF8E7))
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (_) {
            setState(() => _isLoading = false);
          },
          onWebResourceError: (error) {
            _handlePaymentFailure('Failed to load payment page. Please try again.');
          },
        ),
      )
      ..addJavaScriptChannel(
        'FlutterChannel',
        onMessageReceived: (message) {
          _handleMessage(message.message);
        },
      )
      ..loadHtmlString(checkoutHtml);
  }

  void _handleMessage(String message) {
    try {
      if (message.startsWith('PAYMENT_SUCCESS')) {
        _handlePaymentSuccess();
      } else if (message.startsWith('PAYMENT_FAILED')) {
        final errorMsg = message.replaceFirst('PAYMENT_FAILED:', '');
        _handlePaymentFailure(errorMsg.isNotEmpty ? errorMsg : 'Payment failed');
      } else if (message.startsWith('PAYMENT_DISMISSED')) {
        if (!_paymentCompleted) {
          context.pop();
        }
      }
    } catch (e) {
      debugPrint('Error parsing message: $e');
    }
  }

  void _handlePaymentSuccess() async {
    if (_paymentCompleted) return;
    setState(() => _paymentCompleted = true);

    ref.read(cartProvider.notifier).clearCart();
    ref.invalidate(userOrdersProvider);
    ref.invalidate(allOrdersProvider);

    if (mounted) {
      context.go('/order-success/${widget.appOrderId}');
    }
  }

  void _handlePaymentFailure(String message) {
    if (_paymentCompleted) return;
    setState(() => _paymentCompleted = true);

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Payment Failed'),
        content: Text(message.isNotEmpty ? message : 'Your payment could not be processed. Please try again.'),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              context.pop();
            },
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }

  String _buildCheckoutHtml({
    required String keyId,
    required String razorpayOrderId,
    required int amount,
    required String appOrderId,
    required String userName,
    required String userPhone,
    required String baseUrl,
  }) {
    return '''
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
    .title { font-size: 24px; font-weight: 700; color: #1a1a1a; margin-bottom: 10px; }
    .subtitle { color: #666; margin-bottom: 30px; }
    .amount { font-size: 36px; font-weight: 700; color: #FF8C42; margin-bottom: 10px; }
    .amount-label { color: #999; font-size: 14px; margin-bottom: 30px; }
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
    }
    .pay-btn:disabled { opacity: 0.6; }
    .status { min-height: 50px; display: flex; align-items: center; justify-content: center; font-size: 14px; }
    .spinner {
      width: 20px; height: 20px;
      border: 3px solid #f3f3f3; border-top: 3px solid #FF8C42;
      border-radius: 50%; animation: spin 1s linear infinite;
      display: inline-block; margin-right: 10px;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .success { color: #4CAF50; font-weight: 600; }
    .error { color: #f44336; font-weight: 600; }
    .secure-badge { display: flex; align-items: center; justify-content: center; gap: 8px; color: #666; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">&#127817;</div>
    <div class="title">GroLocal</div>
    <div class="subtitle">Premium Mangoes Order</div>
    <div class="amount">Rs. ${(amount / 100).toStringAsFixed(2)}</div>
    <div class="amount-label">Total Amount</div>
    <button class="pay-btn" id="payBtn" onclick="openRazorpay()">Pay Securely</button>
    <div class="status" id="status"></div>
    <div class="secure-badge">Secured by Razorpay</div>
  </div>

  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    function sendMessage(msg) {
      if (window.FlutterChannel) {
        FlutterChannel.postMessage(msg);
      }
    }

    function openRazorpay() {
      const options = {
        key: "$keyId",
        amount: "$amount",
        currency: "INR",
        name: "GroLocal",
        description: "Premium Mangoes Order",
        order_id: "$razorpayOrderId",
        handler: async function(response) {
          document.getElementById('payBtn').disabled = true;
          document.getElementById('status').innerHTML = '<span class="spinner"></span>Verifying payment...';
          
          try {
            const verifyRes = await fetch('$baseUrl/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: "$appOrderId"
              })
            });
            
            const result = await verifyRes.json();
            if (result && result.success === true) {
              document.getElementById('status').innerHTML = '<span class="success">Payment successful!</span>';
              sendMessage('PAYMENT_SUCCESS');
            } else {
              document.getElementById('status').innerHTML = '<span class="error">Payment verification failed.</span>';
              sendMessage('PAYMENT_FAILED:' + (result.message || 'Payment verification failed'));
            }
          } catch (e) {
            document.getElementById('status').innerHTML = '<span class="error">Error verifying payment.</span>';
            sendMessage('PAYMENT_FAILED:Error verifying payment');
          }
        },
        prefill: { contact: "$userPhone", name: "$userName" },
        theme: { color: "#FF8C42" },
        modal: {
          ondismiss: function() { sendMessage('PAYMENT_DISMISSED'); }
        }
      };
      
      const rzp = new Razorpay(options);
      rzp.on('payment.failed', function(response) {
        document.getElementById('status').innerHTML = '<span class="error">Payment failed.</span>';
        sendMessage('PAYMENT_FAILED:' + (response.error.description || 'Payment failed'));
      });
      rzp.open();
    }

    setTimeout(openRazorpay, 500);
  </script>
</body>
</html>
    ''';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFFFF8E7),
      appBar: AppBar(
        title: const Text('Payment'),
        backgroundColor: AppColors.mangoYellow,
        foregroundColor: Colors.white,
      ),
      body: Stack(
        children: [
          WebViewWidget(controller: _controller),
          if (_isLoading)
            Container(
              color: const Color(0xFFFFF8E7),
              child: const Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(color: AppColors.sunsetOrange),
                    SizedBox(height: Spacing.lg),
                    Text(
                      'Loading payment...',
                      style: TextStyle(color: AppColors.sunsetOrange, fontSize: 16),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
