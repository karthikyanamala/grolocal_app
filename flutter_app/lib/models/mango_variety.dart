// lib/models/mango_variety.dart
import 'package:cloud_firestore/cloud_firestore.dart';

class MangoVariety {
  final String id;
  final String name;
  final String? description;
  final String? tasteProfile;
  final double pricePerKg;
  final String? imageUrl;
  final String? farmerName;
  final bool isAvailable;
  final bool isOrganic;
  final int minOrderKg;

  MangoVariety({
    required this.id,
    required this.name,
    this.description,
    this.tasteProfile,
    required this.pricePerKg,
    this.imageUrl,
    this.farmerName,
    this.isAvailable = true,
    this.isOrganic = true,
    this.minOrderKg = 1,
  });

  factory MangoVariety.fromJson(Map<String, dynamic> json, {String? id}) {
    return MangoVariety(
      id: id ?? (json['id'] as String? ?? ''),
      name: json['name'] as String? ?? '',
      description: json['description'] as String?,
      tasteProfile: json['tasteProfile'] as String?,
      pricePerKg: double.tryParse(json['pricePerKg']?.toString() ?? '') ?? 0.0,
      imageUrl: json['imageUrl'] as String?,
      farmerName: json['farmerName'] as String?,
      isAvailable: json['isAvailable'] as bool? ?? true,
      isOrganic: json['isOrganic'] as bool? ?? true,
      minOrderKg: json['minOrderKg'] as int? ?? 1,
    );
  }

  factory MangoVariety.fromDoc(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>? ?? <String, dynamic>{};
    return MangoVariety.fromJson(data, id: doc.id);
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'description': description,
      'tasteProfile': tasteProfile,
      'pricePerKg': pricePerKg,
      'imageUrl': imageUrl,
      'farmerName': farmerName,
      'isAvailable': isAvailable,
      'isOrganic': isOrganic,
      'minOrderKg': minOrderKg,
    };
  }
}