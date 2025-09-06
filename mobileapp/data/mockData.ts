export interface User {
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

export interface TradingPost {
  id: string;
  user: User;
  videoUrl: string;
  thumbnail: string;
  description: string;
  hashtags: string[];
  likes: number;
  comments: number;
  shares: number;
  createdAt: string;
  trade: {
    symbol: string;
    direction: 'LONG' | 'SHORT';
    entryPrice: number;
    currentPrice: number;
    pnl: number;
    pnlPercentage: number;
    positionSize: number;
    leverage: number;
    timeframe: string;
    strategy: string;
    stopLoss?: number;
    takeProfit?: number;
  };
  isLiked: boolean;
  isFollowing: boolean;
}

export interface CopiedTrade {
  id: string;
  originalPostId: string;
  originalTrader: User;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercentage: number;
  positionSize: number;
  leverage: number;
  copiedAt: string;
  status: 'ACTIVE' | 'CLOSED' | 'STOPPED';
}

// Mock Users
export const mockUsers: User[] = [
  {
    id: '1',
    username: 'cryptoking_eth',
    displayName: 'Crypto King 👑',
    avatar: 'https://i.pravatar.cc/150?img=1',
    verified: true,
    followers: 125000,
    following: 342,
    totalPnL: 45670.23,
    winRate: 78.5,
    totalTrades: 234,
    bio: 'Professional trader | 5+ years experience | ETH maximalist 🚀'
  },
  {
    id: '2',
    username: 'defi_degen',
    displayName: 'DeFi Degen 🦍',
    avatar: 'https://i.pravatar.cc/150?img=2',
    verified: true,
    followers: 89000,
    following: 156,
    totalPnL: 32140.89,
    winRate: 72.3,
    totalTrades: 189,
    bio: 'DeFi protocols expert | Yield farming strategies | DYOR 📊'
  },
  {
    id: '3',
    username: 'btc_whale',
    displayName: 'BTC Whale 🐋',
    avatar: 'https://i.pravatar.cc/150?img=3',
    verified: true,
    followers: 234000,
    following: 89,
    totalPnL: 89234.56,
    winRate: 85.2,
    totalTrades: 145,
    bio: 'Bitcoin OG since 2013 | Macro analysis | Diamond hands 💎'
  },
  {
    id: '4',
    username: 'altcoin_alpha',
    displayName: 'Altcoin Alpha 🎯',
    avatar: 'https://i.pravatar.cc/150?img=4',
    verified: false,
    followers: 45000,
    following: 278,
    totalPnL: 18945.67,
    winRate: 69.8,
    totalTrades: 312,
    bio: 'Altcoin specialist | Early stage gems | High risk, high reward ⚡'
  },
  {
    id: '5',
    username: 'nft_trader',
    displayName: 'NFT Trader 🖼️',
    avatar: 'https://i.pravatar.cc/150?img=5',
    verified: true,
    followers: 67000,
    following: 445,
    totalPnL: 23567.89,
    winRate: 64.5,
    totalTrades: 198,
    bio: 'NFT market analyst | Blue chip collections | Floor sweeper 🧹'
  }
];

// Mock Trading Posts
export const mockTradingPosts: TradingPost[] = [
  {
    id: '1',
    user: mockUsers[0],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://picsum.photos/400/600?random=1',
    description: '🚀 MASSIVE ETH breakout incoming! Technical analysis shows clear bullish divergence on the 4H chart. RSI oversold, volume increasing. This is the setup we\'ve been waiting for! 📈',
    hashtags: ['#ETH', '#Ethereum', '#Crypto', '#TechnicalAnalysis', '#Breakout', '#SwipeAlpha'],
    likes: 2340,
    comments: 156,
    shares: 89,
    createdAt: '2024-01-15T10:30:00Z',
    trade: {
      symbol: 'ETH/USD',
      direction: 'LONG',
      entryPrice: 2845.67,
      currentPrice: 3021.45,
      pnl: 1758.90,
      pnlPercentage: 6.18,
      positionSize: 10000,
      leverage: 10,
      timeframe: '4H',
      strategy: 'Breakout',
      stopLoss: 2750.00,
      takeProfit: 3200.00
    },
    isLiked: false,
    isFollowing: true
  },
  {
    id: '2',
    user: mockUsers[1],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnail: 'https://picsum.photos/400/600?random=2',
    description: '⚡ DeFi summer is back! AAVE showing incredible strength. Lending rates up 40% this week. Perfect time to leverage this opportunity! 💰',
    hashtags: ['#AAVE', '#DeFi', '#Lending', '#Yield', '#CryptoGains'],
    likes: 1876,
    comments: 234,
    shares: 67,
    createdAt: '2024-01-15T08:15:00Z',
    trade: {
      symbol: 'AAVE/USD',
      direction: 'LONG',
      entryPrice: 89.23,
      currentPrice: 94.67,
      pnl: 2720.00,
      pnlPercentage: 6.09,
      positionSize: 5000,
      leverage: 5,
      timeframe: '1D',
      strategy: 'Fundamental',
      stopLoss: 85.00,
      takeProfit: 105.00
    },
    isLiked: true,
    isFollowing: false
  },
  {
    id: '3',
    user: mockUsers[2],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail: 'https://picsum.photos/400/600?random=3',
    description: '🐋 Bitcoin whale accumulation phase detected! On-chain data shows massive BTC moves to cold storage. Smart money is loading up before the next leg up! 📊',
    hashtags: ['#Bitcoin', '#BTC', '#WhaleAlert', '#OnChain', '#Accumulation'],
    likes: 3421,
    comments: 445,
    shares: 178,
    createdAt: '2024-01-15T06:45:00Z',
    trade: {
      symbol: 'BTC/USD',
      direction: 'LONG',
      entryPrice: 42150.00,
      currentPrice: 43890.00,
      pnl: 4128.00,
      pnlPercentage: 4.13,
      positionSize: 25000,
      leverage: 3,
      timeframe: '1W',
      strategy: 'On-chain Analysis',
      stopLoss: 40000.00,
      takeProfit: 48000.00
    },
    isLiked: true,
    isFollowing: true
  },
  {
    id: '4',
    user: mockUsers[3],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnail: 'https://picsum.photos/400/600?random=4',
    description: '🎯 Hidden gem alert! This altcoin is about to explode! Low market cap, strong fundamentals, and major partnerships incoming. Don\'t sleep on this one! 🚀',
    hashtags: ['#Altcoins', '#GemHunting', '#LowCap', '#Partnership', '#MoonShot'],
    likes: 987,
    comments: 123,
    shares: 45,
    createdAt: '2024-01-15T04:20:00Z',
    trade: {
      symbol: 'MATIC/USD',
      direction: 'LONG',
      entryPrice: 0.8945,
      currentPrice: 0.9234,
      pnl: 645.67,
      pnlPercentage: 3.23,
      positionSize: 22500,
      leverage: 8,
      timeframe: '2H',
      strategy: 'Fundamental',
      stopLoss: 0.8500,
      takeProfit: 1.1000
    },
    isLiked: false,
    isFollowing: false
  },
  {
    id: '5',
    user: mockUsers[4],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnail: 'https://picsum.photos/400/600?random=5',
    description: '🖼️ NFT market heating up! Blue chip collections showing strong floor price action. Perfect time to leverage NFT tokens. Blur token looking bullish! 📈',
    hashtags: ['#NFT', '#BLUR', '#BlueChip', '#FloorPrice', '#NFTMarket'],
    likes: 1456,
    comments: 89,
    shares: 34,
    createdAt: '2024-01-15T02:10:00Z',
    trade: {
      symbol: 'BLUR/USD',
      direction: 'LONG',
      entryPrice: 0.4567,
      currentPrice: 0.4123,
      pnl: -888.00,
      pnlPercentage: -9.72,
      positionSize: 20000,
      leverage: 6,
      timeframe: '6H',
      strategy: 'NFT Correlation',
      stopLoss: 0.4000,
      takeProfit: 0.5500
    },
    isLiked: false,
    isFollowing: true
  }
];

// Mock Copied Trades
export const mockCopiedTrades: CopiedTrade[] = [
  {
    id: '1',
    originalPostId: '1',
    originalTrader: mockUsers[0],
    symbol: 'ETH/USD',
    direction: 'LONG',
    entryPrice: 2845.67,
    currentPrice: 3021.45,
    pnl: 351.78,
    pnlPercentage: 6.18,
    positionSize: 2000,
    leverage: 10,
    copiedAt: '2024-01-15T10:35:00Z',
    status: 'ACTIVE'
  },
  {
    id: '2',
    originalPostId: '3',
    originalTrader: mockUsers[2],
    symbol: 'BTC/USD',
    direction: 'LONG',
    entryPrice: 42150.00,
    currentPrice: 43890.00,
    pnl: 825.60,
    pnlPercentage: 4.13,
    positionSize: 5000,
    leverage: 3,
    copiedAt: '2024-01-15T06:50:00Z',
    status: 'ACTIVE'
  }
];

// Mock Portfolio Data
export const mockPortfolio = {
  totalBalance: 12450.67,
  totalPnL: 2134.89,
  totalPnLPercentage: 20.7,
  activeTrades: 3,
  totalTrades: 28,
  winRate: 67.8,
  bestTrade: {
    symbol: 'ETH/USD',
    pnl: 1200.45,
    percentage: 24.5
  },
  worstTrade: {
    symbol: 'DOGE/USD',
    pnl: -456.78,
    percentage: -12.3
  }
};
