import { apiClient } from '../client';
import { 
  Balance, 
  Position, 
  Order, 
  CreateOrderRequest, 
  OrdersQueryOptions 
} from '../types';

export class TradingService {
  // Account Management
  static async getBalance(): Promise<Balance[]> {
    return apiClient.get<Balance[]>('/user/balance');
  }

  static async getPositions(market?: string): Promise<Position[]> {
    return apiClient.get<Position[]>('/user/positions', { market });
  }

  // Order Management
  static async getOrders(options?: OrdersQueryOptions): Promise<Order[]> {
    return apiClient.get<Order[]>('/user/orders', options);
  }

  static async getOrder(orderId: string): Promise<Order> {
    return apiClient.get<Order>(`/user/orders/${orderId}`);
  }

  static async createOrder(orderData: CreateOrderRequest): Promise<{ id: string }> {
    return apiClient.post<{ id: string }>('/user/order', orderData);
  }

  static async cancelOrder(orderId: string): Promise<void> {
    return apiClient.delete<void>(`/user/order/${orderId}`);
  }

  static async cancelAllOrders(market?: string): Promise<void> {
    return apiClient.post<void>('/user/order/massCancel', { market });
  }

  // Leverage Management
  static async getLeverage(market: string): Promise<{ leverage: string }> {
    return apiClient.get<{ leverage: string }>('/user/leverage', { market });
  }

  static async setLeverage(market: string, leverage: string): Promise<{ leverage: string }> {
    return apiClient.patch<{ leverage: string }>('/user/leverage', { 
      market, 
      leverage 
    });
  }

  // Trading Fees
  static async getFees(market?: string): Promise<{ takerFee: string; makerFee: string }> {
    return apiClient.get<{ takerFee: string; makerFee: string }>('/user/fees', { market });
  }

  // WebSocket Connection Info
  static async getOrderBookWebSocket(market: string): Promise<{ url: string; channel: string }> {
    return apiClient.get<{ url: string; channel: string }>(`/ws/orderbook/${market}`);
  }

  static async getTradesWebSocket(market: string): Promise<{ url: string; channel: string }> {
    return apiClient.get<{ url: string; channel: string }>(`/ws/trades/${market}`);
  }

  static async getAccountWebSocket(): Promise<{ url: string; channel: string }> {
    return apiClient.get<{ url: string; channel: string }>('/ws/account');
  }

  // Utility methods
  static calculatePositionValue(size: string, price: string): number {
    return parseFloat(size) * parseFloat(price);
  }

  static calculatePnL(
    side: 'LONG' | 'SHORT',
    entryPrice: string,
    currentPrice: string,
    size: string
  ): { pnl: number; pnlPercentage: number } {
    const entry = parseFloat(entryPrice);
    const current = parseFloat(currentPrice);
    const positionSize = parseFloat(size);

    let pnl: number;
    if (side === 'LONG') {
      pnl = (current - entry) * positionSize;
    } else {
      pnl = (entry - current) * positionSize;
    }

    const pnlPercentage = (pnl / (entry * positionSize)) * 100;

    return { pnl, pnlPercentage };
  }

  static calculateLiquidationPrice(
    side: 'LONG' | 'SHORT',
    entryPrice: string,
    leverage: string,
    maintenanceMarginRate: number = 0.005 // 0.5% default
  ): number {
    const entry = parseFloat(entryPrice);
    const lev = parseFloat(leverage);

    if (side === 'LONG') {
      return entry * (1 - (1 / lev) + maintenanceMarginRate);
    } else {
      return entry * (1 + (1 / lev) - maintenanceMarginRate);
    }
  }

  static formatOrderType(type: string): string {
    switch (type) {
      case 'LIMIT':
        return 'Limit';
      case 'MARKET':
        return 'Market';
      case 'CONDITIONAL':
        return 'Stop';
      default:
        return type;
    }
  }

  static formatOrderStatus(status: string): string {
    switch (status) {
      case 'PENDING':
        return 'Open';
      case 'FILLED':
        return 'Filled';
      case 'CANCELLED':
        return 'Cancelled';
      case 'REJECTED':
        return 'Rejected';
      default:
        return status;
    }
  }
}
