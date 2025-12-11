import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../models/order.dart';
import '../../models/seed_return.dart';
import '../../providers/order_provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/seed_wallet_provider.dart';
import '../../widgets/order_status_badge.dart';
import 'package:grolocal/services/api_service.dart';

class AdminScreen extends ConsumerStatefulWidget {
  const AdminScreen({super.key});

  @override
  ConsumerState<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends ConsumerState<AdminScreen> {
  String? _statusFilter;
  String? _paymentFilter;
  String? _expandedOrderId;
  bool _isUpdating = false;

  @override
  Widget build(BuildContext context) {
    final ordersAsync = ref.watch(allOrdersProvider);
    final pendingSeedReturns = ref.watch(allSeedReturnsProvider);
    final pendingCount = pendingSeedReturns.maybeWhen(
      data: (returns) => returns.where((r) => r.status == 'requested').length,
      orElse: () => 0,
    );

    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin Panel'),
        backgroundColor: AppColors.mangoYellow,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(Spacing.lg),
            color: Colors.white,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                InkWell(
                  onTap: () => context.push('/admin/seed-returns'),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: Spacing.lg, vertical: Spacing.md),
                    decoration: BoxDecoration(
                      color: AppColors.leafGreen,
                      borderRadius: BorderRadius.circular(Spacing.cardRadius),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.refresh, color: Colors.white),
                            const SizedBox(width: Spacing.md),
                            const Text(
                              'Seed Returns',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                              ),
                            ),
                          ],
                        ),
                        if (pendingCount > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppColors.error,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              '$pendingCount',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 14,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: Spacing.lg),
                const Text(
                  'Order Filters',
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
                      _buildFilterChip('Pending', 'pending', _statusFilter),
                      _buildFilterChip('Confirmed', 'confirmed', _statusFilter),
                      _buildFilterChip('Processing', 'processing', _statusFilter),
                      _buildFilterChip('Delivery', 'out_for_delivery', _statusFilter),
                      _buildFilterChip('Delivered', 'delivered', _statusFilter),
                      _buildFilterChip('Cancelled', 'cancelled', _statusFilter),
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

  Widget _buildOrderCard(Order order) {
    final isExpanded = _expandedOrderId == order.id;
    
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
                      Row(
                        children: [
                          OrderStatusBadge(status: order.status),
                          const SizedBox(width: 8),
                          Icon(
                            isExpanded ? Icons.expand_less : Icons.expand_more,
                            color: AppColors.textSecondary,
                          ),
                        ],
                      ),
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
                  const SizedBox(height: Spacing.sm),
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
            ),
          ),
          if (isExpanded) _buildExpandedContent(order),
        ],
      ),
    );
  }

  Widget _buildExpandedContent(Order order) {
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
            'Customer Details',
            style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
          ),
          const SizedBox(height: Spacing.sm),
          if (order.userName != null || order.userPhone != null)
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (order.userName != null)
                  Text(order.userName!, style: const TextStyle(fontSize: 14)),
                if (order.userPhone != null)
                  Text(order.userPhone!, style: const TextStyle(fontSize: 14, color: AppColors.textSecondary)),
              ],
            ),
          
          const SizedBox(height: Spacing.lg),
          
          if (order.addressSociety != null) ...[
            const Text(
              'Delivery Address',
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
            ),
            const SizedBox(height: Spacing.sm),
            Text(
              '${order.addressSociety}',
              style: const TextStyle(fontSize: 14),
            ),
            if (order.addressBuilding != null)
              Text(
                'Building ${order.addressBuilding}, Floor ${order.addressFloor ?? "-"}, Flat ${order.addressDoor ?? "-"}',
                style: const TextStyle(fontSize: 14, color: AppColors.textSecondary),
              ),
            const SizedBox(height: Spacing.lg),
          ],
          
          if (order.items != null && order.items!.isNotEmpty) ...[
            const Text(
              'Order Items',
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
            ),
            const SizedBox(height: Spacing.sm),
            ...order.items!.map((item) => Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(item.mangoName ?? 'Mango', style: const TextStyle(fontSize: 14)),
                  Text('${item.quantity} kg x \u20B9${item.pricePerKg.toStringAsFixed(0)}',
                    style: const TextStyle(fontSize: 14, color: AppColors.textSecondary)),
                ],
              ),
            )),
            const SizedBox(height: Spacing.md),
          ],
          
          if (order.totalMangoCount != null && order.totalMangoCount! > 0)
            Container(
              padding: const EdgeInsets.all(Spacing.md),
              decoration: BoxDecoration(
                color: AppColors.leafGreen.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                children: [
                  const Icon(Icons.eco, color: AppColors.leafGreen, size: 18),
                  const SizedBox(width: 8),
                  Text(
                    '${order.totalMangoCount} mangoes (seeds returnable)',
                    style: const TextStyle(color: AppColors.leafGreen, fontWeight: FontWeight.w500),
                  ),
                ],
              ),
            ),
          
          const SizedBox(height: Spacing.lg),
          
          if (order.status != 'cancelled' && order.status != 'delivered') ...[
            const Text(
              'Update Status',
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
            ),
            const SizedBox(height: Spacing.md),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _buildStatusButton(order, 'pending', 'Pending', Colors.orange),
                _buildStatusButton(order, 'confirmed', 'Confirmed', Colors.blue),
                _buildStatusButton(order, 'processing', 'Processing', Colors.purple),
                _buildStatusButton(order, 'out_for_delivery', 'Out for Delivery', Colors.teal),
                _buildStatusButton(order, 'delivered', 'Delivered', AppColors.leafGreen),
              ],
            ),
            const SizedBox(height: Spacing.lg),
            
            if (order.status == 'pending' || order.status == 'confirmed') ...[
              ElevatedButton.icon(
                onPressed: () => _showMangoCountDialog(order),
                icon: const Icon(Icons.edit, size: 18),
                label: Text(order.totalMangoCount != null ? 'Update Mango Count' : 'Set Mango Count'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.leafGreen,
                  foregroundColor: Colors.white,
                ),
              ),
              const SizedBox(height: Spacing.md),
            ],
            
            if (order.status == 'confirmed' || order.status == 'processing')
              ElevatedButton.icon(
                onPressed: () => _showAssignDeliveryDialog(order),
                icon: const Icon(Icons.local_shipping, size: 18),
                label: const Text('Assign Delivery Staff'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.sunsetOrange,
                  foregroundColor: Colors.white,
                ),
              ),
            
            const SizedBox(height: Spacing.md),
            
            OutlinedButton.icon(
              onPressed: () => _showCancelDialog(order),
              icon: const Icon(Icons.cancel, size: 18, color: AppColors.error),
              label: const Text('Cancel Order', style: TextStyle(color: AppColors.error)),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: AppColors.error),
              ),
            ),
          ],
          
          if (order.status == 'cancelled' && order.cancelledReason != null) ...[
            Container(
              padding: const EdgeInsets.all(Spacing.md),
              decoration: BoxDecoration(
                color: AppColors.error.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Cancellation Reason',
                    style: TextStyle(fontWeight: FontWeight.w600, color: AppColors.error),
                  ),
                  const SizedBox(height: 4),
                  Text(order.cancelledReason!, style: const TextStyle(fontSize: 14)),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildStatusButton(Order order, String status, String label, Color color) {
    final isActive = order.status == status;
    return InkWell(
      onTap: isActive || _isUpdating ? null : () => _updateStatus(order, status),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: isActive ? color : Colors.grey.shade200,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isActive ? Colors.white : AppColors.textSecondary,
            fontSize: 12,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
    );
  }

  Future<void> _updateStatus(Order order, String status) async {
    setState(() => _isUpdating = true);
    try {
      await ref.read(apiServiceProvider).updateOrderStatus(order.id, status);
      ref.invalidate(allOrdersProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Status updated successfully')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update: $e')),
        );
      }
    } finally {
      setState(() => _isUpdating = false);
    }
  }

  void _showMangoCountDialog(Order order) {
    final controller = TextEditingController(
      text: order.totalMangoCount?.toString() ?? '',
    );
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Set Mango Count'),
        content: TextField(
          controller: controller,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(
            labelText: 'Total mangoes in order',
            hintText: 'Enter number of mangoes',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              final count = int.tryParse(controller.text);
              if (count != null && count > 0) {
                Navigator.pop(context);
                try {
                  await ref.read(apiServiceProvider).processMangoCount(order.id, count);
                  ref.invalidate(allOrdersProvider);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Mango count updated')),
                    );
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Error: $e')),
                    );
                  }
                }
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  void _showAssignDeliveryDialog(Order order) async {
    try {
      final staff = await ref.read(apiServiceProvider).getDeliveryStaff();
      if (!mounted) return;
      
      if (staff.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('No delivery staff available')),
        );
        return;
      }
      
      showDialog(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Assign Delivery Staff'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: staff.map((s) => ListTile(
              title: Text(s.name ?? 'Unknown'),
              subtitle: Text(s.phone),
              onTap: () async {
                Navigator.pop(context);
                try {
                  await ref.read(apiServiceProvider).assignDeliveryStaff(order.id, s.id);
                  ref.invalidate(allOrdersProvider);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Assigned to ${s.name}')),
                    );
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Error: $e')),
                    );
                  }
                }
              },
            )).toList(),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to load staff: $e')),
        );
      }
    }
  }

  void _showCancelDialog(Order order) {
    final controller = TextEditingController();
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancel Order'),
        content: TextField(
          controller: controller,
          maxLines: 3,
          decoration: const InputDecoration(
            labelText: 'Reason for cancellation',
            hintText: 'Enter reason...',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Back'),
          ),
          ElevatedButton(
            onPressed: () async {
              if (controller.text.trim().isNotEmpty) {
                Navigator.pop(context);
                try {
                  await ref.read(apiServiceProvider).cancelOrder(order.id, controller.text.trim());
                  ref.invalidate(allOrdersProvider);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Order cancelled')),
                    );
                  }
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Error: $e')),
                    );
                  }
                }
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
            child: const Text('Cancel Order', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}
