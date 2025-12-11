import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../models/order.dart';
import '../../providers/auth_provider.dart';
import '../../providers/order_provider.dart';
import 'package:grolocal/services/api_service.dart';
class DeliveryDashboardScreen extends ConsumerStatefulWidget {
  const DeliveryDashboardScreen({super.key});

  @override
  ConsumerState<DeliveryDashboardScreen> createState() => _DeliveryDashboardScreenState();
}

class _DeliveryDashboardScreenState extends ConsumerState<DeliveryDashboardScreen> {
  String? _expandedOrderId;
  bool _isDelivering = false;

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;
    final ordersAsync = ref.watch(deliveryOrdersProvider(user?.id ?? ''));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Delivery Dashboard'),
        backgroundColor: AppColors.sunsetOrange,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(Spacing.lg),
            color: AppColors.sunsetOrange.withOpacity(0.1),
            child: Row(
              children: [
                const Icon(Icons.local_shipping, color: AppColors.sunsetOrange, size: 32),
                const SizedBox(width: Spacing.md),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Hello, ${user?.name ?? "Delivery Partner"}',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const Text(
                      'Your assigned deliveries',
                      style: TextStyle(
                        color: AppColors.textSecondary,
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: ordersAsync.when(
              loading: () => const Center(
                child: CircularProgressIndicator(color: AppColors.sunsetOrange),
              ),
              error: (error, _) => Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.error_outline, size: 48, color: AppColors.error),
                    const SizedBox(height: Spacing.lg),
                    const Text('Failed to load deliveries'),
                    TextButton(
                      onPressed: () => ref.invalidate(deliveryOrdersProvider(user?.id ?? '')),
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
                        Icon(Icons.check_circle, size: 64, color: AppColors.sunsetOrange.withOpacity(0.5)),
                        const SizedBox(height: Spacing.lg),
                        const Text(
                          'All Done!',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: Spacing.sm),
                        const Text(
                          'No pending deliveries. Pull down to refresh.',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(deliveryOrdersProvider(user?.id ?? '')),
                  color: AppColors.sunsetOrange,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(Spacing.lg),
                    itemCount: orders.length,
                    itemBuilder: (context, index) {
                      return _buildOrderCard(orders[index]);
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOrderCard(Order order) {
    final isExpanded = _expandedOrderId == order.id;
    final isCOD = order.paymentMethod == 'cod';

    return Container(
      margin: const EdgeInsets.only(bottom: Spacing.lg),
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
        children: [
          InkWell(
            onTap: () {
              setState(() {
                _expandedOrderId = isExpanded ? null : order.id;
              });
            },
            child: Padding(
              padding: const EdgeInsets.all(Spacing.lg),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              '#${order.id.substring(0, 8).toUpperCase()}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: isCOD ? AppColors.sunsetOrange : AppColors.leafGreen,
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                isCOD ? 'COD' : 'PAID',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 10,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (order.addressSociety != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              order.addressSociety!,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        if (order.createdAt != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 2),
                            child: Text(
                              DateFormat('MMM d, yyyy • h:mm a').format(order.createdAt!),
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '\u20B9${order.totalAmount.toStringAsFixed(0)}',
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: AppColors.sunsetOrange,
                        ),
                      ),
                      Icon(
                        isExpanded ? Icons.expand_less : Icons.expand_more,
                        color: AppColors.textSecondary,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (isExpanded) _buildExpandedContent(order),
        ],
      ),
    );
  }

  Widget _buildExpandedContent(Order order) {
    final isCOD = order.paymentMethod == 'cod';

    return Container(
      padding: const EdgeInsets.all(Spacing.lg),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(Spacing.cardRadius),
          bottomRight: Radius.circular(Spacing.cardRadius),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Divider(),
          const SizedBox(height: Spacing.md),

          const Text(
            'CUSTOMER',
            style: TextStyle(
              fontWeight: FontWeight.w600,
              fontSize: 12,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: Spacing.sm),
          if (order.userName != null)
            Text(order.userName!, style: const TextStyle(fontSize: 14)),
          if (order.userPhone != null)
            InkWell(
              onTap: () => _callCustomer(order.userPhone!),
              child: Row(
                children: [
                  const Icon(Icons.phone, size: 16, color: AppColors.sunsetOrange),
                  const SizedBox(width: 4),
                  Text(
                    order.userPhone!,
                    style: const TextStyle(
                      fontSize: 14,
                      color: AppColors.sunsetOrange,
                    ),
                  ),
                ],
              ),
            ),

          const SizedBox(height: Spacing.lg),

          const Text(
            'DELIVERY ADDRESS',
            style: TextStyle(
              fontWeight: FontWeight.w600,
              fontSize: 12,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: Spacing.sm),
          if (order.addressSociety != null)
            Text(order.addressSociety!, style: const TextStyle(fontSize: 14)),
          if (order.addressBuilding != null)
            Text(
              'Building ${order.addressBuilding}, Floor ${order.addressFloor ?? "-"}, Flat ${order.addressDoor ?? "-"}',
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: AppColors.sunsetOrange,
              ),
            ),

          const SizedBox(height: Spacing.lg),

          if (order.items != null && order.items!.isNotEmpty) ...[
            const Text(
              'ITEMS',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 12,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: Spacing.sm),
            ...order.items!.map((item) => Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(item.mangoName ?? 'Mango', style: const TextStyle(fontSize: 14)),
                  Text(
                    '${item.quantity} kg',
                    style: const TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                ],
              ),
            )),
            const SizedBox(height: Spacing.lg),
          ],

          if (isCOD)
            Container(
              padding: const EdgeInsets.all(Spacing.md),
              decoration: BoxDecoration(
                color: AppColors.sunsetOrange.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                children: [
                  const Icon(Icons.payments, color: AppColors.sunsetOrange),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Cash on Delivery',
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: AppColors.sunsetOrange,
                        ),
                      ),
                      Text(
                        'Collect \u20B9${order.totalAmount.toStringAsFixed(0)}',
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
            )
          else
            Container(
              padding: const EdgeInsets.all(Spacing.md),
              decoration: BoxDecoration(
                color: AppColors.leafGreen.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Row(
                children: [
                  Icon(Icons.check_circle, color: AppColors.leafGreen),
                  SizedBox(width: 8),
                  Text(
                    'Already Paid Online',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: AppColors.leafGreen,
                    ),
                  ),
                ],
              ),
            ),

          const SizedBox(height: Spacing.lg),

          ElevatedButton.icon(
            onPressed: _isDelivering ? null : () => _confirmDelivery(order),
            icon: const Icon(Icons.check_circle, size: 20),
            label: Text(_isDelivering ? 'Marking...' : 'Mark as Delivered'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.leafGreen,
              foregroundColor: Colors.white,
              minimumSize: const Size(double.infinity, 48),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _callCustomer(String phone) async {
    final uri = Uri.parse('tel:$phone');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  void _confirmDelivery(Order order) {
    final isCOD = order.paymentMethod == 'cod';
    final paymentInfo = isCOD ? '\n\nCollect \u20B9${order.totalAmount.toStringAsFixed(0)} (Cash on Delivery)' : '';

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm Delivery'),
        content: Text(
          'Mark order #${order.id.substring(0, 8).toUpperCase()} as delivered?$paymentInfo',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              Navigator.pop(context);
              await _markDelivered(order);
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.leafGreen),
            child: const Text('Confirm', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  Future<void> _markDelivered(Order order) async {
    setState(() => _isDelivering = true);
    try {
      await ref.read(apiServiceProvider).markOrderDelivered(order.id);
      final user = ref.read(authProvider).user;
      ref.invalidate(deliveryOrdersProvider(user?.id ?? ''));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Order marked as delivered!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    } finally {
      setState(() => _isDelivering = false);
    }
  }
}
