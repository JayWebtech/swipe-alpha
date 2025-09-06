// User Types
export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatar: string;
  verified: boolean;
  followers: number;
  following: number;
  totalPnL: number;
  winRate: number;
  totalTrades: number;
  bio?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserRequest {
  username: string;
  displayName: string;
  email: string;
  password: string;
  bio?: string;
}

export interface UpdateUserRequest {
  displayName?: string;
  bio?: string;
  avatar?: string;
}

// Trading Post Types
export interface TradingPost {
  id: string;
  userId: string;
  user: User;
  videoUrl: string;
  thumbnail: string;
  description: string;
  hashtags: string[];
  likes: number;
  comments: number;
  shares: number;
  createdAt: Date;
  updatedAt: Date;
  trade: Trade;
  isLiked: boolean;
  isFollowing: boolean;
}

export interface Trade {
  id: string;
  postId: string;
  userId: string;
  // Extended.finance integration
  extendedOrderId?: string;
  extendedPositionId?: string;
  market: string; // e.g., "BTC-USD"
  side: 'BUY' | 'SELL';
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
  quantity: string;
  entryPrice: string;
  currentPrice?: string;
  markPrice?: string;
  pnl?: string;
  pnlPercentage?: number;
  leverage: string;
  timeframe: string;
  strategy: string;
  stopLoss?: string;
  takeProfit?: string;
  // Trading analysis
  analysis: string;
  confidence: number; // 1-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  // Status tracking
  status: 'PENDING' | 'ACTIVE' | 'FILLED' | 'CLOSED' | 'CANCELLED' | 'REJECTED';
  // Execution details
  executedAt?: Date;
  closedAt?: Date;
  fee?: string;
  realizedPnl?: string;
  // Social metrics
  copiedCount: number;
  successfulCopies: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTradingPostRequest {
  description: string;
  hashtags: string[];
  trade: {
    market: string; // e.g., "BTC-USD"
    side: 'BUY' | 'SELL';
    type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
    quantity: string;
    entryPrice: string;
    leverage: string;
    timeframe: string;
    strategy: string;
    analysis: string;
    confidence: number; // 1-100
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    stopLoss?: string;
    takeProfit?: string;
    // Optional: Execute trade immediately via Extended.finance
    executeImmediately?: boolean;
  };
}

// Copied Trade Types
export interface CopiedTrade {
  id: string;
  userId: string;
  originalPostId: string;
  originalTradeId: string;
  originalTrader: User;
  // Extended.finance integration
  extendedOrderId?: string;
  extendedPositionId?: string;
  market: string;
  side: 'BUY' | 'SELL';
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
  quantity: string;
  entryPrice: string;
  currentPrice?: string;
  markPrice?: string;
  pnl?: string;
  pnlPercentage?: number;
  leverage: string;
  // Execution details
  executedAt?: Date;
  closedAt?: Date;
  fee?: string;
  realizedPnl?: string;
  copiedAt: Date;
  status: 'PENDING' | 'ACTIVE' | 'FILLED' | 'CLOSED' | 'CANCELLED' | 'REJECTED';
}

export interface CreateCopiedTradeRequest {
  originalPostId: string;
  quantity: string; // Position size in base asset
  leverage?: string; // Optional: override original leverage
  maxSlippage?: number; // Max acceptable slippage percentage
  executeImmediately?: boolean; // Execute via Extended.finance immediately
}

// Comment Types
export interface Comment {
  id: string;
  postId: string;
  userId: string;
  user: User;
  text: string;
  parentId?: string;
  likes: number;
  isLiked: boolean;
  createdAt: Date;
  updatedAt: Date;
  replies?: Comment[];
}

export interface CreateCommentRequest {
  text: string;
  parentId?: string;
}

// Portfolio Types
export interface Portfolio {
  totalBalance: number;
  totalPnL: number;
  totalPnLPercentage: number;
  activeTrades: number;
  totalTrades: number;
  winRate: number;
  bestTrade: {
    symbol: string;
    pnl: number;
    percentage: number;
  };
  worstTrade: {
    symbol: string;
    pnl: number;
    percentage: number;
  };
}

// Follow Types
export interface Follow {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: Date;
}

// Like Types
export interface Like {
  id: string;
  userId: string;
  postId: string;
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Auth Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Extended Finance Integration Types
export interface ExtendedTradeExecution {
  extendedOrderId: string;
  extendedTradeId?: string;
  market: string;
  side: 'BUY' | 'SELL';
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
  quantity: string;
  price: string;
  leverage: string;
  status: 'PENDING' | 'FILLED' | 'CANCELLED' | 'REJECTED';
  executedAt?: Date;
  fee?: string;
  realizedPnl?: string;
}

export interface ExtendedAccountData {
  accountId: number;
  balance: string;
  equity: string;
  availableForTrade: string;
  unrealisedPnl: string;
  marginRatio: string;
  leverage: string;
  extendedApiKey: string;
  starkKey: string;
  vaultId: string;
}

export interface TradingSignal {
  id: string;
  userId: string;
  postId: string;
  market: string;
  side: 'BUY' | 'SELL';
  entryPrice: string;
  quantity: string;
  leverage: string;
  stopLoss?: string;
  takeProfit?: string;
  timeframe: string;
  analysis: string;
  confidence: number; // 1-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: Date;
  expiresAt?: Date;
}

export interface CopyTradeExecution {
  id: string;
  copyTradeId: string;
  originalSignalId: string;
  followerUserId: string;
  traderUserId: string;
  extendedOrderId: string;
  market: string;
  side: 'BUY' | 'SELL';
  quantity: string;
  price: string;
  leverage: string;
  status: 'PENDING' | 'EXECUTED' | 'FAILED';
  executedAt?: Date;
  pnl?: string;
  fee?: string;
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
