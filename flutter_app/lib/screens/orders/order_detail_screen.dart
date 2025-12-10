import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/order_provider.dart';
import '../../widgets/order_status_badge.dart';
import '../../widgets/app_button.dart';

class OrderDetailScreen extends ConsumerWidget {
  final String orderId;

  const OrderDetailScreen({super.key, required this.orderId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final orderAsync = ref.watch(orderDetailProvider(orderId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Order Details'),
      ),
      body: orderAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: AppColors.mangoYellow),
        ),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppColors.error),
              const SizedBox(height: Spacing.lg),
              const Text('Failed to load order'),
              const SizedBox(height: Spacing.lg),
              TextButton(
                onPressed: () => ref.refresh(orderDetailProvider(orderId)),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (order) => SingleChildScrollView(
          padding: const EdgeInsets.all(Spacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (order.needsPaymentAction)
                Container(
                  margin: const EdgeInsets.only(bottom: Spacing.lg),
                  padding: const EdgeInsets.all(Spacing.lg),
                  decoration: BoxDecoration(
                    color: order.isPaymentFailed
                        ? AppColors.error.withOpacity(0.1)
                        : AppColors.pending.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(Spacing.cardRadius),
                    border: Border.all(
                      color: order.isPaymentFailed
                          ? AppColors.error.withOpacity(0.3)
                          : AppColors.pending.withOpacity(0.3),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            order.isPaymentFailed
                                ? Icons.error_outline
                                : Icons.schedule,
                            color: order.isPaymentFailed
                                ? AppColors.error
                                : AppColors.pending,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            order.isPaymentFailed
                                ? 'Payment Failed'
                                : 'Payment Pending',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              color: order.isPaymentFailed
                                  ? AppColors.error
                                  : AppColors.pending,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        order.isPaymentFailed
                            ? 'Your payment could not be processed. Please try again.'
                            : 'Your payment is pending. Complete the payment to confirm your order.',
                        style: TextStyle(
                          fontSize: 14,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: Spacing.lg),
                      AppButton(
                        text: order.isPaymentFailed
                            ? 'Retry Payment'
                            : 'Complete Payment',
                        backgroundColor: order.isPaymentFailed
                            ? AppColors.error
                            : AppColors.pending,
                        onPressed: () {
                          context.push('/razorpay', extra: {
                            'orderId': order.id,
                            'razorpayOrderId': order.razorpayOrderId,
                            'amount': order.totalAmount,
                          });
                        },
                      ),
                    ],
                  ),
                ),
              Container(
                padding: const EdgeInsets.all(Spacing.lg),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(Spacing.cardRadius),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Order #${order.id.substring(0, 8).toUpperCase()}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        OrderStatusBadge(status: order.status, large: true),
                      ],
                    ),
                    const SizedBox(height: Spacing.md),
                    Row(
                      children: [
                        PaymentMethodBadge(paymentMethod: order.paymentMethod),
                        const SizedBox(width: 8),
                        PaymentStatusBadge(paymentStatus: order.paymentStatus),
                      ],
                    ),
                    if (order.createdAt != null) ...[
                      const SizedBox(height: Spacing.md),
                      Text(
                        'Placed on ${DateFormat('MMM d, yyyy • h:mm a').format(order.createdAt!)}',
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: Spacing.xl),
              const Text(
                'Order Timeline',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: Spacing.lg),
              _buildTimeline(order.status),
              const SizedBox(height: Spacing.xl),
              const Text(
                'Items',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: Spacing.lg),
              Container(
                padding: const EdgeInsets.all(Spacing.lg),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(Spacing.cardRadius),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  children: [
                    if (order.items != null)
                      ...order.items!.map((item) => Padding(
                            padding: const EdgeInsets.only(bottom: Spacing.md),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.mangoVariety?.name ?? 'Mango',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    Text(
                                      '${item.quantity} kg x \u20B9${item.pricePerKg.toStringAsFixed(0)}',
                                      style: const TextStyle(
                                        color: AppColors.textSecondary,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                                Text(
                                  '\u20B9${item.subtotal.toStringAsFixed(0)}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          )),
                    const Divider(),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Subtotal'),
                        Text('\u20B9${(order.totalAmount - order.deliveryFee).toStringAsFixed(0)}'),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Delivery Fee'),
                        Text('\u20B9${order.deliveryFee.toStringAsFixed(0)}'),
                      ],
                    ),
                    const Divider(),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Total',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                        Text(
                          '\u20B9${order.totalAmount.toStringAsFixed(0)}',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 18,
                            color: AppColors.sunsetOrange,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              if (order.address != null) ...[
                const SizedBox(height: Spacing.xl),
                const Text(
                  'Delivery Address',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: Spacing.lg),
                Container(
                  padding: const EdgeInsets.all(Spacing.lg),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(Spacing.cardRadius),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.location_on_outlined, color: AppColors.textSecondary),
                      const SizedBox(width: Spacing.md),
                      Expanded(
                        child: Text(
                          order.address!.fullAddress,
                          style: const TextStyle(height: 1.4),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: Spacing.xxxl),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTimeline(String currentStatus) {
    final statuses = ['confirmed', 'processing', 'out_for_delivery', 'delivered'];
    final labels = ['Order Placed', 'Processing', 'Out for Delivery', 'Delivered'];
    
    int currentIndex = statuses.indexOf(currentStatus);
    if (currentStatus == 'payment_pending' || currentStatus == 'payment_failed') {
      currentIndex = -1;
    }

    return Container(
      padding: const EdgeInsets.all(Spacing.lg),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(Spacing.cardRadius),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: List.generate(statuses.length, (index) {
          final isCompleted = index <= currentIndex;
          final isLast = index == statuses.length - 1;

          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: isCompleted ? AppColors.farmGreen : AppColors.border,
                      shape: BoxShape.circle,
                    ),
                    child: isCompleted
                        ? const Icon(Icons.check, size: 16, color: Colors.white)
                        : null,
                  ),
                  if (!isLast)
                    Container(
                      width: 2,
                      height: 40,
                      color: isCompleted ? AppColors.farmGreen : AppColors.border,
                    ),
                ],
              ),
              const SizedBox(width: Spacing.md),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: Spacing.lg),
                  child: Text(
                    labels[index],
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: isCompleted ? FontWeight.w600 : FontWeight.normal,
                      color: isCompleted ? AppColors.textPrimary : AppColors.textSecondary,
                    ),
                  ),
                ),
              ),
            ],
          );
        }),
      ),
    );
  }
}
