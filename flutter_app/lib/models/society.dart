class Society {
  final String id;
  final String name;
  final String area;
  final String pincode;
  final bool isActive;

  Society({
    required this.id,
    required this.name,
    required this.area,
    required this.pincode,
    this.isActive = true,
  });

  factory Society.fromJson(Map<String, dynamic> json) {
    return Society(
      id: json['id'] as String,
      name: json['name'] as String,
      area: json['area'] as String,
      pincode: json['pincode'] as String,
      isActive: json['isActive'] as bool? ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'area': area,
      'pincode': pincode,
      'isActive': isActive,
    };
  }

  String get displayName => '$name, $area - $pincode';
}
