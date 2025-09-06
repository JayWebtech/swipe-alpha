import express from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { query } from '../models/database';
import { protect } from '../middleware/auth';
import { generateOTP, generateUsername, sendOTPEmail } from '../utils/email';

const router = express.Router();

// Validation schemas
const requestOTPSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const verifyOTPSchema = z.object({
  email: z.string().email('Invalid email address'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).optional(),
  displayName: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  avatar: z.string().url().optional(),
});

/**
 * @swagger
 * /auth/request-otp:
 *   post:
 *     summary: Request OTP for login/registration
 *     description: Send a one-time password (OTP) to the user's email for authentication
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: OTP sent successfully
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
 *                   example: "OTP sent to your email for login"
 *                 isNewUser:
 *                   type: boolean
 *                   example: false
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
router.post('/request-otp', async (req, res) => {
  try {
    const { email } = requestOTPSchema.parse(req.body);

    // Check if user exists
    const userResult = await query('SELECT id FROM users WHERE email = $1', [email]);
    const isNewUser = userResult.rows.length === 0;

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP in database
    await query(
      `INSERT INTO otp_tokens (email, otp, is_new_user, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET
       otp = EXCLUDED.otp,
       is_new_user = EXCLUDED.is_new_user,
       expires_at = EXCLUDED.expires_at`,
      [email, otp, isNewUser, expiresAt]
    );

    // Send OTP email
    const emailSent = await sendOTPEmail(email, otp, isNewUser);
    
    if (!emailSent) {
      return res.status(500).json({
        success: false,
        error: 'Failed to send OTP email'
      });
    }

    return res.json({
      success: true,
      message: isNewUser 
        ? 'OTP sent to your email for registration' 
        : 'OTP sent to your email for login',
      isNewUser
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Request OTP error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /auth/verify-otp:
 *   post:
 *     summary: Verify OTP and login/register
 *     description: Verify the OTP and either log in existing user or create new user account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *                 example: "user@example.com"
 *               otp:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 6
 *                 description: 6-digit OTP code
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified successfully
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
 *                   example: "Login successful"
 *                 token:
 *                   type: string
 *                   description: JWT authentication token
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Invalid OTP or validation error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = verifyOTPSchema.parse(req.body);

    // Check if OTP exists and is valid
    const otpResult = await query(
      `SELECT otp, is_new_user, expires_at 
       FROM otp_tokens 
       WHERE email = $1 AND expires_at > CURRENT_TIMESTAMP`,
      [email]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'OTP expired or not found'
      });
    }

    const otpData = otpResult.rows[0];

    if (otpData.otp !== otp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP'
      });
    }

    let user;

    if (otpData.is_new_user) {
      // Create new user
      const username = generateUsername();
      
      const newUserResult = await query(
        `INSERT INTO users (username, display_name, email, password_hash, avatar)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, username, display_name, email, avatar, verified, bio, total_pnl, win_rate, total_trades, created_at, updated_at`,
        [username, username, email, '', 'https://i.pravatar.cc/150?img=' + Math.floor(Math.random() * 70)]
      );

      user = newUserResult.rows[0];
    } else {
      // Get existing user
      const userResult = await query(
        `SELECT id, username, display_name, email, avatar, verified, bio, total_pnl, win_rate, total_trades, created_at, updated_at
         FROM users WHERE email = $1`,
        [email]
      );

      if (userResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'User not found'
        });
      }

      user = userResult.rows[0];
    }

    // Get follower and following counts
    const [followersResult, followingResult] = await Promise.all([
      query('SELECT COUNT(*) as count FROM follows WHERE following_id = $1', [user.id]),
      query('SELECT COUNT(*) as count FROM follows WHERE follower_id = $1', [user.id])
    ]);

    const userWithCounts = {
      ...user,
      followers: parseInt(followersResult.rows[0].count),
      following: parseInt(followingResult.rows[0].count)
    };

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET! as string,
      { expiresIn: '7d' }
    );

    // Delete used OTP
    await query('DELETE FROM otp_tokens WHERE email = $1', [email]);

    return res.json({
      success: true,
      message: otpData.is_newUser ? 'Registration successful' : 'Login successful',
      data: {
        user: userWithCounts,
        token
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

    console.error('Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user profile
 *     description: Retrieve the profile information of the currently authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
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
 *                       $ref: '#/components/schemas/User'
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
router.get('/me', protect, async (req, res) => {
  try {
    const user = req.user!;

    return res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /auth/profile:
 *   put:
 *     summary: Update user profile
 *     description: Update the profile information of the currently authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 30
 *                 description: New username (must be unique)
 *                 example: "newusername"
 *               displayName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: New display name
 *                 example: "John Doe"
 *               bio:
 *                 type: string
 *                 maxLength: 500
 *                 description: New bio text
 *                 example: "Crypto trader and content creator"
 *               avatar:
 *                 type: string
 *                 format: uri
 *                 description: New avatar URL
 *                 example: "https://example.com/avatar.jpg"
 *     responses:
 *       200:
 *         description: Profile updated successfully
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
 *                   example: "Profile updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *       400:
 *         description: Validation error or username already taken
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
router.put('/profile', protect, async (req, res) => {
  try {
    const updates = updateProfileSchema.parse(req.body);
    const userId = req.user!.id;

    // Check if username is being changed and if it's already taken
    if (updates.username) {
      const existingUser = await query(
        'SELECT id FROM users WHERE username = $1 AND id != $2',
        [updates.username, userId]
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({
          success: false,
          error: 'Username already taken'
        });
      }
    }

    // Build update query
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (updates.username) {
      updateFields.push(`username = $${paramCount++}`);
      values.push(updates.username);
    }

    if (updates.displayName) {
      updateFields.push(`display_name = $${paramCount++}`);
      values.push(updates.displayName);
    }

    if (updates.bio !== undefined) {
      updateFields.push(`bio = $${paramCount++}`);
      values.push(updates.bio);
    }

    if (updates.avatar) {
      updateFields.push(`avatar = $${paramCount++}`);
      values.push(updates.avatar);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }

    values.push(userId);

    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING id, username, display_name, email, avatar, verified, bio, total_pnl, win_rate, total_trades, created_at, updated_at
    `;

    const result = await query(updateQuery, values);
    const updatedUser = result.rows[0];

    // Get follower and following counts
    const [followersResult, followingResult] = await Promise.all([
      query('SELECT COUNT(*) as count FROM follows WHERE following_id = $1', [userId]),
      query('SELECT COUNT(*) as count FROM follows WHERE follower_id = $1', [userId])
    ]);

    const userWithCounts = {
      ...updatedUser,
      followers: parseInt(followersResult.rows[0].count),
      following: parseInt(followingResult.rows[0].count)
    };

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userWithCounts }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Update profile error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Logout (client-side token removal, but we can invalidate if needed)
router.post('/logout', protect, async (_, res) => {
  try {
    // In a more advanced setup, you could add the token to a blacklist
    // For now, we'll just return success and let the client remove the token
    
    return res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
