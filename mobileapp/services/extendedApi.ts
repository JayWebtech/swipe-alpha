import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import {
  MarketStats,
  Market,
  Candle,
  Trade,
  OrderBook,
  Position,
  Balance,
  CreateOrderRequest,
} from '../types';

// API Configuration
const API_CONFIG = {
  baseURL: "http://192.168.0.101:3000/api/",
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

class ExtendedApiService {
  private axiosInstance: AxiosInstance;
  private authToken: string | null = null;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_CONFIG.baseURL,
      timeout: API_CONFIG.timeout,
      headers: API_CONFIG.headers,
    });

    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.authToken) {
          config.headers.Authorization = `Bearer ${this.authToken}`;
        }
        
        console.log(`Making API request to: ${config.baseURL}${config.url}`, {
          method: config.method?.toUpperCase(),
          headers: config.headers,
        });
        
        return config;
      },
      (error) => {
        console.error('Request interceptor error:', error);
        return Promise.reject(error);
      }
    );

    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        if (response.data && typeof response.data === 'object') {
          // Handle different response formats
          if (response.data.success === false) {
            throw new Error(response.data.error || 'API request failed');
          }
          if (response.data.status === 'OK' && response.data.data) {
            return response.data.data;
          }
          return response.data.data || response.data;
        }
        return response.data;
      },
      (error) => {
        let errorType = 'UNKNOWN';
        let errorMessage = 'Unknown error occurred';
        
        if (error.response) {
          errorType = 'HTTP';
          const errorData = error.response.data;
          errorMessage = errorData?.error || errorData?.message || `HTTP ${error.response.status}: ${error.response.statusText}`;
          
          console.error('API Response Error:', {
            status: error.response.status,
            statusText: error.response.statusText,
            url: error.config?.url,
            headers: error.response.headers,
            errorData: errorData,
          });
        } else if (error.request) {
          errorType = 'NETWORK';
          errorMessage = 'Network request failed - no response received';
        } else if (error.code === 'ECONNABORTED') {
          errorType = 'TIMEOUT';
          errorMessage = 'Request timeout';
        } else {
          errorMessage = error.message;
        }

        console.error(`Extended API Error:`, {
          errorType: errorType,
          error: error,
          errorMessage: errorMessage,
          errorStack: error.stack,
          method: error.config?.method?.toUpperCase(),
          url: error.config?.url,
          timestamp: new Date().toISOString(),
          baseURL: API_CONFIG.baseURL,
        });
        
        throw new Error(errorMessage);
      }
    );
  }

  // Set authentication token
  setAuthToken(token: string) {
    this.authToken = token;
  }

  // Generic API method using axios
  private async apiRequest<T>(
    endpoint: string,
    config: AxiosRequestConfig = {}
  ): Promise<T> {
    try {
      const response = await this.axiosInstance.request<T>({
        url: endpoint,
        ...config,
      });
      return response as T;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get available markets
   */
  async getMarkets(markets?: string[]): Promise<Market[]> {
    const params = markets ? `?${markets.map(m => `market=${m}`).join('&')}` : '';
    return this.apiRequest<Market[]>(`extended/markets${params}`);
  }

  /**
   * Get market statistics
   */
  async getMarketStats(market: string): Promise<Market> {
    return this.apiRequest<Market>(`extended/markets/${market}/stats`);
  }

  /**
   * Get order book for a market
   */
  async getOrderBook(market: string): Promise<OrderBook> {
    return this.apiRequest<OrderBook>(`extended/markets/${market}/orderbook`);
  }

  /**
   * Get recent trades for a market
   */
  async getTrades(market: string): Promise<Trade[]> {
    return this.apiRequest<Trade[]>(`extended/markets/${market}/trades`);
  }

  /**
   * Get candles for a market
   */
  async getCandles(
    market: string,
    candleType: 'trades' | 'mark-prices' | 'index-prices' = 'trades',
    interval: string = '1h',
    limit: number = 100,
    endTime?: number
  ): Promise<Candle[]> {
    const params = new URLSearchParams({
      interval,
      limit: limit.toString(),
    });
    
    if (endTime) {
      params.append('endTime', endTime.toString());
    }

    return this.apiRequest<Candle[]>(`extended/markets/${market}/candles/${candleType}?${params}`);
  }

  // Account Endpoints (Protected)

  /**
   * Get account balance
   */
  async getBalance(): Promise<Balance> {
    return this.apiRequest<Balance>('extended/account/balance');
  }

  /**
   * Get open positions
   */
  async getPositions(markets?: string[], side?: 'LONG' | 'SHORT'): Promise<Position[]> {
    const params = new URLSearchParams();
    if (markets) {
      markets.forEach(market => params.append('market', market));
    }
    if (side) {
      params.append('side', side);
    }
    
    const query = params.toString() ? `?${params}` : '';
    return this.apiRequest<Position[]>(`extended/account/positions${query}`);
  }

  /**
   * Create a new order
   */
  async createOrder(orderData: CreateOrderRequest): Promise<{ orderId: string }> {
    return this.apiRequest<{ orderId: string }>('extended/account/orders', {
      method: 'POST',
      data: orderData,
    });
  }

  // WebSocket Connection Info

  /**
   * Get WebSocket connection info for order book
   */
  async getOrderBookWebSocket(market: string, depth?: number): Promise<{ wsUrl: string; headers: Record<string, string> }> {
    const params = depth ? `?depth=${depth}` : '';
    return this.apiRequest<{ wsUrl: string; headers: Record<string, string> }>(`extended/ws/orderbook/${market}${params}`);
  }

  /**
   * Get WebSocket connection info for trades
   */
  async getTradesWebSocket(market: string): Promise<{ wsUrl: string; headers: Record<string, string> }> {
    return this.apiRequest<{ wsUrl: string; headers: Record<string, string> }>(`extended/ws/trades/${market}`);
  }

  /**
   * Get WebSocket connection info for candles stream
   */
  async getCandlesWebSocket(
    market: string, 
    candleType: 'trades' | 'mark-prices' | 'index-prices',
    interval: string
  ): Promise<{ wsUrl: string; headers: Record<string, string> }> {
    return this.apiRequest<{ wsUrl: string; headers: Record<string, string> }>(
      `extended/ws/candles/${market}/${candleType}?interval=${interval}`
    );
  }

  /**
   * Get WebSocket connection info for account updates
   */
  async getAccountWebSocket(): Promise<{ wsUrl: string; headers: Record<string, string> }> {
    return this.apiRequest<{ wsUrl: string; headers: Record<string, string> }>('extended/ws/account');
  }

  // Utility Methods

  /**
   * Format price for display
   */
  formatPrice(price: string | number, precision: number = 2): string {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return numPrice.toFixed(precision);
  }

  /**
   * Format percentage for display
   */
  formatPercentage(percentage: string | number): string {
    const numPercentage = typeof percentage === 'string' ? parseFloat(percentage) : percentage;
    const sign = numPercentage >= 0 ? '+' : '';
    return `${sign}${numPercentage.toFixed(2)}%`;
  }

  /**
   * Convert symbol format (e.g., 'BTC/USD' to 'BTC-USD')
   */
  convertSymbolFormat(symbol: string): string {
    return symbol.replace('/', '-');
  }

  /**
   * Convert back to display format (e.g., 'BTC-USD' to 'BTC/USD')
   */
  convertToDisplayFormat(symbol: string): string {
    return symbol.replace('-', '/');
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
    
    const converted = intervalMap[timeframe] || 'PT1H';
    console.log(`Converting timeframe '${timeframe}' to '${converted}'`);
    return converted;
  }

  /**
   * Get available timeframes
   */
  getAvailableTimeframes(): Array<{ label: string; value: string }> {
    return [
      { label: '1M', value: '1m' },
      { label: '5M', value: '5m' },
      { label: '15M', value: '15m' },
      { label: '30M', value: '30m' },
      { label: '1H', value: '1h' },
      { label: '4H', value: '4h' },
      { label: '1D', value: '1d' },
      { label: '1W', value: '1w' },
    ];
  }

}

// Export singleton instance
export const extendedApi = new ExtendedApiService();

// Export default
export default extendedApi;
