import 'address.dart';
import 'mango_variety.dart';

class OrderItem {
  final String id;
  final String orderId;
  final String mangoVarietyId;
  final int quantity;
  final double pricePerKg;
  final MangoVariety? mangoVariety;

  OrderItem({
    required this.id,
    required this.orderId,
    required this.mangoVarietyId,
    required this.quantity,
    required this.pricePerKg,
    this.mangoVariety,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] as String,
      orderId: json['orderId'] as String,
      mangoVarietyId: json['mangoVarietyId'] as String,
      quantity: _parseInt(json['quantity']),
      pricePerKg: _parseDouble(json['pricePerKg']),
      mangoVariety: json['mangoVariety'] != null 
          ? MangoVariety.fromJson(json['mangoVariety'] as Map<String, dynamic>) 
          : null,
    );
  }

  static int _parseInt(dynamic value) {
    if (value == null) return 0;
    if (value is int) return value;
    if (value is String) return int.tryParse(value) ?? 0;
    if (value is double) return value.toInt();
    return 0;
  }

  static double _parseDouble(dynamic value) {
    if (value == null) return 0.0;
    if (value is double) return value;
    if (value is int) return value.toDouble();
    if (value is String) return double.tryParse(value) ?? 0.0;
    return 0.0;
  }

  double get subtotal => quantity * pricePerKg;
  String? get mangoName => mangoVariety?.name;
}

class Order {
  final String id;
  final String userId;
  final String addressId;
  final String status;
  final double totalAmount;
  final double deliveryFee;
  final String paymentMethod;
  final String paymentStatus;
  final String? razorpayOrderId;
  final String? razorpayPaymentId;
  final String? cancelledReason;
  final DateTime? cancelledAt;
  final String? deliveryAssigneeId;
  final int? totalMangoCount;
  final int? seedsRedeemed;
  final double? seedDiscountAmount;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final List<OrderItem>? items;
  final Address? address;
  final String? userName;
  final String? userPhone;

  Order({
    required this.id,
    required this.userId,
    required this.addressId,
    required this.status,
    required this.totalAmount,
    this.deliveryFee = 0,
    this.paymentMethod = 'cod',
    this.paymentStatus = 'pending',
    this.razorpayOrderId,
    this.razorpayPaymentId,
    this.cancelledReason,
    this.cancelledAt,
    this.deliveryAssigneeId,
    this.totalMangoCount,
    this.seedsRedeemed,
    this.seedDiscountAmount,
    this.createdAt,
    this.updatedAt,
    this.items,
    this.address,
    this.userName,
    this.userPhone,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'] as String,
      userId: json['userId'] as String,
      addressId: json['addressId'] as String,
      status: json['status'] as String,
      totalAmount: double.parse(json['totalAmount'].toString()),
      deliveryFee: double.parse((json['deliveryFee'] ?? '0').toString()),
      paymentMethod: json['paymentMethod'] as String? ?? 'cod',
      paymentStatus: json['paymentStatus'] as String? ?? 'pending',
      razorpayOrderId: json['razorpayOrderId'] as String?,
      razorpayPaymentId: json['razorpayPaymentId'] as String?,
      cancelledReason: json['cancelledReason'] as String?,
      cancelledAt: json['cancelledAt'] != null 
          ? DateTime.parse(json['cancelledAt'] as String) 
          : null,
      deliveryAssigneeId: json['deliveryAssigneeId'] as String?,
      totalMangoCount: json['totalMangoCount'] as int?,
      seedsRedeemed: json['seedsRedeemed'] as int?,
      seedDiscountAmount: json['seedDiscountAmount'] != null 
          ? double.parse(json['seedDiscountAmount'].toString()) 
          : null,
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String) 
          : null,
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt'] as String) 
          : null,
      items: json['items'] != null 
          ? (json['items'] as List).map((e) => OrderItem.fromJson(e as Map<String, dynamic>)).toList() 
          : null,
      address: json['address'] != null 
          ? Address.fromJson(json['address'] as Map<String, dynamic>) 
          : null,
      userName: json['user']?['name'] as String?,
      userPhone: json['user']?['phone'] as String?,
    );
  }

  bool get isPaymentPending => status == 'payment_pending';
  bool get isPaymentFailed => status == 'payment_failed';
  bool get needsPaymentAction => isPaymentPending || isPaymentFailed;
  bool get isRazorpayOrder => paymentMethod == 'razorpay';
  bool get isCodOrder => paymentMethod == 'cod';

  String get statusLabel {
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

  String get paymentMethodLabel {
    switch (paymentMethod) {
      case 'cod':
        return 'Cash on Delivery';
      case 'razorpay':
        return 'Online Payment';
      default:
        return paymentMethod;
    }
  }

  String? get addressSociety => address?.society?.name;
  String? get addressBuilding => address?.buildingNumber;
  String? get addressFloor => address?.floor;
  String? get addressDoor => address?.doorNumber;
}
