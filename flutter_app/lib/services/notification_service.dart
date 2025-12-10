import 'package:flutter/foundation.dart';
import 'api_service.dart';

class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  ApiService? _apiService;
  bool _isInitialized = false;
  String? _pushToken;

  bool get isInitialized => _isInitialized;
  String? get pushToken => _pushToken;

  void setApiService(ApiService apiService) {
    _apiService = apiService;
  }

  Future<void> initialize() async {
    if (_isInitialized) return;

    try {
      _isInitialized = true;
      debugPrint('NotificationService: Initialized (FCM setup required for production)');
    } catch (e) {
      debugPrint('NotificationService: Initialization error: $e');
    }
  }

  Future<bool> requestPermission() async {
    debugPrint('NotificationService: Permission request - FCM setup required');
    return false;
  }

  Future<void> registerPushToken(String userId) async {
    if (_pushToken == null || _apiService == null) {
      debugPrint('NotificationService: No push token or API service available');
      return;
    }

    try {
      await _apiService!.registerPushToken(userId, _pushToken!, 'flutter');
      debugPrint('NotificationService: Push token registered');
    } catch (e) {
      debugPrint('NotificationService: Failed to register token: $e');
    }
  }

  Future<void> unregisterPushToken(String userId) async {
    if (_pushToken == null || _apiService == null) return;

    try {
      await _apiService!.unregisterPushToken(userId, _pushToken!);
      debugPrint('NotificationService: Push token unregistered');
    } catch (e) {
      debugPrint('NotificationService: Failed to unregister token: $e');
    }
  }

  void handleForegroundMessage(Map<String, dynamic> message) {
    debugPrint('NotificationService: Foreground message: $message');
  }

  void handleBackgroundMessage(Map<String, dynamic> message) {
    debugPrint('NotificationService: Background message: $message');
  }

  void handleNotificationTap(Map<String, dynamic> data) {
    debugPrint('NotificationService: Notification tapped: $data');
  }
}
