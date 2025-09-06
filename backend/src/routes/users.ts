import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { protect, optionalAuth } from '../middleware/auth';
import { notifyNewFollower } from '../services/notificationService';

const router = express.Router();

// Validation schemas
const getUsersSchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional().default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(50)).optional().default('20'),
  search: z.string().optional(),
});


/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users with pagination and search
 *     description: Retrieve a paginated list of users with optional search functionality
 *     tags: [Users]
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
 *         description: Number of users per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for username or display name
 *     responses:
 *       200:
 *         description: Users retrieved successfully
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
 *                     users:
 *                       type: array
 *                       items:
 *                         allOf:
 *                           - $ref: '#/components/schemas/User'
 *                           - type: object
 *                             properties:
 *                               isFollowing:
 *                                 type: boolean
 *                                 description: Whether the current user is following this user
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                           example: 1
 *                         limit:
 *                           type: integer
 *                           example: 20
 *                         total:
 *                           type: integer
 *                           example: 100
 *                         totalPages:
 *                           type: integer
 *                           example: 5
 *                         hasNext:
 *                           type: boolean
 *                           example: true
 *                         hasPrev:
 *                           type: boolean
 *                           example: false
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
    const { page, limit, search } = getUsersSchema.parse(req.query);
    const offset = (page - 1) * limit;
    const currentUserId = req.user?.id;

    let whereClause = '';
    let params: any[] = [];
    let paramCount = 1;

    if (search) {
      whereClause = `WHERE (username ILIKE $${paramCount} OR display_name ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    // Get users with follower counts
    const usersQuery = `
      SELECT 
        u.id, u.username, u.display_name, u.avatar, u.verified, u.bio,
        u.total_pnl, u.win_rate, u.total_trades, u.created_at, u.updated_at,
        COUNT(DISTINCT f1.follower_id) as followers_count,
        COUNT(DISTINCT f2.following_id) as following_count,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $${paramCount} AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM users u
      LEFT JOIN follows f1 ON u.id = f1.following_id
      LEFT JOIN follows f2 ON u.id = f2.follower_id
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    if (currentUserId) {
      params.push(currentUserId, limit, offset);
    } else {
      params.push(limit, offset);
    }

    const usersResult = await query(usersQuery, params);

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      ${whereClause}
    `;
    const countResult = await query(countQuery, search ? [search] : []);

    const users = usersResult.rows.map((user: any) => ({
      ...user,
      followers: parseInt(user.followers_count),
      following: parseInt(user.following_count),
      isFollowing: user.is_following
    }));

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    return res.json({
      success: true,
      data: {
        users,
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

    console.error('Get users error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user by ID
 *     description: Retrieve detailed information about a specific user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: User retrieved successfully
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
 *                       allOf:
 *                         - $ref: '#/components/schemas/User'
 *                         - type: object
 *                           properties:
 *                             isFollowing:
 *                               type: boolean
 *                               description: Whether the current user is following this user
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
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user?.id;

    const userQuery = `
      SELECT 
        u.id, u.username, u.display_name, u.avatar, u.verified, u.bio,
        u.total_pnl, u.win_rate, u.total_trades, u.created_at, u.updated_at,
        COUNT(DISTINCT f1.follower_id) as followers_count,
        COUNT(DISTINCT f2.following_id) as following_count,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $2 AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM users u
      LEFT JOIN follows f1 ON u.id = f1.following_id
      LEFT JOIN follows f2 ON u.id = f2.follower_id
      WHERE u.id = $1
      GROUP BY u.id
    `;

    const params = currentUserId ? [id, currentUserId] : [id];
    const result = await query(userQuery, params);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const user = {
      ...result.rows[0],
      followers: parseInt(result.rows[0].followers_count),
      following: parseInt(result.rows[0].following_count),
      isFollowing: result.rows[0].is_following
    };

    return res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /users/{id}/follow:
 *   post:
 *     summary: Follow user
 *     description: Follow a specific user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID of the user to follow
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: User followed successfully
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
 *                   example: "User followed successfully"
 *       400:
 *         description: Cannot follow yourself or already following
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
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
router.post('/:id/follow', protect, async (req, res) => {
  try {
    const { id: userIdToFollow } = req.params;
    const currentUserId = req.user!.id;

    if (currentUserId === userIdToFollow) {
      return res.status(400).json({
        success: false,
        error: 'Cannot follow yourself'
      });
    }

    // Check if user exists
    const userResult = await query('SELECT id FROM users WHERE id = $1', [userIdToFollow]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check if already following
    const existingFollow = await query(
      'SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2',
      [currentUserId, userIdToFollow]
    );

    if (existingFollow.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Already following this user'
      });
    }

    // Create follow relationship
    await query(
      'INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)',
      [currentUserId, userIdToFollow]
    );

    // Send notification
    await notifyNewFollower(userIdToFollow!, currentUserId!);

    return res.json({
      success: true,
      message: 'User followed successfully'
    });

  } catch (error) {
    console.error('Follow user error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /users/{id}/follow:
 *   delete:
 *     summary: Unfollow user
 *     description: Unfollow a specific user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID of the user to unfollow
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: User unfollowed successfully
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
 *                   example: "User unfollowed successfully"
 *       404:
 *         description: Follow relationship not found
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
router.delete('/:id/follow', protect, async (req, res) => {
  try {
    const { id: userIdToUnfollow } = req.params;
    const currentUserId = req.user!.id;

    const result = await query(
      'DELETE FROM follows WHERE follower_id = $1 AND following_id = $2',
      [currentUserId, userIdToUnfollow]
    );

    if (result.rowCount === 0) {
      return res.status(400).json({
        success: false,
        error: 'Not following this user'
      });
    }

    return res.json({
      success: true,
      message: 'User unfollowed successfully'
    });

  } catch (error) {
    console.error('Unfollow user error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /users/{id}/followers:
 *   get:
 *     summary: Get user followers
 *     description: Get a list of users who follow the specified user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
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
 *         description: Number of followers per page
 *     responses:
 *       200:
 *         description: Followers retrieved successfully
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
 *                     followers:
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
 *                           isFollowing:
 *                             type: boolean
 *                             description: Whether the current user is following this follower
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/:id/followers', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    const currentUserId = req.user?.id;

    const followersQuery = `
      SELECT 
        u.id, u.username, u.display_name, u.avatar, u.verified,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $3 AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM follows f
      JOIN users u ON f.follower_id = u.id
      WHERE f.following_id = $1
      ORDER BY f.created_at DESC
      LIMIT $2 OFFSET $4
    `;

    const params = currentUserId ? [id, limit, currentUserId, offset] : [id, limit, offset];
    const result = await query(followersQuery, params);

    const followers = result.rows.map((user: any) => ({
      ...user,
      isFollowing: user.is_following
    }));

    return res.json({
      success: true,
      data: { followers }
    });

  } catch (error) {
    console.error('Get followers error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /users/{id}/following:
 *   get:
 *     summary: Get user following
 *     description: Get a list of users that the specified user is following
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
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
 *         description: Number of following users per page
 *     responses:
 *       200:
 *         description: Following users retrieved successfully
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
 *                     following:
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
 *                           isFollowing:
 *                             type: boolean
 *                             description: Whether the current user is following this user
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/:id/following', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    const currentUserId = req.user?.id;

    const followingQuery = `
      SELECT 
        u.id, u.username, u.display_name, u.avatar, u.verified,
        ${currentUserId ? `EXISTS(SELECT 1 FROM follows WHERE follower_id = $3 AND following_id = u.id) as is_following` : 'false as is_following'}
      FROM follows f
      JOIN users u ON f.following_id = u.id
      WHERE f.follower_id = $1
      ORDER BY f.created_at DESC
      LIMIT $2 OFFSET $4
    `;

    const params = currentUserId ? [id, limit, currentUserId, offset] : [id, limit, offset];
    const result = await query(followingQuery, params);

    const following = result.rows.map((user: any) => ({
      ...user,
      isFollowing: user.is_following
    }));

    return res.json({
      success: true,
      data: { following }
    });

  } catch (error) {
    console.error('Get following error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
