import 'mango_variety.dart';

class CartItem {
  final MangoVariety mango;
  int quantity;

  CartItem({
    required this.mango,
    required this.quantity,
  });

  double get subtotal => mango.pricePerKg * quantity;

  Map<String, dynamic> toOrderItem() {
    return {
      'mangoVarietyId': mango.id,
      'quantity': quantity,
      'pricePerKg': mango.pricePerKg.toString(),
    };
  }
}
