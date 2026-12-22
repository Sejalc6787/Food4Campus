class MenuItem {
  final String id;
  final String name;
  final String? description;
  final double price;
  final String? imageUrl;
  final bool isVeg;
  final bool isBestseller;
  final String category;
  final List<Addon> addons;
  final List<MenuCustomization> customizations;
  final bool isAvailable;
  final int? remainingStock;
  final String? restaurantId;

  const MenuItem({
    required this.id,
    required this.name,
    this.description,
    required this.price,
    this.imageUrl,
    required this.isVeg,
    this.isBestseller = false,
    required this.category,
    this.addons = const [],
    this.customizations = const [],
    this.isAvailable = true,
    this.remainingStock,
    this.restaurantId,
  });

  bool get hasPortionSizes =>
      customizations.any((c) => c.isPortionStyle && c.options.isNotEmpty);

  List<MenuCustomization> get appVisibleCustomizations =>
      customizations.where((group) => !group.isPortionStyle).toList();

  double portionReferencePrice(MenuCustomization group) {
    final defaultOption =
        group.options.where((o) => o.isDefault).firstOrNull ??
        group.options.firstOrNull;
    if (defaultOption != null && defaultOption.price > 0) {
      return defaultOption.price;
    }
    return price;
  }

  double optionPriceDelta(
    MenuCustomization group,
    MenuCustomizationOption option,
  ) {
    if (!group.isPortionStyle) return option.price;
    return option.price - portionReferencePrice(group);
  }

  String optionPriceLabel(
    MenuCustomization group,
    MenuCustomizationOption option,
  ) {
    if (group.isPortionStyle) {
      final delta = optionPriceDelta(group, option);
      if (delta.abs() < 0.01) return '';
      final sign = delta > 0 ? '+' : '-';
      return '$sign₹${delta.abs().toStringAsFixed(0)}';
    }

    if (option.price > 0) return '+₹${option.price.toStringAsFixed(0)}';
    return 'Included';
  }

  factory MenuItem.fromJson(Map<String, dynamic> json) {
    final customizations = _parseCustomizations(json);
    final flatAddons = _parseFlatAddons(json, customizations);

    return MenuItem(
      id: json['id'] as String,
      name: json['name'] as String,
      description: json['description'] as String?,
      price: (json['price'] as num).toDouble(),
      imageUrl: json['imageUrl'] as String?,
      isVeg: json['isVeg'] as bool,
      isBestseller: json['isBestseller'] as bool? ?? false,
      category: json['category'] as String,
      addons: flatAddons,
      customizations: customizations,
      isAvailable: json['isAvailable'] as bool? ?? true,
      remainingStock: (json['remainingStock'] as num?)?.toInt(),
      restaurantId:
          json['restaurantId'] as String? ??
          (json['restaurant'] as Map<String, dynamic>?)?['id'] as String?,
    );
  }

  static List<MenuCustomization> _parseCustomizations(
    Map<String, dynamic> json,
  ) {
    final raw = json['customizations'] as List<dynamic>?;
    if (raw != null && raw.isNotEmpty) {
      return raw
          .map((e) => MenuCustomization.fromJson(e as Map<String, dynamic>))
          .toList();
    }

    final addonsRaw = json['addons'] as List<dynamic>?;
    if (addonsRaw == null) return [];

    return addonsRaw
        .where(
          (e) =>
              e is Map<String, dynamic> &&
              (e['options'] as List?)?.isNotEmpty == true,
        )
        .map((e) => MenuCustomization.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  static List<Addon> _parseFlatAddons(
    Map<String, dynamic> json,
    List<MenuCustomization> customizations,
  ) {
    if (customizations.isNotEmpty) {
      return customizations
          .expand(
            (group) => group.options.map(
              (option) => Addon(
                id: option.id,
                name: '${group.name}: ${option.name}',
                price: option.price,
                groupId: group.id,
                groupName: group.name,
              ),
            ),
          )
          .toList();
    }

    final addonsRaw = json['addons'] as List<dynamic>?;
    if (addonsRaw == null) return [];

    return addonsRaw
        .where((e) => e is Map<String, dynamic> && e['options'] == null)
        .map((e) => Addon.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'description': description,
    'price': price,
    'imageUrl': imageUrl,
    'isVeg': isVeg,
    'isBestseller': isBestseller,
    'category': category,
    'addons': addons.map((e) => e.toJson()).toList(),
    'customizations': customizations.map((e) => e.toJson()).toList(),
    'isAvailable': isAvailable,
    'remainingStock': remainingStock,
    'restaurantId': restaurantId,
  };

  MenuItem copyWith({
    String? id,
    String? name,
    String? description,
    double? price,
    String? imageUrl,
    bool? isVeg,
    bool? isBestseller,
    String? category,
    List<Addon>? addons,
    List<MenuCustomization>? customizations,
    bool? isAvailable,
    int? remainingStock,
    String? restaurantId,
  }) {
    return MenuItem(
      id: id ?? this.id,
      name: name ?? this.name,
      description: description ?? this.description,
      price: price ?? this.price,
      imageUrl: imageUrl ?? this.imageUrl,
      isVeg: isVeg ?? this.isVeg,
      isBestseller: isBestseller ?? this.isBestseller,
      category: category ?? this.category,
      addons: addons ?? this.addons,
      customizations: customizations ?? this.customizations,
      isAvailable: isAvailable ?? this.isAvailable,
      remainingStock: remainingStock ?? this.remainingStock,
      restaurantId: restaurantId ?? this.restaurantId,
    );
  }

  /// Unit price for cart/checkout based on selected customization option ids.
  double resolveUnitPrice(Map<String, String> selectedOptionByGroup) {
    if (customizations.isEmpty) return price;

    var total = price;
    for (final group in appVisibleCustomizations) {
      if (!group.isPortionStyle) continue;
      final optionId = selectedOptionByGroup[group.id];
      final option = group.options.where((o) => o.id == optionId).firstOrNull;
      if (option != null && option.price > 0) {
        total = option.price;
        break;
      }
    }

    for (final group in appVisibleCustomizations) {
      final optionId = selectedOptionByGroup[group.id];
      final option = group.options.where((o) => o.id == optionId).firstOrNull;
      if (option != null) {
        total += option.price;
      }
    }
    return total;
  }

  List<Addon> selectedAddonsFrom(Map<String, String> selectedOptionByGroup) {
    final selected = <Addon>[];
    for (final group in appVisibleCustomizations) {
      final optionId = selectedOptionByGroup[group.id];
      if (optionId == null) continue;
      final option = group.options.where((o) => o.id == optionId).firstOrNull;
      if (option == null) continue;
      selected.add(
        Addon(
          id: option.id,
          name: group.isPortionStyle
              ? option.name
              : '${group.name}: ${option.name}',
          price: option.price,
          groupId: group.id,
          groupName: group.name,
        ),
      );
    }
    return selected;
  }

  Map<String, String> defaultSelectedOptions() {
    final defaults = <String, String>{};
    for (final group in appVisibleCustomizations) {
      final defaultOption =
          group.options.where((o) => o.isDefault).firstOrNull ??
          (group.isRequired ? group.options.firstOrNull : null);
      if (defaultOption != null) {
        defaults[group.id] = defaultOption.id;
      }
    }
    return defaults;
  }
}

class MenuCustomization {
  final String id;
  final String name;
  final bool isRequired;
  final int minSelect;
  final int maxSelect;
  final List<MenuCustomizationOption> options;

  const MenuCustomization({
    required this.id,
    required this.name,
    required this.isRequired,
    required this.minSelect,
    required this.maxSelect,
    required this.options,
  });

  bool get isPortionStyle => isRequired && maxSelect == 1 && options.length > 1;

  factory MenuCustomization.fromJson(Map<String, dynamic> json) {
    return MenuCustomization(
      id: json['id'] as String,
      name: json['name'] as String,
      isRequired: json['isRequired'] as bool? ?? false,
      minSelect: json['minSelect'] as int? ?? 0,
      maxSelect: json['maxSelect'] as int? ?? 1,
      options:
          (json['options'] as List<dynamic>?)
              ?.map(
                (e) =>
                    MenuCustomizationOption.fromJson(e as Map<String, dynamic>),
              )
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'isRequired': isRequired,
    'minSelect': minSelect,
    'maxSelect': maxSelect,
    'options': options.map((e) => e.toJson()).toList(),
  };
}

class MenuCustomizationOption {
  final String id;
  final String name;
  final double price;
  final bool isDefault;

  const MenuCustomizationOption({
    required this.id,
    required this.name,
    required this.price,
    this.isDefault = false,
  });

  factory MenuCustomizationOption.fromJson(Map<String, dynamic> json) {
    return MenuCustomizationOption(
      id: json['id'] as String,
      name: json['name'] as String,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      isDefault: json['isDefault'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'price': price,
    'isDefault': isDefault,
  };
}

/// Addon Model (selected extras / portion option sent to cart)
class Addon {
  final String id;
  final String name;
  final double price;
  final String? groupId;
  final String? groupName;

  const Addon({
    required this.id,
    required this.name,
    required this.price,
    this.groupId,
    this.groupName,
  });

  factory Addon.fromJson(Map<String, dynamic> json) {
    return Addon(
      id: json['id'] as String,
      name: json['name'] as String,
      price: (json['price'] as num?)?.toDouble() ?? 0,
      groupId: json['groupId'] as String?,
      groupName: json['groupName'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'price': price,
    if (groupId != null) 'groupId': groupId,
    if (groupName != null) 'groupName': groupName,
  };
}
