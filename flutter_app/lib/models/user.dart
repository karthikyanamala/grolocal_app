class User {
  final String id;
  final String phone;
  final String? name;
  final bool isAdmin;
  final bool isDeliveryStaff;
  final DateTime? createdAt;

  User({
    required this.id,
    required this.phone,
    this.name,
    this.isAdmin = false,
    this.isDeliveryStaff = false,
    this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] as String,
      phone: json['phone'] as String,
      name: json['name'] as String?,
      isAdmin: json['isAdmin'] as bool? ?? false,
      isDeliveryStaff: json['isDeliveryStaff'] as bool? ?? false,
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'phone': phone,
      'name': name,
      'isAdmin': isAdmin,
      'isDeliveryStaff': isDeliveryStaff,
    };
  }

  User copyWith({
    String? id,
    String? phone,
    String? name,
    bool? isAdmin,
    bool? isDeliveryStaff,
  }) {
    return User(
      id: id ?? this.id,
      phone: phone ?? this.phone,
      name: name ?? this.name,
      isAdmin: isAdmin ?? this.isAdmin,
      isDeliveryStaff: isDeliveryStaff ?? this.isDeliveryStaff,
      createdAt: createdAt,
    );
  }
}
