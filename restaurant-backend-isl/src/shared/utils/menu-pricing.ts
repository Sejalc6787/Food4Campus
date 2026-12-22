import type { MenuCustomization, MenuCustomizationOption, MenuItem } from '@prisma/client';

type PricingCustomizationOption = Pick<
  MenuCustomizationOption,
  'id' | 'name' | 'price' | 'isDefault'
>;

type PricingCustomization = Pick<
  MenuCustomization,
  'id' | 'name' | 'isRequired' | 'minSelect' | 'maxSelect'
> & {
  options: PricingCustomizationOption[];
};

type MenuItemWithCustomizations = Pick<
  MenuItem,
  | 'id'
  | 'name'
  | 'description'
  | 'price'
  | 'discountedPrice'
  | 'imageUrl'
  | 'isVeg'
  | 'isBestSeller'
  | 'isPopular'
  | 'isAvailable'
> & {
  customizations?: PricingCustomization[];
  category?: { name?: string | null; imageUrl?: string | null };
};

export type CartAddonInput = {
  id?: string;
  name?: string;
  price?: number;
  groupId?: string;
  groupName?: string;
};

/**
 * Resolves the per-unit price for a menu line item.
 * Required single-select groups (e.g. Portion Size) use the selected option price as the full unit price.
 * Other add-ons are summed on top of the base price.
 */
export function resolveLineUnitPrice(
  menuItem: MenuItemWithCustomizations,
  selectedAddons: CartAddonInput[] = [],
): number {
  const base = menuItem.discountedPrice ?? menuItem.price;
  if (!selectedAddons.length) {
    return base;
  }

  const optionIds = new Set(
    selectedAddons.map((a) => a.id).filter((id): id is string => Boolean(id)),
  );

  let total = base;
  let selectedPortionOptionId: string | null = null;
  for (const group of menuItem.customizations ?? []) {
    const isPortionStyle =
      group.isRequired && group.maxSelect === 1 && group.options.length > 1;

    if (!isPortionStyle) continue;

    const selected = group.options.find((o) => optionIds.has(o.id));
    if (selected && selected.price > 0) {
      total = selected.price;
      selectedPortionOptionId = selected.id;
      break;
    }
  }

  for (const addon of selectedAddons) {
    if (addon.id && addon.id === selectedPortionOptionId) continue;
    total += Number(addon.price) || 0;
  }
  return total;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStoredCustomizations(customizations: unknown): unknown[] {
  if (!customizations) return [];

  if (typeof customizations === 'string') {
    try {
      const parsed = JSON.parse(customizations) as unknown;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return Array.isArray(customizations) ? customizations : [];
}

export function selectedAddonsFromStoredCustomizations(
  customizations: unknown,
  menuItem: MenuItemWithCustomizations,
): CartAddonInput[] {
  const stored = readStoredCustomizations(customizations);
  const selected: CartAddonInput[] = [];

  for (const entry of stored) {
    if (!isRecord(entry)) continue;

    if (Array.isArray(entry['optionIds'])) {
      const groupId = String(entry['customizationId'] ?? '');
      const group = (menuItem.customizations ?? []).find((c) => c.id === groupId);
      for (const optionId of entry['optionIds']) {
        if (typeof optionId !== 'string') continue;
        const option = group?.options.find((o) => o.id === optionId);
        const addon: CartAddonInput = {
          id: optionId,
          price: Number(option?.price) || 0,
          groupId,
        };
        if (option?.name) addon.name = option.name;
        if (group?.name) addon.groupName = group.name;
        selected.push(addon);
      }
      continue;
    }

    if (typeof entry['id'] === 'string') {
      const addon: CartAddonInput = {
        id: entry['id'],
        price: Number(entry['price']) || 0,
      };
      if (typeof entry['name'] === 'string') addon.name = entry['name'];
      if (typeof entry['groupId'] === 'string') addon.groupId = entry['groupId'];
      if (typeof entry['groupName'] === 'string') {
        addon.groupName = entry['groupName'];
      }
      selected.push(addon);
    }
  }

  return selected;
}

export function formatMenuItemForApp(
  item: MenuItemWithCustomizations & { category?: { name: string } },
  categoryName: string,
) {
  const portionGroup = (item.customizations ?? []).find(
    (group) => group.isRequired && group.maxSelect === 1 && group.options.length > 1,
  );
  const defaultPortion = portionGroup?.options.find((option) => option.isDefault)
    ?? portionGroup?.options[0];
  const displayPrice = defaultPortion?.price && defaultPortion.price > 0
    ? defaultPortion.price
    : Number(item.price) || 0;

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    price: displayPrice,
    discountedPrice: item.discountedPrice != null ? Number(item.discountedPrice) : null,
    imageUrl: item.imageUrl ?? item.category?.imageUrl ?? null,
    isVeg: item.isVeg,
    isBestseller: item.isBestSeller || item.isPopular,
    category: categoryName,
    customizations: (item.customizations ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      isRequired: c.isRequired,
      minSelect: c.minSelect,
      maxSelect: c.maxSelect,
      options: (c.options ?? []).map((o) => ({
        id: o.id,
        name: o.name,
        price: Number(o.price) || 0,
        isDefault: o.isDefault,
      })),
    })),
    addons: (item.customizations ?? []).flatMap((c) =>
      (c.options ?? []).map((o) => ({
        id: o.id,
        name: `${c.name}: ${o.name}`,
        price: Number(o.price) || 0,
        groupId: c.id,
        groupName: c.name,
        isRequired: c.isRequired,
        maxSelect: c.maxSelect,
      })),
    ),
    isAvailable: item.isAvailable,
  };
}

function stringArrayFromJson(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export function getCouponScope(coupon: {
  applicableItems?: unknown;
  applicableCategories?: unknown;
}) {
  const applicableItems = stringArrayFromJson(coupon.applicableItems);
  const categoryScope = coupon.applicableCategories;
  const legacyCategories = stringArrayFromJson(categoryScope);
  const objectScope =
    categoryScope && typeof categoryScope === 'object' && !Array.isArray(categoryScope)
      ? (categoryScope as Record<string, unknown>)
      : {};

  return {
    applicableItems,
    applicableCategories: legacyCategories.length > 0
      ? legacyCategories
      : stringArrayFromJson(objectScope['categoryIds']),
    applicableRestaurants: stringArrayFromJson(objectScope['restaurantIds']),
  };
}

export function formatCouponForApp(
  coupon: {
    id: string;
    code: string;
    title: string;
    description: string | null;
    type: string;
    value: number;
    minOrderAmount: number;
    maxDiscount: number | null;
    validUntil: Date | null;
    isActive: boolean;
    usageLimit: number | null;
    usageCount: number;
    applicableItems?: unknown;
    applicableCategories?: unknown;
  },
  cartSubtotal = 0,
) {
  const type = coupon.type.toLowerCase();
  const minOrderAmount = coupon.minOrderAmount > 0 ? coupon.minOrderAmount : null;
  const meetsMin = !minOrderAmount || cartSubtotal >= minOrderAmount;
  const underUsageLimit =
    !coupon.usageLimit || coupon.usageCount < coupon.usageLimit;
  const scope = getCouponScope(coupon);
  const discountTitle = type === 'percentage'
    ? `${Number(coupon.value) || 0}% OFF${coupon.maxDiscount ? ` up to ₹${Number(coupon.maxDiscount) || 0}` : ''}`
    : `Flat ₹${Number(coupon.value) || 0} OFF`;

  return {
    id: coupon.id,
    code: coupon.code,
    title: discountTitle,
    adminTitle: coupon.title,
    description: coupon.description ?? '',
    type: type === 'percentage' ? 'percentage' : 'flat',
    value: Number(coupon.value) || 0,
    minOrderAmount,
    maxDiscount: coupon.maxDiscount != null ? Number(coupon.maxDiscount) : null,
    expiresAt: coupon.validUntil?.toISOString() ?? null,
    validUntil: coupon.validUntil?.toISOString() ?? null,
    isApplicable: coupon.isActive && meetsMin && underUsageLimit,
    remainingAmount: minOrderAmount && !meetsMin
      ? Math.max(0, minOrderAmount - cartSubtotal)
      : 0,
    applicableRestaurants: scope.applicableRestaurants,
    applicableItems: scope.applicableItems,
    applicableCategories: scope.applicableCategories,
  };
}
