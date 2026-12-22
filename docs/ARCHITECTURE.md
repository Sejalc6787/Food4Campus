# System Architecture & Workflow

This document outlines the architecture, module interactions, user roles, order lifecycle, and data synchronization for the food delivery platform (Zomato/Swiggy clone).

## 1. System Overview

The platform consists of four main layers:

1. **Backend API (Node.js/Express)**
   - Serves as the central source of truth.
   - Built with TypeScript, Prisma, PostgreSQL, and Socket.io for real-time events.
   - Handles tenant resolution, authentication, order processing, and payment webhooks.

2. **Web Dashboard (Next.js)**
   - A unified panel for Super Admins, Restaurant Owners, Managers, and Kitchen Staff.
   - Allows management of menus, dispatch, kitchen operations, users, and global settings.
   - Subscribes to Socket.io events for live dispatch and kitchen order updates.

3. **Consumer App (Flutter)**
   - End-user application for discovering restaurants, adding items to cart, placing orders, and tracking.
   - Connects to the backend REST API for data and Socket.io for live order tracking.

4. **Delivery Partner App (Flutter)**
   - App for field agents.
   - Handles assignment acceptance, pickup/delivery flows, and location tracking.

---

## 2. Module Interactions

- **Consumer -> Backend:** Places an order via REST API. Backend validates stock, pricing, and processes payment.
- **Backend -> Kitchen Web:** Once the order is confirmed/paid, the Backend emits an `order.created` Socket.io event to the specific `kitchen:{restaurantId}` room.
- **Kitchen Web -> Backend:** Kitchen staff review the order and hit the `Accept` or `Reject` API. If accepted, prep time is updated. When food is ready, they hit the `Ready` API.
- **Backend -> Delivery App:** When an order is preparing or ready, the backend triggers assignment logic and emits an `order.assigned` event to the `delivery:{deliveryId}` room.
- **Delivery App -> Backend:** The partner accepts the order, picks it up, and updates the status to `Delivered`.
- **Backend -> Consumer App:** Throughout this process, the backend emits status updates to `customer:{userId}`, ensuring the consumer tracking screen is always up to date.

---

## 3. User Roles & Permissions

The platform uses Role-Based Access Control (RBAC):

| Role | Scope | Key Permissions |
|---|---|---|
| **SUPER_ADMIN** | Global / Tenant-wide | Manages all restaurants, tenants, global settings, global dispatch, and payouts. |
| **ADMIN** | Tenant-wide | Manages all operations within a specific white-label tenant. |
| **RESTAURANT_OWNER** | Specific Restaurant | Manages restaurant profile, banking info, full menu, and views performance reports. |
| **RESTAURANT_MANAGER** | Specific Restaurant | Manages menu availability, handles kitchen board, and handles basic dispatch. |
| **KITCHEN_STAFF** | Specific Restaurant | Access restricted strictly to the Kitchen Live Board (accept/reject/mark ready). |
| **DELIVERY_PARTNER** | Mobile App | Field operations, receiving assignments, tracking earnings. |
| **CUSTOMER** | Mobile App | Placing orders, tracking orders, adding reviews. |

---

## 4. Order Lifecycle Workflow

1. **PENDING:** Consumer initiates checkout. Payment is pending.
2. **CONFIRMED:** Payment successful. Order is placed in the Kitchen Queue.
3. **PREPARING:** Kitchen staff accepts the order and specifies preparation time.
4. **READY:** Kitchen marks the order as ready for pickup.
5. **ASSIGNED:** (Internal state/Event) A delivery partner is assigned and accepts the task.
6. **OUT_FOR_DELIVERY:** Delivery partner has picked up the order and is en route.
7. **DELIVERED:** Order successfully handed over to the consumer.
8. **CANCELLED:** Cancelled by user, restaurant, or system (with reason).
9. **REFUNDED:** Post-cancellation or support-ticket resolution.

---

## 5. API & Data Synchronization (Real-Time)

The system transitions from purely HTTP-based polling to a **Real-Time Event Bus** using `Socket.io`.

### Typed Rooms
Clients join specific rooms upon authentication to ensure secure message routing:
- `tenant:{tenantId}`: For global tenant admins.
- `restaurant:{restaurantId}`: For restaurant managers/owners.
- `kitchen:{restaurantId}`: For kitchen displays to get instant order popups.
- `customer:{userId}`: For consumer live tracking.
- `delivery:{deliveryId}`: For field agent assignments.

### Key Events Emitted
- `order.created`: Broadcast to Kitchen and Admin.
- `order.accepted` / `order.preparing`: Broadcast to Consumer (ETA update) and Delivery assignment logic.
- `order.ready`: Broadcast to Consumer and Delivery Partner.
- `order.picked_up`: Broadcast to Consumer and Admin.
- `order.delivered`: Broadcast to Consumer and Admin.

By leveraging this architecture, the platform achieves the operational speed and reliability expected from modern food delivery aggregators like Zomato and Swiggy.
