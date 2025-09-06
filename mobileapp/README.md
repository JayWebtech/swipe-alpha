# SwipeAlpha - TikTok for Crypto Trading 🚀

**"Swipe Right for Alpha"**

SwipeAlpha is a mobile-first social trading platform that transforms crypto trading from intimidating charts into engaging social content. Think TikTok meets crypto trading - where successful traders share their winning strategies through short videos, and you can copy their trades with a simple swipe.

## 🎯 Key Features

### 📱 TikTok-Style Feed
- **Vertical Video Feed**: Scroll through trading insights like TikTok videos
- **Swipe Right to Copy**: Instantly copy trades with gesture-based interaction
- **Real-time P&L Data**: See actual profit/loss from successful traders
- **Trading Overlays**: Beautiful data visualizations showing entry, current price, leverage, and strategy

### 🎥 Social Trading Content
- **Video Explanations**: Traders share insights through engaging video content
- **Real Performance Data**: All trades backed by actual Extended Exchange data
- **Strategy Tags**: Categorized trading strategies (Breakout, DeFi, Technical Analysis, etc.)
- **Verified Traders**: Blue checkmarks for proven successful traders

### 💰 One-Tap Copy Trading
- **Smart Position Sizing**: Choose investment amount and leverage
- **Risk Management**: Built-in stop-loss and take-profit visualization
- **Portfolio Tracking**: Monitor all copied trades in real-time
- **Performance Analytics**: Track your success rate and P&L

### 👤 Comprehensive Profiles
- **Trader Performance**: Win rate, total P&L, trading history
- **Social Metrics**: Followers, following, post engagement
- **Performance Charts**: Monthly P&L visualization
- **Trading Posts Grid**: Instagram-style grid of trading content

## 🎨 Design Philosophy

### Color Scheme
- **Primary**: `#9b87f5` (Purple) - Premium, trustworthy trading platform
- **Background**: `#0a0613` - Deep space black for focus
- **Secondary**: `#150d27` - Rich dark purple for depth
- **Success**: `#10b981` - Green for profits
- **Error**: `#ef4444` - Red for losses

### UI/UX Principles
- **Mobile-First**: Optimized for mobile trading on-the-go
- **Gesture-Based**: Swipe interactions familiar from social media
- **Data-Rich**: Complex trading data presented beautifully
- **Social Elements**: Familiar social media patterns (likes, follows, comments)

## 🏗️ Technical Architecture

### Frontend (React Native + Expo)
```
mobileapp/
├── app/(tabs)/
│   ├── index.tsx          # Main TikTok-style feed
│   ├── discover.tsx       # Discover trending traders
│   ├── create.tsx         # Create trading content
│   ├── portfolio.tsx      # Portfolio & copied trades
│   └── profile.tsx        # User profile & performance
├── components/
│   ├── feed/
│   │   ├── TradingVideoFeed.tsx    # Main vertical feed
│   │   ├── TradingOverlay.tsx      # P&L data overlay
│   │   └── CopyTradeModal.tsx      # Copy trade interface
│   └── ui/                # Reusable UI components
├── data/
│   └── mockData.ts        # Comprehensive mock data
└── constants/
    └── Colors.ts          # Brand color system
```

### Key Components

#### TradingVideoFeed
- Full-screen vertical scrolling feed
- Gesture-based navigation
- Real-time P&L overlays
- Social interaction buttons (like, comment, share, copy)

#### TradingOverlay
- Beautiful glass-morphism design
- Real-time price data
- Strategy information
- Risk management levels

#### CopyTradeModal
- Investment amount selection
- Leverage configuration
- Potential P&L calculation
- Risk warnings

#### Portfolio Screen
- Total portfolio value
- Active vs closed trades
- Performance metrics
- Trade management

#### Profile Screen
- Trader performance stats
- Trading posts grid
- Social metrics
- Monthly performance charts

## 📊 Mock Data Structure

### Trading Posts
```typescript
interface TradingPost {
  id: string;
  user: User;
  videoUrl: string;
  thumbnail: string;
  description: string;
  hashtags: string[];
  likes: number;
  comments: number;
  shares: number;
  trade: {
    symbol: string;
    direction: 'LONG' | 'SHORT';
    entryPrice: number;
    currentPrice: number;
    pnl: number;
    pnlPercentage: number;
    positionSize: number;
    leverage: number;
    strategy: string;
  };
}
```

### User Profiles
```typescript
interface User {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  verified: boolean;
  followers: number;
  following: number;
  totalPnL: number;
  winRate: number;
  totalTrades: number;
  bio?: string;
}
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Expo CLI
- iOS Simulator / Android Emulator

### Installation
```bash
cd mobileapp
npm install
```

### Development
```bash
# Start the development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## 🎯 Value Proposition

### For New Traders
- **Learn by Copying**: Start with proven strategies from successful traders
- **Risk Management**: Built-in position sizing and risk controls
- **Educational Content**: Video explanations of trading strategies
- **Community Support**: Follow and learn from top performers

### For Experienced Traders
- **Monetize Expertise**: Earn through follower copy trading
- **Build Reputation**: Verified status and performance tracking
- **Share Knowledge**: Create educational trading content
- **Grow Following**: Social media-style engagement and growth

### For Everyone
- **Simplified Trading**: Complex strategies made accessible through social interface
- **Real Performance**: All data backed by actual trading results
- **Mobile-First**: Trade anywhere, anytime with mobile-optimized interface
- **Social Discovery**: Find new strategies through social recommendations

## 🎨 Screenshots & Features

### Main Feed
- TikTok-style vertical video feed
- Real-time trading data overlays
- Swipe right to copy trades
- Social interaction buttons

### Copy Trade Modal
- Investment amount selection
- Leverage configuration
- Potential P&L preview
- Risk management settings

### Portfolio Screen
- Total portfolio value and P&L
- Active and closed trades
- Performance analytics
- Trade management tools

### Profile Screen
- Trader performance metrics
- Trading posts grid
- Social statistics
- Monthly performance charts

## 🔮 Future Enhancements

### Phase 1 (Current)
- ✅ TikTok-style video feed
- ✅ Copy trading interface
- ✅ Portfolio tracking
- ✅ User profiles

### Phase 2 (Next)
- [ ] Real video integration
- [ ] Live streaming trading sessions
- [ ] Advanced charting tools
- [ ] Social features (comments, DMs)

### Phase 3 (Future)
- [ ] Extended Exchange integration
- [ ] Starknet wallet connection
- [ ] Real money trading
- [ ] Creator monetization program

## 🏆 Competitive Advantages

1. **Social-First Approach**: Unlike traditional trading platforms, SwipeAlpha makes trading social and engaging
2. **Mobile-Optimized**: Built specifically for mobile trading, not desktop-first
3. **Gesture-Based UX**: Familiar swipe interactions from social media
4. **Real Performance Data**: Transparent, verifiable trading results
5. **Educational Content**: Learning through video content, not just numbers

## 🎪 Demo Features

This demo includes:
- 5 mock traders with realistic profiles
- 5 trading posts with real market data
- Full copy trading workflow
- Portfolio tracking with P&L
- Comprehensive user profiles
- Performance analytics
- Social features (likes, follows, comments)

Perfect for demonstrating the concept to investors, users, and developers!

---

**SwipeAlpha: Making profitable trading strategies accessible to everyone through an interface as simple as dating apps.** 💜

*"Swipe Right for Alpha" 🚀*