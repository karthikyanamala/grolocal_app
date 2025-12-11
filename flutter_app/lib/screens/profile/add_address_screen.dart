import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/constants/spacing.dart';
import '../../providers/address_provider.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/app_button.dart';
import 'package:grolocal/services/api_service.dart';
class AddAddressScreen extends ConsumerStatefulWidget {
  const AddAddressScreen({super.key});

  @override
  ConsumerState<AddAddressScreen> createState() => _AddAddressScreenState();
}

class _AddAddressScreenState extends ConsumerState<AddAddressScreen> {
  final _formKey = GlobalKey<FormState>();
  final _buildingController = TextEditingController();
  final _floorController = TextEditingController();
  final _doorController = TextEditingController();
  final _landmarkController = TextEditingController();
  final _instructionsController = TextEditingController();
  
  String? _selectedSocietyId;
  bool _isLoading = false;

  Future<void> _saveAddress() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedSocietyId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a society')),
      );
      return;
    }

    final user = ref.read(authProvider).user;
    if (user == null) return;

    setState(() => _isLoading = true);

    try {
      await ref.read(apiServiceProvider).createAddress({
        'userId': user.id,
        'societyId': _selectedSocietyId,
        'buildingNumber': _buildingController.text.trim(),
        'floor': _floorController.text.trim(),
        'doorNumber': _doorController.text.trim(),
        'landmark': _landmarkController.text.trim(),
        'deliveryInstructions': _instructionsController.text.trim(),
      });
      
      ref.invalidate(userAddressesProvider);
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Address saved successfully')),
        );
        context.pop();
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to save address: $e')),
      );
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final societiesAsync = ref.watch(societiesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Add Address'),
      ),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(Spacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Society',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: Spacing.sm),
              societiesAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (_, __) => const Text('Failed to load societies'),
                data: (societies) => Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(Spacing.inputRadius),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: DropdownButtonFormField<String>(
                    value: _selectedSocietyId,
                    decoration: const InputDecoration(
                      border: InputBorder.none,
                      contentPadding: EdgeInsets.symmetric(horizontal: Spacing.lg),
                    ),
                    hint: const Text('Select Society'),
                    items: societies.map((society) {
                      return DropdownMenuItem(
                        value: society.id,
                        child: Text(society.displayName),
                      );
                    }).toList(),
                    onChanged: (value) {
                      setState(() => _selectedSocietyId = value);
                    },
                  ),
                ),
              ),
              const SizedBox(height: Spacing.xl),
              TextFormField(
                controller: _buildingController,
                decoration: const InputDecoration(
                  labelText: 'Building Number/Name',
                  hintText: 'e.g., A Block, Tower 2',
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Please enter building number/name';
                  }
                  return null;
                },
              ),
              const SizedBox(height: Spacing.lg),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _floorController,
                      decoration: const InputDecoration(
                        labelText: 'Floor',
                        hintText: 'e.g., 3',
                      ),
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Required';
                        }
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: Spacing.lg),
                  Expanded(
                    child: TextFormField(
                      controller: _doorController,
                      decoration: const InputDecoration(
                        labelText: 'Door Number',
                        hintText: 'e.g., 302',
                      ),
                      validator: (value) {
                        if (value == null || value.isEmpty) {
                          return 'Required';
                        }
                        return null;
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: Spacing.lg),
              TextFormField(
                controller: _landmarkController,
                decoration: const InputDecoration(
                  labelText: 'Landmark (Optional)',
                  hintText: 'e.g., Near clubhouse',
                ),
              ),
              const SizedBox(height: Spacing.lg),
              TextFormField(
                controller: _instructionsController,
                decoration: const InputDecoration(
                  labelText: 'Delivery Instructions (Optional)',
                  hintText: 'e.g., Call before arriving',
                ),
                maxLines: 2,
              ),
              const SizedBox(height: Spacing.xxxl),
              AppButton(
                text: 'Save Address',
                onPressed: _saveAddress,
                isLoading: _isLoading,
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _buildingController.dispose();
    _floorController.dispose();
    _doorController.dispose();
    _landmarkController.dispose();
    _instructionsController.dispose();
    super.dispose();
  }
}
