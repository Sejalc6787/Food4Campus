# 🍽️ Restaurant Backend API

A modern, production-ready Node.js backend API built with the latest technologies (2026).

## ✨ Features

- **Node.js 22+** - Latest LTS with cutting-edge features
- **TypeScript 5.7** - Type-safe code with latest TypeScript features
- **Express 5** - Fast, minimal web framework
- **ESM Modules** - Native ES modules support
- **Zod** - Runtime type validation and schema validation
- **Security** - Helmet for security headers, CORS configuration
- **Hot Reload** - Development server with tsx watch mode
- **Code Quality** - ESLint 9 (flat config), Prettier
- **Testing** - Vitest for blazing fast unit tests
- **Environment Validation** - Zod-based env validation

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| Runtime | Node.js 22+ |
| Language | TypeScript 5.7 |
| Framework | Express 5 |
| Validation | Zod 3.24 |
| Security | Helmet 8, CORS |
| Logging | Morgan |
| Dev Tools | tsx, ESLint 9, Prettier |
| Testing | Vitest 2 |

## 📋 Prerequisites

- **Node.js** >= 22.0.0 (Latest LTS)
- **npm** >= 10.0.0
- **TypeScript** >= 5.7

Check your versions:
```bash
node --version
npm --version
```

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Setup environment
```bash
cp .env.example .env
```

Edit `.env` with your configuration.

### 3. Run development server
```bash
npm run dev
```

Server will start at `http://localhost:3001` 🎉

## 📝 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Lint code with ESLint |
| `npm run format` | Format code with Prettier |
| `npm test` | Run tests with Vitest |
| `npm run type-check` | Check TypeScript types |

## 🌐 API Endpoints

### System
- `GET /` - API information
- `GET /health` - Health check
- `GET /ready` - Readiness probe

### Restaurants
- `GET /api/v1/restaurants` - Get all restaurants (supports filtering)
- `GET /api/v1/restaurants/:id` - Get restaurant by ID
- `POST /api/v1/restaurants` - Create new restaurant
- `PATCH /api/v1/restaurants/:id` - Update restaurant
- `DELETE /api/v1/restaurants/:id` - Delete restaurant

### Query Parameters
```
GET /api/v1/restaurants?cuisine=Italian&minRating=4.5
```

### Example Request
```bash
curl -X POST http://localhost:3001/api/v1/restaurants \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bella Italia",
    "cuisine": "Italian",
    "rating": 4.5,
    "deliveryTime": "30-40 min",
    "address": "123 Main St",
    "phone": "+1-555-0100",
    "email": "info@bellaitalia.com"
  }'
```

## 📁 Project Structure

```
restaurant-backend-isl/
├── src/
│   ├── config/
│   │   └── env.ts              # Environment configuration with Zod validation
│   ├── middleware/
│   │   └── errorHandler.ts     # Centralized error handling
│   ├── routes/
│   │   └── restaurant.routes.ts # Restaurant API routes
│   └── index.ts                # Application entry point
├── dist/                       # Compiled output (generated)
├── .env.example                # Environment template
├── .gitignore
├── package.json
├── tsconfig.json               # TypeScript config (NodeNext)
├── eslint.config.js            # ESLint 9 flat config
├── .prettierrc                 # Prettier config
├── vitest.config.ts            # Vitest config
└── README.md
```

## 🔒 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3001` |
| `HOST` | Server host | `localhost` |
| `DATABASE_URL` | Database connection | - |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000` |
| `API_PREFIX` | API route prefix | `/api/v1` |
| `JWT_SECRET` | JWT secret key | - |
| `LOG_LEVEL` | Logging level | `info` |

## 🧪 Testing

Run tests:
```bash
npm test
```

Run tests with coverage:
```bash
npm test -- --coverage
```

## 🚢 Production Deployment

### Build
```bash
npm run build
```

### Start
```bash
NODE_ENV=production npm start
```

### Docker (Optional)
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

## 🔧 Configuration

### TypeScript
- Target: ES2024
- Module: NodeNext (native ESM)
- Strict mode enabled
- Path aliases supported (`@/*`)

### ESLint
- ESLint 9 with flat config
- TypeScript ESLint rules
- Auto-fix on save (recommended)

### Security
- Helmet for security headers
- CORS configuration
- Request size limits
- Rate limiting ready

## 📚 Best Practices

✅ Type-safe with TypeScript  
✅ Runtime validation with Zod  
✅ Error handling middleware  
✅ Environment validation  
✅ Graceful shutdown  
✅ Health checks  
✅ Security headers  
✅ Structured logging  
✅ Code formatting  
✅ Git hooks ready  

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

ISC

## 🆘 Troubleshooting

### Port already in use
```bash
lsof -ti:3001 | xargs kill -9
```

### Module not found
```bash
rm -rf node_modules package-lock.json
npm install
```

### TypeScript errors
```bash
npm run type-check
```

---

Built with ❤️ using Node.js 22 & TypeScript 5.7
# restaurant-backend-isl
