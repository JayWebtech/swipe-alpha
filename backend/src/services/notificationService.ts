import { query } from '../models/database';
import { sendNotificationEmail } from '../utils/email';

export interface Notification {
  id: string;
  userId: string;
  type: 'TRADE_COPIED' | 'POST_LIKED' | 'POST_COMMENTED' | 'NEW_FOLLOWER' | 'TRADE_CLOSED' | 'PERFORMANCE_UPDATE';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  createdAt: Date;
}

export const createNotification = async (
  userId: string,
  type: Notification['type'],
  title: string,
  message: string,
  data?: any
): Promise<void> => {
  try {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, data, read, created_at)
       VALUES ($1, $2, $3, $4, $5, false, CURRENT_TIMESTAMP)`,
      [userId, type, title, message, data ? JSON.stringify(data) : null]
    );

    // Send email notification
    const userResult = await query('SELECT email FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length > 0) {
      await sendNotificationEmail(userResult.rows[0].email, title, message);
    }
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

export const getNotifications = async (userId: string, limit: number = 20, offset: number = 0): Promise<Notification[]> => {
  const result = await query(
    `SELECT id, user_id, type, title, message, data, read, created_at
     FROM notifications 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  return result.rows.map((row: any) => ({
    ...row,
    data: row.data ? JSON.parse(row.data) : null,
    createdAt: new Date(row.created_at)
  }));
};

export const markNotificationAsRead = async (notificationId: string, userId: string): Promise<void> => {
  await query(
    'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2',
    [notificationId, userId]
  );
};

export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  await query(
    'UPDATE notifications SET read = true WHERE user_id = $1',
    [userId]
  );
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  const result = await query(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND read = false',
    [userId]
  );
  return parseInt(result.rows[0].count);
};

// Specific notification functions
export const notifyTradeCopied = async (
  originalUserId: string,
  copierUserId: string,
  postId: string,
  symbol: string
): Promise<void> => {
  const copierResult = await query(
    'SELECT username, display_name FROM users WHERE id = $1',
    [copierUserId]
  );

  if (copierResult.rows.length > 0) {
    const copier = copierResult.rows[0];
    await createNotification(
      originalUserId,
      'TRADE_COPIED',
      'Trade Copied! 🚀',
      `${copier.display_name} (@${copier.username}) copied your ${symbol} trade!`,
      { postId, copierId: copierUserId, symbol }
    );
  }
};

export const notifyPostLiked = async (
  postUserId: string,
  likerUserId: string,
  postId: string
): Promise<void> => {
  const likerResult = await query(
    'SELECT username, display_name FROM users WHERE id = $1',
    [likerUserId]
  );

  if (likerResult.rows.length > 0) {
    const liker = likerResult.rows[0];
    await createNotification(
      postUserId,
      'POST_LIKED',
      'Post Liked! ❤️',
      `${liker.display_name} (@${liker.username}) liked your trading post!`,
      { postId, likerId: likerUserId }
    );
  }
};

export const notifyPostCommented = async (
  postUserId: string,
  commenterUserId: string,
  postId: string,
  commentText: string
): Promise<void> => {
  const commenterResult = await query(
    'SELECT username, display_name FROM users WHERE id = $1',
    [commenterUserId]
  );

  if (commenterResult.rows.length > 0) {
    const commenter = commenterResult.rows[0];
    const truncatedComment = commentText.length > 50 ? commentText.substring(0, 50) + '...' : commentText;
    
    await createNotification(
      postUserId,
      'POST_COMMENTED',
      'New Comment! 💬',
      `${commenter.display_name} (@${commenter.username}) commented: "${truncatedComment}"`,
      { postId, commenterId: commenterUserId, commentText }
    );
  }
};

export const notifyNewFollower = async (
  followedUserId: string,
  followerUserId: string
): Promise<void> => {
  const followerResult = await query(
    'SELECT username, display_name FROM users WHERE id = $1',
    [followerUserId]
  );

  if (followerResult.rows.length > 0) {
    const follower = followerResult.rows[0];
    await createNotification(
      followedUserId,
      'NEW_FOLLOWER',
      'New Follower! 👥',
      `${follower.display_name} (@${follower.username}) started following you!`,
      { followerId: followerUserId }
    );
  }
};

export const notifyTradeClosed = async (
  userId: string,
  symbol: string,
  pnl: number,
  pnlPercentage: number
): Promise<void> => {
  const isProfit = pnl >= 0;
  const emoji = isProfit ? '💰' : '📉';
  const status = isProfit ? 'Profitable' : 'Loss';
  
  await createNotification(
    userId,
    'TRADE_CLOSED',
    `Trade Closed ${emoji}`,
    `Your ${symbol} trade has been closed with ${status}: ${pnlPercentage >= 0 ? '+' : ''}${pnlPercentage.toFixed(2)}% (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)})`,
    { symbol, pnl, pnlPercentage }
  );
};

export const notifyPerformanceUpdate = async (
  userId: string,
  totalPnL: number,
  winRate: number
): Promise<void> => {
  await createNotification(
    userId,
    'PERFORMANCE_UPDATE',
    'Performance Update! 📊',
    `Your portfolio performance: Total P&L ${totalPnL >= 0 ? '+' : ''}$${totalPnL.toFixed(2)}, Win Rate: ${winRate.toFixed(1)}%`,
    { totalPnL, winRate }
  );
};
