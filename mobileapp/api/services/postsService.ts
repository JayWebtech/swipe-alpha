import { apiClient } from '../client';
import { Post, PaginationOptions } from '../types';

export class PostsService {
  // Get posts feed
  static async getPosts(options?: PaginationOptions & {
    userId?: string;
    following?: boolean;
  }): Promise<{
    posts: Post[];
    hasMore: boolean;
    total: number;
  }> {
    return apiClient.get('/posts', options);
  }

  // Get single post
  static async getPost(postId: string): Promise<Post> {
    return apiClient.get<Post>(`/posts/${postId}`);
  }

  // Create new post
  static async createPost(data: {
    content: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
    trade?: {
      type: 'LIMIT' | 'MARKET' | 'CONDITIONAL';
      market: string;
      side: 'BUY' | 'SELL';
      quantity: string;
      entryPrice: string;
      leverage: string;
      timeframe: string;
      strategy: string;
      analysis: string;
      confidence: number;
      riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
      stopLoss?: string;
      takeProfit?: string;
    };
  }): Promise<{ id: string; message: string }> {
    return apiClient.post('/posts', data);
  }

  // Update post
  static async updatePost(postId: string, data: {
    content?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }): Promise<Post> {
    return apiClient.put<Post>(`/posts/${postId}`, data);
  }

  // Delete post
  static async deletePost(postId: string): Promise<void> {
    return apiClient.delete<void>(`/posts/${postId}`);
  }

  // Like/Unlike post
  static async likePost(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    return apiClient.post(`/posts/${postId}/like`);
  }

  // Get post comments
  static async getComments(postId: string, options?: PaginationOptions): Promise<{
    comments: Array<{
      id: string;
      userId: string;
      content: string;
      createdAt: string;
      user: {
        id: string;
        username: string;
        profileImage?: string;
        verified: boolean;
      };
    }>;
    hasMore: boolean;
    total: number;
  }> {
    return apiClient.get(`/posts/${postId}/comments`, options);
  }

  // Add comment
  static async addComment(postId: string, content: string): Promise<{
    id: string;
    message: string;
  }> {
    return apiClient.post(`/posts/${postId}/comments`, { content });
  }

  // Get user's posts
  static async getUserPosts(userId: string, options?: PaginationOptions): Promise<{
    posts: Post[];
    hasMore: boolean;
    total: number;
  }> {
    return apiClient.get(`/users/${userId}/posts`, options);
  }

  // Utility methods
  static formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 1) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInDays < 7) {
      return `${diffInDays}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  }

  static formatNumber(num: number): string {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    } else {
      return num.toString();
    }
  }

  static extractHashtags(content: string): string[] {
    const hashtagRegex = /#[\w]+/g;
    return content.match(hashtagRegex) || [];
  }

  static extractMentions(content: string): string[] {
    const mentionRegex = /@[\w]+/g;
    return content.match(mentionRegex) || [];
  }

  static isValidTradePost(post: Post): boolean {
    return !!(post.trade && 
             post.trade.market && 
             post.trade.side && 
             post.trade.entryPrice && 
             post.trade.quantity);
  }

  static calculateTradePerformance(trade: Post['trade']): {
    pnl: number;
    pnlPercentage: number;
    status: 'profit' | 'loss' | 'breakeven';
  } | null {
    if (!trade || !trade.entryPrice || !trade.currentPrice) {
      return null;
    }

    const entry = parseFloat(trade.entryPrice);
    const current = parseFloat(trade.currentPrice);
    const quantity = parseFloat(trade.quantity);

    let pnl: number;
    if (trade.side === 'BUY') {
      pnl = (current - entry) * quantity;
    } else {
      pnl = (entry - current) * quantity;
    }

    const pnlPercentage = (pnl / (entry * quantity)) * 100;

    let status: 'profit' | 'loss' | 'breakeven';
    if (pnl > 0.01) {
      status = 'profit';
    } else if (pnl < -0.01) {
      status = 'loss';
    } else {
      status = 'breakeven';
    }

    return { pnl, pnlPercentage, status };
  }
}
