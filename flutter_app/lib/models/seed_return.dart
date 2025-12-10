import 'order.dart';

class SeedReturn {
  final String id;
  final String orderId;
  final String userId;
  final int requestedSeedCount;
  final int? collectedSeedCount;
  final String status;
  final DateTime? pickupDate;
  final String? collectedBy;
  final DateTime? collectedAt;
  final DateTime createdAt;
  final DateTime updatedAt;
  final Order? order;

  SeedReturn({
    required this.id,
    required this.orderId,
    required this.userId,
    required this.requestedSeedCount,
    this.collectedSeedCount,
    required this.status,
    this.pickupDate,
    this.collectedBy,
    this.collectedAt,
    required this.createdAt,
    required this.updatedAt,
    this.order,
  });

  factory SeedReturn.fromJson(Map<String, dynamic> json) {
    return SeedReturn(
      id: json['id'] as String,
      orderId: json['orderId'] as String,
      userId: json['userId'] as String,
      requestedSeedCount: _parseInt(json['requestedSeedCount']),
      collectedSeedCount: json['collectedSeedCount'] != null ? _parseInt(json['collectedSeedCount']) : null,
      status: json['status'] as String,
      pickupDate: json['pickupDate'] != null 
          ? DateTime.parse(json['pickupDate'] as String) 
          : null,
      collectedBy: json['collectedBy'] as String?,
      collectedAt: json['collectedAt'] != null 
          ? DateTime.parse(json['collectedAt'] as String) 
          : null,
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String) 
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt'] as String) 
          : DateTime.now(),
      order: json['order'] != null 
          ? Order.fromJson(json['order'] as Map<String, dynamic>) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'orderId': orderId,
      'userId': userId,
      'requestedSeedCount': requestedSeedCount,
      'collectedSeedCount': collectedSeedCount,
      'status': status,
      'pickupDate': pickupDate?.toIso8601String(),
      'collectedBy': collectedBy,
      'collectedAt': collectedAt?.toIso8601String(),
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }

  String get statusLabel {
    switch (status) {
      case 'requested':
        return 'Pickup Pending';
      case 'picked_up':
        return 'In Progress';
      case 'collected':
        return 'Completed';
      default:
        return status;
    }
  }

  bool get isPending => status == 'requested';
  bool get isInProgress => status == 'picked_up';
  bool get isCompleted => status == 'collected';

  static int _parseInt(dynamic value) {
    if (value == null) return 0;
    if (value is int) return value;
    if (value is String) return int.tryParse(value) ?? 0;
    if (value is double) return value.toInt();
    return 0;
  }
}
