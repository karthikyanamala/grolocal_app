import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/order_provider.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/order_status_badge.dart';

class AdminScreen extends ConsumerStatefulWidget {
  const AdminScreen({super.key});

  @override
  ConsumerState<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends ConsumerState<AdminScreen> {
  String? _statusFilter;
  String? _paymentFilter;

  @override
  Widget build(BuildContext context) {
    final ordersAsync = ref.watch(allOrdersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin Panel'),
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(Spacing.lg),
            color: Colors.white,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Filters',
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: Spacing.md),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _buildFilterChip('All', null, _statusFilter),
                      _buildFilterChip('Pending', 'payment_pending', _statusFilter),
                      _buildFilterChip('Confirmed', 'confirmed', _statusFilter),
                      _buildFilterChip('Processing', 'processing', _statusFilter),
                      _buildFilterChip('Delivery', 'out_for_delivery', _statusFilter),
                      _buildFilterChip('Delivered', 'delivered', _statusFilter),
                    ],
                  ),
                ),
                const SizedBox(height: Spacing.md),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _buildPaymentFilterChip('All Payments', null, _paymentFilter),
                      _buildPaymentFilterChip('COD', 'cod', _paymentFilter),
                      _buildPaymentFilterChip('Razorpay', 'razorpay', _paymentFilter),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ordersAsync.when(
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
                    TextButton(
                      onPressed: () => ref.refresh(allOrdersProvider),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
              data: (orders) {
                var filteredOrders = orders;
                
                if (_statusFilter != null) {
                  filteredOrders = filteredOrders
                      .where((o) => o.status == _statusFilter)
                      .toList();
                }
                
                if (_paymentFilter != null) {
                  filteredOrders = filteredOrders
                      .where((o) => o.paymentMethod == _paymentFilter)
                      .toList();
                }

                if (filteredOrders.isEmpty) {
                  return const Center(
                    child: Text(
                      'No orders found',
                      style: TextStyle(color: AppColors.textSecondary),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(allOrdersProvider),
                  color: AppColors.sunsetOrange,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(Spacing.lg),
                    itemCount: filteredOrders.length,
                    itemBuilder: (context, index) {
                      final order = filteredOrders[index];
                      return _buildOrderCard(order);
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

  Widget _buildFilterChip(String label, String? value, String? currentFilter) {
    final isSelected = value == currentFilter;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) {
          setState(() => _statusFilter = value);
        },
        selectedColor: AppColors.sunsetOrange.withOpacity(0.2),
        checkmarkColor: AppColors.sunsetOrange,
        labelStyle: TextStyle(
          color: isSelected ? AppColors.sunsetOrange : AppColors.textSecondary,
          fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
        ),
      ),
    );
  }

  Widget _buildPaymentFilterChip(String label, String? value, String? currentFilter) {
    final isSelected = value == currentFilter;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) {
          setState(() => _paymentFilter = value);
        },
        selectedColor: Colors.purple.withOpacity(0.2),
        checkmarkColor: Colors.purple,
        labelStyle: TextStyle(
          color: isSelected ? Colors.purple : AppColors.textSecondary,
          fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
        ),
      ),
    );
  }

  Widget _buildOrderCard(order) {
    return Container(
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
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '#${order.id.substring(0, 8).toUpperCase()}',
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
                '\u20B9${order.totalAmount.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: AppColors.sunsetOrange,
                ),
              ),
              _buildStatusDropdown(order),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStatusDropdown(order) {
    final statuses = [
      'confirmed',
      'processing',
      'out_for_delivery',
      'delivered',
    ];

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.border),
        borderRadius: BorderRadius.circular(8),
      ),
      child: DropdownButton<String>(
        value: statuses.contains(order.status) ? order.status : null,
        hint: const Text('Update Status'),
        underline: const SizedBox(),
        isDense: true,
        items: statuses.map((status) {
          return DropdownMenuItem(
            value: status,
            child: Text(_getStatusLabel(status)),
          );
        }).toList(),
        onChanged: (value) async {
          if (value != null && value != order.status) {
            try {
              await ref.read(apiServiceProvider).updateOrderStatus(order.id, value);
              ref.invalidate(allOrdersProvider);
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Status updated')),
                );
              }
            } catch (e) {
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Failed to update: $e')),
                );
              }
            }
          }
        },
      ),
    );
  }

  String _getStatusLabel(String status) {
    switch (status) {
      case 'confirmed':
        return 'Confirmed';
      case 'processing':
        return 'Processing';
      case 'out_for_delivery':
        return 'Out for Delivery';
      case 'delivered':
        return 'Delivered';
      default:
        return status;
    }
  }
}
