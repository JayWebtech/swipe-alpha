# SwipeAlpha - Social Trading Platform

A TikTok-style social trading platform for Starknet's Grinta Sprint hackathon. Users can share trading insights through short videos and enable one-tap copy trading on Extended Exchange perpetuals.

## 🚀 Features

### Core Features
- **TikTok-style Video Feed**: Vertical scrolling feed with trading posts
- **Copy Trading**: One-tap copy trading with Extended Exchange integration
- **Social Features**: Like, comment, follow other traders
- **Wallet Integration**: Starknet wallet connection (ArgentX/Braavos)
- **Real-time Trading Data**: Live market data and position tracking
- **Mobile-first Design**: Optimized for mobile trading experience

### Trading Features
- **Extended Exchange Integration**: Full API integration for perpetuals trading
- **Position Management**: Real-time position tracking and PnL
- **Market Data**: Live order books, trades, and market statistics
- **Copy Trade Execution**: Automated trade copying with slippage protection
- **Performance Analytics**: Trading statistics and social metrics

## 🛠 Tech Stack

### Frontend
- **Next.js 14+** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Query** for data fetching
- **React Hook Form** for forms

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **PostgreSQL** database
- **Prisma ORM** for database management
- **JWT** for authentication
- **Extended Exchange API** integration

### External APIs
- **Extended Exchange**: Perpetuals trading platform
- **Starknet**: Layer 2 scaling solution

## 📱 Mobile-First Design

The platform is designed with mobile users in mind:
- Vertical video feed (TikTok-style)
- Swipe gestures for navigation
- Touch-optimized interface
- Responsive design for all screen sizes
- Mobile-safe areas and viewport optimization

## 🏗 Project Structure

```
stark-tok/
├── frontend/                 # Next.js frontend application
│   ├── app/                 # App Router pages
│   ├── components/          # Reusable React components
│   ├── hooks/              # Custom React hooks
│   ├── types/              # TypeScript type definitions
│   └── styles/             # Global styles and Tailwind config
├── backend/                 # Node.js backend API
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   ├── services/       # Business logic and external API integration
│   │   ├── middleware/     # Express middleware
│   │   └── index.ts        # Main server file
│   └── prisma/             # Database schema and migrations
└── README.md               # Project documentation
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Extended Exchange API key
- Starknet wallet (ArgentX or Braavos)

### Backend Setup

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Environment configuration**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Database setup**
   ```bash
   npm run db:generate
   npm run db:push
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Environment configuration**
   ```bash
   # Create .env.local with:
   NEXT_PUBLIC_API_URL=http://localhost:3001/api
   NEXT_PUBLIC_EXTENDED_API_URL=https://api.starknet.extended.exchange
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/stark_tok_db"

# JWT Secret
JWT_SECRET="your-super-secret-jwt-key-here"

# Extended API Configuration
EXTENDED_API_URL="https://api.starknet.extended.exchange"
EXTENDED_TESTNET_API_URL="https://api.starknet.sepolia.extended.exchange"

# Server Configuration
PORT=3001
NODE_ENV="development"

# Frontend URL (for CORS)
FRONTEND_URL="http://localhost:3000"
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_EXTENDED_API_URL=https://api.starknet.extended.exchange
```

## 📊 Database Schema

### Core Models
- **User**: User profiles and authentication
- **TradingPost**: Video posts with trading data
- **CopyTrade**: Copy trading records
- **Follow**: User following relationships
- **PostLike**: Post likes
- **PostComment**: Post comments

### Key Relationships
- Users can create multiple trading posts
- Users can follow other users
- Users can copy trade from posts
- Posts can have multiple likes and comments

## 🔌 API Integration

### Extended Exchange API
The platform integrates with Extended Exchange for:
- **Market Data**: Real-time prices, order books, trades
- **Trading**: Order execution and position management
- **Account Data**: Balances, positions, trade history
- **WebSocket Streams**: Real-time updates

### Key Endpoints Used
- `GET /api/v1/markets` - Available markets
- `GET /api/v1/user/trades` - User trade history
- `GET /api/v1/user/positions` - Current positions
- `POST /api/v1/user/order` - Execute orders
- WebSocket streams for real-time data

## 🎨 UI/UX Features

### Design System
- **Dark Theme**: Crypto trading aesthetic
- **Color Coding**: Green/Red for PnL indicators
- **Typography**: Inter font for readability
- **Animations**: Smooth transitions and micro-interactions
- **Glass Morphism**: Modern UI effects

### Key Components
- **Video Player**: Custom video controls with trading overlay
- **Trading Cards**: Display trading data with visual indicators
- **Action Buttons**: Like, copy, comment, follow
- **Navigation**: Bottom tab bar for mobile
- **Modals**: Copy trading and settings dialogs

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **API Key Encryption**: Extended API keys encrypted in database
- **Rate Limiting**: Protection against abuse
- **Input Validation**: Zod schema validation
- **CORS Configuration**: Secure cross-origin requests
- **Wallet Signature Verification**: Starknet wallet integration

## 📈 Performance Optimizations

- **Virtual Scrolling**: Efficient feed rendering
- **Image Optimization**: Next.js image optimization
- **Caching**: React Query for data caching
- **Lazy Loading**: Components and data loading
- **Code Splitting**: Automatic Next.js code splitting
- **CDN Ready**: Optimized for CDN deployment

## 🧪 Testing Strategy

### Frontend Testing
- Component testing with React Testing Library
- Integration testing for user flows
- E2E testing with Playwright

### Backend Testing
- API endpoint testing
- Database integration testing
- External API mocking

## 🚀 Deployment

### Backend Deployment
1. Build the application: `npm run build`
2. Set up PostgreSQL database
3. Configure environment variables
4. Deploy to your preferred platform (Railway, Heroku, etc.)

### Frontend Deployment
1. Build the application: `npm run build`
2. Deploy to Vercel, Netlify, or your preferred platform
3. Configure environment variables

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **Extended Exchange** for the trading API
- **Starknet** for the Layer 2 infrastructure
- **Next.js** team for the amazing framework
- **Tailwind CSS** for the utility-first CSS framework

## 📞 Support

For support and questions:
- Create an issue in the repository
- Join our Discord community
- Email: support@starktok.com

---

Built with ❤️ for the Starknet Grinta Sprint hackathon
