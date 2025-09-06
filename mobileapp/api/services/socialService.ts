import { apiClient } from '../client';
import { TradingSignal, TraderStats, PaginationOptions } from '../types';

export class SocialService {
  // Trading Signals
  static async getTrendingSignals(options?: PaginationOptions): Promise<TradingSignal[]> {
    return apiClient.get<TradingSignal[]>('/social-trading/trending-signals', options);
  }

  static async getTopTraders(options?: PaginationOptions & { 
    timeframe?: 'day' | 'week' | 'month' 
  }): Promise<TraderStats[]> {
    return apiClient.get<TraderStats[]>('/social-trading/top-traders', options);
  }

  static async getTraderStats(userId: string): Promise<TraderStats> {
    return apiClient.get<TraderStats>(`/social-trading/trader-stats/${userId}`);
  }

  static async getMarketData(market: string): Promise<{
    market: string;
    lastPrice: string;
    markPrice: string;
    indexPrice: string;
    dailyChange: string;
    volume24h: string;
    bestBid: string;
    bestAsk: string;
    spread: string;
    timestamp: Date;
  }> {
    return apiClient.get(`/social-trading/market-data/${market}`);
  }

  // Copy Trading
  static async executeCopyTrade(data: {
    originalPostId: string;
    quantity: string;
    leverage: string;
    maxSlippage: number;
    executeImmediately: boolean;
  }): Promise<{
    copyTradeId: string;
    extendedOrderId: string;
    status: string;
    estimatedCost: string;
    message: string;
  }> {
    return apiClient.post('/social-trading/copy-trade', data);
  }

  // Signal Creation
  static async createTradingSignal(data: {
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
    expiresAt?: string;
  }): Promise<{ id: string; message: string }> {
    return apiClient.post('/social-trading/signals', data);
  }

  // Utility methods
  static calculateCopyTradeRisk(
    originalQuantity: string,
    copyQuantity: string,
    leverage: string,
    currentPrice: string
  ): {
    riskAmount: number;
    maxLoss: number;
    positionValue: number;
  } {
    const qty = parseFloat(copyQuantity);
    const lev = parseFloat(leverage);
    const price = parseFloat(currentPrice);

    const positionValue = qty * price;
    const riskAmount = positionValue / lev;
    const maxLoss = riskAmount; // Maximum loss is the margin

    return {
      riskAmount,
      maxLoss,
      positionValue,
    };
  }

  static formatRiskLevel(riskLevel: 'LOW' | 'MEDIUM' | 'HIGH'): {
    label: string;
    color: string;
    description: string;
  } {
    switch (riskLevel) {
      case 'LOW':
        return {
          label: 'Low Risk',
          color: '#0ECB81',
          description: 'Conservative approach with lower potential returns',
        };
      case 'MEDIUM':
        return {
          label: 'Medium Risk',
          color: '#FCD535',
          description: 'Balanced risk-reward ratio',
        };
      case 'HIGH':
        return {
          label: 'High Risk',
          color: '#F6465D',
          description: 'Aggressive strategy with higher potential returns',
        };
      default:
        return {
          label: 'Unknown',
          color: '#848E9C',
          description: 'Risk level not specified',
        };
    }
  }

  static formatConfidenceLevel(confidence: number): {
    label: string;
    color: string;
    description: string;
  } {
    if (confidence >= 80) {
      return {
        label: 'Very High',
        color: '#0ECB81',
        description: 'Trader is very confident in this signal',
      };
    } else if (confidence >= 60) {
      return {
        label: 'High',
        color: '#FCD535',
        description: 'Trader has good confidence in this signal',
      };
    } else if (confidence >= 40) {
      return {
        label: 'Medium',
        color: '#F7931A',
        description: 'Moderate confidence level',
      };
    } else {
      return {
        label: 'Low',
        color: '#F6465D',
        description: 'Lower confidence - proceed with caution',
      };
    }
  }

  static calculateSignalPerformance(
    entryPrice: string,
    currentPrice: string,
    side: 'BUY' | 'SELL'
  ): {
    pnl: number;
    pnlPercentage: number;
    status: 'profit' | 'loss' | 'breakeven';
  } {
    const entry = parseFloat(entryPrice);
    const current = parseFloat(currentPrice);

    let pnlPercentage: number;
    if (side === 'BUY') {
      pnlPercentage = ((current - entry) / entry) * 100;
    } else {
      pnlPercentage = ((entry - current) / entry) * 100;
    }

    const pnl = pnlPercentage;
    let status: 'profit' | 'loss' | 'breakeven';

    if (pnl > 0.1) {
      status = 'profit';
    } else if (pnl < -0.1) {
      status = 'loss';
    } else {
      status = 'breakeven';
    }

    return { pnl, pnlPercentage, status };
  }
}
