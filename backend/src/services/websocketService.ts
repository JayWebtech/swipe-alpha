import WebSocket from 'ws';
import { EventEmitter } from 'events';

interface MarketData {
  market: string;
  lastPrice: string;
  markPrice: string;
  dailyChange: string;
  volume24h: string;
  bestBid: string;
  bestAsk: string;
  timestamp: number;
}

interface OrderBookData {
  market: string;
  bids: Array<{ price: string; quantity: string }>;
  asks: Array<{ price: string; quantity: string }>;
  timestamp: number;
}

interface TradeData {
  market: string;
  side: 'BUY' | 'SELL';
  price: string;
  quantity: string;
  timestamp: number;
}

export class WebSocketService extends EventEmitter {
  private connections: Map<string, WebSocket> = new Map();
  private reconnectAttempts: Map<string, number> = new Map();
  private maxReconnectAttempts = 5;
  private reconnectDelay = 5000; // 5 seconds

  constructor() {
    super();
    this.setupEventHandlers();
  }

  /**
   * Connect to Extended.finance WebSocket streams
   */
  async connectToExtended() {
    const baseUrl = process.env.EXTENDED_USE_TESTNET === 'true' 
      ? process.env.EXTENDED_TESTNET_STREAM_URL 
      : process.env.EXTENDED_STREAM_URL;

    if (!baseUrl) {
      throw new Error('Extended WebSocket URL not configured');
    }

    // Connect to market data streams
    await this.connectToStream('markets', `${baseUrl}/v1/orderbooks`);
    await this.connectToStream('trades', `${baseUrl}/v1/publicTrades`);
    await this.connectToStream('funding', `${baseUrl}/v1/funding`);
  }

  /**
   * Connect to a specific WebSocket stream
   */
  private async connectToStream(streamId: string, url: string): Promise<void> {
    try {
      const ws = new WebSocket(url, {
        headers: {
          'User-Agent': 'SwipeAlpha-Backend/1.0.0'
        }
      });

      ws.on('open', () => {
        console.log(`✅ Connected to ${streamId} stream: ${url}`);
        this.connections.set(streamId, ws);
        this.reconnectAttempts.set(streamId, 0);
        this.emit('connected', { streamId, url });
      });

      ws.on('message', (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(streamId, message);
        } catch (error) {
          console.error(`Error parsing WebSocket message from ${streamId}:`, error);
        }
      });

      ws.on('close', (code: number, reason: Buffer) => {
        console.log(`🔌 WebSocket ${streamId} closed: ${code} - ${reason.toString()}`);
        this.connections.delete(streamId);
        this.handleReconnect(streamId, url);
      });

      ws.on('error', (error: Error) => {
        console.error(`❌ WebSocket ${streamId} error:`, error);
        this.emit('error', { streamId, error });
      });

      ws.on('ping', (data: Buffer) => {
        ws.pong(data);
      });

    } catch (error) {
      console.error(`Failed to connect to ${streamId} stream:`, error);
      throw error;
    }
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(streamId: string, message: any): void {
    try {
      switch (streamId) {
        case 'markets':
          this.handleMarketData(message);
          break;
        case 'trades':
          this.handleTradeData(message);
          break;
        case 'funding':
          this.handleFundingData(message);
          break;
        default:
          console.log(`Unknown stream ${streamId}:`, message);
      }
    } catch (error) {
      console.error(`Error handling message from ${streamId}:`, error);
    }
  }

  /**
   * Handle market data (orderbook updates)
   */
  private handleMarketData(message: any): void {
    if (message.type === 'SNAPSHOT' || message.type === 'DELTA') {
      const orderBookData: OrderBookData = {
        market: message.data.m,
        bids: message.data.b?.map((bid: any) => ({
          price: bid.p,
          quantity: bid.q
        })) || [],
        asks: message.data.a?.map((ask: any) => ({
          price: ask.p,
          quantity: ask.q
        })) || [],
        timestamp: message.ts
      };

      this.emit('orderbook', orderBookData);
    }
  }

  /**
   * Handle trade data
   */
  private handleTradeData(message: any): void {
    if (message.data && Array.isArray(message.data)) {
      message.data.forEach((trade: any) => {
        const tradeData: TradeData = {
          market: trade.m,
          side: trade.S,
          price: trade.p,
          quantity: trade.q,
          timestamp: trade.T
        };

        this.emit('trade', tradeData);
      });
    }
  }

  /**
   * Handle funding rate data
   */
  private handleFundingData(message: any): void {
    if (message.data) {
      const fundingData = {
        market: message.data.m,
        fundingRate: message.data.f,
        timestamp: message.data.T
      };

      this.emit('funding', fundingData);
    }
  }

  /**
   * Handle WebSocket reconnection
   */
  private handleReconnect(streamId: string, url: string): void {
    const attempts = this.reconnectAttempts.get(streamId) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      console.error(`❌ Max reconnect attempts reached for ${streamId}`);
      this.emit('maxReconnectAttemptsReached', { streamId, attempts });
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, attempts); // Exponential backoff
    console.log(`🔄 Reconnecting to ${streamId} in ${delay}ms (attempt ${attempts + 1})`);

    setTimeout(() => {
      this.reconnectAttempts.set(streamId, attempts + 1);
      this.connectToStream(streamId, url).catch(error => {
        console.error(`Failed to reconnect to ${streamId}:`, error);
      });
    }, delay);
  }

  /**
   * Subscribe to specific market data
   */
  subscribeToMarket(market: string): void {
    // Extended.finance WebSocket automatically includes all markets
    // This method can be used to filter or process specific market data
    console.log(`📊 Subscribed to market data for ${market}`);
  }

  /**
   * Get current market data for a specific market
   */
  getMarketData(): MarketData | null {
    // This would typically return cached market data
    // For now, returning null as data is event-driven
    return null;
  }

  /**
   * Close all WebSocket connections
   */
  closeAllConnections(): void {
    console.log('🔌 Closing all WebSocket connections...');
    
    this.connections.forEach((ws, _) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1000, 'Service shutdown');
      }
    });

    this.connections.clear();
    this.reconnectAttempts.clear();
  }

  /**
   * Get connection status for all streams
   */
  getConnectionStatus(): Record<string, string> {
    const status: Record<string, string> = {};
    
    this.connections.forEach((ws, streamId) => {
      switch (ws.readyState) {
        case WebSocket.CONNECTING:
          status[streamId] = 'CONNECTING';
          break;
        case WebSocket.OPEN:
          status[streamId] = 'CONNECTED';
          break;
        case WebSocket.CLOSING:
          status[streamId] = 'CLOSING';
          break;
        case WebSocket.CLOSED:
          status[streamId] = 'CLOSED';
          break;
        default:
          status[streamId] = 'UNKNOWN';
      }
    });

    return status;
  }

  /**
   * Setup event handlers for the service
   */
  private setupEventHandlers(): void {
    // Handle process termination
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, closing WebSocket connections...');
      this.closeAllConnections();
    });

    process.on('SIGINT', () => {
      console.log('SIGINT received, closing WebSocket connections...');
      this.closeAllConnections();
    });

    // Log connection events
    this.on('connected', ({ streamId }) => {
      console.log(`🔗 WebSocket stream ${streamId} connected successfully`);
    });

    this.on('error', ({ streamId, error }) => {
      console.error(`❌ WebSocket stream ${streamId} error:`, error.message);
    });

    this.on('maxReconnectAttemptsReached', ({ streamId, attempts }) => {
      console.error(`❌ Failed to reconnect to ${streamId} after ${attempts} attempts`);
    });
  }
}

// Singleton instance
export const websocketService = new WebSocketService();
