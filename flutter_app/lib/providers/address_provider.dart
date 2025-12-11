import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/address.dart';
import '../models/society.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';
import 'package:grolocal/services/api_service.dart';

final societiesProvider = FutureProvider<List<Society>>((ref) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getSocieties();
});

final userAddressesProvider = FutureProvider<List<Address>>((ref) async {
  final authState = ref.watch(authProvider);
  if (authState.user == null) return [];
  
  final apiService = ref.read(apiServiceProvider);
  return apiService.getAddresses(authState.user!.id);
});

final selectedAddressProvider = StateProvider<Address?>((ref) => null);
