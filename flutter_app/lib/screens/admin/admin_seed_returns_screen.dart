import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../models/seed_return.dart';
import '../../providers/auth_provider.dart';
import '../../providers/seed_wallet_provider.dart';
import 'package:grolocal/services/api_service.dart';
class AdminSeedReturnsScreen extends ConsumerStatefulWidget {
  const AdminSeedReturnsScreen({super.key});

  @override
  ConsumerState<AdminSeedReturnsScreen> createState() => _AdminSeedReturnsScreenState();
}

class _AdminSeedReturnsScreenState extends ConsumerState<AdminSeedReturnsScreen> {
  String _filterStatus = 'all';
  bool _isUpdating = false;

  @override
  Widget build(BuildContext context) {
    final seedReturnsAsync = ref.watch(allSeedReturnsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Seed Returns'),
        backgroundColor: AppColors.leafGreen,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(Spacing.lg),
            color: Colors.white,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _buildFilterChip('All', 'all'),
                  _buildFilterChip('Pending Pickup', 'requested'),
                  _buildFilterChip('In Progress', 'picked_up'),
                  _buildFilterChip('Collected', 'collected'),
                ],
              ),
            ),
          ),
          Expanded(
            child: seedReturnsAsync.when(
              loading: () => const Center(
                child: CircularProgressIndicator(color: AppColors.leafGreen),
              ),
              error: (error, _) => Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.error_outline, size: 48, color: AppColors.error),
                    const SizedBox(height: Spacing.lg),
                    const Text('Failed to load seed returns'),
                    TextButton(
                      onPressed: () => ref.invalidate(allSeedReturnsProvider),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
              data: (seedReturns) {
                var filteredReturns = seedReturns;
                if (_filterStatus != 'all') {
                  filteredReturns = filteredReturns
                      .where((r) => r.status == _filterStatus)
                      .toList();
                }

                if (filteredReturns.isEmpty) {
                  return const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.eco, size: 64, color: AppColors.textLight),
                        SizedBox(height: Spacing.lg),
                        Text(
                          'No seed returns found',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(allSeedReturnsProvider),
                  color: AppColors.leafGreen,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(Spacing.lg),
                    itemCount: filteredReturns.length,
                    itemBuilder: (context, index) {
                      return _buildSeedReturnCard(filteredReturns[index]);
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

  Widget _buildFilterChip(String label, String value) {
    final isSelected = value == _filterStatus;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) => setState(() => _filterStatus = value),
        selectedColor: AppColors.leafGreen.withOpacity(0.2),
        checkmarkColor: AppColors.leafGreen,
        labelStyle: TextStyle(
          color: isSelected ? AppColors.leafGreen : AppColors.textSecondary,
          fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
        ),
      ),
    );
  }

  Widget _buildSeedReturnCard(SeedReturn seedReturn) {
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
                'Order #${seedReturn.orderId.substring(0, 8).toUpperCase()}',
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 14,
                ),
              ),
              _buildStatusBadge(seedReturn.status),
            ],
          ),
          const SizedBox(height: Spacing.md),
          Row(
            children: [
              const Icon(Icons.eco, size: 18, color: AppColors.leafGreen),
              const SizedBox(width: 8),
              Text(
                '${seedReturn.requestedSeedCount} seeds requested',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
          const SizedBox(height: Spacing.sm),
          if (seedReturn.order?.userName != null || seedReturn.order?.userPhone != null)
            Row(
              children: [
                const Icon(Icons.person, size: 16, color: AppColors.textSecondary),
                const SizedBox(width: 8),
                Text(
                  '${seedReturn.order?.userName ?? "Unknown"} (${seedReturn.order?.userPhone ?? "N/A"})',
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          const SizedBox(height: Spacing.sm),
          if (seedReturn.order?.addressSociety != null)
            Row(
              children: [
                const Icon(Icons.location_on, size: 16, color: AppColors.textSecondary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '${seedReturn.order?.addressSociety}, Bldg ${seedReturn.order?.addressBuilding ?? "-"}, Floor ${seedReturn.order?.addressFloor ?? "-"}, Flat ${seedReturn.order?.addressDoor ?? "-"}',
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          const SizedBox(height: Spacing.sm),
          Text(
            'Requested on ${DateFormat('MMM d, yyyy').format(seedReturn.createdAt)}',
            style: const TextStyle(
              color: AppColors.textLight,
              fontSize: 12,
            ),
          ),
          if (seedReturn.pickupDate != null) ...[
            const SizedBox(height: Spacing.sm),
            Container(
              padding: const EdgeInsets.all(Spacing.sm),
              decoration: BoxDecoration(
                color: AppColors.sunsetOrange.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.calendar_today, size: 16, color: AppColors.sunsetOrange),
                  const SizedBox(width: 8),
                  Text(
                    'Pickup: ${DateFormat('EEE, MMM d').format(seedReturn.pickupDate!)}',
                    style: const TextStyle(
                      color: AppColors.sunsetOrange,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: Spacing.lg),
          _buildActionButtons(seedReturn),
        ],
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color color;
    String label;
    
    switch (status) {
      case 'requested':
        color = Colors.orange;
        label = 'Pending Pickup';
        break;
      case 'picked_up':
        color = Colors.blue;
        label = 'In Progress';
        break;
      case 'collected':
        color = AppColors.leafGreen;
        label = 'Collected';
        break;
      default:
        color = AppColors.textSecondary;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }

  Widget _buildActionButtons(SeedReturn seedReturn) {
    if (seedReturn.status == 'requested') {
      return Row(
        children: [
          Expanded(
            child: ElevatedButton.icon(
              onPressed: _isUpdating ? null : () => _showSchedulePickupDialog(seedReturn),
              icon: const Icon(Icons.calendar_today, size: 18),
              label: Text(seedReturn.pickupDate != null ? 'Reschedule' : 'Schedule Pickup'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.mangoYellow,
                foregroundColor: Colors.white,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: ElevatedButton.icon(
              onPressed: _isUpdating ? null : () => _updateStatus(seedReturn, 'picked_up'),
              icon: const Icon(Icons.local_shipping, size: 18),
              label: const Text('Start Pickup'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.sunsetOrange,
                foregroundColor: Colors.white,
              ),
            ),
          ),
        ],
      );
    } else if (seedReturn.status == 'picked_up') {
      return ElevatedButton.icon(
        onPressed: _isUpdating ? null : () => _showCollectDialog(seedReturn),
        icon: const Icon(Icons.check_circle, size: 18),
        label: const Text('Collect Seeds'),
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.leafGreen,
          foregroundColor: Colors.white,
          minimumSize: const Size(double.infinity, 44),
        ),
      );
    } else if (seedReturn.status == 'collected') {
      return Container(
        padding: const EdgeInsets.all(Spacing.md),
        decoration: BoxDecoration(
          color: AppColors.leafGreen.withOpacity(0.1),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          children: [
            const Icon(Icons.check, color: AppColors.leafGreen),
            const SizedBox(width: 8),
            Text(
              '${seedReturn.collectedSeedCount ?? seedReturn.requestedSeedCount} seeds credited to wallet',
              style: const TextStyle(color: AppColors.leafGreen, fontWeight: FontWeight.w500),
            ),
          ],
        ),
      );
    }
    
    return const SizedBox.shrink();
  }

  void _showSchedulePickupDialog(SeedReturn seedReturn) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: seedReturn.pickupDate ?? now.add(const Duration(days: 1)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 30)),
    );

    if (picked != null && mounted) {
      setState(() => _isUpdating = true);
      try {
        await ref.read(apiServiceProvider).schedulePickup(seedReturn.id, picked);
        ref.invalidate(allSeedReturnsProvider);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Pickup scheduled for ${DateFormat('MMM d').format(picked)}')),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Failed to schedule: $e')),
          );
        }
      } finally {
        setState(() => _isUpdating = false);
      }
    }
  }

  Future<void> _updateStatus(SeedReturn seedReturn, String status) async {
    setState(() => _isUpdating = true);
    try {
      await ref.read(apiServiceProvider).updateSeedReturnStatus(seedReturn.id, status);
      ref.invalidate(allSeedReturnsProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Status updated')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e')),
        );
      }
    } finally {
      setState(() => _isUpdating = false);
    }
  }

  void _showCollectDialog(SeedReturn seedReturn) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm Collection'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.check_circle, size: 48, color: AppColors.leafGreen),
            const SizedBox(height: Spacing.lg),
            Text(
              'Confirm that you have collected ${seedReturn.requestedSeedCount} seeds from the customer.',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: Spacing.md),
            Container(
              padding: const EdgeInsets.all(Spacing.md),
              decoration: BoxDecoration(
                color: AppColors.leafGreen.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '${seedReturn.requestedSeedCount} seeds will be credited to customer\'s Seed Wallet',
                style: const TextStyle(color: AppColors.leafGreen),
                textAlign: TextAlign.center,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              Navigator.pop(context);
              setState(() => _isUpdating = true);
              try {
                final user = ref.read(authProvider).user;
                await ref.read(apiServiceProvider).updateSeedReturnStatus(
                  seedReturn.id,
                  'collected',
                  collectedBy: user?.id,
                  collectedSeedCount: seedReturn.requestedSeedCount,
                );
                ref.invalidate(allSeedReturnsProvider);
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Seeds collected and credited!')),
                  );
                }
              } catch (e) {
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Failed: $e')),
                  );
                }
              } finally {
                setState(() => _isUpdating = false);
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.leafGreen),
            child: const Text('Confirm', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}
