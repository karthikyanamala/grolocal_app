import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/order_provider.dart';
import '../../widgets/order_status_badge.dart';

class OrdersScreen extends ConsumerWidget {
  const OrdersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(userOrdersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Orders'),
      ),
      body: ordersAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: AppColors.mangoYellow),
        ),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppColors.error),
              const SizedBox(height: Spacing.lg),
              const Text('Failed to load orders'),
              const SizedBox(height: Spacing.lg),
              TextButton(
                onPressed: () => ref.refresh(userOrdersProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (orders) {
          if (orders.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.receipt_long_outlined,
                    size: 80,
                    color: AppColors.textSecondary.withOpacity(0.5),
                  ),
                  const SizedBox(height: Spacing.lg),
                  const Text(
                    'No orders yet',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: Spacing.sm),
                  const Text(
                    'Your order history will appear here',
                    style: TextStyle(color: AppColors.textSecondary),
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(userOrdersProvider);
            },
            color: AppColors.sunsetOrange,
            child: ListView.builder(
              padding: const EdgeInsets.all(Spacing.lg),
              itemCount: orders.length,
              itemBuilder: (context, index) {
                final order = orders[index];
                return GestureDetector(
                  onTap: () => context.push('/order/${order.id}'),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: Spacing.lg),
                    padding: const EdgeInsets.all(Spacing.lg),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(Spacing.cardRadius),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.05),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (order.needsPaymentAction)
                          Container(
                            margin: const EdgeInsets.only(bottom: Spacing.md),
                            padding: const EdgeInsets.all(Spacing.md),
                            decoration: BoxDecoration(
                              color: order.isPaymentFailed
                                  ? AppColors.error.withOpacity(0.1)
                                  : AppColors.pending.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  order.isPaymentFailed
                                      ? Icons.error_outline
                                      : Icons.schedule,
                                  size: 18,
                                  color: order.isPaymentFailed
                                      ? AppColors.error
                                      : AppColors.pending,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  order.isPaymentFailed
                                      ? 'Payment failed - Tap to retry'
                                      : 'Payment pending - Tap to complete',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w500,
                                    color: order.isPaymentFailed
                                        ? AppColors.error
                                        : AppColors.pending,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Order #${order.id.substring(0, 8).toUpperCase()}',
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            OrderStatusBadge(status: order.status),
                          ],
                        ),
                        const SizedBox(height: Spacing.sm),
                        Row(
                          children: [
                            PaymentMethodBadge(paymentMethod: order.paymentMethod),
                            const SizedBox(width: 8),
                            PaymentStatusBadge(paymentStatus: order.paymentStatus),
                          ],
                        ),
                        const SizedBox(height: Spacing.md),
                        if (order.createdAt != null)
                          Text(
                            DateFormat('MMM d, yyyy • h:mm a').format(order.createdAt!),
                            style: const TextStyle(
                              color: AppColors.textSecondary,
                              fontSize: 12,
                            ),
                          ),
                        const Divider(height: Spacing.xl),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              order.items != null
                                  ? '${order.items!.length} item(s)'
                                  : 'View details',
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 14,
                              ),
                            ),
                            Text(
                              '\u20B9${order.totalAmount.toStringAsFixed(0)}',
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: AppColors.sunsetOrange,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
