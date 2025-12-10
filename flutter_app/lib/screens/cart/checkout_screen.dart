import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/cart_provider.dart';
import '../../providers/address_provider.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';
import '../../widgets/app_button.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  String _paymentMethod = 'cod';
  bool _isLoading = false;

  Future<void> _placeOrder() async {
    final cart = ref.read(cartProvider);
    final selectedAddress = ref.read(selectedAddressProvider);
    final user = ref.read(authProvider).user;

    if (selectedAddress == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a delivery address')),
      );
      return;
    }

    if (user == null) return;

    setState(() => _isLoading = true);

    try {
      final apiService = ref.read(apiServiceProvider);
      
      final orderData = {
        'userId': user.id,
        'addressId': selectedAddress.id,
        'totalAmount': cart.total.toString(),
        'deliveryFee': cart.deliveryFee.toString(),
        'paymentMethod': _paymentMethod,
        'paymentStatus': _paymentMethod == 'cod' ? 'pending' : 'pending',
        'items': cart.items.map((item) => item.toOrderItem()).toList(),
      };

      final order = await apiService.createOrder(orderData);

      if (_paymentMethod == 'razorpay') {
        final razorpayOrder = await apiService.createRazorpayOrder(
          order.id,
          cart.total,
        );
        
        if (mounted) {
          context.push('/razorpay-checkout', extra: {
            'appOrderId': order.id,
            'razorpayOrderId': razorpayOrder['id'],
            'amount': (cart.total * 100).toInt(),
            'keyId': razorpayOrder['keyId'],
          });
        }
      } else {
        ref.read(cartProvider.notifier).clearCart();
        if (mounted) {
          context.go('/order-success/${order.id}');
        }
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to place order: ${e.toString()}')),
      );
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cart = ref.watch(cartProvider);
    final addressesAsync = ref.watch(userAddressesProvider);
    final selectedAddress = ref.watch(selectedAddressProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Checkout'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(Spacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Delivery Address',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: Spacing.md),
            addressesAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, __) => const Text('Failed to load addresses'),
              data: (addresses) {
                if (addresses.isEmpty) {
                  return Container(
                    padding: const EdgeInsets.all(Spacing.lg),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(Spacing.cardRadius),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Column(
                      children: [
                        const Text('No addresses saved yet'),
                        const SizedBox(height: Spacing.md),
                        AppButton(
                          text: 'Add Address',
                          isOutlined: true,
                          onPressed: () => context.push('/add-address'),
                        ),
                      ],
                    ),
                  );
                }

                if (selectedAddress == null) {
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    ref.read(selectedAddressProvider.notifier).state = addresses.first;
                  });
                }

                return Column(
                  children: addresses.map((address) {
                    final isSelected = selectedAddress?.id == address.id;
                    return GestureDetector(
                      onTap: () {
                        ref.read(selectedAddressProvider.notifier).state = address;
                      },
                      child: Container(
                        margin: const EdgeInsets.only(bottom: Spacing.md),
                        padding: const EdgeInsets.all(Spacing.lg),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(Spacing.cardRadius),
                          border: Border.all(
                            color: isSelected ? AppColors.sunsetOrange : AppColors.border,
                            width: isSelected ? 2 : 1,
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
                              color: isSelected ? AppColors.sunsetOrange : AppColors.textSecondary,
                            ),
                            const SizedBox(width: Spacing.md),
                            Expanded(
                              child: Text(
                                address.fullAddress,
                                style: const TextStyle(
                                  fontSize: 14,
                                  color: AppColors.textPrimary,
                                  height: 1.4,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
            const SizedBox(height: Spacing.xxl),
            const Text(
              'Payment Method',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: Spacing.md),
            _buildPaymentOption(
              'cod',
              'Cash on Delivery',
              'Pay when your order arrives',
              Icons.payments_outlined,
            ),
            const SizedBox(height: Spacing.md),
            _buildPaymentOption(
              'razorpay',
              'Pay Online',
              'Credit/Debit Card, UPI, Netbanking',
              Icons.credit_card,
            ),
            const SizedBox(height: Spacing.xxl),
            const Text(
              'Order Summary',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: Spacing.md),
            Container(
              padding: const EdgeInsets.all(Spacing.lg),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(Spacing.cardRadius),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                children: [
                  ...cart.items.map((item) => Padding(
                    padding: const EdgeInsets.only(bottom: Spacing.sm),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${item.mango.name} x ${item.quantity}kg',
                          style: const TextStyle(color: AppColors.textSecondary),
                        ),
                        Text('\u20B9${item.subtotal.toStringAsFixed(0)}'),
                      ],
                    ),
                  )),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Subtotal'),
                      Text('\u20B9${cart.subtotal.toStringAsFixed(0)}'),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Delivery Fee'),
                      Text('\u20B9${cart.deliveryFee.toStringAsFixed(0)}'),
                    ],
                  ),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Total',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      Text(
                        '\u20B9${cart.total.toStringAsFixed(0)}',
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
            const SizedBox(height: Spacing.xxxl),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        padding: EdgeInsets.only(
          left: Spacing.lg,
          right: Spacing.lg,
          bottom: MediaQuery.of(context).padding.bottom + Spacing.lg,
          top: Spacing.lg,
        ),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.05),
              blurRadius: 10,
              offset: const Offset(0, -5),
            ),
          ],
        ),
        child: AppButton(
          text: 'Place Order',
          onPressed: _placeOrder,
          isLoading: _isLoading,
        ),
      ),
    );
  }

  Widget _buildPaymentOption(String value, String title, String subtitle, IconData icon) {
    final isSelected = _paymentMethod == value;
    return GestureDetector(
      onTap: () => setState(() => _paymentMethod = value),
      child: Container(
        padding: const EdgeInsets.all(Spacing.lg),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(Spacing.cardRadius),
          border: Border.all(
            color: isSelected ? AppColors.sunsetOrange : AppColors.border,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: isSelected ? AppColors.sunsetOrange : AppColors.textSecondary,
            ),
            const SizedBox(width: Spacing.md),
            Icon(icon, color: AppColors.textSecondary),
            const SizedBox(width: Spacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
