export const orderRooms = {
  tenant: (tenantId: string) => `tenant:${tenantId}`,
  admin: (tenantId: string) => `admin:${tenantId}`,
  restaurant: (restaurantId: string) => `restaurant:${restaurantId}`,
  kitchen: (restaurantId: string) => `kitchen:${restaurantId}`,
  customer: (userId: string) => `customer:${userId}`,
  delivery: (deliveryPartnerId: string) => `delivery:${deliveryPartnerId}`,
};
