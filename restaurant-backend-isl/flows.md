# Backend API — Service Flows

> Complete API flows for all roles: **Customer**, **Kitchen Staff**, **Admin**, and **Delivery Partner**.
> Includes endpoints, request/response schemas, and business logic.

---

## 🎭 Roles & Authentication

| Role | Auth Method | Token Type | Expiry |
|------|-------------|------------|--------|
| **Customer** | Phone + OTP | JWT | 30 days |
| **Kitchen Staff** | Restaurant ID + Password | JWT | 12 hours |
| **Store Manager** | Email + Password | JWT | 24 hours |
| **Super Admin** | Email + Password + MFA | JWT | 8 hours |
| **Delivery Partner** | Phone + OTP | JWT | 7 days |

---

## 📡 API Route Structure

```
/api/v1
├── /auth
│   ├── POST /send-otp
│   ├── POST /verify-otp
│   ├── POST /register
│   ├── POST /kitchen/login
│   ├── POST /admin/login
│   ├── POST /delivery/login
│   ├── POST /refresh
│   └── POST /logout
│
├── /tenant
│   └── GET /config
│
├── /restaurants
│   ├── GET /
│   ├── GET /:id
│   ├── GET /:id/menu
│   ├── GET /:id/reviews
│   └── GET /search
│
├── /menu
│   ├── GET /categories
│   ├── GET /items/:id
│   └── GET /items/:id/addons
│
├── /cart
│   ├── GET /
│   ├── POST /items
│   ├── PATCH /items/:id
│   ├── DELETE /items/:id
│   ├── POST /coupon
│   └── DELETE /coupon
│
├── /orders
│   ├── GET /
│   ├── GET /:id
│   ├── POST /
│   ├── GET /:id/track
│   ├── POST /:id/cancel
│   ├── GET /:id/invoice
│   └── POST /:id/review
│
├── /user
│   ├── GET /profile
│   ├── PATCH /profile
│   ├── GET /addresses
│   ├── POST /addresses
│   ├── PUT /addresses/:id
│   ├── DELETE /addresses/:id
│   └── GET /favorites
│
├── /kitchen
│   ├── GET /orders
│   ├── PATCH /orders/:id/status
│   ├── GET /menu
│   ├── POST /menu/items
│   ├── PUT /menu/items/:id
│   ├── PATCH /menu/items/:id/stock
│   ├── GET /stock
│   ├── PATCH /stock/:id
│   ├── GET /insights
│   └── POST /busy-mode
│
├── /admin
│   ├── GET /dashboard
│   ├── GET /restaurants
│   ├── POST /restaurants
│   ├── PUT /restaurants/:id
│   ├── PATCH /restaurants/:id/status
│   ├── GET /users
│   ├── POST /users
│   ├── PUT /users/:id
│   ├── DELETE /users/:id
│   ├── GET /categories
│   ├── POST /categories
│   ├── PUT /categories/:id
│   ├── DELETE /categories/:id
│   ├── GET /promotions
│   ├── POST /promotions
│   ├── PUT /promotions/:id
│   ├── GET /reviews
│   ├── PATCH /reviews/:id/status
│   ├── POST /reviews/:id/respond
│   ├── GET /analytics/*
│   └── GET /geo-fencing/zones
│
├── /delivery
│   ├── GET /profile
│   ├── PATCH /profile
│   ├── POST /status
│   ├── GET /orders/available
│   ├── POST /orders/:id/accept
│   ├── POST /orders/:id/reject
│   ├── PATCH /orders/:id/status
│   ├── POST /orders/:id/complete
│   ├── GET /earnings
│   └── GET /history
│
└── /payments
    ├── POST /initiate
    ├── POST /verify
    └── GET /methods
```

---

## 🔄 Flow 1: Customer Authentication

### 1.1 Send OTP

```
POST /api/v1/auth/send-otp

Request:
{
  "phone": "+919876543210",
  "countryCode": "IN"
}

Response (200):
{
  "success": true,
  "data": {
    "otpSent": true,
    "expiresIn": 300,
    "isNewUser": false
  }
}

Response (429):
{
  "success": false,
  "error": "Too many OTP requests. Try again in 60 seconds."
}
```

**Business Logic:**
1. Validate phone number format
2. Check rate limit (max 3 OTPs per 5 minutes)
3. Generate 6-digit OTP
4. Store OTP with TTL (5 minutes)
5. Send SMS via provider (Twilio, MSG91)
6. Check if user exists → set `isNewUser`

---

### 1.2 Verify OTP

```
POST /api/v1/auth/verify-otp

Request:
{
  "phone": "+919876543210",
  "otp": "123456"
}

Response (200) — Existing User:
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "dGhpcyBpcyBhIHJlZnJlc2g...",
    "user": {
      "id": "usr_abc123",
      "name": "Rahul Sharma",
      "phone": "+919876543210",
      "email": "rahul@example.com"
    },
    "isNewUser": false
  }
}

Response (200) — New User:
{
  "success": true,
  "data": {
    "tempToken": "temp_xyz789",
    "isNewUser": true
  }
}

Response (401):
{
  "success": false,
  "error": "Invalid or expired OTP"
}
```

**Business Logic:**
1. Retrieve stored OTP for phone
2. Compare with submitted OTP
3. If invalid/expired → 401
4. If user exists → Generate JWT, return tokens
5. If new user → Generate temp token for registration

---

### 1.3 Register New User

```
POST /api/v1/auth/register

Headers:
Authorization: Bearer <temp_token>

Request:
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "marketingConsent": true
}

Response (201):
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "dGhpcyBpcyBhIHJlZnJlc2g...",
    "user": {
      "id": "usr_abc123",
      "name": "Rahul Sharma",
      "phone": "+919876543210",
      "email": "rahul@example.com"
    }
  }
}
```

---

## 🔄 Flow 2: Restaurant Discovery

### 2.1 Get Nearby Restaurants

```
GET /api/v1/restaurants?lat=12.9716&lng=77.5946&radius=5

Response (200):
{
  "success": true,
  "data": {
    "restaurants": [
      {
        "id": "rest_001",
        "name": "Elato Main",
        "slug": "elato-main",
        "image": "https://cdn.../elato-main.jpg",
        "cuisines": ["North Indian", "Biryani"],
        "rating": 4.5,
        "reviewCount": 567,
        "deliveryTime": { "min": 25, "max": 35 },
        "distance": 2.3,
        "deliveryFee": 30,
        "minOrder": 199,
        "isOpen": true,
        "offers": ["50% OFF up to ₹100"]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45
    }
  }
}
```

### 2.2 Get Restaurant Detail

```
GET /api/v1/restaurants/:id

Response (200):
{
  "success": true,
  "data": {
    "id": "rest_001",
    "name": "Elato Main",
    "description": "Authentic North Indian cuisine...",
    "image": "https://cdn.../elato-main.jpg",
    "coverImage": "https://cdn.../elato-cover.jpg",
    "cuisines": ["North Indian", "Biryani", "Chinese"],
    "rating": 4.5,
    "reviewCount": 567,
    "deliveryTime": { "min": 25, "max": 35 },
    "distance": 2.3,
    "deliveryFee": 30,
    "minOrder": 199,
    "address": {
      "line1": "123 MG Road",
      "city": "Bangalore",
      "pincode": "560001"
    },
    "location": { "lat": 12.9716, "lng": 77.5946 },
    "operatingHours": {
      "monday": { "open": "10:00", "close": "22:00" },
      "tuesday": { "open": "10:00", "close": "22:00" }
    },
    "isOpen": true,
    "isBusy": false,
    "busyExtraTime": 0,
    "features": {
      "dineIn": true,
      "delivery": true,
      "takeout": true
    }
  }
}
```

### 2.3 Get Restaurant Menu

```
GET /api/v1/restaurants/:id/menu

Response (200):
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "cat_001",
        "name": "Starters",
        "items": [
          {
            "id": "item_001",
            "name": "Paneer Tikka",
            "description": "Marinated cottage cheese grilled to perfection",
            "image": "https://cdn.../paneer-tikka.jpg",
            "price": 249,
            "originalPrice": 299,
            "discount": 17,
            "dietary": ["vegetarian"],
            "allergens": ["dairy"],
            "spiceLevel": 2,
            "prepTime": 15,
            "inStock": true,
            "isBestseller": true,
            "hasAddons": true,
            "servingSizes": [
              { "name": "Half", "price": 149 },
              { "name": "Full", "price": 249 }
            ]
          }
        ]
      }
    ]
  }
}
```

---

## 🔄 Flow 3: Cart & Checkout

### 3.1 Add to Cart

```
POST /api/v1/cart/items

Request:
{
  "itemId": "item_001",
  "quantity": 2,
  "servingSize": "Full",
  "addons": [
    { "id": "addon_001", "quantity": 1 }
  ],
  "specialInstructions": "Extra spicy please"
}

Response (201):
{
  "success": true,
  "data": {
    "cart": {
      "id": "cart_abc",
      "restaurantId": "rest_001",
      "restaurantName": "Elato Main",
      "items": [...],
      "itemTotal": 498,
      "deliveryFee": 30,
      "taxes": 25,
      "discount": 0,
      "grandTotal": 553
    }
  }
}
```

### 3.2 Apply Coupon

```
POST /api/v1/cart/coupon

Request:
{
  "code": "WELCOME50"
}

Response (200):
{
  "success": true,
  "data": {
    "coupon": {
      "code": "WELCOME50",
      "description": "50% off up to ₹100",
      "discountType": "percentage",
      "discountValue": 50,
      "maxDiscount": 100,
      "appliedDiscount": 100
    },
    "cart": {
      "itemTotal": 498,
      "deliveryFee": 30,
      "taxes": 25,
      "discount": 100,
      "grandTotal": 453
    }
  }
}

Response (400):
{
  "success": false,
  "error": "Coupon not valid for this order",
  "details": {
    "reason": "MIN_ORDER_NOT_MET",
    "required": 599,
    "current": 498
  }
}
```

### 3.3 Create Order

```
POST /api/v1/orders

Request:
{
  "cartId": "cart_abc",
  "addressId": "addr_001",
  "paymentMethod": "upi",
  "deliveryInstructions": "Leave at door",
  "tip": 30
}

Response (201):
{
  "success": true,
  "data": {
    "order": {
      "id": "ord_xyz789",
      "status": "pending_payment",
      "restaurant": {
        "id": "rest_001",
        "name": "Elato Main"
      },
      "items": [...],
      "address": {...},
      "payment": {
        "method": "upi",
        "status": "pending",
        "amount": 483
      },
      "delivery": {
        "estimatedTime": { "min": 25, "max": 35 },
        "fee": 30,
        "tip": 30
      },
      "pricing": {
        "itemTotal": 498,
        "deliveryFee": 30,
        "taxes": 25,
        "discount": 100,
        "tip": 30,
        "grandTotal": 483
      }
    },
    "paymentIntent": {
      "id": "pi_abc123",
      "clientSecret": "pi_abc123_secret_xyz",
      "upiLink": "upi://pay?pa=elato@ybl&pn=Elato&am=483"
    }
  }
}
```

---

## 🔄 Flow 4: Kitchen Operations

### 4.1 Get Kitchen Orders

```
GET /api/v1/kitchen/orders?status=new,preparing,ready

Headers:
Authorization: Bearer <kitchen_token>
x-tenant-id: elato

Response (200):
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": "ord_xyz789",
        "orderNumber": 1042,
        "status": "new",
        "type": "delivery",
        "placedAt": "2026-02-07T12:30:00Z",
        "waitTime": 120,
        "customer": {
          "name": "Rahul S.",
          "phone": "+91****3210"
        },
        "items": [
          {
            "id": "item_001",
            "name": "Paneer Tikka",
            "quantity": 2,
            "servingSize": "Full",
            "addons": ["Extra Cheese"],
            "specialInstructions": "Extra spicy",
            "allergens": ["dairy"]
          }
        ],
        "specialInstructions": "Ring the bell twice",
        "hasAllergens": true
      }
    ],
    "stats": {
      "new": 5,
      "preparing": 3,
      "ready": 2
    }
  }
}
```

### 4.2 Update Order Status

```
PATCH /api/v1/kitchen/orders/:id/status

Request:
{
  "status": "preparing",
  "estimatedMinutes": 15
}

Response (200):
{
  "success": true,
  "data": {
    "order": {
      "id": "ord_xyz789",
      "status": "preparing",
      "statusHistory": [
        { "status": "placed", "at": "2026-02-07T12:30:00Z" },
        { "status": "accepted", "at": "2026-02-07T12:32:00Z" },
        { "status": "preparing", "at": "2026-02-07T12:32:30Z" }
      ],
      "estimatedReadyAt": "2026-02-07T12:47:30Z"
    }
  }
}
```

**Valid Status Transitions:**
```
placed → accepted → preparing → ready → picked_up → delivered
                 ↘ cancelled (with reason)
```

---

## 🔄 Flow 5: Delivery Partner Operations

### 5.1 Go Online/Offline

```
POST /api/v1/delivery/status

Request:
{
  "status": "online",
  "location": { "lat": 12.9716, "lng": 77.5946 }
}

Response (200):
{
  "success": true,
  "data": {
    "status": "online",
    "availableOrders": 3
  }
}
```

### 5.2 Get Available Orders

```
GET /api/v1/delivery/orders/available

Response (200):
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": "ord_xyz789",
        "restaurant": {
          "name": "Elato Main",
          "address": "123 MG Road",
          "location": { "lat": 12.9716, "lng": 77.5946 }
        },
        "customer": {
          "address": "456 Residency Road",
          "location": { "lat": 12.9750, "lng": 77.6000 }
        },
        "pickupDistance": 1.2,
        "deliveryDistance": 2.5,
        "totalDistance": 3.7,
        "estimatedEarnings": 45,
        "itemCount": 3,
        "paymentMethod": "online",
        "expiresIn": 60
      }
    ]
  }
}
```

### 5.3 Accept Order

```
POST /api/v1/delivery/orders/:id/accept

Response (200):
{
  "success": true,
  "data": {
    "order": {
      "id": "ord_xyz789",
      "status": "assigned",
      "restaurant": {
        "name": "Elato Main",
        "address": "123 MG Road, Bangalore",
        "phone": "+919876543210",
        "location": { "lat": 12.9716, "lng": 77.5946 }
      },
      "customer": {
        "name": "Rahul S.",
        "address": "456 Residency Road, Apt 12",
        "phone": "+91****3210",
        "location": { "lat": 12.9750, "lng": 77.6000 }
      },
      "items": [
        { "name": "Paneer Tikka", "quantity": 2 },
        { "name": "Butter Naan", "quantity": 4 }
      ],
      "payment": {
        "method": "online",
        "collected": true,
        "amount": 483
      },
      "deliveryInstructions": "Ring the bell twice"
    }
  }
}
```

### 5.4 Update Delivery Status

```
PATCH /api/v1/delivery/orders/:id/status

Request:
{
  "status": "picked_up",
  "location": { "lat": 12.9716, "lng": 77.5946 }
}

Response (200):
{
  "success": true,
  "data": {
    "order": {
      "id": "ord_xyz789",
      "status": "picked_up",
      "pickedUpAt": "2026-02-07T12:50:00Z"
    }
  }
}
```

### 5.5 Complete Delivery

```
POST /api/v1/delivery/orders/:id/complete

Request:
{
  "otp": "1234",
  "photo": "data:image/jpeg;base64,..."
}

Response (200):
{
  "success": true,
  "data": {
    "order": {
      "id": "ord_xyz789",
      "status": "delivered",
      "deliveredAt": "2026-02-07T13:05:00Z"
    },
    "earnings": {
      "base": 30,
      "distance": 10,
      "tip": 30,
      "total": 70
    }
  }
}
```

### 5.6 Get Earnings

```
GET /api/v1/delivery/earnings?period=today

Response (200):
{
  "success": true,
  "data": {
    "period": "today",
    "summary": {
      "deliveries": 8,
      "distance": 32.5,
      "onlineHours": 6.5,
      "earnings": {
        "base": 240,
        "distance": 85,
        "tips": 120,
        "incentives": 50,
        "total": 495
      }
    },
    "deliveries": [
      {
        "orderId": "ord_xyz789",
        "completedAt": "2026-02-07T13:05:00Z",
        "restaurant": "Elato Main",
        "earnings": 70
      }
    ]
  }
}
```

---

## 🔄 Flow 6: Admin Operations

### 6.1 Dashboard KPIs

```
GET /api/v1/admin/dashboard?period=today

Response (200):
{
  "success": true,
  "data": {
    "kpis": {
      "orders": { "value": 1234, "change": 12 },
      "revenue": { "value": 456789, "change": 8 },
      "aov": { "value": 370, "change": 5 },
      "activeRestaurants": { "value": 23, "change": 0 },
      "activeCustomers": { "value": 890, "change": 15 },
      "satisfaction": { "value": 4.5, "change": 0.1 }
    },
    "alerts": [
      { "type": "review_flagged", "count": 3 },
      { "type": "restaurant_pending", "count": 2 }
    ]
  }
}
```

### 6.2 Create Restaurant

```
POST /api/v1/admin/restaurants

Request:
{
  "name": "Elato Express",
  "description": "Quick service restaurant",
  "cuisines": ["North Indian", "Fast Food"],
  "owner": {
    "name": "Vikram Singh",
    "phone": "+919876543210",
    "email": "vikram@example.com"
  },
  "address": {
    "line1": "789 Brigade Road",
    "city": "Bangalore",
    "pincode": "560001"
  },
  "location": { "lat": 12.9700, "lng": 77.6100 },
  "serviceRadius": 5,
  "operatingHours": {...},
  "deliveryFee": 30,
  "minOrder": 149,
  "taxId": "GSTIN123456789"
}

Response (201):
{
  "success": true,
  "data": {
    "restaurant": {
      "id": "rest_003",
      "name": "Elato Express",
      "status": "pending_verification",
      "createdAt": "2026-02-07T14:00:00Z"
    },
    "credentials": {
      "kitchenId": "ELATO003",
      "tempPassword": "xyz789abc"
    }
  }
}
```

---

## 🔌 WebSocket Events

### Order Channel

```typescript
// Server → Client
interface OrderNewEvent {
  event: 'order:new';
  data: Order;
}

interface OrderStatusEvent {
  event: 'order:status';
  data: {
    orderId: string;
    status: OrderStatus;
    eta?: number;
  };
}

interface OrderLocationEvent {
  event: 'order:location';
  data: {
    orderId: string;
    lat: number;
    lng: number;
    heading: number;
  };
}

// Client → Server
interface LocationUpdateEvent {
  event: 'location:update';
  data: {
    lat: number;
    lng: number;
    heading: number;
  };
}
```

### Channel Subscriptions

| Role | Channel | Events |
|------|---------|--------|
| Customer | `user:{userId}` | `order:status`, `order:location` |
| Kitchen | `kitchen:{restaurantId}` | `order:new`, `order:cancelled` |
| Delivery | `delivery:{partnerId}` | `order:assigned`, `order:cancelled` |
| Admin | `admin:{tenantId}` | `alert:*`, `stats:update` |

---

## 🗃️ Data Models

### Order Status Enum

```typescript
enum OrderStatus {
  PENDING_PAYMENT = 'pending_payment',
  PLACED = 'placed',
  ACCEPTED = 'accepted',
  PREPARING = 'preparing',
  READY = 'ready',
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}
```

### Payment Status Enum

```typescript
enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  REFUNDED = 'refunded'
}
```

---

## 🔐 Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| `AUTH_INVALID_OTP` | 401 | OTP invalid or expired |
| `AUTH_RATE_LIMITED` | 429 | Too many OTP requests |
| `CART_RESTAURANT_MISMATCH` | 400 | Adding item from different restaurant |
| `CART_ITEM_UNAVAILABLE` | 400 | Item out of stock |
| `ORDER_MIN_NOT_MET` | 400 | Order below minimum value |
| `COUPON_INVALID` | 400 | Coupon code invalid |
| `COUPON_EXPIRED` | 400 | Coupon expired |
| `COUPON_LIMIT_REACHED` | 400 | Coupon usage limit exceeded |
| `PAYMENT_FAILED` | 402 | Payment processing failed |
| `RESTAURANT_CLOSED` | 400 | Restaurant not accepting orders |
| `DELIVERY_UNAVAILABLE` | 400 | Address outside delivery zone |
