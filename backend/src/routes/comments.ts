import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { protect, optionalAuth } from '../middleware/auth';
import { notifyPostCommented } from '../services/notificationService';

const router = express.Router();

// Validation schemas
const createCommentSchema = z.object({
  text: z.string().min(1).max(500, 'Comment must be between 1 and 500 characters'),
  parentId: z.string().uuid().optional(),
});

const updateCommentSchema = z.object({
  text: z.string().min(1).max(500, 'Comment must be between 1 and 500 characters'),
});

/**
 * @swagger
 * /comments/post/{postId}:
 *   get:
 *     summary: Get comments for a post
 *     description: Retrieve all comments for a specific post with pagination and nested replies
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Post ID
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
 *         description: Number of comments per page
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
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
 *                     comments:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           postId:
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
 *                           text:
 *                             type: string
 *                           parentId:
 *                             type: string
 *                             format: uuid
 *                             nullable: true
 *                           likes:
 *                             type: integer
 *                           isLiked:
 *                             type: boolean
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           updatedAt:
 *                             type: string
 *                             format: date-time
 *                           replies:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                   format: uuid
 *                                 postId:
 *                                   type: string
 *                                   format: uuid
 *                                 userId:
 *                                   type: string
 *                                   format: uuid
 *                                 user:
 *                                   type: object
 *                                   properties:
 *                                     id:
 *                                       type: string
 *                                       format: uuid
 *                                     username:
 *                                       type: string
 *                                     displayName:
 *                                       type: string
 *                                     avatar:
 *                                       type: string
 *                                     verified:
 *                                       type: boolean
 *                                 text:
 *                                   type: string
 *                                 parentId:
 *                                   type: string
 *                                   format: uuid
 *                                 likes:
 *                                   type: integer
 *                                 isLiked:
 *                                   type: boolean
 *                                 createdAt:
 *                                   type: string
 *                                   format: date-time
 *                                 updatedAt:
 *                                   type: string
 *                                   format: date-time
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
router.get('/post/:postId', optionalAuth, async (req, res) => {
  try {
    const { postId } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    const currentUserId = req.user?.id;

    const commentsQuery = `
      SELECT 
        c.id, c.post_id, c.user_id, c.text, c.parent_id, c.likes_count, c.created_at, c.updated_at,
        u.username, u.display_name, u.avatar, u.verified,
        ${currentUserId ? `EXISTS(SELECT 1 FROM comment_likes WHERE user_id = $3 AND comment_id = c.id) as is_liked` : 'false as is_liked'}
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = $1 AND c.parent_id IS NULL
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $4
    `;

    const params = currentUserId ? [postId, limit, currentUserId, offset] : [postId, limit, offset];
    const result = await query(commentsQuery, params);

    const comments = await Promise.all(result.rows.map(async (comment: any) => {
      // Get replies for this comment
      const repliesQuery = `
        SELECT 
          c.id, c.post_id, c.user_id, c.text, c.parent_id, c.likes_count, c.created_at, c.updated_at,
          u.username, u.display_name, u.avatar, u.verified,
          ${currentUserId ? `EXISTS(SELECT 1 FROM comment_likes WHERE user_id = $3 AND comment_id = c.id) as is_liked` : 'false as is_liked'}
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.parent_id = $1
        ORDER BY c.created_at ASC
      `;

      const repliesParams = currentUserId ? [comment.id, currentUserId] : [comment.id];
      const repliesResult = await query(repliesQuery, repliesParams);

      const replies = repliesResult.rows.map((reply: any) => ({
        id: reply.id,
        postId: reply.post_id,
        userId: reply.user_id,
        user: {
          id: reply.user_id,
          username: reply.username,
          displayName: reply.display_name,
          avatar: reply.avatar,
          verified: reply.verified,
        },
        text: reply.text,
        parentId: reply.parent_id,
        likes: parseInt(reply.likes_count),
        isLiked: reply.is_liked,
        createdAt: reply.created_at,
        updatedAt: reply.updated_at,
      }));

      return {
        id: comment.id,
        postId: comment.post_id,
        userId: comment.user_id,
        user: {
          id: comment.user_id,
          username: comment.username,
          displayName: comment.display_name,
          avatar: comment.avatar,
          verified: comment.verified,
        },
        text: comment.text,
        parentId: comment.parent_id,
        likes: parseInt(comment.likes_count),
        isLiked: comment.is_liked,
        createdAt: comment.created_at,
        updatedAt: comment.updated_at,
        replies,
      };
    }));

    return res.json({
      success: true,
      data: { comments }
    });

  } catch (error) {
    console.error('Get comments error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /comments/post/{postId}:
 *   post:
 *     summary: Create a new comment
 *     description: Add a new comment to a post (requires authentication)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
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
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 500
 *                 description: Comment text
 *                 example: "Great analysis! This trade setup looks promising."
 *               parentId:
 *                 type: string
 *                 format: uuid
 *                 description: Parent comment ID for replies
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       201:
 *         description: Comment created successfully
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
 *                   example: "Comment created successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     comment:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         postId:
 *                           type: string
 *                           format: uuid
 *                         userId:
 *                           type: string
 *                           format: uuid
 *                         text:
 *                           type: string
 *                         parentId:
 *                           type: string
 *                           format: uuid
 *                           nullable: true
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
router.post('/post/:postId', protect, async (req, res) => {
  try {
    const { postId } = req.params;
    const { text, parentId } = createCommentSchema.parse(req.body);
    const userId = req.user!.id;

    // Check if post exists
    const postResult = await query('SELECT id FROM trading_posts WHERE id = $1', [postId]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // If it's a reply, check if parent comment exists
    if (parentId) {
      const parentResult = await query('SELECT id FROM comments WHERE id = $1 AND post_id = $2', [parentId, postId]);
      if (parentResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Parent comment not found'
        });
      }
    }

    // Create comment
    const commentResult = await query(
      `INSERT INTO comments (post_id, user_id, text, parent_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at, updated_at`,
      [postId, userId, text, parentId]
    );

    // Update post comment count
    await query(
      'UPDATE trading_posts SET comments_count = comments_count + 1 WHERE id = $1',
      [postId]
    );

    // Get post creator for notification
    const postCreatorResult = await query('SELECT user_id FROM trading_posts WHERE id = $1', [postId]);
    const postCreatorId = postCreatorResult.rows[0].user_id;

    // Send notification (only for top-level comments, not replies)
    if (!parentId && postCreatorId !== userId) {
      await notifyPostCommented(postCreatorId, userId, postId!, text);
    }

    return res.status(201).json({
      success: true,
      message: 'Comment created successfully',
      data: {
        commentId: commentResult.rows[0].id,
        createdAt: commentResult.rows[0].created_at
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

    console.error('Create comment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /comments/{id}:
 *   put:
 *     summary: Update comment
 *     description: Update an existing comment (owner only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Comment ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 500
 *                 description: Updated comment text
 *                 example: "Updated comment text"
 *     responses:
 *       200:
 *         description: Comment updated successfully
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
 *                   example: "Comment updated successfully"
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
 *       404:
 *         description: Comment not found or access denied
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
    const { text } = updateCommentSchema.parse(req.body);
    const userId = req.user!.id;

    const result = await query(
      'UPDATE comments SET text = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3',
      [text, id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found or access denied'
      });
    }

    return res.json({
      success: true,
      message: 'Comment updated successfully'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update comment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /comments/{id}:
 *   delete:
 *     summary: Delete comment
 *     description: Delete an existing comment and all its replies (owner only)
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Comment ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Comment deleted successfully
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
 *                   example: "Comment deleted successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Comment not found or access denied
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

    // Get comment details before deletion
    const commentResult = await query(
      'SELECT post_id, parent_id FROM comments WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (commentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found or access denied'
      });
    }

    const comment = commentResult.rows[0];

    // Delete comment and all its replies
    await query('DELETE FROM comments WHERE id = $1 OR parent_id = $1', [id]);

    // Update post comment count
    await query(
      'UPDATE trading_posts SET comments_count = comments_count - 1 WHERE id = $1',
      [comment.post_id]
    );

    return res.json({
      success: true,
      message: 'Comment deleted successfully'
    });

  } catch (error) {
    console.error('Delete comment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /comments/{id}/like:
 *   post:
 *     summary: Like comment
 *     description: Like a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Comment ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Comment liked successfully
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
 *                   example: "Comment liked successfully"
 *       400:
 *         description: Comment already liked
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Comment not found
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
    const { id: commentId } = req.params;
    const userId = req.user!.id;

    // Check if comment exists
    const commentResult = await query('SELECT id FROM comments WHERE id = $1', [commentId]);
    if (commentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      });
    }

    // Check if already liked
    const existingLike = await query(
      'SELECT id FROM comment_likes WHERE user_id = $1 AND comment_id = $2',
      [userId, commentId]
    );

    if (existingLike.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment already liked'
      });
    }

    // Create like
    await query(
      'INSERT INTO comment_likes (user_id, comment_id) VALUES ($1, $2)',
      [userId, commentId]
    );

    // Update comment like count
    await query(
      'UPDATE comments SET likes_count = likes_count + 1 WHERE id = $1',
      [commentId]
    );

    return res.json({
      success: true,
      message: 'Comment liked successfully'
    });

  } catch (error) {
    console.error('Like comment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /comments/{id}/like:
 *   delete:
 *     summary: Unlike comment
 *     description: Remove like from a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Comment ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Comment unliked successfully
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
 *                   example: "Comment unliked successfully"
 *       400:
 *         description: Comment not liked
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
router.delete('/:id/like', protect, async (req, res) => {
  try {
    const { id: commentId } = req.params;
    const userId = req.user!.id;

    const result = await query(
      'DELETE FROM comment_likes WHERE user_id = $1 AND comment_id = $2',
      [userId, commentId]
    );

    if (result.rowCount === 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment not liked'
      });
    }

    // Update comment like count
    await query(
      'UPDATE comments SET likes_count = likes_count - 1 WHERE id = $1',
      [commentId]
    );

    return res.json({
      success: true,
      message: 'Comment unliked successfully'
    });

  } catch (error) {
    console.error('Unlike comment error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
