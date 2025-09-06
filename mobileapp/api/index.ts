// Export all API services
export { MarketService } from './services/marketService';
export { TradingService } from './services/tradingService';
export { SocialService } from './services/socialService';
export { PostsService } from './services/postsService';

// Export API client
export { apiClient } from './client';

// Export types
export * from './types';

// Export query client and keys
export { queryClient, queryKeys, createApiError } from '../lib/queryClient';

// Re-export for convenience
export type { ApiError } from './types';
