# SwipeAlpha API Documentation

## Overview

The SwipeAlpha API provides a comprehensive set of endpoints for a TikTok-style crypto trading social platform with Extended.finance integration. The API is built with Express.js and uses JWT authentication.

## Base URL

- **Development**: `http://localhost:3000/api`
- **Production**: `https://api.swipealpha.com/api`

## Authentication

Most endpoints require authentication using JWT Bearer tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Swagger Documentation

Interactive API documentation is available at:
- **Development**: `http://localhost:3000/api-docs`
- **Production**: `https://api.swipealpha.com/api-docs`

## API Endpoints

### Authentication

#### POST /auth/request-otp
Send a one-time password (OTP) to the user's email for authentication.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent to your email for login",
  "isNewUser": false
}
```

#### POST /auth/verify-otp
Verify the OTP and either log in existing user or create new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "username": "johndoe",
      "displayName": "John Doe",
      "email": "user@example.com",
      "avatar": "https://example.com/avatar.jpg",
      "verified": true,
      "bio": "Crypto trader and content creator",
      "totalPnl": 1500.50,
      "winRate": 0.75,
      "totalTrades": 100,
      "followers": 1000,
      "following": 500,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### GET /auth/me
Get current user profile (requires authentication).

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      // User object as above
    }
  }
}
```

#### PUT /auth/profile
Update user profile (requires authentication).

**Request Body:**
```json
{
  "username": "newusername",
  "displayName": "John Doe",
  "bio": "Updated bio",
  "avatar": "https://example.com/new-avatar.jpg"
}
```

### Users

#### GET /users
Get all users with pagination and search.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 50)
- `search` (optional): Search term for username or display name

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "username": "johndoe",
        "displayName": "John Doe",
        "avatar": "https://example.com/avatar.jpg",
        "verified": true,
        "bio": "Crypto trader",
        "totalPnl": 1500.50,
        "winRate": 0.75,
        "totalTrades": 100,
        "followers": 1000,
        "following": 500,
        "isFollowing": false,
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

#### GET /users/{id}
Get user by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      // User object with isFollowing field
    }
  }
}
```

#### POST /users/{id}/follow
Follow a user (requires authentication).

**Response:**
```json
{
  "success": true,
  "message": "User followed successfully"
}
```

#### DELETE /users/{id}/follow
Unfollow a user (requires authentication).

**Response:**
```json
{
  "success": true,
  "message": "User unfollowed successfully"
}
```

### Posts

#### GET /posts
Get all posts with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 50)
- `userId` (optional): Filter posts by user ID

**Response:**
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "userId": "123e4567-e89b-12d3-a456-426614174000",
        "user": {
          "id": "123e4567-e89b-12d3-a456-426614174000",
          "username": "johndoe",
          "displayName": "John Doe",
          "avatar": "https://example.com/avatar.jpg",
          "verified": true
        },
        "videoUrl": "https://example.com/video.mp4",
        "thumbnail": "https://example.com/thumbnail.jpg",
        "description": "Great trade setup!",
        "hashtags": ["BTC", "trading", "crypto"],
        "likesCount": 150,
        "commentsCount": 25,
        "sharesCount": 10,
        "isLiked": false,
        "isFollowing": true,
        "trade": {
          "symbol": "BTC-USD",
          "direction": "LONG",
          "entryPrice": 42000,
          "currentPrice": 42500,
          "pnl": 500,
          "pnlPercentage": 1.19,
          "positionSize": 0.1,
          "leverage": 10,
          "timeframe": "1H",
          "strategy": "Breakout",
          "stopLoss": 41000,
          "takeProfit": 44000,
          "status": "OPEN"
        },
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

#### POST /posts
Create a new post (requires authentication).

**Request Body:**
```json
{
  "description": "Great trade setup!",
  "hashtags": ["BTC", "trading", "crypto"],
  "videoUrl": "https://example.com/video.mp4",
  "thumbnail": "https://example.com/thumbnail.jpg",
  "trade": {
    "symbol": "BTC-USD",
    "direction": "LONG",
    "entryPrice": 42000,
    "positionSize": 0.1,
    "leverage": 10,
    "timeframe": "1H",
    "strategy": "Breakout",
    "stopLoss": 41000,
    "takeProfit": 44000
  }
}
```

#### GET /posts/{id}
Get post by ID.

#### PUT /posts/{id}
Update post (requires authentication, owner only).

#### DELETE /posts/{id}
Delete post (requires authentication, owner only).

#### POST /posts/{id}/like
Like a post (requires authentication).

#### DELETE /posts/{id}/like
Unlike a post (requires authentication).

### Comments

#### GET /posts/{id}/comments
Get comments for a post.

#### POST /posts/{id}/comments
Add a comment to a post (requires authentication).

**Request Body:**
```json
{
  "content": "Great analysis!"
}
```

#### PUT /comments/{id}
Update a comment (requires authentication, owner only).

#### DELETE /comments/{id}
Delete a comment (requires authentication, owner only).

### Trades

#### GET /trades
Get user's trading history (requires authentication).

#### POST /trades
Create a new trade (requires authentication).

#### GET /trades/{id}
Get trade by ID.

#### PUT /trades/{id}
Update trade (requires authentication, owner only).

#### DELETE /trades/{id}
Delete trade (requires authentication, owner only).

### Portfolio

#### GET /portfolio
Get user's portfolio (requires authentication).

#### GET /portfolio/performance
Get portfolio performance metrics (requires authentication).

#### GET /portfolio/positions
Get current positions (requires authentication).

### Notifications

#### GET /notifications
Get user's notifications (requires authentication).

#### PUT /notifications/{id}/read
Mark notification as read (requires authentication).

#### DELETE /notifications/{id}
Delete notification (requires authentication).

### Search

#### GET /search
Search across users, posts, and trades.

**Query Parameters:**
- `q` (required): Search query
- `type` (optional): Type to search (users, posts, trades)
- `page` (optional): Page number
- `limit` (optional): Items per page

### Upload

#### POST /upload/image
Upload an image.

#### POST /upload/video
Upload a video.

### Settings

#### GET /settings
Get user settings (requires authentication).

#### PUT /settings
Update user settings (requires authentication).

### Extended.finance Integration

#### Market Information

##### GET /extended/markets
Get available markets.

**Query Parameters:**
- `market` (optional): Filter by specific markets

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "name": "BTC-USD",
      "assetName": "BTC",
      "assetPrecision": 6,
      "collateralAssetName": "USD",
      "collateralAssetPrecision": 6,
      "active": true,
      "status": "ACTIVE",
      "marketStats": {
        "dailyVolume": "39659164065",
        "lastPrice": "42000",
        "askPrice": "42005",
        "bidPrice": "39998"
      }
    }
  ]
}
```

##### GET /extended/markets/{market}/stats
Get market statistics.

##### GET /extended/markets/{market}/orderbook
Get order book for a market.

##### GET /extended/markets/{market}/trades
Get recent trades for a market.

##### GET /extended/markets/{market}/candles/{candleType}
Get candles for a market.

**Query Parameters:**
- `interval` (required): Time interval
- `limit` (optional): Number of candles (default: 100)
- `endTime` (optional): End timestamp

#### Account Management

##### GET /extended/account/balance
Get account balance (requires authentication).

**Response:**
```json
{
  "success": true,
  "data": {
    "collateralName": "USD",
    "balance": "10000",
    "equity": "10500",
    "availableForTrade": "8000",
    "unrealisedPnl": "500"
  }
}
```

##### GET /extended/account/positions
Get open positions (requires authentication).

**Query Parameters:**
- `market` (optional): Filter by market
- `side` (optional): Filter by side (LONG, SHORT)

##### GET /extended/account/orders
Get open orders (requires authentication).

**Query Parameters:**
- `market` (optional): Filter by market
- `type` (optional): Filter by order type
- `side` (optional): Filter by side

##### POST /extended/account/orders
Create or edit order (requires authentication).

**Request Body:**
```json
{
  "market": "BTC-USD",
  "type": "LIMIT",
  "side": "BUY",
  "qty": "0.1",
  "price": "42000",
  "timeInForce": "GTT",
  "expiryEpochMillis": 1701563440000,
  "reduceOnly": false,
  "postOnly": false,
  "selfTradeProtectionLevel": "ACCOUNT"
}
```

##### DELETE /extended/account/orders/{orderId}
Cancel order by ID (requires authentication).

##### GET /extended/account/leverage
Get current leverage (requires authentication).

##### PATCH /extended/account/leverage
Update leverage (requires authentication).

**Request Body:**
```json
{
  "market": "BTC-USD",
  "leverage": "10"
}
```

##### GET /extended/account/fees
Get fees (requires authentication).

#### WebSocket Connections

##### GET /extended/ws/orderbook/{market}
Get WebSocket connection info for order book.

##### GET /extended/ws/trades/{market}
Get WebSocket connection info for trades.

##### GET /extended/ws/account
Get WebSocket connection info for account updates.

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message"
}
```

Common HTTP status codes:
- `200`: Success
- `400`: Bad Request (validation error)
- `401`: Unauthorized (invalid or missing token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

## Rate Limiting

The API implements rate limiting:
- **Window**: 15 minutes
- **Limit**: 100 requests per IP address
- **Headers**: Rate limit information is included in response headers

## WebSocket Support

For real-time data, the API provides WebSocket endpoints for:
- Order book updates
- Trade notifications
- Account updates

WebSocket connections require authentication using the same JWT tokens.

## Extended.finance Integration Notes

The Extended.finance integration provides:
- Real-time market data
- Order management
- Position tracking
- Account balance monitoring
- WebSocket streams for live updates

**Important**: The Extended.finance integration requires proper Starknet signature generation for order creation. The current implementation includes placeholder signatures that should be replaced with proper cryptographic signing.

## Development Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp env.example .env
# Edit .env with your configuration
```

3. Start the development server:
```bash
npm run dev
```

4. Access Swagger documentation:
```
http://localhost:3000/api-docs
```

## Production Deployment

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

## Support

For API support and questions, contact:
- Email: support@swipealpha.com
- Documentation: https://api.swipealpha.com/api-docs
