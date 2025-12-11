import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/order.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';
import 'package:grolocal/services/api_service.dart';
final userOrdersProvider = FutureProvider<List<Order>>((ref) async {
  final authState = ref.watch(authProvider);
  if (authState.user == null) return [];
  
  final apiService = ref.read(apiServiceProvider);
  return apiService.getUserOrders(authState.user!.id);
});

final orderDetailProvider = FutureProvider.family<Order, String>((ref, orderId) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getOrder(orderId);
});

final allOrdersProvider = FutureProvider<List<Order>>((ref) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getAllOrders();
});

final deliveryOrdersProvider = FutureProvider.family<List<Order>, String>((ref, userId) async {
  if (userId.isEmpty) return [];
  final apiService = ref.read(apiServiceProvider);
  return apiService.getDeliveryOrders(userId);
});
