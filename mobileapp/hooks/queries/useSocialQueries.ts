import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SocialService } from '@/api/services/socialService';
import { queryKeys } from '@/lib/queryClient';
import { TradingSignal, TraderStats, PaginationOptions } from '@/api/types';

// Trending Signals Query
export function useTrendingSignals(options?: PaginationOptions) {
  return useQuery({
    queryKey: [...queryKeys.tradingSignals, 'trending', options],
    queryFn: () => SocialService.getTrendingSignals(options),
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes
  });
}

// Top Traders Query
export function useTopTraders(options?: PaginationOptions & { 
  timeframe?: 'day' | 'week' | 'month' 
}) {
  return useQuery({
    queryKey: [...queryKeys.topTraders, options],
    queryFn: () => SocialService.getTopTraders(options),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  });
}

// Trader Stats Query
export function useTraderStats(userId: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['trader-stats', userId],
    queryFn: () => SocialService.getTraderStats(userId),
    enabled: enabled && !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}

// Social Market Data Query (for copy trading)
export function useSocialMarketData(market: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['social-market-data', market],
    queryFn: () => SocialService.getMarketData(market),
    enabled: enabled && !!market,
    staleTime: 10 * 1000, // 10 seconds
    refetchInterval: 30 * 1000, // Refetch every 30 seconds
  });
}

// Execute Copy Trade Mutation
export function useCopyTrade() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Parameters<typeof SocialService.executeCopyTrade>[0]) => 
      SocialService.executeCopyTrade(data),
    onSuccess: (result) => {
      // Invalidate user's orders and positions
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.positions });
      queryClient.invalidateQueries({ queryKey: queryKeys.balance });
      
      console.log('Copy trade executed:', result);
    },
    onError: (error) => {
      console.error('Failed to execute copy trade:', error);
    },
  });
}

// Create Trading Signal Mutation
export function useCreateTradingSignal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Parameters<typeof SocialService.createTradingSignal>[0]) => 
      SocialService.createTradingSignal(data),
    onSuccess: () => {
      // Invalidate trending signals to include new signal
      queryClient.invalidateQueries({ 
        queryKey: [...queryKeys.tradingSignals, 'trending'] 
      });
    },
    onError: (error) => {
      console.error('Failed to create trading signal:', error);
    },
  });
}

// Signal Performance Hook
export function useSignalPerformance(signal: TradingSignal | null) {
  const { data: marketData } = useSocialMarketData(
    signal?.market || '', 
    !!signal
  );

  if (!signal || !marketData) {
    return {
      performance: null,
      isLoading: !signal ? false : !marketData,
    };
  }

  const performance = SocialService.calculateSignalPerformance(
    signal.entryPrice,
    marketData.lastPrice,
    signal.side
  );

  const riskInfo = SocialService.formatRiskLevel(signal.riskLevel);
  const confidenceInfo = SocialService.formatConfidenceLevel(signal.confidence);

  return {
    performance,
    riskInfo,
    confidenceInfo,
    isLoading: false,
  };
}

// Copy Trade Risk Calculator Hook
export function useCopyTradeRisk(
  originalSignal: TradingSignal | null,
  copyQuantity: string,
  leverage: string
) {
  const { data: marketData } = useSocialMarketData(
    originalSignal?.market || '', 
    !!originalSignal
  );

  if (!originalSignal || !marketData || !copyQuantity || !leverage) {
    return {
      riskCalculation: null,
      isLoading: !originalSignal ? false : !marketData,
    };
  }

  const riskCalculation = SocialService.calculateCopyTradeRisk(
    originalSignal.quantity,
    copyQuantity,
    leverage,
    marketData.lastPrice
  );

  const maxSlippageAmount = (riskCalculation.positionValue * 0.02); // 2% max slippage
  const totalRisk = riskCalculation.riskAmount + maxSlippageAmount;

  return {
    riskCalculation: {
      ...riskCalculation,
      maxSlippageAmount,
      totalRisk,
    },
    isLoading: false,
  };
}

// Top Traders Leaderboard Hook (with additional stats)
export function useTraderLeaderboard(timeframe: 'day' | 'week' | 'month' = 'week') {
  const { data: topTraders, ...query } = useTopTraders({ timeframe });

  const leaderboardStats = {
    totalTraders: topTraders?.length || 0,
    avgWinRate: topTraders?.reduce((sum, trader) => sum + trader.winRate, 0) / (topTraders?.length || 1) || 0,
    topPerformer: topTraders?.[0] || null,
    avgMonthlyReturn: topTraders?.reduce((sum, trader) => sum + trader.monthlyReturn, 0) / (topTraders?.length || 1) || 0,
  };

  return {
    ...query,
    data: topTraders,
    leaderboardStats,
  };
}

// Signal Analytics Hook (for trending signals)
export function useSignalAnalytics() {
  const { data: trendingSignals } = useTrendingSignals();

  if (!trendingSignals) {
    return {
      analytics: null,
      isLoading: true,
    };
  }

  const totalSignals = trendingSignals.length;
  const byRiskLevel = trendingSignals.reduce((acc, signal) => {
    acc[signal.riskLevel] = (acc[signal.riskLevel] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const bySide = trendingSignals.reduce((acc, signal) => {
    acc[signal.side] = (acc[signal.side] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const avgConfidence = trendingSignals.reduce((sum, signal) => 
    sum + signal.confidence, 0) / totalSignals;

  const popularMarkets = trendingSignals.reduce((acc, signal) => {
    acc[signal.market] = (acc[signal.market] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topMarkets = Object.entries(popularMarkets)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([market, count]) => ({ market, count }));

  return {
    analytics: {
      totalSignals,
      byRiskLevel,
      bySide,
      avgConfidence,
      topMarkets,
    },
    isLoading: false,
  };
}
