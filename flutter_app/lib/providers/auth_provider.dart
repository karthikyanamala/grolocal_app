import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/user.dart';
import '../services/api_service.dart';
import '../services/storage_service.dart';

final apiServiceProvider = Provider<ApiService>((ref) => ApiService());

final storageServiceProvider = Provider<StorageService>((ref) {
  throw UnimplementedError('StorageService must be initialized before use');
});

class AuthState {
  final User? user;
  final bool isLoading;
  final String? error;
  final bool isOnboardingComplete;

  AuthState({
    this.user,
    this.isLoading = false,
    this.error,
    this.isOnboardingComplete = false,
  });

  bool get isAuthenticated => user != null;

  AuthState copyWith({
    User? user,
    bool? isLoading,
    String? error,
    bool? isOnboardingComplete,
  }) {
    return AuthState(
      user: user ?? this.user,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      isOnboardingComplete: isOnboardingComplete ?? this.isOnboardingComplete,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final ApiService _apiService;
  final StorageService _storageService;

  AuthNotifier(this._apiService, this._storageService) : super(AuthState()) {
    _init();
  }

  void _init() {
    final user = _storageService.getUser();
    final onboardingComplete = _storageService.isOnboardingComplete();
    state = AuthState(
      user: user,
      isOnboardingComplete: onboardingComplete,
    );
  }

  Future<void> sendOtp(String phone) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _apiService.sendOtp(phone);
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      rethrow;
    }
  }

  Future<User> verifyOtp(String phone, String otp) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final user = await _apiService.verifyOtp(phone, otp);
      await _storageService.saveUser(user);
      state = state.copyWith(user: user, isLoading: false);
      return user;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      rethrow;
    }
  }

  Future<void> updateUserName(String name) async {
    if (state.user == null) return;
    state = state.copyWith(isLoading: true, error: null);
    try {
      final updatedUser = await _apiService.updateUser(state.user!.id, name: name);
      await _storageService.saveUser(updatedUser);
      state = state.copyWith(user: updatedUser, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      rethrow;
    }
  }

  Future<void> toggleAdminStatus() async {
    if (state.user == null) return;
    try {
      final updatedUser = await _apiService.updateUser(
        state.user!.id, 
        isAdmin: !state.user!.isAdmin,
      );
      await _storageService.saveUser(updatedUser);
      state = state.copyWith(user: updatedUser);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  Future<void> completeOnboarding() async {
    await _storageService.setOnboardingComplete();
    state = state.copyWith(isOnboardingComplete: true);
  }

  Future<void> logout() async {
    await _storageService.clearUser();
    state = AuthState(isOnboardingComplete: true);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final apiService = ref.read(apiServiceProvider);
  final storageService = ref.read(storageServiceProvider);
  return AuthNotifier(apiService, storageService);
});
