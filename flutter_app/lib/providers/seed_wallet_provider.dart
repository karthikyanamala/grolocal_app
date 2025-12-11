import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/seed_wallet.dart';
import '../models/seed_return.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';
import 'package:grolocal/services/api_service.dart';
final seedWalletProvider = FutureProvider.family<SeedWallet?, String>((ref, userId) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getSeedWallet(userId);
});

final seedTransactionsProvider = FutureProvider.family<List<SeedTransaction>, String>((ref, userId) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getSeedTransactions(userId);
});

final userSeedReturnsProvider = FutureProvider.family<List<SeedReturn>, String>((ref, userId) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getUserSeedReturns(userId);
});

final allSeedReturnsProvider = FutureProvider<List<SeedReturn>>((ref) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getAllSeedReturns();
});

final orderSeedReturnProvider = FutureProvider.family<SeedReturn?, String>((ref, orderId) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getOrderSeedReturn(orderId);
});

class SeedWalletNotifier extends StateNotifier<AsyncValue<SeedWallet?>> {
  final ApiService _apiService;
  final String userId;
  
  SeedWalletNotifier(this._apiService, this.userId) : super(const AsyncValue.loading()) {
    _loadWallet();
  }
  
  Future<void> _loadWallet() async {
    state = const AsyncValue.loading();
    try {
      final wallet = await _apiService.getSeedWallet(userId);
      state = AsyncValue.data(wallet);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }
  
  Future<void> refresh() async {
    await _loadWallet();
  }
  
  Future<void> requestSeedReturn(String orderId, int seedCount) async {
    try {
      await _apiService.requestSeedReturn(orderId, userId, seedCount);
      await _loadWallet();
    } catch (e) {
      rethrow;
    }
  }
  
  Future<void> redeemSeeds(int seedCount, String orderId, double amountSaved) async {
    try {
      await _apiService.redeemSeeds(userId, seedCount, orderId, amountSaved);
      await _loadWallet();
    } catch (e) {
      rethrow;
    }
  }
}

final seedWalletNotifierProvider = StateNotifierProvider.family<SeedWalletNotifier, AsyncValue<SeedWallet?>, String>(
  (ref, userId) => SeedWalletNotifier(ref.read(apiServiceProvider), userId),
);
