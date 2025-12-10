import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/mango_variety.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';

final mangoesProvider = FutureProvider<List<MangoVariety>>((ref) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getMangoes();
});

final mangoDetailProvider = FutureProvider.family<MangoVariety, String>((ref, id) async {
  final apiService = ref.read(apiServiceProvider);
  return apiService.getMango(id);
});
