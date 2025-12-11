// lib/main.dart
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:cloud_functions/cloud_functions.dart';

import 'firebase_options.dart';
import 'core/theme/app_colors.dart';
import 'services/storage_service.dart';
import 'providers/auth_provider.dart';
import 'router.dart';

/// Short helper timeout so a stuck init doesn't hang forever while debugging.
const Duration _initTimeout = Duration(seconds: 10);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 1) Initialize Firebase (guarded)
  try {
    await Firebase.initializeApp().timeout(
      _initTimeout,
      onTimeout: () =>
          throw TimeoutException('Firebase.initializeApp() timed out'),
    );
    debugPrint('✅ Firebase.initializeApp() succeeded');
  } catch (e, st) {
    debugPrint('⚠️ Firebase initialization failed or timed out: $e\n$st');
    // continue so app doesn't crash — you can still debug UI/local storage
  }

  // 2) Configure emulators if desired (wrapped)
  const bool useEmulator = true;
  if (useEmulator) {
    try {
      FirebaseFirestore.instance.useFirestoreEmulator('10.0.2.2', 8080);
      FirebaseAuth.instance.useAuthEmulator('10.0.2.2', 9099);
      FirebaseFunctions.instance.useFunctionsEmulator('10.0.2.2', 5001);
      debugPrint('🔥 Firebase emulators configured (10.0.2.2)');
    } catch (e, st) {
      debugPrint('⚠️ Failed to configure Firebase emulators: $e\n$st');
    }
  }

  // 3) Initialize local storage (SharedPreferences)
  final storageService = StorageService();
  try {
    await storageService.init().timeout(
      _initTimeout,
      onTimeout: () => throw TimeoutException('StorageService.init timed out'),
    );
    debugPrint('✅ StorageService initialized; onboarding=${storageService.isOnboardingComplete()} userId=${storageService.getUser()?.id}');
  } catch (e, st) {
    debugPrint('⚠️ StorageService.init failed: $e\n$st');
  }

  // 4) Start app, override only the storage provider (safe)
  runApp(
    ProviderScope(
      overrides: [
        storageServiceProvider.overrideWithValue(storageService),
        // If you want to override apiServiceProvider for tests you can add it here.
      ],
      child: const GroLocalApp(),
    ),
  );
}

class GroLocalApp extends ConsumerWidget {
  const GroLocalApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      title: 'GroLocal',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: ThemeMode.light,
      routerConfig: router,
    );
  }
}