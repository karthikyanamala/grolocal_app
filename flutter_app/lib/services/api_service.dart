// lib/services/api_service.dart

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/constants/api_constants.dart';
import '../models/user.dart';
import '../models/mango_variety.dart';
import '../models/society.dart';
import '../models/address.dart';
// alias your app order model to avoid collision with Firestore platform types
import '../models/order.dart' as app_order;
import '../models/seed_wallet.dart';
import '../models/seed_return.dart';

/// Riverpod provider so other parts of the app can access a singleton ApiService.
final apiServiceProvider = Provider<ApiService>((ref) => ApiService());

class ApiService {
  final FirebaseFirestore _db = FirebaseFirestore.instance;
  late final Dio _dio;

  /// Expose the baseUrl (some screens used this previously)
  String get baseUrl => ApiConstants.baseUrl;

  ApiService({Dio? dio}) {
    _dio = dio ??
        Dio(BaseOptions(
          baseUrl: ApiConstants.baseUrl,
          // Slightly larger timeouts while developing locally (backend may be slow)
          connectTimeout: const Duration(seconds: 60),
          receiveTimeout: const Duration(seconds: 60),
          sendTimeout: const Duration(seconds: 60),
          headers: {
            'Content-Type': 'application/json',
          },
        ));

    // Add logging to help debug requests/responses
    _dio.interceptors.add(
      LogInterceptor(
        request: true,
        requestBody: true,
        responseBody: true,
        responseHeader: false,
        error: true,
      ),
    );
  }

  // --------------------------
  // Firestore-first helpers (useful when working with emulator)
  // --------------------------

  Future<List<MangoVariety>> getMangoesFromFirestore() async {
    final snap = await _db.collection('mangoes').orderBy('isFeatured', descending: true).get();
    return snap.docs.map((d) => MangoVariety.fromDoc(d)).toList();
  }

  Future<MangoVariety?> getMangoFromFirestore(String id) async {
    final doc = await _db.collection('mangoes').doc(id).get();
    if (!doc.exists) return null;
    return MangoVariety.fromDoc(doc);
  }

  Future<List<app_order.Order>> getUserOrdersFromFirestore(String userId) async {
    final snap = await _db.collection('orders').where('userId', isEqualTo: userId).get();
    return snap.docs.map((d) => app_order.Order.fromJson(Map<String, dynamic>.from(d.data()))).toList();
  }

  Future<SeedWallet?> getSeedWalletFromFirestore(String userId) async {
    final doc = await _db.collection('seedWallets').doc(userId).get();
    if (!doc.exists) return null;
    return SeedWallet.fromJson(Map<String, dynamic>.from(doc.data()!));
  }

  // --------------------------
  // HTTP (Dio) API methods
  // --------------------------

  Future<Map<String, dynamic>> sendOtp(String phone) async {
    final cleanPhone = phone.replaceAll('+91', '').trim();
    final response = await _dio.post(
      ApiConstants.sendOtp,
      data: {'phone': cleanPhone},
    );
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<User> verifyOtp(String phone, String otp) async {
    final cleanPhone = phone.replaceAll('+91', '').trim();
    final response = await _dio.post(
      ApiConstants.verifyOtp,
      data: {'phone': cleanPhone, 'otp': otp},
    );
    return User.fromJson(Map<String, dynamic>.from(response.data['user'] as Map));
  }

  Future<User> getUser(String userId) async {
    final response = await _dio.get('${ApiConstants.user}/$userId');
    return User.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<User> updateUser(String userId, {String? name, bool? isAdmin}) async {
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (isAdmin != null) data['isAdmin'] = isAdmin;

    final response = await _dio.put(
      '${ApiConstants.user}/$userId',
      data: data,
    );
    return User.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  /// Primary getMangoes used by the app — tries Firestore first (emulator),
  /// then falls back to HTTP backend if Firestore returns nothing or fails.
  Future<List<MangoVariety>> getMangoes() async {
    try {
      final fs = await getMangoesFromFirestore();
      if (fs.isNotEmpty) return fs;
    } catch (_) {
      // ignore and fall back to HTTP
    }

    final response = await _dio.get(ApiConstants.mangoes);
    final list = response.data as List<dynamic>;
    return list.map((e) => MangoVariety.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<MangoVariety> getMango(String id) async {
    try {
      final fs = await getMangoFromFirestore(id);
      if (fs != null) return fs;
    } catch (_) {}

    final response = await _dio.get('${ApiConstants.mangoes}/$id');
    return MangoVariety.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<List<Society>> getSocieties() async {
    final response = await _dio.get(ApiConstants.societies);
    final list = response.data as List<dynamic>;
    return list.map((e) => Society.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<List<Address>> getAddresses(String userId) async {
    final response = await _dio.get('${ApiConstants.addresses}/$userId');
    final list = response.data as List<dynamic>;
    return list.map((e) => Address.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<Address> createAddress(Map<String, dynamic> data) async {
    final response = await _dio.post(ApiConstants.addresses, data: data);
    return Address.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<Address> updateAddress(String addressId, Map<String, dynamic> data) async {
    final response = await _dio.put('${ApiConstants.addresses}/$addressId', data: data);
    return Address.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<void> deleteAddress(String addressId) async {
    await _dio.delete('${ApiConstants.addresses}/$addressId');
  }

  Future<List<app_order.Order>> getUserOrders(String userId) async {
    try {
      final fs = await getUserOrdersFromFirestore(userId);
      if (fs.isNotEmpty) return fs;
    } catch (_) {}

    final response = await _dio.get('${ApiConstants.orders}/user/$userId');
    final list = response.data as List<dynamic>;
    return list.map((e) => app_order.Order.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<app_order.Order> getOrder(String orderId) async {
    final response = await _dio.get('${ApiConstants.orders}/$orderId');
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<app_order.Order> createOrder(Map<String, dynamic> data) async {
    final response = await _dio.post(ApiConstants.orders, data: data);
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<Map<String, dynamic>> createRazorpayOrder(String orderId, double amount) async {
    final response = await _dio.post(
      ApiConstants.createRazorpayOrder,
      data: {'orderId': orderId, 'amount': amount},
    );
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<Map<String, dynamic>> verifyPayment({
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
    required String orderId,
  }) async {
    final response = await _dio.post(
      ApiConstants.verifyPayment,
      data: {
        'razorpay_order_id': razorpayOrderId,
        'razorpay_payment_id': razorpayPaymentId,
        'razorpay_signature': razorpaySignature,
        'orderId': orderId,
      },
    );
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<Map<String, dynamic>> retryPayment(String orderId) async {
    final response = await _dio.post('${ApiConstants.orders}/$orderId/retry-payment');
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<String> getRazorpayKey() async {
    final response = await _dio.get(ApiConstants.razorpayKey);
    final body = response.data as Map<String, dynamic>;
    return body['keyId'] as String;
  }

  Future<List<app_order.Order>> getAllOrders({String? status, DateTime? startDate, DateTime? endDate}) async {
    final params = <String, dynamic>{};
    if (status != null) params['status'] = status;
    if (startDate != null) params['startDate'] = startDate.toIso8601String();
    if (endDate != null) params['endDate'] = endDate.toIso8601String();

    final response = await _dio.get(ApiConstants.orders, queryParameters: params);
    final list = response.data as List<dynamic>;
    return list.map((e) => app_order.Order.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<app_order.Order> updateOrderStatus(String orderId, String status) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/status',
      data: {'status': status},
    );
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<app_order.Order> cancelOrder(String orderId, String reason) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/cancel',
      data: {'reason': reason},
    );
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<app_order.Order> markOrderDelivered(String orderId) async {
    final response = await _dio.put('${ApiConstants.orders}/$orderId/deliver');
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<List<User>> getDeliveryStaff() async {
    final response = await _dio.get(ApiConstants.deliveryStaff);
    final list = response.data as List<dynamic>;
    return list.map((e) => User.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<app_order.Order> assignDeliveryStaff(String orderId, String staffId) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/assign',
      data: {'deliveryAssigneeId': staffId},
    );
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<List<app_order.Order>> getDeliveryOrders(String staffId) async {
    final response = await _dio.get('/api/delivery/orders/$staffId');
    final list = response.data as List<dynamic>;
    return list.map((e) => app_order.Order.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<void> registerPushToken(String userId, String token, String platform) async {
    await _dio.post(
      ApiConstants.pushTokens,
      data: {
        'userId': userId,
        'token': token,
        'platform': platform,
      },
    );
  }

  Future<void> deactivatePushToken(String token) async {
    await _dio.delete('${ApiConstants.pushTokens}/$token');
  }

  Future<SeedWallet?> getSeedWallet(String userId) async {
    // prefer Firestore (emulator)
    try {
      final fs = await getSeedWalletFromFirestore(userId);
      if (fs != null) return fs;
    } catch (_) {}

    try {
      final response = await _dio.get('${ApiConstants.seedWallet}/$userId');
      if (response.data != null) {
        return SeedWallet.fromJson(Map<String, dynamic>.from(response.data as Map));
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<List<SeedTransaction>> getSeedTransactions(String userId) async {
    final response = await _dio.get('${ApiConstants.seedWallet}/$userId/transactions');
    final list = response.data as List<dynamic>;
    return list.map((e) => SeedTransaction.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<SeedReturn> requestSeedReturn(String orderId, String userId, int seedCount) async {
    final response = await _dio.post(
      ApiConstants.seedReturns,
      data: {
        'orderId': orderId,
        'userId': userId,
        'requestedSeedCount': seedCount,
      },
    );
    return SeedReturn.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<SeedReturn?> getOrderSeedReturn(String orderId) async {
    try {
      final response = await _dio.get('${ApiConstants.orders}/$orderId/seed-return');
      if (response.data != null) {
        return SeedReturn.fromJson(Map<String, dynamic>.from(response.data as Map));
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<List<SeedReturn>> getUserSeedReturns(String userId) async {
    final response = await _dio.get('${ApiConstants.seedReturns}/user/$userId');
    final list = response.data as List<dynamic>;
    return list.map((e) => SeedReturn.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<List<SeedReturn>> getAllSeedReturns() async {
    final response = await _dio.get(ApiConstants.seedReturns);
    final list = response.data as List<dynamic>;
    return list.map((e) => SeedReturn.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<SeedReturn> updateSeedReturnStatus(String id, String status, {String? collectedBy, int? collectedSeedCount}) async {
    final data = <String, dynamic>{'status': status};
    if (collectedBy != null) data['collectedBy'] = collectedBy;
    if (collectedSeedCount != null) data['collectedSeedCount'] = collectedSeedCount;

    final response = await _dio.put(
      '${ApiConstants.seedReturns}/$id/status',
      data: data,
    );
    return SeedReturn.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<SeedReturn> schedulePickup(String id, DateTime pickupDate) async {
    final response = await _dio.put(
      '${ApiConstants.seedReturns}/$id/schedule-pickup',
      data: {'pickupDate': pickupDate.toIso8601String()},
    );
    return SeedReturn.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<Map<String, dynamic>> redeemSeeds(String userId, int seedCount, String orderId, double amountSaved) async {
    final response = await _dio.post(
      '${ApiConstants.seedWallet}/$userId/redeem',
      data: {
        'seedCount': seedCount,
        'orderId': orderId,
        'amountSaved': amountSaved,
      },
    );
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<app_order.Order> processMangoCount(String orderId, int totalMangoCount) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/process-mangoes',
      data: {'totalMangoCount': totalMangoCount},
    );
    return app_order.Order.fromJson(Map<String, dynamic>.from(response.data as Map));
  }
}