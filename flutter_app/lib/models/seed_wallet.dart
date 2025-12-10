class SeedWallet {
  final String id;
  final String userId;
  final int availableSeeds;
  final int totalSeedsCollected;
  final int totalSeedsRedeemed;
  final double totalAmountSaved;
  final DateTime createdAt;
  final DateTime updatedAt;

  SeedWallet({
    required this.id,
    required this.userId,
    required this.availableSeeds,
    required this.totalSeedsCollected,
    required this.totalSeedsRedeemed,
    required this.totalAmountSaved,
    required this.createdAt,
    required this.updatedAt,
  });

  factory SeedWallet.fromJson(Map<String, dynamic> json) {
    return SeedWallet(
      id: json['id'] as String,
      userId: json['userId'] as String,
      availableSeeds: _parseInt(json['availableSeeds']),
      totalSeedsCollected: _parseInt(json['totalSeedsCollected']),
      totalSeedsRedeemed: _parseInt(json['totalSeedsRedeemed']),
      totalAmountSaved: _parseDouble(json['totalAmountSaved']),
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String) 
          : DateTime.now(),
      updatedAt: json['updatedAt'] != null 
          ? DateTime.parse(json['updatedAt'] as String) 
          : DateTime.now(),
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

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'userId': userId,
      'availableSeeds': availableSeeds,
      'totalSeedsCollected': totalSeedsCollected,
      'totalSeedsRedeemed': totalSeedsRedeemed,
      'totalAmountSaved': totalAmountSaved.toString(),
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }
}

class SeedTransaction {
  final String id;
  final String userId;
  final String? orderId;
  final String type;
  final int seedCount;
  final double amountSaved;
  final String status;
  final String description;
  final DateTime createdAt;

  SeedTransaction({
    required this.id,
    required this.userId,
    this.orderId,
    required this.type,
    required this.seedCount,
    required this.amountSaved,
    required this.status,
    required this.description,
    required this.createdAt,
  });

  factory SeedTransaction.fromJson(Map<String, dynamic> json) {
    return SeedTransaction(
      id: json['id'] as String,
      userId: json['userId'] as String,
      orderId: json['orderId'] as String?,
      type: json['type'] as String,
      seedCount: _parseInt(json['seedCount']),
      amountSaved: _parseDouble(json['amountSaved']),
      status: json['status'] as String,
      description: json['description'] as String? ?? '',
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String) 
          : DateTime.now(),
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

  bool get isCredit => type == 'credit';
  bool get isDebit => type == 'debit';
}
