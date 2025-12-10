import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/cart_item.dart';
import '../models/mango_variety.dart';

class CartState {
  final List<CartItem> items;

  CartState({this.items = const []});

  int get itemCount => items.fold(0, (sum, item) => sum + item.quantity);
  
  double get subtotal => items.fold(0, (sum, item) => sum + item.subtotal);
  
  double get deliveryFee => items.isEmpty ? 0 : 50; // Fixed delivery fee
  
  double get total => subtotal + deliveryFee;

  bool containsMango(String mangoId) {
    return items.any((item) => item.mango.id == mangoId);
  }

  int getQuantity(String mangoId) {
    final item = items.where((item) => item.mango.id == mangoId).firstOrNull;
    return item?.quantity ?? 0;
  }

  CartState copyWith({List<CartItem>? items}) {
    return CartState(items: items ?? this.items);
  }
}

class CartNotifier extends StateNotifier<CartState> {
  CartNotifier() : super(CartState());

  void addItem(MangoVariety mango, {int quantity = 1}) {
    final existingIndex = state.items.indexWhere((item) => item.mango.id == mango.id);
    
    if (existingIndex >= 0) {
      final updatedItems = [...state.items];
      updatedItems[existingIndex].quantity += quantity;
      state = state.copyWith(items: updatedItems);
    } else {
      state = state.copyWith(
        items: [...state.items, CartItem(mango: mango, quantity: quantity)],
      );
    }
  }

  void removeItem(String mangoId) {
    state = state.copyWith(
      items: state.items.where((item) => item.mango.id != mangoId).toList(),
    );
  }

  void updateQuantity(String mangoId, int quantity) {
    if (quantity <= 0) {
      removeItem(mangoId);
      return;
    }

    final updatedItems = state.items.map((item) {
      if (item.mango.id == mangoId) {
        return CartItem(mango: item.mango, quantity: quantity);
      }
      return item;
    }).toList();

    state = state.copyWith(items: updatedItems);
  }

  void incrementQuantity(String mangoId) {
    final item = state.items.firstWhere((item) => item.mango.id == mangoId);
    updateQuantity(mangoId, item.quantity + 1);
  }

  void decrementQuantity(String mangoId) {
    final item = state.items.firstWhere((item) => item.mango.id == mangoId);
    updateQuantity(mangoId, item.quantity - 1);
  }

  void clearCart() {
    state = CartState();
  }

  List<Map<String, dynamic>> getOrderItems() {
    return state.items.map((item) => item.toOrderItem()).toList();
  }
}

final cartProvider = StateNotifierProvider<CartNotifier, CartState>((ref) {
  return CartNotifier();
});
