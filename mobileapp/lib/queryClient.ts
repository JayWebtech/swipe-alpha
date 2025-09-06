import { QueryClient } from '@tanstack/react-query';

// Create a client with optimized settings for trading app
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache trading data for 5 seconds (real-time needs frequent updates)
      staleTime: 5 * 1000,
      // Keep data in cache for 5 minutes when not in use
      gcTime: 5 * 60 * 1000,
      // Retry failed requests 2 times
      retry: 2,
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus for real-time data
      refetchOnWindowFocus: true,
      // Refetch when coming back online
      refetchOnReconnect: true,
      // Enable background refetch for live data
      refetchInterval: 10 * 1000, // 10 seconds for live data
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      // Shorter retry delay for mutations
      retryDelay: 1000,
    },
  },
});

// Query keys factory for consistent key management
export const queryKeys = {
  // Market data keys
  markets: ['markets'] as const,
  market: (symbol: string) => ['markets', symbol] as const,
  marketStats: (symbol: string) => ['markets', symbol, 'stats'] as const,
  
  // Trading data keys
  candles: (symbol: string, interval: string, type: string) => 
    ['candles', symbol, interval, type] as const,
  trades: (symbol: string) => ['trades', symbol] as const,
  orderBook: (symbol: string) => ['orderbook', symbol] as const,
  
  // User data keys
  balance: ['user', 'balance'] as const,
  positions: ['user', 'positions'] as const,
  orders: ['user', 'orders'] as const,
  
  // Social trading keys
  tradingSignals: ['social', 'signals'] as const,
  topTraders: ['social', 'top-traders'] as const,
  
  // Posts keys
  posts: ['posts'] as const,
  post: (id: string) => ['posts', id] as const,
} as const;

// Error types for better error handling
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export const createApiError = (error: unknown): ApiError => {
  if (error instanceof Error) {
    return {
      message: error.message,
      status: (error as any).status,
      code: (error as any).code,
    };
  }
  return {
    message: 'An unknown error occurred',
  };
};
