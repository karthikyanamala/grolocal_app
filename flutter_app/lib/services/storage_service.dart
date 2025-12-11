// lib/services/storage_service.dart
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user.dart';

class StorageService {
  static const String _userKey = 'user_data';
  static const String _onboardingKey = 'onboarding_complete';

  late SharedPreferences _prefs;

  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
  }

  Future<void> saveUser(User user) async {
    try {
      final json = jsonEncode(user.toJson());
      final ok = await _prefs.setString(_userKey, json);
      if (ok) {
        // debug print to confirm store
        // ignore: avoid_print
        print('StorageService: saved user id=${user.id}');
      } else {
        // ignore: avoid_print
        print('StorageService: failed to save user');
      }
    } catch (e) {
      // ignore: avoid_print
      print('StorageService.saveUser error: $e');
    }
  }

  User? getUser() {
    try {
      final data = _prefs.getString(_userKey);
      if (data == null) return null;
      final map = jsonDecode(data) as Map<String, dynamic>;
      return User.fromJson(map);
    } catch (e) {
      // ignore: avoid_print
      print('StorageService.getUser error: $e');
      return null;
    }
  }

  Future<void> clearUser() async {
    await _prefs.remove(_userKey);
  }

  bool isOnboardingComplete() {
    try {
      return _prefs.getBool(_onboardingKey) ?? false;
    } catch (e) {
      // ignore: avoid_print
      print('StorageService.isOnboardingComplete error: $e');
      return false;
    }
  }

  Future<void> setOnboardingComplete() async {
    final ok = await _prefs.setBool(_onboardingKey, true);
    // ignore: avoid_print
    print('StorageService: setOnboardingComplete -> $ok');
  }

  /// Helper for tests/dev: reset onboarding flag to false.
  Future<void> resetOnboarding() async {
    final ok = await _prefs.remove(_onboardingKey);
    // ignore: avoid_print
    print('StorageService: resetOnboarding -> $ok');
  }

  Future<void> clearAll() async {
    await _prefs.clear();
  }
}