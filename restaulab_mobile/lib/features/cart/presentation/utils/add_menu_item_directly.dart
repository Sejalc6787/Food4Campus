import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../restaurant/data/models/menu_item_model.dart';
import '../providers/cart_providers.dart';

void addMenuItemDirectlyToCart({
  required BuildContext context,
  required WidgetRef ref,
  required MenuItem item,
  required String restaurantId,
  required String restaurantName,
}) {
  if (!item.isAvailable || restaurantId.isEmpty) return;

  ref
      .read(cartProvider.notifier)
      .addItem(
        item: item,
        quantity: 1,
        restaurantId: restaurantId,
        restaurantName: restaurantName,
      );

  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text('${item.name} added to cart'),
        duration: const Duration(seconds: 2),
      ),
    );
}
