// lib/core/constants/api_constants.dart
import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;

/// Configure base URL depending on platform / environment.
/// - Android emulator -> 10.0.2.2
/// - iOS simulator / macOS -> localhost
/// - Web -> http://localhost:5000 (you may need to enable CORS)
/// - Physical devices -> use your host machine IP (set in env or replace below)
class ApiConstants {
  // Default port of your dev backend
  static const int _devPort = 5000;

  // If you want to hardcode a physical-machine IP during testing:
  // static const String _hostForPhysicalDevices = '192.168.1.123';

  static String get baseHost {
    if (kIsWeb) {
      return 'http://localhost:$_devPort';
    }
    if (Platform.isAndroid) {
      // Android emulator local host
      return 'http://10.0.2.2:$_devPort';
    }
    // iOS simulator / macOS / linux / windows -> localhost
    return 'http://localhost:$_devPort';
    // For physical devices, replace with your machine IP:
    // return 'http://$_hostForPhysicalDevices:$_devPort';
  }

  // Full base URL used in ApiService
  static String get baseUrl => baseHost;

  // endpoints
  static String get sendOtp => '/api/auth/send-otp';
  static String get verifyOtp => '/api/auth/verify-otp';
  static String get user => '/api/user';
  static String get mangoes => '/api/mangoes';
  static String get societies => '/api/societies';
  static String get addresses => '/api/addresses';
  static String get orders => '/api/orders';
  static String get createRazorpayOrder => '/api/razorpay/create-order';
  static String get verifyPayment => '/api/razorpay/verify';
  static String get razorpayKey => '/api/razorpay/key';
  static String get deliveryStaff => '/api/delivery/staff';
  static String get pushTokens => '/api/push-tokens';
  static String get seedWallet => '/api/seed-wallet';
  static String get seedReturns => '/api/seed-returns';
}