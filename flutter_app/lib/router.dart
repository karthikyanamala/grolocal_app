// lib/router.dart
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'providers/auth_provider.dart';

import 'screens/splash/splash_screen.dart';
import 'screens/shell_screen.dart';
import 'screens/onboarding/onboarding_screen.dart';

import 'screens/auth/phone_auth_screen.dart';
import 'screens/auth/otp_screen.dart';
import 'screens/auth/name_screen.dart';

import 'screens/home/home_screen.dart';
import 'screens/home/mango_detail_screen.dart';

import 'screens/cart/cart_screen.dart';
import 'screens/cart/checkout_screen.dart';
import 'screens/cart/razorpay_checkout_screen.dart';

import 'screens/orders/orders_screen.dart';
import 'screens/orders/order_detail_screen.dart';
import 'screens/orders/order_success_screen.dart';

import 'screens/profile/profile_screen.dart';
import 'screens/profile/addresses_screen.dart';
import 'screens/profile/add_address_screen.dart';

import 'screens/admin/admin_screen.dart';
import 'screens/admin/admin_seed_returns_screen.dart';

import 'screens/delivery/delivery_dashboard_screen.dart';

import 'screens/seed/seed_wallet_screen.dart';
import 'screens/seed/my_seed_returns_screen.dart';

/// A small wrapper that notifies when the stream emits — used by GoRouter.refreshListenable.
class GoRouterRefreshStream extends ChangeNotifier {
  final Stream _stream;
  late final StreamSubscription _sub;

  GoRouterRefreshStream(this._stream) {
    _sub = _stream.listen((_) {
      notifyListeners();
    }, onError: (_) {
      // still notify so router can attempt redirect if something changed
      notifyListeners();
    });
  }

  @override
  void dispose() {
    _sub.cancel();
    super.dispose();
  }
}

/// Router provider. Behavior:
/// - initialLocation: '/splash' while auth initializes
/// - If NOT authenticated:
///     • If onboarding NOT completed -> force '/onboarding' (pre-login onboarding)
///     • If onboarding completed -> allow '/auth' (phone) flow
/// - If authenticated:
///     • Never show onboarding or auth screens; redirect those to '/home'
final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authProvider);
  final authNotifier = ref.read(authProvider.notifier);

  // Keep router in sync with auth changes
  final refreshListenable = GoRouterRefreshStream(authNotifier.stream);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refreshListenable,

    // redirect returns null while auth is loading so the splash stays visible.
    redirect: (context, state) {
      // while provider is initializing, keep splash visible
      if (authState.isLoading) return null;

      final isAuthenticated = authState.isAuthenticated;
      final isOnboarded = authState.isOnboardingComplete;
      final goingTo = state.uri.path;

      // ----------------- NOT AUTHENTICATED -----------------
      if (!isAuthenticated) {
        // If pre-login onboarding NOT completed -> force onboarding BEFORE auth
        if (!isOnboarded) {
          // allow onboarding and auth-related routes, but NOT splash (we no longer keep splash after init)
          if (goingTo == '/onboarding' ||
              goingTo == '/auth' ||
              goingTo.startsWith('/otp') ||
              goingTo == '/name') {
            return null;
          }
          return '/onboarding';
        }

        // onboarding already completed (pre-login) -> allow auth flow pages (no splash)
        if (goingTo == '/auth' || goingTo.startsWith('/otp') || goingTo == '/name') {
          return null;
        }
        // any other route (including '/splash') -> go to auth
        return '/auth';
      }

      // ----------------- AUTHENTICATED -----------------
      // Authenticated users should not see auth/onboarding pages — send them to /home
      if (isAuthenticated) {
        if (goingTo == '/auth' ||
            goingTo.startsWith('/otp') ||
            goingTo == '/onboarding' ||
            goingTo == '/name' ||
            goingTo == '/splash') {
          return '/home';
        }
      }

      // no redirect
      return null;
    },

    routes: [
      // Neutral splash screen while init happens
      GoRoute(path: '/splash', builder: (context, state) => const SplashScreen()),

      // Onboarding (pre-login)
      GoRoute(path: '/onboarding', builder: (context, state) => const OnboardingScreen()),

      // Phone auth (login) — real screen restored here
      GoRoute(path: '/auth', builder: (context, state) => const PhoneAuthScreen()),

      // OTP screen
      GoRoute(
        path: '/otp',
        builder: (context, state) {
          final data = state.extra as Map<String, dynamic>?;
          final verificationId = data?['verificationId'] as String? ?? '';
          final phone = data?['phone'] as String? ?? '';
          return OtpScreen(verificationId: verificationId, phone: phone);
        },
      ),

      // Name screen (used post-login to capture name)
      GoRoute(path: '/name', builder: (context, state) => const NameScreen()),

      // Main app shell with bottom nav
      ShellRoute(
        builder: (context, state, child) => ShellScreen(child: child),
        routes: [
          GoRoute(path: '/home', builder: (context, state) => const HomeScreen()),
          GoRoute(path: '/orders', builder: (context, state) => const OrdersScreen()),
          GoRoute(path: '/profile', builder: (context, state) => const ProfileScreen()),
        ],
      ),

      // Product details
      GoRoute(
        path: '/mango/:id',
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return MangoDetailScreen(mangoId: id);
        },
      ),

      // Cart & checkout flows
      GoRoute(path: '/cart', builder: (context, state) => const CartScreen()),
      GoRoute(path: '/checkout', builder: (context, state) => const CheckoutScreen()),
      GoRoute(
        path: '/razorpay-checkout',
        builder: (context, state) {
          final params = state.extra as Map<String, dynamic>;
          return RazorpayCheckoutScreen(
            razorpayOrderId: params['razorpayOrderId'] as String,
            amount: params['amount'] as int,
            keyId: params['keyId'] as String,
            appOrderId: params['appOrderId'] as String,
          );
        },
      ),

      // Orders
      GoRoute(
        path: '/order/:id',
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return OrderDetailScreen(orderId: id);
        },
      ),
      GoRoute(
        path: '/order-success/:id',
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return OrderSuccessScreen(orderId: id);
        },
      ),

      // Profile/address/admin/delivery/seed screens
      GoRoute(path: '/addresses', builder: (context, state) => const AddressesScreen()),
      GoRoute(path: '/add-address', builder: (context, state) => const AddAddressScreen()),
      GoRoute(path: '/admin', builder: (context, state) => const AdminScreen()),
      GoRoute(path: '/admin/seed-returns', builder: (context, state) => const AdminSeedReturnsScreen()),
      GoRoute(path: '/delivery', builder: (context, state) => const DeliveryDashboardScreen()),
      GoRoute(path: '/seed-wallet', builder: (context, state) => const SeedWalletScreen()),
      GoRoute(path: '/seed-returns', builder: (context, state) => const MySeedReturnsScreen()),
    ],
  );
});