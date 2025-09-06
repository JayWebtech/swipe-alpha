import { apiClient } from '../client';
import { 
  Market, 
  MarketStats, 
  Candle, 
  Trade, 
  OrderBook, 
  CandleQueryOptions 
} from '../types';

export class MarketService {
  // Get all available markets
  static async getMarkets(symbols?: string[]): Promise<Market[]> {
    const params = symbols ? { market: symbols } : undefined;
    return apiClient.get<Market[]>('/markets', params);
  }

  // Get market statistics
  static async getMarketStats(symbol: string): Promise<MarketStats> {
    return apiClient.get<MarketStats>(`/markets/${symbol}/stats`);
  }

  // Get candlestick data
  static async getCandles(
    symbol: string,
    options: CandleQueryOptions & { 
      candleType?: 'trades' | 'mark-prices' | 'index-prices' 
    } = { interval: '1h' }
  ): Promise<Candle[]> {
    const { candleType = 'trades', ...params } = options;
    return apiClient.get<Candle[]>(`/markets/${symbol}/candles/${candleType}`, params);
  }

  // Get recent trades
  static async getTrades(symbol: string, limit?: number): Promise<Trade[]> {
    return apiClient.get<Trade[]>(`/markets/${symbol}/trades`, { limit });
  }

  // Get order book
  static async getOrderBook(symbol: string, depth?: number): Promise<OrderBook> {
    return apiClient.get<OrderBook>(`/markets/${symbol}/orderbook`, { depth });
  }

  // Utility methods
  static convertSymbolFormat(symbol: string): string {
    return symbol.replace('/', '-');
  }

  static convertToDisplayFormat(symbol: string): string {
    return symbol.replace('-', '/');
  }

  static formatPrice(price: string | number, decimals: number = 2): string {
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  static formatPercentage(percentage: string | number): string {
    const num = typeof percentage === 'string' ? parseFloat(percentage) : percentage;
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
  }

  static getPopularTradingPairs(): string[] {
    return [
      'BTC-USD',
      'ETH-USD', 
      'SOL-USD',
      'AAVE-USD',
      'UNI-USD',
      'LINK-USD',
      'MATIC-USD',
      'ADA-USD',
      'DOT-USD',
      'STRK-USD',
    ];
  }

  static getAvailableTimeframes() {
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
