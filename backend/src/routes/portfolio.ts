import express from 'express';
import { query } from '../models/database';
import { protect } from '../middleware/auth';

const router = express.Router();

/**
 * @swagger
 * /portfolio/summary:
 *   get:
 *     summary: Get user portfolio summary
 *     description: Retrieve a comprehensive summary of the user's trading portfolio including performance metrics and recent trades
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Portfolio summary retrieved successfully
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
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalPnl:
 *                           type: number
 *                           description: Total profit and loss
 *                           example: 1500.50
 *                         winRate:
 *                           type: number
 *                           description: Win rate as a decimal (0.75 = 75%)
 *                           example: 0.75
 *                         totalTrades:
 *                           type: integer
 *                           description: Total number of trades
 *                           example: 100
 *                         activeTrades:
 *                           type: integer
 *                           description: Number of active trades
 *                           example: 5
 *                         closedTrades:
 *                           type: integer
 *                           description: Number of closed trades
 *                           example: 95
 *                     copiedTrades:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           description: Total number of copied trades
 *                           example: 25
 *                         active:
 *                           type: integer
 *                           description: Number of active copied trades
 *                           example: 3
 *                         closed:
 *                           type: integer
 *                           description: Number of closed copied trades
 *                           example: 22
 *                         totalPnl:
 *                           type: number
 *                           description: Total P&L from copied trades
 *                           example: 250.75
 *                     recentTrades:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           symbol:
 *                             type: string
 *                             example: "BTC-USD"
 *                           direction:
 *                             type: string
 *                             enum: [LONG, SHORT]
 *                           entryPrice:
 *                             type: number
 *                             example: 42000
 *                           currentPrice:
 *                             type: number
 *                             example: 42500
 *                           pnl:
 *                             type: number
 *                             example: 500
 *                           pnlPercentage:
 *                             type: number
 *                             example: 1.19
 *                           positionSize:
 *                             type: number
 *                             example: 0.1
 *                           leverage:
 *                             type: integer
 *                             example: 10
 *                           timeframe:
 *                             type: string
 *                             example: "1H"
 *                           strategy:
 *                             type: string
 *                             example: "Breakout"
 *                           status:
 *                             type: string
 *                             enum: [ACTIVE, CLOSED, STOPPED]
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           post:
 *                             type: object
 *                             properties:
 *                               description:
 *                                 type: string
 *                               videoUrl:
 *                                 type: string
 *                               thumbnail:
 *                                 type: string
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/summary', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get portfolio summary
    const summaryResult = await query(
      `SELECT 
        total_pnl, win_rate, total_trades,
        COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active_trades,
        COUNT(CASE WHEN status = 'CLOSED' THEN 1 END) as closed_trades
       FROM users 
       WHERE id = $1`,
      [userId]
    );

    // Get recent trades
    const recentTradesResult = await query(
      `SELECT 
        t.id, t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage,
        t.position_size, t.leverage, t.timeframe, t.strategy, t.status, t.created_at,
        p.description, p.video_url, p.thumbnail
       FROM trades t
       JOIN trading_posts p ON t.post_id = p.id
       WHERE p.user_id = $1
       ORDER BY t.created_at DESC
       LIMIT 10`,
      [userId]
    );

    // Get copied trades summary
    const copiedTradesResult = await query(
      `SELECT 
        COUNT(*) as total_copied,
        COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active_copied,
        COUNT(CASE WHEN status = 'CLOSED' THEN 1 END) as closed_copied,
        SUM(CASE WHEN status = 'CLOSED' THEN pnl ELSE 0 END) as total_copied_pnl
       FROM copied_trades 
       WHERE user_id = $1`,
      [userId]
    );

    const summary = summaryResult.rows[0];
    const recentTrades = recentTradesResult.rows.map((trade: any) => ({
      id: trade.id,
      symbol: trade.symbol,
      direction: trade.direction,
      entryPrice: parseFloat(trade.entry_price),
      currentPrice: parseFloat(trade.current_price),
      pnl: parseFloat(trade.pnl),
      pnlPercentage: parseFloat(trade.pnl_percentage),
      positionSize: parseFloat(trade.position_size),
      leverage: parseInt(trade.leverage),
      timeframe: trade.timeframe,
      strategy: trade.strategy,
      status: trade.status,
      createdAt: trade.created_at,
      post: {
        description: trade.description,
        videoUrl: trade.video_url,
        thumbnail: trade.thumbnail,
      }
    }));

    const copiedSummary = copiedTradesResult.rows[0];

    return res.json({
      success: true,
      data: {
        summary: {
          totalPnl: parseFloat(summary.total_pnl),
          winRate: parseFloat(summary.win_rate),
          totalTrades: parseInt(summary.total_trades),
          activeTrades: parseInt(summary.active_trades),
          closedTrades: parseInt(summary.closed_trades),
        },
        copiedTrades: {
          total: parseInt(copiedSummary.total_copied),
          active: parseInt(copiedSummary.active_copied),
          closed: parseInt(copiedSummary.closed_copied),
          totalPnl: parseFloat(copiedSummary.total_copied_pnl || '0'),
        },
        recentTrades
      }
    });

  } catch (error) {
    console.error('Get portfolio summary error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /portfolio/trades:
 *   get:
 *     summary: Get user trades with pagination
 *     description: Retrieve paginated list of user's trading history
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Number of trades per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, CLOSED, STOPPED]
 *         description: Filter trades by status
 *     responses:
 *       200:
 *         description: Trades retrieved successfully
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
 *                     trades:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           symbol:
 *                             type: string
 *                             example: "BTC-USD"
 *                           direction:
 *                             type: string
 *                             enum: [LONG, SHORT]
 *                           entryPrice:
 *                             type: number
 *                             example: 42000
 *                           currentPrice:
 *                             type: number
 *                             example: 42500
 *                           pnl:
 *                             type: number
 *                             example: 500
 *                           pnlPercentage:
 *                             type: number
 *                             example: 1.19
 *                           positionSize:
 *                             type: number
 *                             example: 0.1
 *                           leverage:
 *                             type: integer
 *                             example: 10
 *                           timeframe:
 *                             type: string
 *                             example: "1H"
 *                           strategy:
 *                             type: string
 *                             example: "Breakout"
 *                           status:
 *                             type: string
 *                             enum: [ACTIVE, CLOSED, STOPPED]
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         hasNext:
 *                           type: boolean
 *                         hasPrev:
 *                           type: boolean
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/trades', protect, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { page = '1', limit = '20', status, symbol } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    let whereClause = 'WHERE p.user_id = $1';
    let params: any[] = [userId];
    let paramCount = 2;

    if (status) {
      whereClause += ` AND t.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (symbol) {
      whereClause += ` AND t.symbol ILIKE $${paramCount}`;
      params.push(`%${symbol}%`);
      paramCount++;
    }

    const tradesQuery = `
      SELECT 
        t.id, t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage,
        t.position_size, t.leverage, t.timeframe, t.strategy, t.stop_loss, t.take_profit, t.status, t.created_at,
        p.id as post_id, p.description, p.video_url, p.thumbnail, p.likes_count, p.comments_count
      FROM trades t
      JOIN trading_posts p ON t.post_id = p.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    params.push(limit, offset);

    const result = await query(tradesQuery, params);

    const trades = result.rows.map((trade: any) => ({
      id: trade.id,
      symbol: trade.symbol,
      direction: trade.direction,
      entryPrice: parseFloat(trade.entry_price),
      currentPrice: parseFloat(trade.current_price),
      pnl: parseFloat(trade.pnl),
      pnlPercentage: parseFloat(trade.pnl_percentage),
      positionSize: parseFloat(trade.position_size),
      leverage: parseInt(trade.leverage),
      timeframe: trade.timeframe,
      strategy: trade.strategy,
      stopLoss: trade.stop_loss ? parseFloat(trade.stop_loss) : undefined,
      takeProfit: trade.take_profit ? parseFloat(trade.take_profit) : undefined,
      status: trade.status,
      createdAt: trade.created_at,
      post: {
        id: trade.post_id,
        description: trade.description,
        videoUrl: trade.video_url,
        thumbnail: trade.thumbnail,
        likes: parseInt(trade.likes_count),
        comments: parseInt(trade.comments_count),
      }
    }));

    return res.json({
      success: true,
      data: { trades }
    });

  } catch (error) {
    console.error('Get trades error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /portfolio/copied-trades:
 *   get:
 *     summary: Get copied trades
 *     description: Retrieve user's copied trades with pagination
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Number of copied trades per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, CLOSED, STOPPED]
 *         description: Filter copied trades by status
 *     responses:
 *       200:
 *         description: Copied trades retrieved successfully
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
 *                     copiedTrades:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           originalPostId:
 *                             type: string
 *                             format: uuid
 *                           symbol:
 *                             type: string
 *                             example: "BTC-USD"
 *                           direction:
 *                             type: string
 *                             enum: [LONG, SHORT]
 *                           entryPrice:
 *                             type: number
 *                             example: 42000
 *                           currentPrice:
 *                             type: number
 *                             example: 42500
 *                           pnl:
 *                             type: number
 *                             example: 500
 *                           pnlPercentage:
 *                             type: number
 *                             example: 1.19
 *                           positionSize:
 *                             type: number
 *                             example: 0.1
 *                           leverage:
 *                             type: integer
 *                             example: 10
 *                           status:
 *                             type: string
 *                             enum: [ACTIVE, CLOSED, STOPPED]
 *                           copiedAt:
 *                             type: string
 *                             format: date-time
 *                           originalTrader:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                                 format: uuid
 *                               username:
 *                                 type: string
 *                               displayName:
 *                                 type: string
 *                               avatar:
 *                                 type: string
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         hasNext:
 *                           type: boolean
 *                         hasPrev:
 *                           type: boolean
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/copied-trades', protect, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { page = '1', limit = '20', status } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    let whereClause = 'WHERE ct.user_id = $1';
    let params: any[] = [userId];
    let paramCount = 2;

    if (status) {
      whereClause += ` AND ct.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    const copiedTradesQuery = `
      SELECT 
        ct.id, ct.original_post_id, ct.symbol, ct.direction, ct.entry_price, ct.current_price,
        ct.pnl, ct.pnl_percentage, ct.position_size, ct.leverage, ct.status, ct.copied_at,
        u.username, u.display_name, u.avatar, u.verified,
        p.description, p.video_url, p.thumbnail
      FROM copied_trades ct
      JOIN trading_posts p ON ct.original_post_id = p.id
      JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY ct.copied_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    params.push(limit, offset);

    const result = await query(copiedTradesQuery, params);

    const copiedTrades = result.rows.map((trade: any) => ({
      id: trade.id,
      originalPostId: trade.original_post_id,
      originalTrader: {
        username: trade.username,
        displayName: trade.display_name,
        avatar: trade.avatar,
        verified: trade.verified,
      },
      symbol: trade.symbol,
      direction: trade.direction,
      entryPrice: parseFloat(trade.entry_price),
      currentPrice: parseFloat(trade.current_price),
      pnl: parseFloat(trade.pnl),
      pnlPercentage: parseFloat(trade.pnl_percentage),
      positionSize: parseFloat(trade.position_size),
      leverage: parseInt(trade.leverage),
      status: trade.status,
      copiedAt: trade.copied_at,
      originalPost: {
        description: trade.description,
        videoUrl: trade.video_url,
        thumbnail: trade.thumbnail,
      }
    }));

    return res.json({
      success: true,
      data: { copiedTrades }
    });

  } catch (error) {
    console.error('Get copied trades error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /portfolio/analytics:
 *   get:
 *     summary: Get performance analytics
 *     description: Get detailed performance analytics and metrics for the user's portfolio
 *     tags: [Portfolio]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y, all]
 *           default: 30d
 *         description: Time period for analytics
 *     responses:
 *       200:
 *         description: Performance analytics retrieved successfully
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
 *                     analytics:
 *                       type: object
 *                       properties:
 *                         totalPnl:
 *                           type: number
 *                           description: Total profit and loss
 *                           example: 1500.50
 *                         winRate:
 *                           type: number
 *                           description: Win rate percentage
 *                           example: 0.75
 *                         totalTrades:
 *                           type: integer
 *                           description: Total number of trades
 *                           example: 100
 *                         avgWin:
 *                           type: number
 *                           description: Average winning trade
 *                           example: 250.75
 *                         avgLoss:
 *                           type: number
 *                           description: Average losing trade
 *                           example: -125.50
 *                         maxDrawdown:
 *                           type: number
 *                           description: Maximum drawdown
 *                           example: -500.00
 *                         sharpeRatio:
 *                           type: number
 *                           description: Sharpe ratio
 *                           example: 1.25
 *                         profitFactor:
 *                           type: number
 *                           description: Profit factor
 *                           example: 2.5
 *                         dailyPnlChart:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               date:
 *                                 type: string
 *                                 format: date
 *                               pnl:
 *                                 type: number
 *                         monthlyReturns:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               month:
 *                                 type: string
 *                               return:
 *                                 type: number
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/analytics', protect, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { period = '30' } = req.query; // days

    const days = parseInt(period as string);

    // Get performance over time
    const performanceResult = await query(
      `SELECT 
        DATE(t.created_at) as date,
        COUNT(*) as trades_count,
        SUM(t.pnl) as daily_pnl,
        AVG(t.pnl_percentage) as avg_pnl_percentage
       FROM trades t
       JOIN trading_posts p ON t.post_id = p.id
       WHERE p.user_id = $1 AND t.created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY DATE(t.created_at)
       ORDER BY date DESC`,
      [userId]
    );

    // Get top performing symbols
    const topSymbolsResult = await query(
      `SELECT 
        t.symbol,
        COUNT(*) as trades_count,
        SUM(t.pnl) as total_pnl,
        AVG(t.pnl_percentage) as avg_pnl_percentage
       FROM trades t
       JOIN trading_posts p ON t.post_id = p.id
       WHERE p.user_id = $1 AND t.status = 'CLOSED'
       GROUP BY t.symbol
       ORDER BY total_pnl DESC
       LIMIT 10`,
      [userId]
    );

    // Get win/loss ratio by direction
    const directionStatsResult = await query(
      `SELECT 
        t.direction,
        COUNT(*) as trades_count,
        COUNT(CASE WHEN t.pnl > 0 THEN 1 END) as wins,
        COUNT(CASE WHEN t.pnl < 0 THEN 1 END) as losses,
        SUM(t.pnl) as total_pnl
       FROM trades t
       JOIN trading_posts p ON t.post_id = p.id
       WHERE p.user_id = $1 AND t.status = 'CLOSED'
       GROUP BY t.direction`,
      [userId]
    );

    const performance = performanceResult.rows.map((row: any) => ({
      date: row.date,
      tradesCount: parseInt(row.trades_count),
      dailyPnl: parseFloat(row.daily_pnl || '0'),
      avgPnlPercentage: parseFloat(row.avg_pnl_percentage || '0'),
    }));

    const topSymbols = topSymbolsResult.rows.map((row: any) => ({
      symbol: row.symbol,
      tradesCount: parseInt(row.trades_count),
      totalPnl: parseFloat(row.total_pnl || '0'),
      avgPnlPercentage: parseFloat(row.avg_pnl_percentage || '0'),
    }));

    const directionStats = directionStatsResult.rows.map((row: any) => ({
      direction: row.direction,
      tradesCount: parseInt(row.trades_count),
      wins: parseInt(row.wins),
      losses: parseInt(row.losses),
      totalPnl: parseFloat(row.total_pnl || '0'),
      winRate: parseInt(row.trades_count) > 0 ? (parseInt(row.wins) / parseInt(row.trades_count)) * 100 : 0,
    }));

    return res.json({
      success: true,
      data: {
        performance,
        topSymbols,
        directionStats
      }
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
