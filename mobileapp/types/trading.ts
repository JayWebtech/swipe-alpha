// Trading and account-related types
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

export interface CreateOrderRequest {
  market: string;
  type: 'LIMIT' | 'MARKET' | 'CONDITIONAL' | 'TPSL';
  side: 'BUY' | 'SELL';
  qty: string;
  price: string;
  timeInForce?: 'GTT' | 'FOK' | 'IOC';
  expiryEpochMillis: number;
  reduceOnly?: boolean;
  postOnly?: boolean;
}

export interface TradeSetup {
  symbol: string;
  direction: "LONG" | "SHORT";
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  positionSize: string;
  leverage: number;
  timeframe: string;
  strategy: string;
  assetName: string;
}
