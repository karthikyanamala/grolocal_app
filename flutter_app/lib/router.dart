import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'providers/auth_provider.dart';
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

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authProvider);

  return GoRouter(
    initialLocation: _getInitialLocation(authState),
    redirect: (context, state) {
      final isAuthenticated = authState.isAuthenticated;
      final isOnboardingComplete = authState.isOnboardingComplete;
      final location = state.uri.toString();

      if (!isOnboardingComplete && location != '/onboarding') {
        return '/onboarding';
      }

      if (isOnboardingComplete && !isAuthenticated) {
        if (location == '/auth' || 
            location.startsWith('/otp') || 
            location == '/name') {
          return null;
        }
        return '/auth';
      }

      if (isAuthenticated && 
          (location == '/auth' || 
           location == '/onboarding' || 
           location.startsWith('/otp'))) {
        return '/home';
      }

      return null;
    },
    routes: [
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/auth',
        builder: (context, state) => const PhoneAuthScreen(),
      ),
      GoRoute(
        path: '/otp',
        builder: (context, state) {
          final phone = state.extra as String;
          return OtpScreen(phone: phone);
        },
      ),
      GoRoute(
        path: '/name',
        builder: (context, state) => const NameScreen(),
      ),
      ShellRoute(
        builder: (context, state, child) => ShellScreen(child: child),
        routes: [
          GoRoute(
            path: '/home',
            builder: (context, state) => const HomeScreen(),
          ),
          GoRoute(
            path: '/orders',
            builder: (context, state) => const OrdersScreen(),
          ),
          GoRoute(
            path: '/profile',
            builder: (context, state) => const ProfileScreen(),
          ),
        ],
      ),
      GoRoute(
        path: '/mango/:id',
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return MangoDetailScreen(mangoId: id);
        },
      ),
      GoRoute(
        path: '/cart',
        builder: (context, state) => const CartScreen(),
      ),
      GoRoute(
        path: '/checkout',
        builder: (context, state) => const CheckoutScreen(),
      ),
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
      GoRoute(
        path: '/addresses',
        builder: (context, state) => const AddressesScreen(),
      ),
      GoRoute(
        path: '/add-address',
        builder: (context, state) => const AddAddressScreen(),
      ),
      GoRoute(
        path: '/admin',
        builder: (context, state) => const AdminScreen(),
      ),
      GoRoute(
        path: '/admin/seed-returns',
        builder: (context, state) => const AdminSeedReturnsScreen(),
      ),
      GoRoute(
        path: '/delivery',
        builder: (context, state) => const DeliveryDashboardScreen(),
      ),
      GoRoute(
        path: '/seed-wallet',
        builder: (context, state) => const SeedWalletScreen(),
      ),
      GoRoute(
        path: '/seed-returns',
        builder: (context, state) => const MySeedReturnsScreen(),
      ),
    ],
  );
});

String _getInitialLocation(AuthState authState) {
  if (!authState.isOnboardingComplete) {
    return '/onboarding';
  }
  if (!authState.isAuthenticated) {
    return '/auth';
  }
  return '/home';
}
