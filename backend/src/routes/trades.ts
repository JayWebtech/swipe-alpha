import express from 'express';
import { z } from 'zod';
import { query } from '../models/database';
import { protect } from '../middleware/auth';
import { notifyTradeCopied } from '../services/notificationService';

const router = express.Router();

// Validation schemas
const copyTradeSchema = z.object({
  originalPostId: z.string().uuid('Invalid post ID'),
  positionSize: z.number().positive('Position size must be positive'),
  leverage: z.number().min(1).max(100, 'Leverage must be between 1 and 100'),
});

const updateCopiedTradeSchema = z.object({
  status: z.enum(['ACTIVE', 'CLOSED', 'STOPPED']),
});

/**
 * @swagger
 * /trades/copy:
 *   post:
 *     summary: Copy a trade
 *     description: Copy a trade from another user's post (requires authentication)
 *     tags: [Trades]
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
 *               - positionSize
 *               - leverage
 *             properties:
 *               originalPostId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the original post containing the trade
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *               positionSize:
 *                 type: number
 *                 minimum: 0
 *                 description: Position size for the copied trade
 *                 example: 0.1
 *               leverage:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 100
 *                 description: Leverage for the copied trade
 *                 example: 10
 *     responses:
 *       201:
 *         description: Trade copied successfully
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
 *                   example: "Trade copied successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     copiedTradeId:
 *                       type: string
 *                       format: uuid
 *                     copiedAt:
 *                       type: string
 *                       format: date-time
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
 *         description: Original trade not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/copy', protect, async (req, res) => {
  try {
    const { originalPostId, positionSize, leverage } = copyTradeSchema.parse(req.body);
    const userId = req.user!.id;

    // Get original post and trade
    const postResult = await query(
      `SELECT p.user_id, t.symbol, t.direction, t.entry_price, t.current_price, t.pnl, t.pnl_percentage
       FROM trading_posts p
       JOIN trades t ON p.id = t.post_id
       WHERE p.id = $1`,
      [originalPostId]
    );

    if (postResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Original trade not found'
      });
    }

    const originalTrade = postResult.rows[0];

    // Create copied trade
    const copiedTradeResult = await query(
      `INSERT INTO copied_trades (user_id, original_post_id, symbol, direction, entry_price, current_price, pnl, pnl_percentage, position_size, leverage)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, copied_at`,
      [
        userId,
        originalPostId,
        originalTrade.symbol,
        originalTrade.direction,
        originalTrade.entry_price,
        originalTrade.current_price,
        0, // Initial P&L is 0
        0, // Initial P&L percentage is 0
        positionSize,
        leverage,
      ]
    );

    // Send notification to original trader
    await notifyTradeCopied(originalTrade.user_id, userId, originalPostId, originalTrade.symbol);

    return res.status(201).json({
      success: true,
      message: 'Trade copied successfully',
      data: {
        copiedTradeId: copiedTradeResult.rows[0].id,
        copiedAt: copiedTradeResult.rows[0].copied_at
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

    console.error('Copy trade error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /trades/copied:
 *   get:
 *     summary: Get user's copied trades
 *     description: Retrieve all trades copied by the authenticated user
 *     tags: [Trades]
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
 *                     trades:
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
 *                           direction:
 *                             type: string
 *                             enum: [LONG, SHORT]
 *                           entryPrice:
 *                             type: number
 *                           currentPrice:
 *                             type: number
 *                           pnl:
 *                             type: number
 *                           pnlPercentage:
 *                             type: number
 *                           positionSize:
 *                             type: number
 *                           leverage:
 *                             type: number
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
router.get('/copied', protect, async (req, res) => {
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
        u.username, u.display_name, u.avatar, u.verified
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
      userId: userId,
      originalPostId: trade.original_post_id,
      originalTrader: {
        id: trade.user_id,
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
 * /trades/copied/{id}:
 *   put:
 *     summary: Update copied trade
 *     description: Update the status of a copied trade (close, stop, etc.)
 *     tags: [Trades]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Copied trade ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, CLOSED, STOPPED]
 *                 description: New status for the copied trade
 *                 example: "CLOSED"
 *     responses:
 *       200:
 *         description: Copied trade updated successfully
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
 *                   example: "Copied trade updated successfully"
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
 *         description: Copied trade not found or access denied
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.put('/copied/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = updateCopiedTradeSchema.parse(req.body);
    const userId = req.user!.id;

    const result = await query(
      'UPDATE copied_trades SET status = $1 WHERE id = $2 AND user_id = $3',
      [status, id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Copied trade not found or access denied'
      });
    }

    return res.json({
      success: true,
      message: 'Copied trade updated successfully'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update copied trade error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /trades/copied/{id}:
 *   delete:
 *     summary: Close copied trade
 *     description: Close a copied trade by setting its status to CLOSED
 *     tags: [Trades]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Copied trade ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Copied trade closed successfully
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
 *                   example: "Copied trade closed successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Copied trade not found or access denied
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.delete('/copied/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await query(
      'UPDATE copied_trades SET status = $1 WHERE id = $2 AND user_id = $3',
      ['CLOSED', id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Copied trade not found or access denied'
      });
    }

    return res.json({
      success: true,
      message: 'Copied trade closed successfully'
    });

  } catch (error) {
    console.error('Close copied trade error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
