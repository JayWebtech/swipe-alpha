import express from 'express';
import { z } from 'zod';
import { protect } from '../middleware/auth';
import { SocialTradingService } from '../services/socialTradingService';

const router = express.Router();
const socialTradingService = new SocialTradingService();

// Validation schemas
// const createTradingSignalSchema = z.object({
//   postId: z.string().uuid(),
//   market: z.string().min(1),
//   side: z.enum(['BUY', 'SELL']),
//   entryPrice: z.string().min(1),
//   quantity: z.string().min(1),
//   leverage: z.string().min(1),
//   timeframe: z.string().min(1),
//   analysis: z.string().min(10).max(1000),
//   confidence: z.number().min(1).max(100),
//   riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
//   stopLoss: z.string().optional(),
//   takeProfit: z.string().optional(),
//   expiresAt: z.string().datetime().optional()
// });

const copyTradeSchema = z.object({
  originalPostId: z.string().uuid(),
  quantity: z.string().min(1),
  leverage: z.string().min(1),
  maxSlippage: z.number().min(0).max(10),
  executeImmediately: z.boolean()
});

/**
 * @swagger
 * /social-trading/signals:
 *   post:
 *     summary: Create a trading signal
 *     description: Create a new trading signal for a post that others can copy
 *     tags: [Social Trading]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - postId
 *               - market
 *               - side
 *               - entryPrice
 *               - quantity
 *               - leverage
 *               - timeframe
 *               - analysis
 *               - confidence
 *               - riskLevel
 *             properties:
 *               postId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the associated trading post
 *               market:
 *                 type: string
 *                 description: Trading pair (e.g., BTC-USD)
 *                 example: "BTC-USD"
 *               side:
 *                 type: string
 *                 enum: [BUY, SELL]
 *                 description: Trade direction
 *               entryPrice:
 *                 type: string
 *                 description: Entry price for the trade
 *                 example: "50000.00"
 *               quantity:
 *                 type: string
 *                 description: Position size in base asset
 *                 example: "0.1"
 *               leverage:
 *                 type: string
 *                 description: Leverage multiplier
 *                 example: "10"
 *               timeframe:
 *                 type: string
 *                 description: Expected trade duration
 *                 example: "1H"
 *               analysis:
 *                 type: string
 *                 description: Trading analysis and reasoning
 *                 example: "BTC showing strong bullish momentum with breakout above resistance"
 *               confidence:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 100
 *                 description: Confidence level in the trade
 *                 example: 85
 *               riskLevel:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH]
 *                 description: Risk assessment of the trade
 *               stopLoss:
 *                 type: string
 *                 description: Stop loss price
 *                 example: "48000.00"
 *               takeProfit:
 *                 type: string
 *                 description: Take profit price
 *                 example: "55000.00"
 *               expiresAt:
 *                 type: string
 *                 format: date-time
 *                 description: When the signal expires
 *     responses:
 *       201:
 *         description: Trading signal created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     message:
 *                       type: string
 *                       example: "Trading signal created successfully"
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 */
router.post('/signals', protect, async (_, res) => {
  try {
    // const signalData = createTradingSignalSchema.parse(req.body);
    // const userId = req.user!.id;

    // Create trading signal in database
    // This would typically save to your database
    const signalId = `signal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // const signal = {
    //   id: signalId,
    //   userId,
    //   ...signalData,
    //   createdAt: new Date(),
    //   expiresAt: signalData.expiresAt ? new Date(signalData.expiresAt) : undefined
    // };

    // Save signal to database (implement based on your database choice)
    // await saveSignalToDatabase(signal);

    return res.status(201).json({
      success: true,
      data: {
        id: signalId,
        message: 'Trading signal created successfully'
      }
    });

  } catch (error: any) {
    console.error('Error creating trading signal:', error);
    return res.status(400).json({
      success: false,
      error: error.message || 'Failed to create trading signal'
    });
  }
});

/**
 * @swagger
 * /social-trading/copy-trade:
 *   post:
 *     summary: Execute a copy trade
 *     description: Copy a trading signal and optionally execute it immediately via Extended.finance
 *     tags: [Social Trading]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - originalPostId
 *               - quantity
 *             properties:
 *               originalPostId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the original trading post to copy
 *               quantity:
 *                 type: string
 *                 description: Position size for the copy trade
 *                 example: "0.05"
 *               leverage:
 *                 type: string
 *                 description: Override leverage (optional)
 *                 example: "5"
 *               maxSlippage:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 10
 *                 description: Maximum acceptable slippage percentage
 *                 example: 2
 *               executeImmediately:
 *                 type: boolean
 *                 description: Execute trade immediately via Extended.finance
 *                 example: true
 *     responses:
 *       201:
 *         description: Copy trade executed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     copyTradeId:
 *                       type: string
 *                     extendedOrderId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [PENDING, EXECUTED, FAILED]
 *                     estimatedCost:
 *                       type: string
 *                     message:
 *                       type: string
 *       400:
 *         description: Invalid request or insufficient funds
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Original post not found
 */
router.post('/copy-trade', protect, async (req, res) => {
  try {
    const copyData = copyTradeSchema.parse(req.body);
    const followerUserId = req.user!.id;

    // Get original trading signal from database
    // const originalSignal = await getSignalFromDatabase(copyData.originalPostId);
    // For now, using mock data
    const originalSignal = {
      id: 'signal-123',
      userId: 'trader-456',
      postId: copyData.originalPostId,
      market: 'BTC-USD',
      side: 'BUY' as const,
      entryPrice: '50000.00',
      quantity: '0.1',
      leverage: '10',
      timeframe: '1H',
      analysis: 'Strong bullish momentum',
      confidence: 85,
      riskLevel: 'MEDIUM' as const,
      stopLoss: '48000.00',
      takeProfit: '55000.00',
      createdAt: new Date()
    };

    // Validate copy trade
    const validation = await socialTradingService.validateCopyTrade(
      originalSignal,
      copyData
    );

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.reason || 'Copy trade validation failed'
      });
    }

    let copyTradeResult;
    
    if (copyData.executeImmediately) {
      // Get user's Extended.finance credentials (should be stored securely)
      // const userCredentials = await getUserExtendedCredentials(followerUserId);
      // Execute copy trade via Extended.finance
      copyTradeResult = await socialTradingService.executeCopyTrade(
        followerUserId,
        originalSignal,
        copyData
      );
    } else {
      // Just save copy trade intent without executing
      copyTradeResult = {
        id: `copy-${Date.now()}`,
        copyTradeId: copyData.originalPostId,
        originalSignalId: originalSignal.id,
        followerUserId: followerUserId,
        traderUserId: originalSignal.userId,
        extendedOrderId: '',
        market: originalSignal.market,
        side: originalSignal.side,
        quantity: copyData.quantity,
        price: originalSignal.entryPrice,
        leverage: copyData.leverage || originalSignal.leverage,
        status: 'PENDING' as const,
        executedAt: new Date()
      };
    }

    // Save copy trade to database
    // await saveCopyTradeToDatabase(copyTradeResult);

    return res.status(201).json({
      success: true,
      data: {
        copyTradeId: copyTradeResult.id,
        extendedOrderId: copyTradeResult.extendedOrderId,
        status: copyTradeResult.status,
        estimatedCost: validation.estimatedCost,
        message: copyData.executeImmediately 
          ? 'Copy trade executed successfully' 
          : 'Copy trade saved, execute manually when ready'
      }
    });

  } catch (error: any) {
    console.error('Error executing copy trade:', error);
    return res.status(400).json({
      success: false,
      error: error.message || 'Failed to execute copy trade'
    });
  }
});

/**
 * @swagger
 * /social-trading/market-data/{market}:
 *   get:
 *     summary: Get real-time market data
 *     description: Get current market data for a trading pair from Extended.finance
 *     tags: [Social Trading]
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Trading pair (e.g., BTC-USD)
 *         example: "BTC-USD"
 *     responses:
 *       200:
 *         description: Market data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     market:
 *                       type: string
 *                       example: "BTC-USD"
 *                     lastPrice:
 *                       type: string
 *                       example: "50000.00"
 *                     markPrice:
 *                       type: string
 *                       example: "50010.00"
 *                     indexPrice:
 *                       type: string
 *                       example: "50005.00"
 *                     dailyChange:
 *                       type: string
 *                       example: "2.5"
 *                     volume24h:
 *                       type: string
 *                       example: "1000000.00"
 *                     bestBid:
 *                       type: string
 *                       example: "49995.00"
 *                     bestAsk:
 *                       type: string
 *                       example: "50005.00"
 *                     spread:
 *                       type: string
 *                       example: "0.02"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *       404:
 *         description: Market not found
 *       500:
 *         description: Failed to fetch market data
 */
router.get('/market-data/:market', async (req, res) => {
  try {
    const market = req.params.market!;
    
    const marketData = await socialTradingService.getSignalMarketData(market);

    res.json({
      success: true,
      data: marketData
    });

  } catch (error: any) {
    console.error('Error fetching market data:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch market data'
    });
  }
});

/**
 * @swagger
 * /social-trading/trending-signals:
 *   get:
 *     summary: Get trending trading signals
 *     description: Get popular trading signals based on copy rates and performance
 *     tags: [Social Trading]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of signals to return
 *     responses:
 *       200:
 *         description: Trending signals retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       userId:
 *                         type: string
 *                       postId:
 *                         type: string
 *                       market:
 *                         type: string
 *                       side:
 *                         type: string
 *                       entryPrice:
 *                         type: string
 *                       confidence:
 *                         type: number
 *                       riskLevel:
 *                         type: string
 *                       copyCount:
 *                         type: number
 *                       successRate:
 *                         type: number
 */
router.get('/trending-signals', async (_, res) => {
  try {
    //const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    
    const trendingSignals = await socialTradingService.getTrendingSignals();

    return res.json({
      success: true,
      data: trendingSignals
    });

  } catch (error: any) {
    console.error('Error fetching trending signals:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch trending signals'
    });
  }
});

/**
 * @swagger
 * /social-trading/top-traders:
 *   get:
 *     summary: Get top performing traders
 *     description: Get leaderboard of top performing traders based on various metrics
 *     tags: [Social Trading]
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [day, week, month]
 *           default: week
 *         description: Timeframe for performance calculation
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of traders to return
 *     responses:
 *       200:
 *         description: Top traders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       userId:
 *                         type: string
 *                       totalTrades:
 *                         type: number
 *                       winRate:
 *                         type: number
 *                       totalPnl:
 *                         type: string
 *                       totalPnlPercentage:
 *                         type: number
 *                       sharpeRatio:
 *                         type: number
 *                       followers:
 *                         type: number
 *                       copiers:
 *                         type: number
 *                       monthlyReturn:
 *                         type: number
 */
router.get('/top-traders', async (_, res) => {
  try {
    // const timeframe = (req.query.timeframe as 'day' | 'week' | 'month') || 'week';
    // const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
    
    const topTraders = await socialTradingService.getTopTraders();

    res.json({
      success: true,
      data: topTraders
    });

  } catch (error: any) {
    console.error('Error fetching top traders:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch top traders'
    });
  }
});

/**
 * @swagger
 * /social-trading/trader-stats/{userId}:
 *   get:
 *     summary: Get trader performance statistics
 *     description: Get detailed performance statistics for a specific trader
 *     tags: [Social Trading]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID of the trader
 *     responses:
 *       200:
 *         description: Trader statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                     totalTrades:
 *                       type: number
 *                     winningTrades:
 *                       type: number
 *                     losingTrades:
 *                       type: number
 *                     winRate:
 *                       type: number
 *                     totalPnl:
 *                       type: string
 *                     avgWin:
 *                       type: string
 *                     avgLoss:
 *                       type: string
 *                     maxWin:
 *                       type: string
 *                     maxLoss:
 *                       type: string
 *                     sharpeRatio:
 *                       type: number
 *                     maxDrawdown:
 *                       type: number
 *                     profitFactor:
 *                       type: number
 *                     followers:
 *                       type: number
 *                     copiers:
 *                       type: number
 *       404:
 *         description: Trader not found
 */
router.get('/trader-stats/:userId', async (req, res) => {
  try {
    const userId = req.params.userId!;
    
    const traderStats = await socialTradingService.calculateTraderStats(userId);

    res.json({
      success: true,
      data: traderStats
    });

  } catch (error: any) {
    console.error('Error fetching trader stats:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch trader statistics'
    });
  }
});

export default router;
