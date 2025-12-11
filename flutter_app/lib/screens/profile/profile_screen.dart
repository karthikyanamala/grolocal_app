// lib/screens/profile/profile_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/auth_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final user = authState.user;

    if (user == null) {
      return const Scaffold(
        body: Center(child: Text('Not logged in')),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(Spacing.lg),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(Spacing.xl),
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
              child: Row(
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      color: AppColors.mangoYellow.withOpacity(0.1),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.person,
                      size: 32,
                      color: AppColors.sunsetOrange,
                    ),
                  ),
                  const SizedBox(width: Spacing.lg),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user.name ?? 'User',
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          user.phone,
                          style: const TextStyle(
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: Spacing.xl),
            _buildMenuItem(
              icon: Icons.location_on_outlined,
              title: 'Manage Addresses',
              onTap: () => GoRouter.of(context).push('/addresses'),
            ),
            _buildMenuItem(
              icon: Icons.receipt_long_outlined,
              title: 'Order History',
              onTap: () => GoRouter.of(context).go('/orders'),
            ),
            _buildMenuItem(
              icon: Icons.notifications_outlined,
              title: 'Notifications',
              onTap: () {},
            ),
            const SizedBox(height: Spacing.lg),
            if (user.isAdmin)
              _buildMenuItem(
                icon: Icons.admin_panel_settings_outlined,
                title: 'Admin Panel',
                subtitle: 'Manage orders and products',
                onTap: () => GoRouter.of(context).push('/admin'),
              ),
            _buildMenuItem(
              icon: Icons.admin_panel_settings,
              title: user.isAdmin ? 'Disable Admin Mode' : 'Enable Admin Mode',
              subtitle: 'Toggle admin access',
              onTap: () async {
                final newAdmin = !user.isAdmin;
                // read notifier synchronously, call async method and await it
                final notifier = ref.read(authProvider.notifier);
                await notifier.toggleAdminStatus();
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(newAdmin ? 'Admin mode enabled' : 'Admin mode disabled'),
                    ),
                  );
                }
              },
            ),
            const SizedBox(height: Spacing.lg),
            _buildMenuItem(
              icon: Icons.info_outline,
              title: 'About GroLocal',
              onTap: () {},
            ),
            _buildMenuItem(
              icon: Icons.description_outlined,
              title: 'Terms & Privacy',
              onTap: () {},
            ),
            _buildMenuItem(
              icon: Icons.help_outline,
              title: 'Help & Support',
              onTap: () {},
            ),
            const SizedBox(height: Spacing.lg),

            // ==== LOGOUT ITEM ====
            _buildMenuItem(
              icon: Icons.logout,
              title: 'Logout',
              textColor: AppColors.error,
              onTap: () {
                // Show confirmation dialog
                showDialog(
                  context: context,
                  builder: (dialogCtx) {
                    return AlertDialog(
                      title: const Text('Logout?'),
                      content: const Text('Are you sure you want to logout?'),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(dialogCtx),
                          child: const Text('Cancel'),
                        ),
                        TextButton(
                          onPressed: () {
                            // close dialog first
                            Navigator.pop(dialogCtx);

                            // read notifier synchronously (safe) and call logout WITHOUT awaiting
                            final authNotifier = ref.read(authProvider.notifier);
                            authNotifier.logout();

                            // navigate immediately to auth (or onboarding) so user sees login screen.
                            // Use GoRouter.of(context).go so navigation happens right away.
                            if (context.mounted) {
                              GoRouter.of(context).go('/auth');
                            }
                          },
                          child: const Text('Logout', style: TextStyle(color: AppColors.error)),
                        ),
                      ],
                    );
                  },
                );
              },
            ),
            const SizedBox(height: Spacing.xxxl),
          ],
        ),
      ),
    );
  }

  Widget _buildMenuItem({
    required IconData icon,
    required String title,
    String? subtitle,
    Color? textColor,
    required VoidCallback onTap,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: Spacing.sm),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(Spacing.inputRadius),
        border: Border.all(color: AppColors.border),
      ),
      child: ListTile(
        leading: Icon(icon, color: textColor ?? AppColors.textSecondary),
        title: Text(
          title,
          style: TextStyle(
            fontWeight: FontWeight.w500,
            color: textColor ?? AppColors.textPrimary,
          ),
        ),
        subtitle: subtitle != null ? Text(subtitle, style: const TextStyle(fontSize: 12)) : null,
        trailing: const Icon(Icons.chevron_right, color: AppColors.textSecondary),
        onTap: onTap,
      ),
    );
  }
}