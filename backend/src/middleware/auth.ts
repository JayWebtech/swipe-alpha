import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../models/database';
import { User } from '../types';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export const protect = async (req: Request, res: Response) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token!, process.env.JWT_SECRET!) as any;

      // Get user from token
      const result = await query(
        'SELECT id, username, display_name, email, avatar, verified, bio, total_pnl, win_rate, total_trades, created_at, updated_at FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ success: false, error: 'User not found' });
      }

      const user = result.rows[0];
      
      // Get follower and following counts
      const [followersResult, followingResult] = await Promise.all([
        query('SELECT COUNT(*) as count FROM follows WHERE following_id = $1', [user.id]),
        query('SELECT COUNT(*) as count FROM follows WHERE follower_id = $1', [user.id])
      ]);

      return req.user = {
        ...user,
        followers: parseInt(followersResult.rows[0].count),
        following: parseInt(followingResult.rows[0].count)
      };

    } catch (error) {
      console.error('Auth error:', error);
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }
  }

  // if (!token) {
  //   return res.status(401).json({ success: false, error: 'Not authorized, no token' });
  // }
};

export const optionalAuth = async (req: Request, _: Response, next: NextFunction) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token!, process.env.JWT_SECRET! as string) as any;

      const result = await query(
        'SELECT id, username, display_name, email, avatar, verified, bio, total_pnl, win_rate, total_trades, created_at, updated_at FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length > 0) {
        const user = result.rows[0];
        
        const [followersResult, followingResult] = await Promise.all([
          query('SELECT COUNT(*) as count FROM follows WHERE following_id = $1', [user.id]),
          query('SELECT COUNT(*) as count FROM follows WHERE follower_id = $1', [user.id])
        ]);

        return req.user = {
          ...user,
          followers: parseInt(followersResult.rows[0].count),
          following: parseInt(followingResult.rows[0].count)
        };
      }
    } catch (error) {
      // Silently fail for optional auth
      console.log('Optional auth failed:', error);
    }
  }

  return next();
};
