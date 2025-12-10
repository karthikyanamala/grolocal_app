class ApiConstants {
  static String get baseUrl {
    const replitDomain = String.fromEnvironment('REPLIT_DEV_DOMAIN', defaultValue: '');
    if (replitDomain.isNotEmpty) {
      return 'https://$replitDomain';
    }
    return 'http://localhost:5000';
  }
  
  static const String sendOtp = '/api/auth/send-otp';
  static const String verifyOtp = '/api/auth/verify-otp';
  static const String user = '/api/user';
  
  static const String mangoes = '/api/mangoes';
  static const String societies = '/api/societies';
  static const String addresses = '/api/addresses';
  static const String orders = '/api/orders';
  
  static const String createRazorpayOrder = '/api/razorpay/create-order';
  static const String verifyPayment = '/api/razorpay/verify-payment';
  static const String razorpayKey = '/api/razorpay/key';
  
  static const String deliveryStaff = '/api/delivery-staff';
  static const String pushTokens = '/api/push-tokens';
  static const String seedWallet = '/api/seed-wallet';
  static const String seedReturns = '/api/seed-returns';
}
