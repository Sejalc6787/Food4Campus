# Restaulab Backend Architecture

## Overview
This document describes the modular, scalable architecture implemented in the Restaulab Node.js backend.

## Architecture Principles
- **Modular Code Structure**: Features organized as independent modules
- **Unified Request/Response**: Consistent API response format
- **Centralized Logging**: Structured logging with request tracing
- **Error Handling**: Custom error classes with proper HTTP codes
- **Type Safety**: Full TypeScript with Zod validation

## Directory Structure

```
src/
├── index.ts                     # App entry point
├── config/
│   ├── env.ts                   # Environment configuration (Zod validated)
│   ├── tenant.resolver.ts       # Multi-tenant middleware
│   ├── tenants/                 # Tenant configurations
│   └── whitelabel.types.ts      # White-label type definitions
│
├── shared/                      # Shared infrastructure
│   ├── index.ts                 # Barrel export
│   ├── base/
│   │   ├── base.service.ts      # Base service class
│   │   └── base.controller.ts   # Base controller class
│   ├── errors/
│   │   └── app-errors.ts        # Custom error classes
│   ├── middleware/
│   │   ├── error-handler.middleware.ts  # Global error handler
│   │   └── request-logger.middleware.ts # Request logging
│   └── utils/
│       ├── logger.ts            # Pino logger configuration
│       └── response.ts          # Response builder utility
│
├── routes/                      # Route definitions
│   ├── admin.routes.ts
│   ├── auth.routes.ts
│   ├── kitchen.routes.ts
│   ├── menu.routes.ts
│   ├── order.routes.ts
│   ├── restaurant.routes.ts
│   └── tenant.routes.ts
│
└── middleware/                  # Legacy middleware (to migrate)
    └── errorHandler.ts
```

## Key Components

### 1. Unified Response Format
All API responses follow this structure:

```typescript
interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  timestamp: string;
  requestId?: string;
}
```

Usage with ResponseBuilder:
```typescript
// Success response
ResponseBuilder.success(res, data, 'Items retrieved successfully');

// Paginated response
ResponseBuilder.paginated(res, items, { page: 1, limit: 10, total: 100 });

// Created response (201)
ResponseBuilder.created(res, newItem, 'Item created');

// Error responses
ResponseBuilder.badRequest(res, 'Invalid input', errors);
ResponseBuilder.unauthorized(res, 'Token expired');
ResponseBuilder.notFound(res, 'Restaurant not found');
ResponseBuilder.validationError(res, { email: ['Invalid email format'] });
```

### 2. Custom Error Classes
Located in `shared/errors/app-errors.ts`:

```typescript
// Available error classes
throw new BadRequestError('Invalid data', { field: ['error'] });
throw new UnauthorizedError('Invalid token');
throw new ForbiddenError('Access denied');
throw new NotFoundError('Restaurant not found');
throw new ConflictError('Email already exists');
throw new ValidationError({ email: ['Invalid format'] });
throw new RateLimitError('Too many requests');
throw new InternalError('Database connection failed');
throw new DatabaseError('Query timeout');
throw new ExternalServiceError('PaymentGateway', 'Connection refused');
```

### 3. Request Logging
Every request gets a unique ID for tracing:

```typescript
// Automatically added by middleware
req.requestId  // UUID for request tracing
req.log        // Child logger with request context

// Log output example
{
  "level": "info",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "tenantId": "tasty-bites",
  "method": "POST",
  "url": "/api/v1/orders",
  "duration": "45ms"
}
```

### 4. Structured Logging with Pino
Logger utility in `shared/utils/logger.ts`:

```typescript
import { log } from '../shared/index.js';

log.info('Order created', { orderId: '123', amount: 500 });
log.warn('Slow query detected', { query: 'SELECT...', duration: 1200 });
log.error('Payment failed', error, { orderId: '123' });
```

### 5. Base Classes
Extend for consistent behavior:

```typescript
// Service base class
class OrderService extends BaseService {
  constructor() {
    super('OrderService');
  }

  async createOrder(data: CreateOrderDTO) {
    this.logInfo('Creating order', { data });
    // ... implementation
  }
}

// Controller base class
class OrderController extends BaseController {
  constructor() {
    super('OrderController');
  }

  async create(req: Request, res: Response) {
    this.logAction(req, 'createOrder');
    const order = await orderService.createOrder(req.body);
    return this.created(res, order, 'Order placed successfully');
  }
}
```

### 6. Async Handler Wrapper
Catch async errors automatically:

```typescript
import { asyncHandler } from '../shared/index.js';

router.post('/', asyncHandler(async (req, res) => {
  // If this throws, it's caught by global error handler
  const order = await orderService.create(req.body);
  ResponseBuilder.created(res, order);
}));
```

## Request Flow

```
Request
  ↓
requestIdMiddleware (attach UUID)
  ↓
requestLoggingMiddleware (log request)
  ↓
tenantMiddleware (resolve tenant)
  ↓
Route Handler (business logic)
  ↓
ResponseBuilder (format response)
  ↓
requestLoggingMiddleware (log response)
  ↓
Response

On Error:
  ↓
globalErrorHandler (catch, log, format)
  ↓
Response
```

## Module Structure (Future)
As the codebase grows, organize into feature modules:

```
src/
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.routes.ts
│   │   ├── auth.dto.ts
│   │   └── auth.validator.ts
│   │
│   ├── orders/
│   │   ├── orders.controller.ts
│   │   ├── orders.service.ts
│   │   ├── orders.routes.ts
│   │   ├── orders.dto.ts
│   │   └── orders.validator.ts
│   │
│   └── restaurants/
│       ├── restaurants.controller.ts
│       ├── restaurants.service.ts
│       └── ...
│
└── shared/
    └── (as above)
```

## Environment Variables
All config via `src/config/env.ts` with Zod validation:

```bash
NODE_ENV=development
PORT=3001
HOST=localhost
DATABASE_URL=postgresql://...
CORS_ORIGINS=http://localhost:3000
API_PREFIX=/api/v1
JWT_SECRET=your-secret
JWT_EXPIRES_IN=7d
LOG_LEVEL=debug
```

## Dependencies
Key packages:
- `express` ^5.0.1 - Web framework
- `pino` + `pino-pretty` - Logging
- `zod` - Validation & parsing
- `helmet` - Security headers
- `cors` - CORS handling
- `uuid` - Request ID generation
- `typescript` ^5.7 - Type safety

## Adding a New Module

1. Create directory: `src/modules/feature/`
2. Create files:
   - `feature.routes.ts` - Route definitions
   - `feature.controller.ts` - Request handlers (extend BaseController)
   - `feature.service.ts` - Business logic (extend BaseService)
   - `feature.dto.ts` - Data transfer objects with Zod schemas
3. Register routes in `src/index.ts`
4. Add to `modules` list in root endpoint

## Testing
Use Vitest for unit and integration tests:

```typescript
import { describe, it, expect } from 'vitest';
import { ResponseBuilder } from '../shared/utils/response';

describe('ResponseBuilder', () => {
  it('should format success response correctly', () => {
    // ... test implementation
  });
});
```
