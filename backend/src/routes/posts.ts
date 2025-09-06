import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { protect, optionalAuth } from '../middleware/auth';
import { notifyPostLiked } from '../services/notificationService';

const router = express.Router();

// Validation schemas
const getPostsSchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(50)).optional().default('20'),
  userId: z.string().uuid().optional(),
});

const createPostSchema = z.object({
  description: z.string().min(1).max(1000),
  hashtags: z.array(z.string()).max(10),
  videoUrl: z.string().url().optional(),
  thumbnail: z.string().url().optional(),
  trade: z.object({
    market: z.string().min(1).max(20), // e.g., "BTC-USD"
    side: z.enum(['BUY', 'SELL']),
    type: z.enum(['LIMIT', 'MARKET', 'CONDITIONAL']).default('LIMIT'),
    quantity: z.string().min(1), // Position size in base asset
    entryPrice: z.string().min(1), // Entry price as string for precision
    leverage: z.string().min(1), // Leverage as string
    timeframe: z.string().min(1).max(10),
    strategy: z.string().min(1).max(100),
    analysis: z.string().min(10).max(1000), // Trading analysis
    confidence: z.number().min(1).max(100), // Confidence level 1-100
    riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    stopLoss: z.string().optional(),
    takeProfit: z.string().optional(),
    executeImmediately: z.boolean().optional().default(false), // Execute via Extended.finance
  }),
});

const updatePostSchema = z.object({
  description: z.string().min(1).max(1000).optional(),
  hashtags: z.array(z.string()).max(10).optional(),
  videoUrl: z.string().url().optional(),
  thumbnail: z.string().url().optional(),
});

/**
 * @swagger
 * /posts:
 *   get:
 *     summary: Get all posts with pagination
 *     description: Retrieve a paginated list of trading posts with optional filtering by user
 *     tags: [Posts]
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
 *         description: Number of posts per page
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter posts by specific user ID
 *     responses:
 *       200:
 *         description: Posts retrieved successfully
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
 *                     posts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           userId:
 *                             type: string
 *                             format: uuid
 *                           user:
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
 *                               verified:
 *                                 type: boolean
 *                           videoUrl:
 *                             type: string
 *                           thumbnail:
 *                             type: string
 *                           description:
 *                             type: string
 *                           hashtags:
 *                             type: array
 *                             items:
 *                               type: string
 *                           likesCount:
 *                             type: integer
 *                           commentsCount:
 *                             type: integer
 *                           sharesCount:
 *                             type: integer
 *                           isLiked:
 *                             type: boolean
 *                           isFollowing:
 *                             type: boolean
 *                           trade:
 *                             type: object
 *                             properties:
 *                               symbol:
 *                                 type: string
 *                               direction:
 *                                 type: string
 *                                 enum: [LONG, SHORT]
 *                               entryPrice:
 *                                 type: number
 *                               currentPrice:
 *                                 type: number
 *                               pnl:
 *                                 type: number
 *                               pnlPercentage:
 *                                 type: number
 *                               positionSize:
 *                                 type: number
 *                               leverage:
 *                                 type: number
 *                               timeframe:
 *                                 type: string
 *                               strategy:
 *                                 type: string
 *                               stopLoss:
 *                                 type: number
 *                               takeProfit:
 *                                 type: number
 *                               status:
 *                                 type: string
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           updatedAt:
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
    const { page, limit, userId } = getPostsSchema.parse(req.query);
    const offset = (page - 1) * limit;
    const currentUserId = req.user?.id;

    let whereClause = '';
    let params: any[] = [];
    let paramCount = 1;

    if (userId) {
      whereClause = `WHERE p.user_id = $${paramCount}`;
      params.push(userId);
      paramCount++;
    }

    const postsQuery = `
      SELECT 
        p.id, p.user_id, p.video_url, p.thumbnail, p.description, p.hashtags,
        p.likes_count, p.comments_count, p.shares_count, p.created_at, p.updated_at,
        u.username, u.display_name, u.avatar, u.verified,
        t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage,
        t.position_size, t.leverage, t.timeframe, t.strategy, t.stop_loss, t.take_profit, t.status,
        ${currentUserId ? `EXISTS(SELECT 1 FROM likes WHERE user_id = $${paramCount} AND post_id = p.id) as is_liked` : 'false as is_liked'},
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $${paramCount + 1} AND following_id = p.user_id) as is_following` : 'false as is_following'}
      FROM trading_posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN trades t ON p.id = t.post_id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT $${paramCount + (currentUserId ? 2 : 0)} OFFSET $${paramCount + (currentUserId ? 3 : 1)}
    `;

    if (currentUserId) {
      params.push(currentUserId, currentUserId, limit, offset);
    } else {
      params.push(limit, offset);
    }

    const postsResult = await query(postsQuery, params);

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM trading_posts p
      ${whereClause}
    `;
    const countResult = await query(countQuery, userId ? [userId] : []);

    const posts = postsResult.rows.map((post: any) => ({
      id: post.id,
      userId: post.user_id,
      user: {
        id: post.user_id,
        username: post.username,
        displayName: post.display_name,
        avatar: post.avatar,
        verified: post.verified,
      },
      videoUrl: post.video_url,
      thumbnail: post.thumbnail,
      description: post.description,
      hashtags: post.hashtags || [],
      likes: parseInt(post.likes_count),
      comments: parseInt(post.comments_count),
      shares: parseInt(post.shares_count),
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      trade: post.symbol ? {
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
        stopLoss: post.stop_loss ? parseFloat(post.stop_loss) : undefined,
        takeProfit: post.take_profit ? parseFloat(post.take_profit) : undefined,
        status: post.status,
      } : null,
      isLiked: post.is_liked,
      isFollowing: post.is_following,
    }));

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    return res.json({
      success: true,
      data: {
        posts,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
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

    console.error('Get posts error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts/{id}:
 *   get:
 *     summary: Get post by ID
 *     description: Retrieve a specific trading post by its ID
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Post retrieved successfully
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
 *                     post:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         userId:
 *                           type: string
 *                           format: uuid
 *                         user:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                               format: uuid
 *                             username:
 *                               type: string
 *                             displayName:
 *                               type: string
 *                             avatar:
 *                               type: string
 *                             verified:
 *                               type: boolean
 *                         videoUrl:
 *                           type: string
 *                         thumbnail:
 *                           type: string
 *                         description:
 *                           type: string
 *                         hashtags:
 *                           type: array
 *                           items:
 *                             type: string
 *                         likesCount:
 *                           type: integer
 *                         commentsCount:
 *                           type: integer
 *                         sharesCount:
 *                           type: integer
 *                         isLiked:
 *                           type: boolean
 *                         isFollowing:
 *                           type: boolean
 *                         trade:
 *                           type: object
 *                           properties:
 *                             symbol:
 *                               type: string
 *                             direction:
 *                               type: string
 *                               enum: [LONG, SHORT]
 *                             entryPrice:
 *                               type: number
 *                             currentPrice:
 *                               type: number
 *                             pnl:
 *                               type: number
 *                             pnlPercentage:
 *                               type: number
 *                             positionSize:
 *                               type: number
 *                             leverage:
 *                               type: number
 *                             timeframe:
 *                               type: string
 *                             strategy:
 *                               type: string
 *                             stopLoss:
 *                               type: number
 *                             takeProfit:
 *                               type: number
 *                             status:
 *                               type: string
 *                         createdAt:
 *                           type: string
 *                           format: date-time
 *                         updatedAt:
 *                           type: string
 *                           format: date-time
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user?.id;

    const postQuery = `
      SELECT 
        p.id, p.user_id, p.video_url, p.thumbnail, p.description, p.hashtags,
        p.likes_count, p.comments_count, p.shares_count, p.created_at, p.updated_at,
        u.username, u.display_name, u.avatar, u.verified,
        t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage,
        t.position_size, t.leverage, t.timeframe, t.strategy, t.stop_loss, t.take_profit, t.status,
        ${currentUserId ? `EXISTS(SELECT 1 FROM likes WHERE user_id = $2 AND post_id = p.id) as is_liked` : 'false as is_liked'},
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = p.user_id) as is_following` : 'false as is_following'}
      FROM trading_posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN trades t ON p.id = t.post_id
      WHERE p.id = $1
    `;

    const params = currentUserId ? [id, currentUserId] : [id];
    const result = await query(postQuery, params);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    const post = result.rows[0];
    const postData = {
      id: post.id,
      userId: post.user_id,
      user: {
        id: post.user_id,
        username: post.username,
        displayName: post.display_name,
        avatar: post.avatar,
        verified: post.verified,
      },
      videoUrl: post.video_url,
      thumbnail: post.thumbnail,
      description: post.description,
      hashtags: post.hashtags || [],
      likes: parseInt(post.likes_count),
      comments: parseInt(post.comments_count),
      shares: parseInt(post.shares_count),
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      trade: post.symbol ? {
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
        stopLoss: post.stop_loss ? parseFloat(post.stop_loss) : undefined,
        takeProfit: post.take_profit ? parseFloat(post.take_profit) : undefined,
        status: post.status,
      } : null,
      isLiked: post.is_liked,
      isFollowing: post.is_following,
    };

    return res.json({
      success: true,
      data: { post: postData }
    });

  } catch (error) {
    console.error('Get post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts:
 *   post:
 *     summary: Create new post
 *     description: Create a new trading post with trade information
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - description
 *               - hashtags
 *               - trade
 *             properties:
 *               description:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *                 description: Post description
 *                 example: "Great BTC breakout trade setup!"
 *               hashtags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 maxItems: 10
 *                 description: Post hashtags
 *                 example: ["BTC", "breakout", "bullish"]
 *               videoUrl:
 *                 type: string
 *                 format: uri
 *                 description: Video URL
 *                 example: "https://example.com/video.mp4"
 *               thumbnail:
 *                 type: string
 *                 format: uri
 *                 description: Thumbnail URL
 *                 example: "https://example.com/thumb.jpg"
 *               trade:
 *                 type: object
 *                 required:
 *                   - symbol
 *                   - direction
 *                   - entryPrice
 *                   - positionSize
 *                   - leverage
 *                   - timeframe
 *                   - strategy
 *                 properties:
 *                   symbol:
 *                     type: string
 *                     minLength: 1
 *                     maxLength: 20
 *                     example: "BTC-USD"
 *                   direction:
 *                     type: string
 *                     enum: [LONG, SHORT]
 *                     example: "LONG"
 *                   entryPrice:
 *                     type: number
 *                     minimum: 0
 *                     example: 42000
 *                   positionSize:
 *                     type: number
 *                     minimum: 0
 *                     example: 0.1
 *                   leverage:
 *                     type: number
 *                     minimum: 1
 *                     maximum: 100
 *                     example: 10
 *                   timeframe:
 *                     type: string
 *                     minLength: 1
 *                     maxLength: 10
 *                     example: "1H"
 *                   strategy:
 *                     type: string
 *                     minLength: 1
 *                     maxLength: 100
 *                     example: "Breakout"
 *                   stopLoss:
 *                     type: number
 *                     minimum: 0
 *                     example: 40000
 *                   takeProfit:
 *                     type: number
 *                     minimum: 0
 *                     example: 45000
 *     responses:
 *       201:
 *         description: Post created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post created successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     post:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         userId:
 *                           type: string
 *                           format: uuid
 *                         description:
 *                           type: string
 *                         hashtags:
 *                           type: array
 *                           items:
 *                             type: string
 *                         videoUrl:
 *                           type: string
 *                         thumbnail:
 *                           type: string
 *                         createdAt:
 *                           type: string
 *                           format: date-time
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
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
router.post('/', protect, async (req, res) => {
  try {
    const postData = createPostSchema.parse(req.body);
    const userId = req.user!.id;

    try {
      // Create trading post
      const postResult = await query(
        `INSERT INTO trading_posts (user_id, video_url, thumbnail, description, hashtags)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, created_at, updated_at`,
        [userId, postData.videoUrl, postData.thumbnail, postData.description, postData.hashtags]
      );

      const postId = postResult.rows[0].id;

      // Create trade
      await query(
        `INSERT INTO trades (post_id, symbol, direction, entry_price, current_price, pnl, pnl_percentage,
                           position_size, leverage, timeframe, strategy, stop_loss, take_profit)
         VALUES ($1, $2, $3, $4, $4, 0, 0, $5, $6, $7, $8, $9, $10)`,
        [
          postId,
          postData.trade.market,
          postData.trade.side === 'BUY' ? 'LONG' : 'SHORT',
          postData.trade.entryPrice,
          postData.trade.quantity,
          postData.trade.leverage,
          postData.trade.timeframe,
          postData.trade.strategy,
          postData.trade.stopLoss,
          postData.trade.takeProfit,
        ]
      );

      await query('COMMIT');

      return res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: { postId }
      });

    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Create post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts/{id}:
 *   put:
 *     summary: Update post
 *     description: Update an existing trading post (owner only)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *                 description: Updated post description
 *                 example: "Updated BTC trade analysis"
 *               hashtags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 maxItems: 10
 *                 description: Updated hashtags
 *                 example: ["BTC", "updated", "analysis"]
 *               videoUrl:
 *                 type: string
 *                 format: uri
 *                 description: Updated video URL
 *               thumbnail:
 *                 type: string
 *                 format: uri
 *                 description: Updated thumbnail URL
 *     responses:
 *       200:
 *         description: Post updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     post:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         description:
 *                           type: string
 *                         hashtags:
 *                           type: array
 *                           items:
 *                             type: string
 *                         updatedAt:
 *                           type: string
 *                           format: date-time
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Not the post owner
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = updatePostSchema.parse(req.body);
    const userId = req.user!.id;

    // Check if post exists and belongs to user
    const postResult = await query(
      'SELECT id FROM trading_posts WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (postResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found or access denied'
      });
    }

    // Build update query
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (updates.description !== undefined) {
      updateFields.push(`description = $${paramCount++}`);
      values.push(updates.description);
    }

    if (updates.hashtags !== undefined) {
      updateFields.push(`hashtags = $${paramCount++}`);
      values.push(updates.hashtags);
    }

    if (updates.videoUrl !== undefined) {
      updateFields.push(`video_url = $${paramCount++}`);
      values.push(updates.videoUrl);
    }

    if (updates.thumbnail !== undefined) {
      updateFields.push(`thumbnail = $${paramCount++}`);
      values.push(updates.thumbnail);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }

    values.push(id);

    const updateQuery = `
      UPDATE trading_posts 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
    `;

    await query(updateQuery, values);

    return res.json({
      success: true,
      message: 'Post updated successfully'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts/{id}:
 *   delete:
 *     summary: Delete post
 *     description: Delete an existing trading post (owner only)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post deleted successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Not the post owner
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await query(
      'DELETE FROM trading_posts WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found or access denied'
      });
    }

    return res.json({
      success: true,
      message: 'Post deleted successfully'
    });

  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts/{id}/like:
 *   post:
 *     summary: Like post
 *     description: Like a trading post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Post liked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post liked successfully"
 *       400:
 *         description: Post already liked
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/:id/like', protect, async (req, res) => {
  try {
    const { id: postId } = req.params;
    const userId = req.user!.id;

    // Check if post exists
    const postResult = await query('SELECT user_id FROM trading_posts WHERE id = $1', [postId]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Check if already liked
    const existingLike = await query(
      'SELECT id FROM likes WHERE user_id = $1 AND post_id = $2',
      [userId, postId]
    );

    if (existingLike.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Post already liked'
      });
    }

    // Create like
    await query(
      'INSERT INTO likes (user_id, post_id) VALUES ($1, $2)',
      [userId, postId]
    );

    // Update post like count
    await query(
      'UPDATE trading_posts SET likes_count = likes_count + 1 WHERE id = $1',
      [postId]
    );

    // Send notification
    const postUserId = postResult.rows[0].user_id;
    if (postUserId !== userId) {
      await notifyPostLiked(postUserId, userId, postId!);
    }

    return res.json({
      success: true,
      message: 'Post liked successfully'
    });

  } catch (error) {
    console.error('Like post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /posts/{id}/like:
 *   delete:
 *     summary: Unlike post
 *     description: Remove like from a trading post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Post unliked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Post unliked successfully"
 *       400:
 *         description: Post not liked
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.delete('/:id/like', protect, async (req, res) => {
  try {
    const { id: postId } = req.params;
    const userId = req.user!.id;

    const result = await query(
      'DELETE FROM likes WHERE user_id = $1 AND post_id = $2',
      [userId, postId]
    );

    if (result.rowCount === 0) {
      return res.status(400).json({
        success: false,
        error: 'Post not liked'
      });
    }

    // Update post like count
    await query(
      'UPDATE trading_posts SET likes_count = likes_count - 1 WHERE id = $1',
      [postId]
    );

    return res.status(200).json({
      success: true,
      message: 'Post unliked successfully'
    });

  } catch (error) {
    console.error('Unlike post error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
