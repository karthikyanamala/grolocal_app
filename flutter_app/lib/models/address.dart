import 'society.dart';

class Address {
  final String id;
  final String userId;
  final String societyId;
  final String buildingNumber;
  final String floor;
  final String doorNumber;
  final String? landmark;
  final String? deliveryInstructions;
  final bool isDefault;
  final Society? society;

  Address({
    required this.id,
    required this.userId,
    required this.societyId,
    required this.buildingNumber,
    required this.floor,
    required this.doorNumber,
    this.landmark,
    this.deliveryInstructions,
    this.isDefault = false,
    this.society,
  });

  factory Address.fromJson(Map<String, dynamic> json) {
    return Address(
      id: json['id'] as String,
      userId: json['userId'] as String,
      societyId: json['societyId'] as String,
      buildingNumber: json['buildingNumber'] as String,
      floor: json['floor'] as String,
      doorNumber: json['doorNumber'] as String,
      landmark: json['landmark'] as String?,
      deliveryInstructions: json['deliveryInstructions'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
      society: json['society'] != null 
          ? Society.fromJson(json['society'] as Map<String, dynamic>) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'userId': userId,
      'societyId': societyId,
      'buildingNumber': buildingNumber,
      'floor': floor,
      'doorNumber': doorNumber,
      'landmark': landmark,
      'deliveryInstructions': deliveryInstructions,
      'isDefault': isDefault,
    };
  }

  String get fullAddress {
    final parts = <String>[];
    parts.add('$buildingNumber, Floor $floor, Door $doorNumber');
    if (society != null) {
      parts.add(society!.name);
      parts.add('${society!.area} - ${society!.pincode}');
    }
    if (landmark != null && landmark!.isNotEmpty) {
      parts.add('Near $landmark');
    }
    return parts.join('\n');
  }
}
