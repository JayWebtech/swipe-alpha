import axios, { AxiosInstance, AxiosResponse } from 'axios';
import WebSocket from 'ws';
import {
  ExtendedConfig,
  MarketsResponse,
  Market,
  OrderBookResponse,
  OrderBook,
  TradesResponse,
  Trade,
  CandlesResponse,
  Candle,
  BalanceResponse,
  Balance,
  PositionsResponse,
  Position,
  OrdersResponse,
  Order,
  CreateOrderRequest,
  CreateOrderResponse,
  LeverageResponse,
  Leverage,
  UpdateLeverageRequest,
  FeesResponse,
  Fee
} from '../types/extended';

export class ExtendedService {
  private config: ExtendedConfig;
  private apiClient: AxiosInstance;
  private wsConnection: WebSocket | null = null;

  constructor() {
    this.config = {
      apiUrl: process.env.EXTENDED_USE_TESTNET === 'true' 
        ? process.env.EXTENDED_TESTNET_API_URL! 
        : process.env.EXTENDED_API_URL!,
      streamUrl: process.env.EXTENDED_USE_TESTNET === 'true'
        ? process.env.EXTENDED_TESTNET_STREAM_URL!
        : process.env.EXTENDED_STREAM_URL!,
      apiKey: process.env.EXTENDED_API_KEY!,
      useTestnet: process.env.EXTENDED_USE_TESTNET === 'true'
    };

    this.apiClient = axios.create({
      baseURL: this.config.apiUrl,
      headers: {
        'X-Api-Key': this.config.apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    // Add response interceptor for error handling
    this.apiClient.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error: any) => {
        if (error.response?.data) {
          throw new Error(`Extended API Error: ${error.response.data.error?.message || error.message}`);
        }
        throw error;
      }
    );
  }

  // Market Information Endpoints

  /**
   * Get available markets
   */
  async getMarkets(markets?: string[]): Promise<Market[]> {
    try {
      let url = '/api/v1/info/markets';
      if (markets && markets.length > 0) {
        const marketParams = markets.map(m => `market=${m}`).join('&');
        url += `?${marketParams}`;
      }
      const response = await this.apiClient.get<MarketsResponse>(url);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch markets');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching markets:', error);
      throw error;
    }
  }

  /**
   * Get market statistics for a specific market
   */
  async getMarketStats(market: string): Promise<any> {
    try {
      const response = await this.apiClient.get<any>(`/api/v1/info/markets/${market}/stats`);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch market stats');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching market stats:', error);
      throw error;
    }
  }

  /**
   * Get order book for a specific market
   */
  async getOrderBook(market: string): Promise<OrderBook> {
    try {
      const response = await this.apiClient.get<OrderBookResponse>(`/api/v1/info/markets/${market}/orderbook`);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch order book');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching order book:', error);
      throw error;
    }
  }

  /**
   * Get recent trades for a specific market
   */
  async getTrades(market: string): Promise<Trade[]> {
    try {
      const response = await this.apiClient.get<TradesResponse>(`/api/v1/info/markets/${market}/trades`);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch trades');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching trades:', error);
      throw error;
    }
  }

  /**
   * Get candles for a specific market
   */
  async getCandles(
    market: string, 
    candleType: 'trades' | 'mark-prices' | 'index-prices',
    interval: string,
    limit: number = 100,
    endTime?: number
  ): Promise<Candle[]> {
    try {
      const params: any = { interval, limit };
      if (endTime) params.endTime = endTime;

      const response = await this.apiClient.get<CandlesResponse>(
        `/api/v1/info/candles/${market}/${candleType}`,
        { params }
      );
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch candles');
      }
      
      // Sort candles by timestamp in descending order (newest first)
      return response.data.data.sort((a, b) => b.T - a.T);
    } catch (error) {
      console.error('Error fetching candles:', error);
      throw error;
    }
  }

  // Account Endpoints

  /**
   * Get account balance
   */
  async getBalance(): Promise<Balance> {
    try {
      const response = await this.apiClient.get<BalanceResponse>('/api/v1/user/balance');
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch balance');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching balance:', error);
      throw error;
    }
  }

  /**
   * Get open positions
   */
  async getPositions(markets?: string[], side?: 'LONG' | 'SHORT'): Promise<Position[]> {
    try {
      const params: any = {};
      if (markets) params.market = markets;
      if (side) params.side = side;

      const response = await this.apiClient.get<PositionsResponse>('/api/v1/user/positions', { params });
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch positions');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching positions:', error);
      throw error;
    }
  }

  /**
   * Get open orders
   */
  async getOrders(
    markets?: string[], 
    type?: 'LIMIT' | 'CONDITIONAL' | 'TPSL' | 'TWAP',
    side?: 'BUY' | 'SELL'
  ): Promise<Order[]> {
    try {
      const params: any = {};
      if (markets) params.market = markets;
      if (type) params.type = type;
      if (side) params.side = side;

      const response = await this.apiClient.get<OrdersResponse>('/api/v1/user/orders', { params });
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch orders');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  }

  /**
   * Get order by ID
   */
  async getOrderById(orderId: number): Promise<Order> {
    try {
      const response = await this.apiClient.get<OrdersResponse>(`/api/v1/user/orders/${orderId}`);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch order');
      }
      
      return response.data.data[0]!;
    } catch (error) {
      console.error('Error fetching order:', error);
      throw error;
    }
  }

  /**
   * Get order by external ID
   */
  async getOrderByExternalId(externalId: string): Promise<Order[]> {
    try {
      const response = await this.apiClient.get<OrdersResponse>(`/api/v1/user/orders/external/${externalId}`);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch order');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching order:', error);
      throw error;
    }
  }

  /**
   * Create or edit order
   */
  async createOrder(orderData: CreateOrderRequest): Promise<CreateOrderResponse> {
    try {
      const response = await this.apiClient.post<CreateOrderResponse>('/api/v1/user/order', orderData);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to create order');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  /**
   * Cancel order by ID
   */
  async cancelOrderById(orderId: number): Promise<void> {
    try {
      await this.apiClient.delete(`/api/v1/user/order/${orderId}`);
    } catch (error) {
      console.error('Error canceling order:', error);
      throw error;
    }
  }

  /**
   * Cancel order by external ID
   */
  async cancelOrderByExternalId(externalId: string): Promise<void> {
    try {
      await this.apiClient.delete(`/api/v1/user/order?externalId=${externalId}`);
    } catch (error) {
      console.error('Error canceling order:', error);
      throw error;
    }
  }

  /**
   * Mass cancel orders
   */
  async massCancelOrders(params: {
    orderIds?: number[];
    externalOrderIds?: string[];
    markets?: string[];
    cancelAll?: boolean;
  }): Promise<void> {
    try {
      await this.apiClient.post('/api/v1/user/order/massCancel', params);
    } catch (error) {
      console.error('Error mass canceling orders:', error);
      throw error;
    }
  }

  /**
   * Get current leverage
   */
  async getLeverage(markets?: string[]): Promise<Leverage[]> {
    try {
      const params = markets ? { market: markets } : {};
      const response = await this.apiClient.get<LeverageResponse>('/api/v1/user/leverage', { params });
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch leverage');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching leverage:', error);
      throw error;
    }
  }

  /**
   * Update leverage
   */
  async updateLeverage(leverageData: UpdateLeverageRequest): Promise<Leverage> {
    try {
      const response = await this.apiClient.patch<LeverageResponse>('/api/v1/user/leverage', leverageData);
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to update leverage');
      }
      
      return response.data.data[0]!;
    } catch (error) {
      console.error('Error updating leverage:', error);
      throw error;
    }
  }

  /**
   * Get fees
   */
  async getFees(markets?: string[]): Promise<Fee[]> {
    try {
      const params = markets ? { market: markets } : {};
      const response = await this.apiClient.get<FeesResponse>('/api/v1/user/fees', { params });
      
      if (response.data.status !== 'OK') {
        throw new Error('Failed to fetch fees');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching fees:', error);
      throw error;
    }
  }

  // WebSocket Methods

  /**
   * Connect to WebSocket stream
   */
  connectWebSocket(endpoint: string, onMessage: (data: any) => void, onError?: (error: any) => void): WebSocket {
    const wsUrl = `${this.config.streamUrl}${endpoint}`;
    
    this.wsConnection = new WebSocket(wsUrl, {
      headers: {
        'X-Api-Key': this.config.apiKey
      }
    });

    this.wsConnection.on('open', () => {
      console.log(`WebSocket connected to ${endpoint}`);
    });

    this.wsConnection.on('message', (data: WebSocket.Data) => {
      try {
        const message = JSON.parse(data.toString());
        onMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    this.wsConnection.on('error', (error: any) => {
      console.error('WebSocket error:', error);
      if (onError) onError(error);
    });

    this.wsConnection.on('close', () => {
      console.log(`WebSocket disconnected from ${endpoint}`);
    });

    return this.wsConnection;
  }

  /**
   * Connect to order book stream
   */
  connectOrderBookStream(
    market: string, 
    onMessage: (data: any) => void, 
    depth?: number
  ): WebSocket {
    const endpoint = depth ? `/orderbooks/${market}?depth=${depth}` : `/orderbooks/${market}`;
    return this.connectWebSocket(endpoint, onMessage);
  }

  /**
   * Connect to trades stream
   */
  connectTradesStream(market: string, onMessage: (data: any) => void): WebSocket {
    const endpoint = `/publicTrades/${market}`;
    return this.connectWebSocket(endpoint, onMessage);
  }

  /**
   * Connect to account updates stream
   */
  connectAccountStream(onMessage: (data: any) => void): WebSocket {
    const endpoint = '/account';
    return this.connectWebSocket(endpoint, onMessage);
  }

  /**
   * Disconnect WebSocket
   */
  disconnectWebSocket(): void {
    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }
  }

  // Utility Methods

  /**
   * Generate a unique order ID
   */
  generateOrderId(): string {
    return `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculate order fee based on order type
   */
  async calculateOrderFee(market: string, isPostOnly: boolean = false): Promise<string> {
    try {
      const fees = await this.getFees([market]);
      const marketFee = fees.find(fee => fee.market === market);
      
      if (!marketFee) {
        throw new Error('Fee information not available for market');
      }

      // Use maker fee for post-only orders, taker fee for others
      return isPostOnly ? marketFee.makerFeeRate : marketFee.takerFeeRate;
    } catch (error) {
      console.error('Error calculating order fee:', error);
      // Return default fee if calculation fails
      return '0.00025'; // 0.025% default taker fee
    }
  }

  /**
   * Validate market exists and is active
   */
  async validateMarket(market: string): Promise<boolean> {
    try {
      const markets = await this.getMarkets([market]);
      const marketData = markets.find(m => m.name === market);
      return marketData ? marketData.active && marketData.status === 'ACTIVE' : false;
    } catch (error) {
      console.error('Error validating market:', error);
      return false;
    }
  }

  /**
   * Convert timeframe to Extended API interval format
   */
  convertTimeframeToInterval(timeframe: string): string {
    const intervalMap: Record<string, string> = {
      '1m': 'PT1M',
      '5m': 'PT5M',
      '15m': 'PT15M',
      '30m': 'PT30M',
      '1h': 'PT1H',
      '2h': 'PT2H',
      '4h': 'PT4H',
      '8h': 'PT8H',
      '12h': 'PT12H',
      '1d': 'PT24H',
      '1w': 'P7D',
      '1M': 'P30D'
    };
    
    return intervalMap[timeframe] || 'PT1H'; // Default to 1 hour
  }

  /**
   * Convert Extended API interval to timeframe
   */
  convertIntervalToTimeframe(interval: string): string {
    const timeframeMap: Record<string, string> = {
      'PT1M': '1m',
      'PT5M': '5m',
      'PT15M': 'PT15M',
      'PT30M': '30m',
      'PT1H': '1h',
      'PT2H': '2h',
      'PT4H': '4h',
      'PT8H': '8h',
      'PT12H': '12h',
      'PT24H': '1d',
      'P7D': '1w',
      'P30D': '1M'
    };
    
    return timeframeMap[interval] || '1h'; // Default to 1 hour
  }
}

// Export singleton instance
export const extendedService = new ExtendedService();
