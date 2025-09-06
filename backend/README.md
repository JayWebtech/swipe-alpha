# SwipeAlpha Backend API

A Node.js TypeScript backend for SwipeAlpha - TikTok for Crypto Trading platform.

## 🚀 Features

- **User Authentication**: JWT-based authentication with bcrypt password hashing
- **Trading Posts**: Create, read, update, delete trading posts with video content
- **Copy Trading**: Copy trades from other users with position sizing
- **Social Features**: Follow/unfollow users, like posts, comment system
- **Portfolio Management**: Track copied trades and performance metrics
- **Real-time Data**: Integration ready for Extended Finance API
- **File Upload**: Video and image upload support
- **Rate Limiting**: API rate limiting for security
- **PostgreSQL**: Robust database with proper indexing and relationships

## 🏗️ Architecture

```
backend/
├── src/
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Auth, validation, error handling
│   ├── models/          # Database models and queries
│   ├── routes/          # API route definitions
│   ├── services/        # Business logic
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions
│   └── scripts/         # Database migration and seeding
├── uploads/             # File upload directory
└── dist/               # Compiled JavaScript
```

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   PORT=3000
   NODE_ENV=development
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=swipealpha
   DB_USER=postgres
   DB_PASSWORD=your_password
   JWT_SECRET=your-super-secret-jwt-key
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create database
   createdb swipealpha
   
   # Run migrations
   npm run db:migrate
   
   # Seed with sample data (optional)
   npm run db:seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

## 📊 Database Schema

### Users Table
- `id` (UUID, Primary Key)
- `username` (VARCHAR, Unique)
- `display_name` (VARCHAR)
- `email` (VARCHAR, Unique)
- `password_hash` (VARCHAR)
- `avatar` (VARCHAR)
- `verified` (BOOLEAN)
- `bio` (TEXT)
- `total_pnl` (DECIMAL)
- `win_rate` (DECIMAL)
- `total_trades` (INTEGER)

### Trading Posts Table
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `video_url` (VARCHAR)
- `thumbnail` (VARCHAR)
- `description` (TEXT)
- `hashtags` (TEXT[])
- `likes_count` (INTEGER)
- `comments_count` (INTEGER)
- `shares_count` (INTEGER)

### Trades Table
- `id` (UUID, Primary Key)
- `post_id` (UUID, Foreign Key)
- `symbol` (VARCHAR)
- `direction` (VARCHAR - 'LONG'/'SHORT')
- `entry_price` (DECIMAL)
- `current_price` (DECIMAL)
- `pnl` (DECIMAL)
- `pnl_percentage` (DECIMAL)
- `position_size` (DECIMAL)
- `leverage` (INTEGER)
- `timeframe` (VARCHAR)
- `strategy` (VARCHAR)
- `stop_loss` (DECIMAL)
- `take_profit` (DECIMAL)
- `status` (VARCHAR - 'ACTIVE'/'CLOSED'/'STOPPED')

### Copied Trades Table
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `original_post_id` (UUID, Foreign Key)
- `symbol` (VARCHAR)
- `direction` (VARCHAR)
- `entry_price` (DECIMAL)
- `current_price` (DECIMAL)
- `pnl` (DECIMAL)
- `pnl_percentage` (DECIMAL)
- `position_size` (DECIMAL)
- `leverage` (INTEGER)
- `status` (VARCHAR)

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Users
- `GET /api/users` - Get all users (with pagination)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user profile
- `POST /api/users/:id/follow` - Follow user
- `DELETE /api/users/:id/follow` - Unfollow user
- `GET /api/users/:id/followers` - Get user followers
- `GET /api/users/:id/following` - Get user following

### Trading Posts
- `GET /api/posts` - Get all posts (with pagination)
- `GET /api/posts/:id` - Get post by ID
- `POST /api/posts` - Create new post
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/like` - Like post
- `DELETE /api/posts/:id/like` - Unlike post

### Comments
- `GET /api/posts/:id/comments` - Get post comments
- `POST /api/posts/:id/comments` - Add comment
- `PUT /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment
- `POST /api/comments/:id/like` - Like comment
- `DELETE /api/comments/:id/like` - Unlike comment

### Copy Trading
- `POST /api/trades/copy` - Copy a trade
- `GET /api/trades/copied` - Get user's copied trades
- `PUT /api/trades/copied/:id` - Update copied trade
- `DELETE /api/trades/copied/:id` - Close copied trade

### Portfolio
- `GET /api/portfolio` - Get user portfolio
- `GET /api/portfolio/performance` - Get performance metrics
- `GET /api/portfolio/trades` - Get portfolio trades

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 📝 Request/Response Examples

### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "username": "cryptoking",
  "displayName": "Crypto King",
  "email": "crypto@example.com",
  "password": "securepassword123",
  "bio": "Professional crypto trader"
}
```

### Create Trading Post
```bash
POST /api/posts
Authorization: Bearer <token>
Content-Type: application/json

{
  "description": "🚀 MASSIVE ETH breakout incoming!",
  "hashtags": ["#ETH", "#Ethereum", "#Crypto"],
  "trade": {
    "symbol": "ETH/USD",
    "direction": "LONG",
    "entryPrice": 2845.67,
    "positionSize": 10000,
    "leverage": 10,
    "timeframe": "4H",
    "strategy": "Breakout",
    "stopLoss": 2750.00,
    "takeProfit": 3200.00
  }
}
```

### Copy Trade
```bash
POST /api/trades/copy
Authorization: Bearer <token>
Content-Type: application/json

{
  "originalPostId": "post-uuid",
  "positionSize": 1000,
  "leverage": 5
}
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## 🚀 Production Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Set production environment variables**
   ```env
   NODE_ENV=production
   PORT=3000
   DB_HOST=your-production-db-host
   DB_PASSWORD=your-production-db-password
   JWT_SECRET=your-production-jwt-secret
   ```

3. **Start the production server**
   ```bash
   npm start
   ```

## 🔧 Development

### Available Scripts
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors

### Code Structure
- **Controllers**: Handle HTTP requests and responses
- **Services**: Business logic and external API calls
- **Models**: Database queries and data manipulation
- **Middleware**: Authentication, validation, error handling
- **Routes**: API endpoint definitions
- **Types**: TypeScript type definitions

## 🔮 Future Enhancements

- [ ] Real-time WebSocket connections
- [ ] Extended Finance API integration
- [ ] Video processing and optimization
- [ ] Push notifications
- [ ] Advanced analytics and reporting
- [ ] Social features (DMs, stories)
- [ ] Multi-language support
- [ ] Advanced search and filtering

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📞 Support

For support and questions, please open an issue on GitHub or contact the development team.
