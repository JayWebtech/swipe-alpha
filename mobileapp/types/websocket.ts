// WebSocket-related types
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
  data: import('./market').Trade[];
}

export interface CandlesWebSocketMessage extends WebSocketMessage {
  data: import('./market').Candle[];
}
