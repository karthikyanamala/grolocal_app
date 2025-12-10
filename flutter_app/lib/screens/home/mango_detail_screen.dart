import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/mango_provider.dart';
import '../../providers/cart_provider.dart';
import '../../widgets/app_button.dart';

class MangoDetailScreen extends ConsumerStatefulWidget {
  final String mangoId;

  const MangoDetailScreen({super.key, required this.mangoId});

  @override
  ConsumerState<MangoDetailScreen> createState() => _MangoDetailScreenState();
}

class _MangoDetailScreenState extends ConsumerState<MangoDetailScreen> {
  int _quantity = 1;

  @override
  Widget build(BuildContext context) {
    final mangoAsync = ref.watch(mangoDetailProvider(widget.mangoId));

    return Scaffold(
      body: mangoAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: AppColors.mangoYellow),
        ),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppColors.error),
              const SizedBox(height: Spacing.lg),
              const Text('Failed to load mango details'),
              const SizedBox(height: Spacing.lg),
              TextButton(
                onPressed: () => ref.refresh(mangoDetailProvider(widget.mangoId)),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (mango) => CustomScrollView(
          slivers: [
            SliverAppBar(
              expandedHeight: 300,
              pinned: true,
              backgroundColor: AppColors.backgroundRoot,
              leading: IconButton(
                icon: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.9),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.arrow_back, color: AppColors.textPrimary),
                ),
                onPressed: () => context.pop(),
              ),
              flexibleSpace: FlexibleSpaceBar(
                background: mango.imageUrl != null
                    ? CachedNetworkImage(
                        imageUrl: mango.imageUrl!,
                        fit: BoxFit.cover,
                        placeholder: (context, url) => Container(
                          color: const Color(0xFFFFF3CD),
                          child: const Center(
                            child: CircularProgressIndicator(color: AppColors.mangoYellow),
                          ),
                        ),
                        errorWidget: (context, url, error) => Container(
                          color: const Color(0xFFFFF3CD),
                          child: const Icon(Icons.eco, size: 80, color: AppColors.sunsetOrange),
                        ),
                      )
                    : Container(
                        color: const Color(0xFFFFF3CD),
                        child: const Icon(Icons.eco, size: 80, color: AppColors.sunsetOrange),
                      ),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(Spacing.lg),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Text(
                            mango.name,
                            style: const TextStyle(
                              fontSize: 28,
                              fontWeight: FontWeight.bold,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                        if (mango.isOrganic)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: AppColors.farmGreen.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.verified, size: 16, color: AppColors.farmGreen),
                                SizedBox(width: 4),
                                Text(
                                  'Organic',
                                  style: TextStyle(
                                    color: AppColors.farmGreen,
                                    fontWeight: FontWeight.w600,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: Spacing.md),
                    Text(
                      '\u20B9${mango.pricePerKg.toStringAsFixed(0)} per kg',
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: AppColors.sunsetOrange,
                      ),
                    ),
                    if (mango.farmerName != null) ...[
                      const SizedBox(height: Spacing.lg),
                      Container(
                        padding: const EdgeInsets.all(Spacing.md),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(Spacing.inputRadius),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                color: AppColors.mangoYellow.withOpacity(0.1),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.person,
                                color: AppColors.sunsetOrange,
                              ),
                            ),
                            const SizedBox(width: Spacing.md),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Grown by',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                                Text(
                                  mango.farmerName!,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (mango.description != null) ...[
                      const SizedBox(height: Spacing.xl),
                      const Text(
                        'About',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: Spacing.sm),
                      Text(
                        mango.description!,
                        style: const TextStyle(
                          fontSize: 14,
                          color: AppColors.textSecondary,
                          height: 1.5,
                        ),
                      ),
                    ],
                    if (mango.tasteProfile != null) ...[
                      const SizedBox(height: Spacing.xl),
                      const Text(
                        'Taste Profile',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: Spacing.sm),
                      Text(
                        mango.tasteProfile!,
                        style: const TextStyle(
                          fontSize: 14,
                          color: AppColors.textSecondary,
                          height: 1.5,
                        ),
                      ),
                    ],
                    const SizedBox(height: Spacing.xl),
                    Row(
                      children: [
                        const Text(
                          'Quantity (kg)',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const Spacer(),
                        Container(
                          decoration: BoxDecoration(
                            border: Border.all(color: AppColors.border),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              IconButton(
                                icon: const Icon(Icons.remove),
                                onPressed: _quantity > mango.minOrderKg
                                    ? () => setState(() => _quantity--)
                                    : null,
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: Spacing.lg),
                                child: Text(
                                  '$_quantity',
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.add),
                                onPressed: () => setState(() => _quantity++),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: Spacing.xxxl),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: mangoAsync.whenOrNull(
        data: (mango) => Container(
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
          child: Row(
            children: [
              Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Total',
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                  Text(
                    '\u20B9${(mango.pricePerKg * _quantity).toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(width: Spacing.xl),
              Expanded(
                child: AppButton(
                  text: 'Add to Cart',
                  icon: Icons.add_shopping_cart,
                  onPressed: () {
                    ref.read(cartProvider.notifier).addItem(mango, quantity: _quantity);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('$_quantity kg of ${mango.name} added to cart'),
                        action: SnackBarAction(
                          label: 'View Cart',
                          onPressed: () => context.push('/cart'),
                        ),
                      ),
                    );
                    context.pop();
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
