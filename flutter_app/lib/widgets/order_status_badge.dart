import 'package:flutter/material.dart';
import '../core/theme/app_colors.dart';

class OrderStatusBadge extends StatelessWidget {
  final String status;
  final bool large;

  const OrderStatusBadge({
    super.key,
    required this.status,
    this.large = false,
  });

  Color get _backgroundColor {
    switch (status) {
      case 'payment_pending':
        return AppColors.pending.withOpacity(0.1);
      case 'payment_failed':
        return AppColors.error.withOpacity(0.1);
      case 'confirmed':
        return AppColors.farmGreen.withOpacity(0.1);
      case 'processing':
        return AppColors.processing.withOpacity(0.1);
      case 'out_for_delivery':
        return AppColors.outForDelivery.withOpacity(0.1);
      case 'delivered':
        return AppColors.delivered.withOpacity(0.1);
      case 'cancelled':
        return Colors.grey.withOpacity(0.1);
      default:
        return Colors.grey.withOpacity(0.1);
    }
  }

  Color get _textColor {
    switch (status) {
      case 'payment_pending':
        return AppColors.pending;
      case 'payment_failed':
        return AppColors.error;
      case 'confirmed':
        return AppColors.farmGreen;
      case 'processing':
        return AppColors.processing;
      case 'out_for_delivery':
        return AppColors.outForDelivery;
      case 'delivered':
        return AppColors.delivered;
      case 'cancelled':
        return Colors.grey;
      default:
        return Colors.grey;
    }
  }

  String get _label {
    switch (status) {
      case 'payment_pending':
        return 'Payment Pending';
      case 'payment_failed':
        return 'Payment Failed';
      case 'confirmed':
        return 'Confirmed';
      case 'processing':
        return 'Processing';
      case 'out_for_delivery':
        return 'Out for Delivery';
      case 'delivered':
        return 'Delivered';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  }

  IconData get _icon {
    switch (status) {
      case 'payment_pending':
        return Icons.schedule;
      case 'payment_failed':
        return Icons.error_outline;
      case 'confirmed':
        return Icons.check_circle_outline;
      case 'processing':
        return Icons.autorenew;
      case 'out_for_delivery':
        return Icons.local_shipping;
      case 'delivered':
        return Icons.done_all;
      case 'cancelled':
        return Icons.cancel_outlined;
      default:
        return Icons.info_outline;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: large ? 12 : 8,
        vertical: large ? 6 : 4,
      ),
      decoration: BoxDecoration(
        color: _backgroundColor,
        borderRadius: BorderRadius.circular(large ? 8 : 6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            _icon,
            size: large ? 18 : 14,
            color: _textColor,
          ),
          const SizedBox(width: 4),
          Text(
            _label,
            style: TextStyle(
              fontSize: large ? 14 : 12,
              fontWeight: FontWeight.w600,
              color: _textColor,
            ),
          ),
        ],
      ),
    );
  }
}

class PaymentMethodBadge extends StatelessWidget {
  final String paymentMethod;

  const PaymentMethodBadge({
    super.key,
    required this.paymentMethod,
  });

  @override
  Widget build(BuildContext context) {
    final isCod = paymentMethod == 'cod';
    
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isCod 
            ? Colors.blue.withOpacity(0.1) 
            : Colors.purple.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            isCod ? Icons.payments_outlined : Icons.credit_card,
            size: 14,
            color: isCod ? Colors.blue : Colors.purple,
          ),
          const SizedBox(width: 4),
          Text(
            isCod ? 'Cash on Delivery' : 'Online Payment',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: isCod ? Colors.blue : Colors.purple,
            ),
          ),
        ],
      ),
    );
  }
}

class PaymentStatusBadge extends StatelessWidget {
  final String paymentStatus;

  const PaymentStatusBadge({
    super.key,
    required this.paymentStatus,
  });

  @override
  Widget build(BuildContext context) {
    final isPaid = paymentStatus == 'paid';
    
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isPaid 
            ? AppColors.farmGreen.withOpacity(0.1) 
            : AppColors.pending.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            isPaid ? Icons.check_circle : Icons.schedule,
            size: 14,
            color: isPaid ? AppColors.farmGreen : AppColors.pending,
          ),
          const SizedBox(width: 4),
          Text(
            isPaid ? 'Paid' : 'Pending',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: isPaid ? AppColors.farmGreen : AppColors.pending,
            ),
          ),
        ],
      ),
    );
  }
}
