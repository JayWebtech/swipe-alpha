import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { protect } from '../middleware/auth';

const router = express.Router();

// Validation schemas
const updateSettingsSchema = z.object({
  notifications: z.object({
    tradeCopied: z.boolean().optional(),
    newFollower: z.boolean().optional(),
    postLiked: z.boolean().optional(),
    postCommented: z.boolean().optional(),
    tradeClosed: z.boolean().optional(),
    performanceUpdate: z.boolean().optional(),
  }).optional(),
  privacy: z.object({
    profileVisibility: z.enum(['public', 'private', 'followers']).optional(),
    showPortfolio: z.boolean().optional(),
    showFollowers: z.boolean().optional(),
    allowCopyTrades: z.boolean().optional(),
  }).optional(),
  trading: z.object({
    defaultLeverage: z.number().min(1).max(100).optional(),
    defaultPositionSize: z.number().positive().optional(),
    riskTolerance: z.enum(['low', 'medium', 'high']).optional(),
    autoCopyTrades: z.boolean().optional(),
  }).optional(),
});

/**
 * @swagger
 * /settings:
 *   get:
 *     summary: Get user settings
 *     description: Retrieve the current user's application settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Settings retrieved successfully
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
 *                     settings:
 *                       type: object
 *                       properties:
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             tradeCopied:
 *                               type: boolean
 *                               description: Notify when trade is copied
 *                               example: true
 *                             newFollower:
 *                               type: boolean
 *                               description: Notify when new follower
 *                               example: true
 *                             postLiked:
 *                               type: boolean
 *                               description: Notify when post is liked
 *                               example: true
 *                             postCommented:
 *                               type: boolean
 *                               description: Notify when post is commented
 *                               example: true
 *                             tradeClosed:
 *                               type: boolean
 *                               description: Notify when trade is closed
 *                               example: true
 *                             performanceUpdate:
 *                               type: boolean
 *                               description: Notify performance updates
 *                               example: true
 *                         privacy:
 *                           type: object
 *                           properties:
 *                             profileVisibility:
 *                               type: string
 *                               enum: [public, private, followers]
 *                               description: Profile visibility setting
 *                               example: "public"
 *                             showPortfolio:
 *                               type: boolean
 *                               description: Show portfolio to others
 *                               example: true
 *                             showFollowers:
 *                               type: boolean
 *                               description: Show followers list
 *                               example: true
 *                             allowCopyTrades:
 *                               type: boolean
 *                               description: Allow others to copy trades
 *                               example: true
 *                         trading:
 *                           type: object
 *                           properties:
 *                             defaultLeverage:
 *                               type: number
 *                               minimum: 1
 *                               maximum: 100
 *                               description: Default leverage for trades
 *                               example: 10
 *                             defaultPositionSize:
 *                               type: number
 *                               minimum: 0
 *                               description: Default position size
 *                               example: 100
 *                             riskTolerance:
 *                               type: string
 *                               enum: [low, medium, high]
 *                               description: Risk tolerance level
 *                               example: "medium"
 *                             autoCopyTrades:
 *                               type: boolean
 *                               description: Automatically copy trades
 *                               example: false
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
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get user settings from database
    const settingsResult = await query(
      'SELECT settings FROM users WHERE id = $1',
      [userId]
    );

    const defaultSettings = {
      notifications: {
        tradeCopied: true,
        newFollower: true,
        postLiked: true,
        postCommented: true,
        tradeClosed: true,
        performanceUpdate: true,
      },
      privacy: {
        profileVisibility: 'public',
        showPortfolio: true,
        showFollowers: true,
        allowCopyTrades: true,
      },
      trading: {
        defaultLeverage: 10,
        defaultPositionSize: 100,
        riskTolerance: 'medium',
        autoCopyTrades: false,
      },
    };

    const userSettings = settingsResult.rows[0]?.settings 
      ? { ...defaultSettings, ...settingsResult.rows[0].settings }
      : defaultSettings;

    return res.json({
      success: true,
      data: { settings: userSettings }
    });

  } catch (error) {
    console.error('Get settings error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings:
 *   put:
 *     summary: Update user settings
 *     description: Update the current user's application settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notifications:
 *                 type: object
 *                 properties:
 *                   tradeCopied:
 *                     type: boolean
 *                     description: Notify when trade is copied
 *                   newFollower:
 *                     type: boolean
 *                     description: Notify when new follower
 *                   postLiked:
 *                     type: boolean
 *                     description: Notify when post is liked
 *                   postCommented:
 *                     type: boolean
 *                     description: Notify when post is commented
 *                   tradeClosed:
 *                     type: boolean
 *                     description: Notify when trade is closed
 *                   performanceUpdate:
 *                     type: boolean
 *                     description: Notify performance updates
 *               privacy:
 *                 type: object
 *                 properties:
 *                   profileVisibility:
 *                     type: string
 *                     enum: [public, private, followers]
 *                     description: Profile visibility setting
 *                   showPortfolio:
 *                     type: boolean
 *                     description: Show portfolio to others
 *                   showFollowers:
 *                     type: boolean
 *                     description: Show followers list
 *                   allowCopyTrades:
 *                     type: boolean
 *                     description: Allow others to copy trades
 *               trading:
 *                 type: object
 *                 properties:
 *                   defaultLeverage:
 *                     type: number
 *                     minimum: 1
 *                     maximum: 100
 *                     description: Default leverage for trades
 *                   defaultPositionSize:
 *                     type: number
 *                     minimum: 0
 *                     description: Default position size
 *                   riskTolerance:
 *                     type: string
 *                     enum: [low, medium, high]
 *                     description: Risk tolerance level
 *                   autoCopyTrades:
 *                     type: boolean
 *                     description: Automatically copy trades
 *     responses:
 *       200:
 *         description: Settings updated successfully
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
 *                   example: "Settings updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     settings:
 *                       type: object
 *                       description: Updated settings object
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
router.put('/', protect, async (req, res) => {
  try {
    const updates = updateSettingsSchema.parse(req.body);
    const userId = req.user!.id;

    // Get current settings
    const currentSettingsResult = await query(
      'SELECT settings FROM users WHERE id = $1',
      [userId]
    );

    const currentSettings = currentSettingsResult.rows[0]?.settings || {};
    const updatedSettings = { ...currentSettings, ...updates };

    // Update settings in database
    await query(
      'UPDATE users SET settings = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [updatedSettings, userId]
    );

    return res.json({
      success: true,
      message: 'Settings updated successfully',
      data: { settings: updatedSettings }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update settings error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings/stats:
 *   get:
 *     summary: Get account statistics
 *     description: Get comprehensive account statistics for the authenticated user
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account statistics retrieved successfully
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
 *                     stats:
 *                       type: object
 *                       properties:
 *                         totalPnL:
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
 *                         totalPosts:
 *                           type: integer
 *                           description: Total number of posts
 *                           example: 25
 *                         followers:
 *                           type: integer
 *                           description: Number of followers
 *                           example: 150
 *                         following:
 *                           type: integer
 *                           description: Number of users being followed
 *                           example: 75
 *                         copiedTrades:
 *                           type: integer
 *                           description: Number of copied trades
 *                           example: 30
 *                         totalLikesReceived:
 *                           type: integer
 *                           description: Total likes received on posts
 *                           example: 500
 *                         totalCommentsReceived:
 *                           type: integer
 *                           description: Total comments received on posts
 *                           example: 200
 *                         lastPostDate:
 *                           type: string
 *                           format: date-time
 *                           description: Date of last post
 *                         accountCreatedDate:
 *                           type: string
 *                           format: date-time
 *                           description: Account creation date
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/stats', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get comprehensive account statistics
    const statsResult = await query(
      `SELECT 
        u.total_pnl, u.win_rate, u.total_trades,
        COUNT(DISTINCT p.id) as total_posts,
        COUNT(DISTINCT f1.follower_id) as followers_count,
        COUNT(DISTINCT f2.following_id) as following_count,
        COUNT(DISTINCT ct.id) as copied_trades_count,
        COUNT(DISTINCT l.id) as total_likes_received,
        COUNT(DISTINCT c.id) as total_comments_received,
        MAX(p.created_at) as last_post_date,
        u.created_at as account_created_date
       FROM users u
       LEFT JOIN trading_posts p ON u.id = p.user_id
       LEFT JOIN follows f1 ON u.id = f1.following_id
       LEFT JOIN follows f2 ON u.id = f2.follower_id
       LEFT JOIN copied_trades ct ON p.id = ct.original_post_id
       LEFT JOIN likes l ON p.id = l.post_id
       LEFT JOIN comments c ON p.id = c.post_id
       WHERE u.id = $1
       GROUP BY u.id, u.total_pnl, u.win_rate, u.total_trades, u.created_at`,
      [userId]
    );

    if (statsResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const stats = statsResult.rows[0];

    return res.json({
      success: true,
      data: {
        stats: {
          totalPnL: parseFloat(stats.total_pnl),
          winRate: parseFloat(stats.win_rate),
          totalTrades: parseInt(stats.total_trades),
          totalPosts: parseInt(stats.total_posts),
          followers: parseInt(stats.followers_count),
          following: parseInt(stats.following_count),
          copiedTrades: parseInt(stats.copied_trades_count),
          totalLikesReceived: parseInt(stats.total_likes_received),
          totalCommentsReceived: parseInt(stats.total_comments_received),
          lastPostDate: stats.last_post_date,
          accountCreatedDate: stats.account_created_date,
        }
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings/export:
 *   get:
 *     summary: Export user data
 *     description: Export all user data including posts, trades, and account information
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User data exported successfully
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
 *                     user:
 *                       type: object
 *                       description: User account information
 *                     posts:
 *                       type: array
 *                       description: User's posts
 *                     trades:
 *                       type: array
 *                       description: User's trades
 *                     copiedTrades:
 *                       type: array
 *                       description: User's copied trades
 *                     followers:
 *                       type: array
 *                       description: User's followers
 *                     following:
 *                       type: array
 *                       description: Users being followed
 *                     exportDate:
 *                       type: string
 *                       format: date-time
 *                       description: Export timestamp
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/export', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get user data
    const userResult = await query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const user = userResult.rows[0];

    // Get user posts
    const postsResult = await query(
      'SELECT * FROM trading_posts WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    // Get user trades
    const tradesResult = await query(
      'SELECT * FROM trades WHERE post_id IN (SELECT id FROM trading_posts WHERE user_id = $1)',
      [userId]
    );

    // Get copied trades
    const copiedTradesResult = await query(
      'SELECT * FROM copied_trades WHERE user_id = $1 ORDER BY copied_at DESC',
      [userId]
    );

    // Get followers/following
    const followersResult = await query(
      'SELECT * FROM follows WHERE following_id = $1',
      [userId]
    );

    const followingResult = await query(
      'SELECT * FROM follows WHERE follower_id = $1',
      [userId]
    );

    const exportData = {
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
        email: user.email,
        avatar: user.avatar,
        verified: user.verified,
        bio: user.bio,
        totalPnL: parseFloat(user.total_pnl),
        winRate: parseFloat(user.win_rate),
        totalTrades: parseInt(user.total_trades),
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
      posts: postsResult.rows,
      trades: tradesResult.rows,
      copiedTrades: copiedTradesResult.rows,
      followers: followersResult.rows,
      following: followingResult.rows,
      exportDate: new Date().toISOString(),
    };

    return res.json({
      success: true,
      data: exportData
    });

  } catch (error) {
    console.error('Export data error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings:
 *   delete:
 *     summary: Delete account
 *     description: Initiate account deletion process
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account deletion initiated successfully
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
 *                   example: "Account deletion initiated. Your data will be permanently deleted within 30 days."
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
router.delete('/', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    // In a real implementation, you would:
    // 1. Verify the password
    // 2. Anonymize or delete all user data
    // 3. Send confirmation email
    // 4. Log the deletion for audit purposes

    // For now, we'll just mark the account as deleted
    await query(
      'UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Account deletion initiated. Your data will be permanently deleted within 30 days.'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Delete account error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings/privacy:
 *   get:
 *     summary: Get privacy settings
 *     description: Get the current user's privacy settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Privacy settings retrieved successfully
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
 *                     privacy:
 *                       type: object
 *                       properties:
 *                         profileVisibility:
 *                           type: string
 *                           enum: [public, private, followers]
 *                           description: Profile visibility setting
 *                           example: "public"
 *                         showPortfolio:
 *                           type: boolean
 *                           description: Show portfolio to others
 *                           example: true
 *                         showFollowers:
 *                           type: boolean
 *                           description: Show followers list
 *                           example: true
 *                         allowCopyTrades:
 *                           type: boolean
 *                           description: Allow others to copy trades
 *                           example: true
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
router.get('/privacy', protect, async (req, res) => {
  try {
    const userId = req.user!.id;

    const settingsResult = await query(
      'SELECT settings FROM users WHERE id = $1',
      [userId]
    );

    const defaultPrivacy = {
      profileVisibility: 'public',
      showPortfolio: true,
      showFollowers: true,
      allowCopyTrades: true,
    };

    const privacySettings = settingsResult.rows[0]?.settings?.privacy || defaultPrivacy;

    return res.json({
      success: true,
      data: { privacy: privacySettings }
    });

  } catch (error) {
    console.error('Get privacy settings error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /settings/privacy:
 *   put:
 *     summary: Update privacy settings
 *     description: Update the current user's privacy settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               privacy:
 *                 type: object
 *                 properties:
 *                   profileVisibility:
 *                     type: string
 *                     enum: [public, private, followers]
 *                     description: Profile visibility setting
 *                   showPortfolio:
 *                     type: boolean
 *                     description: Show portfolio to others
 *                   showFollowers:
 *                     type: boolean
 *                     description: Show followers list
 *                   allowCopyTrades:
 *                     type: boolean
 *                     description: Allow others to copy trades
 *     responses:
 *       200:
 *         description: Privacy settings updated successfully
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
 *                   example: "Privacy settings updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     privacy:
 *                       type: object
 *                       description: Updated privacy settings
 *       400:
 *         description: Validation error or privacy settings required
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
router.put('/privacy', protect, async (req, res) => {
  try {
    const { privacy } = updateSettingsSchema.parse(req.body);
    const userId = req.user!.id;

    if (!privacy) {
      return res.status(400).json({
        success: false,
        error: 'Privacy settings are required'
      });
    }

    // Get current settings
    const currentSettingsResult = await query(
      'SELECT settings FROM users WHERE id = $1',
      [userId]
    );

    const currentSettings = currentSettingsResult.rows[0]?.settings || {};
    const updatedSettings = {
      ...currentSettings,
      privacy: { ...currentSettings.privacy, ...privacy }
    };

    // Update settings
    await query(
      'UPDATE users SET settings = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [updatedSettings, userId]
    );

    return res.json({
      success: true,
      message: 'Privacy settings updated successfully',
      data: { privacy: updatedSettings.privacy }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update privacy settings error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
