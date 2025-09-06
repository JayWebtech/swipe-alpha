// Extended.finance API Types

export interface ExtendedConfig {
  apiUrl: string;
  streamUrl: string;
  apiKey: string;
  useTestnet: boolean;
}

// Market Types
export interface MarketStats {
  dailyVolume: string;
  dailyVolumeBase: string;
  dailyPriceChangePercentage: string;
  dailyLow: string;
  dailyHigh: string;
  lastPrice: string;
  askPrice: string;
  bidPrice: string;
  markPrice: string;
  indexPrice: string;
  fundingRate: string;
  nextFundingRate: number;
  openInterest: string;
  openInterestBase: string;
}

export interface TradingConfig {
  minOrderSize: string;
  minOrderSizeChange: string;
  minPriceChange: string;
  maxMarketOrderValue: string;
  maxLimitOrderValue: string;
  maxPositionValue: string;
  maxLeverage: string;
  maxNumOrders: string;
  limitPriceCap: string;
  limitPriceFloor: string;
}

export interface L2Config {
  type: string;
  collateralId: string;
  collateralResolution: number;
  syntheticId: string;
  syntheticResolution: number;
}

export interface Market {
  name: string;
  assetName: string;
  assetPrecision: number;
  collateralAssetName: string;
  collateralAssetPrecision: number;
  active: boolean;
  status: 'ACTIVE' | 'REDUCE_ONLY' | 'DELISTED' | 'PRELISTED' | 'DISABLED';
  marketStats: MarketStats;
  tradingConfig: TradingConfig;
  l2Config: L2Config;
}

export interface MarketsResponse {
  status: string;
  data: Market[];
}

// Order Book Types
export interface OrderBookEntry {
  qty: string;
  price: string;
}

export interface OrderBook {
  market: string;
  bid: OrderBookEntry[];
  ask: OrderBookEntry[];
}

export interface OrderBookResponse {
  status: string;
  data: OrderBook;
}

// Trade Types
export interface Trade {
  i: number;
  m: string;
  S: 'BUY' | 'SELL';
  tT: 'TRADE' | 'LIQUIDATION' | 'DELEVERAGE';
  T: number;
  p: string;
  q: string;
}

export interface TradesResponse {
  status: string;
  data: Trade[];
}

// Candle Types
export interface Candle {
  o: string;
  l: string;
  h: string;
  c: string;
  v: string;
  T: number;
}

export interface CandlesResponse {
  status: string;
  data: Candle[];
}

// Account Types
export interface Balance {
  collateralName: string;
  balance: string;
  equity: string;
  availableForTrade: string;
  availableForWithdrawal: string;
  unrealisedPnl: string;
  initialMargin: string;
  marginRatio: string;
  exposure: string;
  leverage: string;
  updatedTime: number;
}

export interface BalanceResponse {
  status: string;
  data: Balance;
}

// Position Types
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
  tpTriggerPrice?: string;
  tpLimitPrice?: string;
  slTriggerPrice?: string;
  slLimitPrice?: string;
  adl: string;
  maxPositionSize: string;
  createdTime: number;
  updatedTime: number;
}

export interface PositionsResponse {
  status: string;
  data: Position[];
}

// Order Types
export interface OrderTrigger {
  triggerPrice: string;
  triggerPriceType: 'LAST' | 'MARK' | 'INDEX';
  triggerPriceDirection?: 'UP' | 'DOWN';
  executionPriceType: 'LIMIT' | 'MARKET';
}

export interface TakeProfitStopLoss {
  triggerPrice: string;
  triggerPriceType: 'LAST' | 'MARK' | 'INDEX';
  price: string;
  priceType: 'MARKET' | 'LIMIT';
  settlement?: any;
}

export interface Order {
  id: number;
  externalId: string;
  accountId: number;
  market: string;
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL' | 'TPSL' | 'TWAP';
  side: 'BUY' | 'SELL';
  status: 'NEW' | 'PARTIALLY_FILLED' | 'FILLED' | 'UNTRIGGERED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED' | 'TRIGGERED';
  statusReason?: string;
  price?: string;
  averagePrice?: string;
  qty: string;
  filledQty?: string;
  payedFee?: string;
  reduceOnly?: boolean;
  postOnly?: boolean;
  trigger?: OrderTrigger;
  tpSlType?: 'ORDER' | 'POSITION';
  takeProfit?: TakeProfitStopLoss;
  stopLoss?: TakeProfitStopLoss;
  createdTime: number;
  updatedTime: number;
  timeInForce: 'GTT' | 'FOK' | 'IOC';
  expireTime: number;
}

export interface OrdersResponse {
  status: string;
  data: Order[];
}

// Create Order Types
export interface CreateOrderRequest {
  id: string;
  market: string;
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL' | 'TPSL';
  side: 'BUY' | 'SELL';
  qty: string;
  price: string;
  timeInForce: 'GTT' | 'FOK' | 'IOC';
  expiryEpochMillis: number;
  fee: string;
  nonce: string;
  settlement: {
    signature: {
      r: string;
      s: string;
    };
    starkKey: string;
    collateralPosition: string;
  };
  reduceOnly?: boolean | undefined;
  postOnly?: boolean | undefined;
  selfTradeProtectionLevel: 'DISABLED' | 'ACCOUNT' | 'CLIENT';
  trigger?: OrderTrigger | undefined;
  tpSlType?: 'ORDER' | 'POSITION' | undefined;
  takeProfit?: TakeProfitStopLoss | undefined;
  stopLoss?: TakeProfitStopLoss | undefined;
  cancelId?: string | undefined;
}

export interface CreateOrderResponse {
  status: string;
  data: {
    id: number;
    externalId: string;
  };
}

// Leverage Types
export interface Leverage {
  market: string;
  leverage: string;
}

export interface LeverageResponse {
  status: string;
  data: Leverage[];
}

export interface UpdateLeverageRequest {
  market: string;
  leverage: string;
}

// Fee Types
export interface Fee {
  market: string;
  makerFeeRate: string;
  takerFeeRate: string;
}

export interface FeesResponse {
  status: string;
  data: Fee[];
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: any;
  ts: number;
  seq: number;
}

export interface OrderBookWebSocketMessage extends WebSocketMessage {
  type: 'SNAPSHOT' | 'DELTA';
  data: {
    m: string;
    t: string;
    b: Array<{ p: string; q: string }>;
    a: Array<{ p: string; q: string }>;
  };
}

export interface TradeWebSocketMessage extends WebSocketMessage {
  data: Trade[];
}

export interface AccountWebSocketMessage extends WebSocketMessage {
  type: 'ORDER' | 'TRADE' | 'BALANCE' | 'POSITION';
  data: {
    orders?: Order[];
    trades?: any[];
    balance?: Balance;
    positions?: Position[];
  };
}

// Error Types
export interface ExtendedError {
  status: 'ERROR';
  error: {
    code: string;
    message: string;
  };
}
