import { extendedService } from './extendedService';
import { 
  TradingSignal, 
  CopyTradeExecution, 
  TraderStats,
  ExtendedTradeExecution,
  CreateCopiedTradeRequest 
} from '../types';

export class SocialTradingService {
  private extendedService = extendedService;

  /**
   * Execute a trade signal via Extended.finance
   */
  async executeTradeSignal(
    signal: TradingSignal
  ): Promise<ExtendedTradeExecution> {
    try {
      // Get current market price for validation
      //const marketStats = await this.extendedService.getMarketStats(signal.market);
      const entryPrice = parseFloat(signal.entryPrice);
      
      // Calculate slippage tolerance (2% for market orders, 0.5% for limit orders)
      const slippageTolerance = signal.side === 'BUY' ? 0.02 : -0.02;
      const maxPrice = signal.side === 'BUY' 
        ? (entryPrice * (1 + Math.abs(slippageTolerance))).toString()
        : (entryPrice * (1 - Math.abs(slippageTolerance))).toString();

      // Create order via Extended.finance
      const orderRequest: any = {
        market: signal.market,
        type: 'LIMIT' as const,
        side: signal.side,
        qty: signal.quantity,
        price: maxPrice,
        timeInForce: 'GTT' as const,
        expiryEpochMillis: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
        reduceOnly: false,
        postOnly: false,
      };

      // Add stop loss and take profit if specified
      if (signal.takeProfit) {
        orderRequest.takeProfit = signal.takeProfit;
      }

      if (signal.stopLoss) {
        orderRequest.stopLoss = signal.stopLoss;
      }

      const orderResponse = await this.extendedService.createOrder(orderRequest);

      return {
        extendedOrderId: orderResponse.data.id.toString(),
        market: signal.market,
        side: signal.side,
        type: 'LIMIT',
        quantity: signal.quantity,
        price: maxPrice,
        leverage: signal.leverage,
        status: 'PENDING',
        executedAt: new Date()
      };

    } catch (error) {
      console.error('Failed to execute trade signal:', error);
      throw new Error(`Failed to execute trade: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Execute a copy trade based on an original signal
   */
  async executeCopyTrade(
    followerUserId: string,
    originalSignal: TradingSignal,
    copyRequest: CreateCopiedTradeRequest
  ): Promise<CopyTradeExecution> {
    try {
      // Validate copy trade parameters
      if (parseFloat(copyRequest.quantity) <= 0) {
        throw new Error('Invalid quantity for copy trade');
      }

      // Get current market data
      const marketStats = await this.extendedService.getMarketStats(originalSignal.market);
      const currentPrice = parseFloat(marketStats.marketStats.lastPrice);
      const originalEntryPrice = parseFloat(originalSignal.entryPrice);

      // Calculate acceptable entry price with slippage
      const maxSlippage = copyRequest.maxSlippage || 2; // Default 2% slippage
      const slippageMultiplier = originalSignal.side === 'BUY' 
        ? (1 + maxSlippage / 100) 
        : (1 - maxSlippage / 100);
      
      const maxAcceptablePrice = (originalEntryPrice * slippageMultiplier).toString();

      // Check if current price is within acceptable range
      const priceDeviation = Math.abs((currentPrice - originalEntryPrice) / originalEntryPrice) * 100;
      if (priceDeviation > maxSlippage) {
        throw new Error(`Current price has moved ${priceDeviation.toFixed(2)}% from signal entry price, exceeding max slippage of ${maxSlippage}%`);
      }

      // Create the copy trade order
      const copyTradeOrder: any = {
        market: originalSignal.market,
        type: 'LIMIT' as const,
        side: originalSignal.side,
        qty: copyRequest.quantity,
        price: maxAcceptablePrice,
        timeInForce: 'GTT' as const,
        expiryEpochMillis: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
        reduceOnly: false,
        postOnly: false,
      };

      // Add TP/SL from original signal if present
      if (originalSignal.takeProfit) {
        copyTradeOrder.takeProfit = originalSignal.takeProfit;
      }

      if (originalSignal.stopLoss) {
        copyTradeOrder.stopLoss = originalSignal.stopLoss;
      }

      const orderResponse = await this.extendedService.createOrder(copyTradeOrder);

      return {
        id: `copy-exec-${Date.now()}`,
        copyTradeId: copyRequest.originalPostId,
        originalSignalId: originalSignal.id,
        followerUserId: followerUserId,
        traderUserId: originalSignal.userId,
        extendedOrderId: orderResponse.data.id.toString(),
        market: originalSignal.market,
        side: originalSignal.side,
        quantity: copyRequest.quantity,
        price: maxAcceptablePrice,
        leverage: copyRequest.leverage || originalSignal.leverage,
        status: 'PENDING',
        executedAt: new Date()
      };

    } catch (error) {
      console.error('Failed to execute copy trade:', error);
      throw new Error(`Failed to execute copy trade: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Calculate trader performance statistics
   */
  async calculateTraderStats(userId: string): Promise<TraderStats> {
    try {
      // This would typically query your database for historical trade data
      // For now, returning mock data structure
      
      return {
        userId,
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        winRate: 0,
        totalPnl: '0',
        totalPnlPercentage: 0,
        avgWin: '0',
        avgLoss: '0',
        maxWin: '0',
        maxLoss: '0',
        sharpeRatio: 0,
        maxDrawdown: 0,
        profitFactor: 0,
        followers: 0,
        copiers: 0,
        monthlyReturn: 0,
        updatedAt: new Date()
      };
    } catch (error) {
      console.error('Failed to calculate trader stats:', error);
      throw new Error(`Failed to calculate trader stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get real-time market data for a trading signal
   */
  async getSignalMarketData(market: string) {
    try {
      const [marketStats, orderbook] = await Promise.all([
        this.extendedService.getMarketStats(market),
        this.extendedService.getOrderBook(market)
      ]);

      return {
        market,
        lastPrice: marketStats.marketStats.lastPrice,
        markPrice: marketStats.marketStats.markPrice,
        indexPrice: marketStats.marketStats.indexPrice,
        dailyChange: marketStats.marketStats.dailyPriceChangePercentage,
        volume24h: marketStats.marketStats.dailyVolume,
        bestBid: orderbook.bid[0]?.price || '0',
        bestAsk: orderbook.ask[0]?.price || '0',
        spread: orderbook.ask[0] && orderbook.bid[0] 
          ? ((parseFloat(orderbook.ask[0].price) - parseFloat(orderbook.bid[0].price)) / parseFloat(orderbook.bid[0].price) * 100).toFixed(4)
          : '0',
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Failed to get signal market data:', error);
      throw new Error(`Failed to get market data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validate if a user can execute a copy trade
   */
  async validateCopyTrade(
    originalSignal: TradingSignal,
    copyRequest: CreateCopiedTradeRequest
  ): Promise<{ valid: boolean; reason?: string; estimatedCost?: string }> {
    try {
      // Get user's Extended.finance account balance
      // This would require the user's API key, which should be stored securely
      
      const marketStats = await this.extendedService.getMarketStats(originalSignal.market);
      const currentPrice = parseFloat(marketStats.marketStats.lastPrice);
      const quantity = parseFloat(copyRequest.quantity);
      const leverage = parseFloat(copyRequest.leverage || originalSignal.leverage);
      
      // Calculate estimated cost (position value / leverage + fees)
      const positionValue = currentPrice * quantity;
      const requiredMargin = positionValue / leverage;
      const estimatedFee = positionValue * 0.00025; // 0.025% taker fee
      const totalCost = requiredMargin + estimatedFee;

      return {
        valid: true, // Would check against actual balance
        estimatedCost: totalCost.toFixed(6)
      };

    } catch (error) {
      console.error('Failed to validate copy trade:', error);
      return {
        valid: false,
        reason: `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get popular trading signals (trending posts with high copy rates)
   */
  async getTrendingSignals(): Promise<TradingSignal[]> {
    // This would query your database for popular signals
    // Based on metrics like copy count, success rate, recent performance
    return [];
  }

  /**
   * Get top performing traders
   */
  async getTopTraders(): Promise<TraderStats[]> {
    // This would query your database for top performing traders
    // Based on metrics like win rate, total PnL, Sharpe ratio, etc.
    return [];
  }
}
