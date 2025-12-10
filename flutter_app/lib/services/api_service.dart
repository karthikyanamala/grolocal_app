import 'package:dio/dio.dart';
import '../core/constants/api_constants.dart';
import '../models/user.dart';
import '../models/mango_variety.dart';
import '../models/society.dart';
import '../models/address.dart';
import '../models/order.dart';

class ApiService {
  late final Dio _dio;
  
  ApiService() {
    _dio = Dio(BaseOptions(
      baseUrl: ApiConstants.baseUrl,
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
      headers: {
        'Content-Type': 'application/json',
      },
    ));
    
    _dio.interceptors.add(LogInterceptor(
      requestBody: true,
      responseBody: true,
      error: true,
    ));
  }

  Future<Map<String, dynamic>> sendOtp(String phone) async {
    final cleanPhone = phone.replaceAll('+91', '').trim();
    final response = await _dio.post(
      ApiConstants.sendOtp,
      data: {'phone': cleanPhone},
    );
    return response.data;
  }

  Future<User> verifyOtp(String phone, String otp) async {
    final cleanPhone = phone.replaceAll('+91', '').trim();
    final response = await _dio.post(
      ApiConstants.verifyOtp,
      data: {'phone': cleanPhone, 'otp': otp},
    );
    return User.fromJson(response.data['user']);
  }

  Future<User> getUser(String userId) async {
    final response = await _dio.get('${ApiConstants.user}/$userId');
    return User.fromJson(response.data);
  }

  Future<User> updateUser(String userId, {String? name, bool? isAdmin}) async {
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (isAdmin != null) data['isAdmin'] = isAdmin;
    
    final response = await _dio.put(
      '${ApiConstants.user}/$userId',
      data: data,
    );
    return User.fromJson(response.data);
  }

  Future<List<MangoVariety>> getMangoes() async {
    final response = await _dio.get(ApiConstants.mangoes);
    return (response.data as List)
        .map((e) => MangoVariety.fromJson(e))
        .toList();
  }

  Future<MangoVariety> getMango(String id) async {
    final response = await _dio.get('${ApiConstants.mangoes}/$id');
    return MangoVariety.fromJson(response.data);
  }

  Future<List<Society>> getSocieties() async {
    final response = await _dio.get(ApiConstants.societies);
    return (response.data as List)
        .map((e) => Society.fromJson(e))
        .toList();
  }

  Future<List<Address>> getAddresses(String userId) async {
    final response = await _dio.get('${ApiConstants.addresses}/$userId');
    return (response.data as List)
        .map((e) => Address.fromJson(e))
        .toList();
  }

  Future<Address> createAddress(Map<String, dynamic> data) async {
    final response = await _dio.post(ApiConstants.addresses, data: data);
    return Address.fromJson(response.data);
  }

  Future<Address> updateAddress(String addressId, Map<String, dynamic> data) async {
    final response = await _dio.put('${ApiConstants.addresses}/$addressId', data: data);
    return Address.fromJson(response.data);
  }

  Future<void> deleteAddress(String addressId) async {
    await _dio.delete('${ApiConstants.addresses}/$addressId');
  }

  Future<List<Order>> getUserOrders(String userId) async {
    final response = await _dio.get('${ApiConstants.orders}/user/$userId');
    return (response.data as List)
        .map((e) => Order.fromJson(e))
        .toList();
  }

  Future<Order> getOrder(String orderId) async {
    final response = await _dio.get('${ApiConstants.orders}/$orderId');
    return Order.fromJson(response.data);
  }

  Future<Order> createOrder(Map<String, dynamic> data) async {
    final response = await _dio.post(ApiConstants.orders, data: data);
    return Order.fromJson(response.data);
  }

  Future<Map<String, dynamic>> createRazorpayOrder(String orderId, double amount) async {
    final response = await _dio.post(
      ApiConstants.createRazorpayOrder,
      data: {'orderId': orderId, 'amount': amount},
    );
    return response.data;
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
    return response.data;
  }

  Future<Map<String, dynamic>> retryPayment(String orderId) async {
    final response = await _dio.post('${ApiConstants.orders}/$orderId/retry-payment');
    return response.data;
  }

  Future<String> getRazorpayKey() async {
    final response = await _dio.get(ApiConstants.razorpayKey);
    return response.data['keyId'];
  }

  Future<List<Order>> getAllOrders({String? status, DateTime? startDate, DateTime? endDate}) async {
    final params = <String, dynamic>{};
    if (status != null) params['status'] = status;
    if (startDate != null) params['startDate'] = startDate.toIso8601String();
    if (endDate != null) params['endDate'] = endDate.toIso8601String();
    
    final response = await _dio.get(ApiConstants.orders, queryParameters: params);
    return (response.data as List)
        .map((e) => Order.fromJson(e))
        .toList();
  }

  Future<Order> updateOrderStatus(String orderId, String status) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/status',
      data: {'status': status},
    );
    return Order.fromJson(response.data);
  }

  Future<Order> cancelOrder(String orderId, String reason) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/cancel',
      data: {'reason': reason},
    );
    return Order.fromJson(response.data);
  }

  Future<Order> markOrderDelivered(String orderId) async {
    final response = await _dio.put('${ApiConstants.orders}/$orderId/deliver');
    return Order.fromJson(response.data);
  }

  Future<List<User>> getDeliveryStaff() async {
    final response = await _dio.get(ApiConstants.deliveryStaff);
    return (response.data as List)
        .map((e) => User.fromJson(e))
        .toList();
  }

  Future<Order> assignDeliveryStaff(String orderId, String staffId) async {
    final response = await _dio.put(
      '${ApiConstants.orders}/$orderId/assign',
      data: {'deliveryAssigneeId': staffId},
    );
    return Order.fromJson(response.data);
  }

  Future<List<Order>> getDeliveryOrders(String staffId) async {
    final response = await _dio.get('/api/delivery/orders/$staffId');
    return (response.data as List)
        .map((e) => Order.fromJson(e))
        .toList();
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
}
