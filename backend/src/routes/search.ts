import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { optionalAuth } from '../middleware/auth';

const router = express.Router();

// Validation schemas
const searchSchema = z.object({
  q: z.string().min(1, 'Search query is required'),
  type: z.enum(['traders', 'strategies', 'posts', 'all']).optional().default('all'),
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(50)).optional().default('20'),
});

/**
 * @swagger
 * /search:
 *   get:
 *     summary: Search functionality
 *     description: Search across traders, strategies, and posts with optional filtering
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Search query
 *         example: "BTC breakout"
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [traders, strategies, posts, all]
 *           default: all
 *         description: Type of content to search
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
 *         description: Number of results per page
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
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
 *                     traders:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           username:
 *                             type: string
 *                           displayName:
 *                             type: string
 *                           avatar:
 *                             type: string
 *                           verified:
 *                             type: boolean
 *                           bio:
 *                             type: string
 *                           totalPnL:
 *                             type: number
 *                           winRate:
 *                             type: number
 *                           totalTrades:
 *                             type: integer
 *                           followers:
 *                             type: integer
 *                           isFollowing:
 *                             type: boolean
 *                     strategies:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           description:
 *                             type: string
 *                           hashtags:
 *                             type: array
 *                             items:
 *                               type: string
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           trade:
 *                             type: object
 *                             properties:
 *                               symbol:
 *                                 type: string
 *                               direction:
 *                                 type: string
 *                                 enum: [LONG, SHORT]
 *                               strategy:
 *                                 type: string
 *                               timeframe:
 *                                 type: string
 *                               leverage:
 *                                 type: integer
 *                               pnlPercentage:
 *                                 type: number
 *                               positionSize:
 *                                 type: number
 *                           trader:
 *                             type: object
 *                             properties:
 *                               username:
 *                                 type: string
 *                               displayName:
 *                                 type: string
 *                               avatar:
 *                                 type: string
 *                               verified:
 *                                 type: boolean
 *                           likesCount:
 *                             type: integer
 *                           commentsCount:
 *                             type: integer
 *                           isLiked:
 *                             type: boolean
 *                     posts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           description:
 *                             type: string
 *                           hashtags:
 *                             type: array
 *                             items:
 *                               type: string
 *                           videoUrl:
 *                             type: string
 *                           thumbnail:
 *                             type: string
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           trader:
 *                             type: object
 *                             properties:
 *                               username:
 *                                 type: string
 *                               displayName:
 *                                 type: string
 *                               avatar:
 *                                 type: string
 *                               verified:
 *                                 type: boolean
 *                           likesCount:
 *                             type: integer
 *                           commentsCount:
 *                             type: integer
 *                           isLiked:
 *                             type: boolean
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { q, type, page, limit } = searchSchema.parse(req.query);
    const offset = (page - 1) * limit;
    const currentUserId = req.user?.id;

    let results: any = {};

    if (type === 'all' || type === 'traders') {
      // Search traders
      const tradersQuery = `
        SELECT 
          u.id, u.username, u.display_name, u.avatar, u.verified, u.bio,
          u.total_pnl, u.win_rate, u.total_trades,
          COUNT(DISTINCT f1.follower_id) as followers_count,
          ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following` : 'false as is_following'}
        FROM users u
        LEFT JOIN follows f1 ON u.id = f1.following_id
        WHERE (u.username ILIKE $1 OR u.display_name ILIKE $1 OR u.bio ILIKE $1)
        GROUP BY u.id
        ORDER BY u.total_pnl DESC
        LIMIT $${currentUserId ? 3 : 2} OFFSET $${currentUserId ? 4 : 3}
      `;

      const traderParams = currentUserId 
        ? [`%${q}%`, currentUserId, limit, offset]
        : [`%${q}%`, limit, offset];

      const tradersResult = await query(tradersQuery, traderParams);
      
      results.traders = tradersResult.rows.map((trader: any) => ({
        id: trader.id,
        username: trader.username,
        displayName: trader.display_name,
        avatar: trader.avatar,
        verified: trader.verified,
        bio: trader.bio,
        totalPnL: parseFloat(trader.total_pnl),
        winRate: parseFloat(trader.win_rate),
        totalTrades: parseInt(trader.total_trades),
        followers: parseInt(trader.followers_count),
        isFollowing: trader.is_following,
      }));
    }

    if (type === 'all' || type === 'strategies') {
      // Search strategies (trading posts with specific strategies)
      const strategiesQuery = `
        SELECT 
          p.id, p.description, p.hashtags, p.created_at,
          t.symbol, t.direction, t.strategy, t.timeframe, t.leverage,
          t.pnl_percentage, t.position_size,
          u.username, u.display_name, u.avatar, u.verified,
          p.likes_count, p.comments_count,
          ${currentUserId ? `EXISTS(SELECT 1 FROM likes WHERE user_id = $2 AND post_id = p.id) as is_liked` : 'false as is_liked'}
        FROM trading_posts p
        JOIN trades t ON p.id = t.post_id
        JOIN users u ON p.user_id = u.id
        WHERE (t.strategy ILIKE $1 OR p.description ILIKE $1 OR t.symbol ILIKE $1)
        ORDER BY p.likes_count DESC, p.created_at DESC
        LIMIT $${currentUserId ? 3 : 2} OFFSET $${currentUserId ? 4 : 3}
      `;

      const strategyParams = currentUserId 
        ? [`%${q}%`, currentUserId, limit, offset]
        : [`%${q}%`, limit, offset];

      const strategiesResult = await query(strategiesQuery, strategyParams);
      
      results.strategies = strategiesResult.rows.map((strategy: any) => ({
        id: strategy.id,
        description: strategy.description,
        hashtags: strategy.hashtags || [],
        createdAt: strategy.created_at,
        trade: {
          symbol: strategy.symbol,
          direction: strategy.direction,
          strategy: strategy.strategy,
          timeframe: strategy.timeframe,
          leverage: parseInt(strategy.leverage),
          pnlPercentage: parseFloat(strategy.pnl_percentage),
          positionSize: parseFloat(strategy.position_size),
        },
        trader: {
          username: strategy.username,
          displayName: strategy.display_name,
          avatar: strategy.avatar,
          verified: strategy.verified,
        },
        likes: parseInt(strategy.likes_count),
        comments: parseInt(strategy.comments_count),
        isLiked: strategy.is_liked,
      }));
    }

    if (type === 'all' || type === 'posts') {
      // Search posts
      const postsQuery = `
        SELECT 
          p.id, p.description, p.hashtags, p.video_url, p.thumbnail, p.created_at,
          t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage,
          t.position_size, t.leverage, t.timeframe, t.strategy,
          u.username, u.display_name, u.avatar, u.verified,
          p.likes_count, p.comments_count,
          ${currentUserId ? `EXISTS(SELECT 1 FROM likes WHERE user_id = $2 AND post_id = p.id) as is_liked` : 'false as is_liked'},
          ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = p.user_id) as is_following` : 'false as is_following'}
        FROM trading_posts p
        JOIN trades t ON p.id = t.post_id
        JOIN users u ON p.user_id = u.id
        WHERE (p.description ILIKE $1 OR p.hashtags::text ILIKE $1 OR t.symbol ILIKE $1)
        ORDER BY p.created_at DESC
        LIMIT $${currentUserId ? 3 : 2} OFFSET $${currentUserId ? 4 : 3}
      `;

      const postParams = currentUserId 
        ? [`%${q}%`, currentUserId, limit, offset]
        : [`%${q}%`, limit, offset];

      const postsResult = await query(postsQuery, postParams);
      
      results.posts = postsResult.rows.map((post: any) => ({
        id: post.id,
        description: post.description,
        hashtags: post.hashtags || [],
        videoUrl: post.video_url,
        thumbnail: post.thumbnail,
        createdAt: post.created_at,
        trade: {
          symbol: post.symbol,
          direction: post.direction,
          entryPrice: parseFloat(post.entry_price),
          currentPrice: parseFloat(post.current_price),
          pnl: parseFloat(post.pnl),
          pnlPercentage: parseFloat(post.pnl_percentage),
          positionSize: parseFloat(post.position_size),
          leverage: parseInt(post.leverage),
          timeframe: post.timeframe,
          strategy: post.strategy,
        },
        user: {
          username: post.username,
          displayName: post.display_name,
          avatar: post.avatar,
          verified: post.verified,
        },
        likes: parseInt(post.likes_count),
        comments: parseInt(post.comments_count),
        isLiked: post.is_liked,
        isFollowing: post.is_following,
      }));
    }

    return res.json({
      success: true,
      data: {
        query: q,
        type,
        results,
        pagination: {
          page,
          limit,
          hasNext: (results.traders?.length || 0) + (results.strategies?.length || 0) + (results.posts?.length || 0) === limit
        }
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Search error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /search/trending/traders:
 *   get:
 *     summary: Get trending traders
 *     description: Get a list of trending traders based on performance and activity
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of trending traders to return
 *     responses:
 *       200:
 *         description: Trending traders retrieved successfully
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
 *                     trendingTraders:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           username:
 *                             type: string
 *                           displayName:
 *                             type: string
 *                           avatar:
 *                             type: string
 *                           verified:
 *                             type: boolean
 *                           bio:
 *                             type: string
 *                           totalPnL:
 *                             type: number
 *                           winRate:
 *                             type: number
 *                           totalTrades:
 *                             type: integer
 *                           followers:
 *                             type: integer
 *                           postsCount:
 *                             type: integer
 *                           isFollowing:
 *                             type: boolean
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/trending/traders', optionalAuth, async (req, res) => {
  try {
    const { limit = '10' } = req.query;
    const currentUserId = req.user?.id;

    const trendingTradersQuery = `
      SELECT 
        u.id, u.username, u.display_name, u.avatar, u.verified, u.bio,
        u.total_pnl, u.win_rate, u.total_trades,
        COUNT(DISTINCT f1.follower_id) as followers_count,
        COUNT(DISTINCT p.id) as posts_count,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM users u
      LEFT JOIN follows f1 ON u.id = f1.following_id
      LEFT JOIN trading_posts p ON u.id = p.user_id
      WHERE u.total_trades > 0
      GROUP BY u.id
      ORDER BY u.total_pnl DESC, u.win_rate DESC
      LIMIT $${currentUserId ? 2 : 1}
    `;

    const params = currentUserId ? [limit, currentUserId] : [limit];
    const result = await query(trendingTradersQuery, params);

    const trendingTraders = result.rows.map((trader: any) => ({
      id: trader.id,
      username: trader.username,
      displayName: trader.display_name,
      avatar: trader.avatar,
      verified: trader.verified,
      bio: trader.bio,
      totalPnL: parseFloat(trader.total_pnl),
      winRate: parseFloat(trader.win_rate),
      totalTrades: parseInt(trader.total_trades),
      followers: parseInt(trader.followers_count),
      postsCount: parseInt(trader.posts_count),
      isFollowing: trader.is_following,
    }));

    return res.json({
      success: true,
      data: { trendingTraders }
    });

  } catch (error) {
    console.error('Get trending traders error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /search/trending/strategies:
 *   get:
 *     summary: Get trending strategies
 *     description: Get a list of trending trading strategies based on popularity and performance
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of trending strategies to return
 *     responses:
 *       200:
 *         description: Trending strategies retrieved successfully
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
 *                     trendingStrategies:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           strategy:
 *                             type: string
 *                             description: Strategy name
 *                           symbol:
 *                             type: string
 *                             description: Trading symbol
 *                           timeframe:
 *                             type: string
 *                             description: Trading timeframe
 *                           postsCount:
 *                             type: integer
 *                             description: Number of posts using this strategy
 *                           avgPnlPercentage:
 *                             type: number
 *                             description: Average P&L percentage
 *                           copiesCount:
 *                             type: integer
 *                             description: Number of times this strategy was copied
 *                           trader:
 *                             type: object
 *                             properties:
 *                               username:
 *                                 type: string
 *                               displayName:
 *                                 type: string
 *                               avatar:
 *                                 type: string
 *                               verified:
 *                                 type: boolean
 *                           isFollowing:
 *                             type: boolean
 *                             description: Whether current user is following the trader
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/trending/strategies', optionalAuth, async (req, res) => {
  try {
    const { limit = '10' } = req.query;
    const currentUserId = req.user?.id;

    const trendingStrategiesQuery = `
      SELECT 
        t.strategy, t.symbol, t.timeframe,
        COUNT(DISTINCT p.id) as posts_count,
        AVG(t.pnl_percentage) as avg_pnl_percentage,
        COUNT(DISTINCT ct.id) as copies_count,
        u.username, u.display_name, u.avatar, u.verified,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM trades t
      JOIN trading_posts p ON t.post_id = p.id
      JOIN users u ON p.user_id = u.id
      LEFT JOIN copied_trades ct ON p.id = ct.original_post_id
      WHERE t.strategy IS NOT NULL AND t.strategy != ''
      GROUP BY t.strategy, t.symbol, t.timeframe, u.username, u.display_name, u.avatar, u.verified
      ORDER BY copies_count DESC, avg_pnl_percentage DESC
      LIMIT $${currentUserId ? 2 : 1}
    `;

    const params = currentUserId ? [limit, currentUserId] : [limit];
    const result = await query(trendingStrategiesQuery, params);

    const trendingStrategies = result.rows.map((strategy: any) => ({
      strategy: strategy.strategy,
      symbol: strategy.symbol,
      timeframe: strategy.timeframe,
      postsCount: parseInt(strategy.posts_count),
      avgPnlPercentage: parseFloat(strategy.avg_pnl_percentage),
      copiesCount: parseInt(strategy.copies_count),
      trader: {
        username: strategy.username,
        displayName: strategy.display_name,
        avatar: strategy.avatar,
        verified: strategy.verified,
      },
      isFollowing: strategy.is_following,
    }));

    return res.json({
      success: true,
      data: { trendingStrategies }
    });

  } catch (error) {
    console.error('Get trending strategies error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
