// Core API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

// Market Data Types
export interface Market {
  id: string;
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  status: 'ACTIVE' | 'REDUCE_ONLY' | 'DELISTED' | 'PRELISTED' | 'DISABLED';
  minOrderSize: string;
  maxOrderSize: string;
  tickSize: string;
  stepSize: string;
}

export interface MarketStats {
  marketStats: {
    symbol: string;
    lastPrice: string;
    markPrice: string;
    indexPrice: string;
    dailyPriceChangePercentage: string;
    dailyPriceChange: string;
    dailyVolume: string;
    dailyHigh: string;
    dailyLow: string;
    openInterest: string;
    fundingRate: string;
    nextFundingTime: number;
  };
}

export interface Candle {
  T: number; // Timestamp
  o: string; // Open
  h: string; // High
  l: string; // Low
  c: string; // Close
  v: string; // Volume
}

export interface Trade {
  id: string;
  price: string;
  quantity: string;
  timestamp: number;
  side: 'BUY' | 'SELL';
}

export interface OrderBookEntry {
  price: string;
  qty: string;
}

export interface OrderBook {
  symbol: string;
  bid: OrderBookEntry[];
  ask: OrderBookEntry[];
  timestamp: number;
}

// User Account Types
export interface Balance {
  asset: string;
  free: string;
  locked: string;
  total: string;
}

export interface Position {
  id: number;
  accountId: number;
  market: string;
  side: 'LONG' | 'SHORT';
  leverage: string;
  size: string;
  value: string;
  openPrice: string;
  markPrice: string;
  liquidationPrice: string;
  margin: string;
  unrealisedPnl: string;
  realisedPnl: string;
  createdTime: number;
  updatedTime: number;
}

export interface Order {
  id: string;
  market: string;
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
  side: 'BUY' | 'SELL';
  quantity: string;
  price: string;
  status: 'PENDING' | 'FILLED' | 'CANCELLED' | 'REJECTED';
  createdAt: number;
  updatedAt: number;
}

// Trading Types
export interface CreateOrderRequest {
  market: string;
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
  side: 'BUY' | 'SELL';
  quantity: string;
  price?: string;
  timeInForce?: 'GTT' | 'FOK' | 'IOC';
  stopPrice?: string;
  takeProfitPrice?: string;
  stopLossPrice?: string;
}

// Social Trading Types
export interface TradingSignal {
  id: string;
  userId: string;
  postId: string;
  market: string;
  side: 'BUY' | 'SELL';
  entryPrice: string;
  quantity: string;
  leverage: string;
  timeframe: string;
  analysis: string;
  confidence: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  stopLoss?: string;
  takeProfit?: string;
  createdAt: Date;
  expiresAt?: Date;
}

export interface TraderStats {
  userId: string;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnl: string;
  totalPnlPercentage: number;
  avgWin: string;
  avgLoss: string;
  maxWin: string;
  maxLoss: string;
  sharpeRatio: number;
  maxDrawdown: number;
  profitFactor: number;
  followers: number;
  copiers: number;
  monthlyReturn: number;
  updatedAt: Date;
}

// Posts Types
export interface Post {
  id: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string;
    profileImage?: string;
    verified: boolean;
  };
  trade?: {
    market: string;
    side: 'BUY' | 'SELL';
    entryPrice: string;
    currentPrice: string;
    pnl: string;
    pnlPercentage: string;
    quantity: string;
    leverage: string;
  };
}

// Query Options Types
export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface CandleQueryOptions {
  interval: string;
  limit?: number;
  startTime?: number;
  endTime?: number;
}

export interface OrdersQueryOptions extends PaginationOptions {
  market?: string;
  status?: string;
  startTime?: number;
  endTime?: number;
}
