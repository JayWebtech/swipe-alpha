import { useQuery, useInfiniteQuery, UseQueryOptions } from '@tanstack/react-query';
import { MarketService } from '@/api/services/marketService';
import { queryKeys, createApiError } from '@/lib/queryClient';
import { Market, MarketStats, Candle, Trade, OrderBook, CandleQueryOptions } from '@/api/types';

// Markets Query
export function useMarkets(symbols?: string[]) {
  return useQuery({
    queryKey: symbols ? queryKeys.markets.concat(symbols) : queryKeys.markets,
    queryFn: () => MarketService.getMarkets(symbols),
    staleTime: 30 * 1000, // 30 seconds for market list
  });
}

// Market Stats Query
export function useMarketStats(symbol: string, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.marketStats(symbol),
    queryFn: () => MarketService.getMarketStats(MarketService.convertSymbolFormat(symbol)),
    enabled: enabled && !!symbol,
    staleTime: 5 * 1000, // 5 seconds for live stats
    refetchInterval: 10 * 1000, // Refetch every 10 seconds
  });
}

// Candles Query
export function useCandles(
  symbol: string,
  options: CandleQueryOptions & { candleType?: 'trades' | 'mark-prices' | 'index-prices' } = { interval: '1h' },
  enabled: boolean = true
) {
  const { candleType = 'trades', ...queryOptions } = options;
  
  return useQuery({
    queryKey: queryKeys.candles(symbol, queryOptions.interval, candleType),
    queryFn: () => MarketService.getCandles(
      MarketService.convertSymbolFormat(symbol), 
      options
    ),
    enabled: enabled && !!symbol,
    staleTime: 30 * 1000, // 30 seconds for candles
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Trades Query
export function useTrades(symbol: string, limit?: number, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.trades(symbol).concat(limit ? [limit] : []),
    queryFn: () => MarketService.getTrades(MarketService.convertSymbolFormat(symbol), limit),
    enabled: enabled && !!symbol,
    staleTime: 10 * 1000, // 10 seconds for trades
    refetchInterval: 15 * 1000, // Refetch every 15 seconds
  });
}

// Order Book Query
export function useOrderBook(symbol: string, depth?: number, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.orderBook(symbol).concat(depth ? [depth] : []),
    queryFn: () => MarketService.getOrderBook(MarketService.convertSymbolFormat(symbol), depth),
    enabled: enabled && !!symbol,
    staleTime: 5 * 1000, // 5 seconds for order book
    refetchInterval: 10 * 1000, // Refetch every 10 seconds
  });
}

// Live Price Hook (combines market stats with formatting)
export function useLivePrice(symbol: string, enabled: boolean = true) {
  const { data: marketStats, ...query } = useMarketStats(symbol, enabled);

  const price = marketStats?.marketStats?.lastPrice || '0';
  const priceChange = marketStats?.marketStats?.dailyPriceChange || '0';
  const priceChangePercent = marketStats?.marketStats?.dailyPriceChangePercentage || '0';

  const formatPrice = (decimals: number = 2) => {
    return MarketService.formatPrice(price, decimals);
  };

  const formatPriceChange = () => {
    return MarketService.formatPercentage(priceChangePercent);
  };

  const isPositive = parseFloat(priceChangePercent) >= 0;

  return {
    ...query,
    data: marketStats,
    price,
    priceChange,
    priceChangePercent,
    formatPrice,
    formatPriceChange,
    isPositive,
  };
}

// Trading Pairs Hook (with search and filtering)
export function useTradingPairs(searchTerm?: string) {
  const { data: markets, ...query } = useMarkets();

  const filteredPairs = markets?.filter(market => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      market.symbol.toLowerCase().includes(term) ||
      market.baseAsset.toLowerCase().includes(term) ||
      market.quoteAsset.toLowerCase().includes(term)
    );
  }) || [];

  const popularPairs = MarketService.getPopularTradingPairs();

  return {
    ...query,
    data: markets,
    filteredPairs,
    popularPairs,
    totalPairs: markets?.length || 0,
  };
}

// Market Overview Hook (multiple markets stats)
export function useMarketOverview(symbols: string[]) {
  return useQuery({
    queryKey: ['market-overview', ...symbols],
    queryFn: async () => {
      const promises = symbols.map(symbol => 
        MarketService.getMarketStats(MarketService.convertSymbolFormat(symbol))
          .catch(error => ({ symbol, error: createApiError(error) }))
      );
      
      const results = await Promise.all(promises);
      return results;
    },
    enabled: symbols.length > 0,
    staleTime: 10 * 1000,
    refetchInterval: 30 * 1000,
  });
}
