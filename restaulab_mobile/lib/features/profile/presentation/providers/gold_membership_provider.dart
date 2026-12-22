import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/storage/local_storage.dart';

class GoldBenefits {
  final double extraDiscountPercent;
  final double maxExtraDiscount;
  final bool freeDelivery;

  const GoldBenefits({
    required this.extraDiscountPercent,
    required this.maxExtraDiscount,
    required this.freeDelivery,
  });

  double calculateExtraDiscount(double subtotal, double existingDiscount) {
    final eligibleAmount = (subtotal - existingDiscount)
        .clamp(0, subtotal)
        .toDouble();
    final discount = eligibleAmount * extraDiscountPercent / 100;
    return discount > maxExtraDiscount ? maxExtraDiscount : discount;
  }
}

class GoldMembershipState {
  final bool isActive;
  final GoldBenefits benefits;
  final String source;

  const GoldMembershipState({
    required this.isActive,
    required this.benefits,
    this.source = 'none',
  });

  bool get isDemo => source == 'demo';

  GoldMembershipState copyWith({
    bool? isActive,
    GoldBenefits? benefits,
    String? source,
  }) {
    return GoldMembershipState(
      isActive: isActive ?? this.isActive,
      benefits: benefits ?? this.benefits,
      source: source ?? this.source,
    );
  }
}

const defaultGoldBenefits = GoldBenefits(
  extraDiscountPercent: 10,
  maxExtraDiscount: 75,
  freeDelivery: true,
);

class GoldMembershipNotifier extends StateNotifier<GoldMembershipState> {
  final LocalStorageService _localStorage;

  GoldMembershipNotifier(this._localStorage)
    : super(
        const GoldMembershipState(
          isActive: false,
          benefits: defaultGoldBenefits,
          source: 'none',
        ),
      );

  Future<void> syncFromAccount({
    required bool isGoldMember,
    String? source,
  }) async {
    final nextSource = isGoldMember
        ? (source?.toLowerCase() ?? 'admin')
        : 'none';
    if (state.isActive == isGoldMember && state.source == nextSource) return;

    state = state.copyWith(isActive: isGoldMember, source: nextSource);
    await _localStorage.setGoldMember(isGoldMember);
  }
}

final goldMembershipProvider =
    StateNotifierProvider<GoldMembershipNotifier, GoldMembershipState>((ref) {
      return GoldMembershipNotifier(ref.read(localStorageServiceProvider));
    });
