import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TradingService } from '@/api/services/tradingService';
import { queryKeys } from '@/lib/queryClient';
import { Balance, Position, Order, CreateOrderRequest, OrdersQueryOptions } from '@/api/types';

// Balance Query
export function useBalance() {
  return useQuery({
    queryKey: queryKeys.balance,
    queryFn: TradingService.getBalance,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Positions Query
export function usePositions(market?: string) {
  return useQuery({
    queryKey: market ? [...queryKeys.positions, market] : queryKeys.positions,
    queryFn: () => TradingService.getPositions(market),
    staleTime: 10 * 1000, // 10 seconds for positions
    refetchInterval: 30 * 1000, // Refetch every 30 seconds
  });
}

// Orders Query
export function useOrders(options?: OrdersQueryOptions) {
  return useQuery({
    queryKey: [...queryKeys.orders, options],
    queryFn: () => TradingService.getOrders(options),
    staleTime: 15 * 1000, // 15 seconds
    refetchInterval: 30 * 1000, // Refetch every 30 seconds
  });
}

// Single Order Query
export function useOrder(orderId: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: () => TradingService.getOrder(orderId),
    enabled: enabled && !!orderId,
    staleTime: 10 * 1000,
    refetchInterval: 15 * 1000,
  });
}

// Leverage Query
export function useLeverage(market: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['leverage', market],
    queryFn: () => TradingService.getLeverage(market),
    enabled: enabled && !!market,
    staleTime: 60 * 1000, // 1 minute
  });
}

// Trading Fees Query
export function useTradingFees(market?: string) {
  return useQuery({
    queryKey: market ? ['fees', market] : ['fees'],
    queryFn: () => TradingService.getFees(market),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Create Order Mutation
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderData: CreateOrderRequest) => TradingService.createOrder(orderData),
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.positions });
      queryClient.invalidateQueries({ queryKey: queryKeys.balance });
    },
    onError: (error) => {
      console.error('Failed to create order:', error);
    },
  });
}

// Cancel Order Mutation
export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => TradingService.cancelOrder(orderId),
    onSuccess: (_, orderId) => {
      // Remove the cancelled order from cache
      queryClient.setQueryData<Order[]>(queryKeys.orders, (oldOrders) => {
        if (!oldOrders) return oldOrders;
        return oldOrders.filter(order => order.id !== orderId);
      });
      
      // Invalidate orders query to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: (error) => {
      console.error('Failed to cancel order:', error);
    },
  });
}

// Cancel All Orders Mutation
export function useCancelAllOrders() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (market?: string) => TradingService.cancelAllOrders(market),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: (error) => {
      console.error('Failed to cancel all orders:', error);
    },
  });
}

// Set Leverage Mutation
export function useSetLeverage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ market, leverage }: { market: string; leverage: string }) => 
      TradingService.setLeverage(market, leverage),
    onSuccess: (data, variables) => {
      // Update leverage cache
      queryClient.setQueryData(['leverage', variables.market], data);
      // Invalidate positions as leverage change affects them
      queryClient.invalidateQueries({ queryKey: queryKeys.positions });
    },
    onError: (error) => {
      console.error('Failed to set leverage:', error);
    },
  });
}

// Account Summary Hook (combines balance and positions)
export function useAccountSummary() {
  const { data: balance, isLoading: balanceLoading, error: balanceError } = useBalance();
  const { data: positions, isLoading: positionsLoading, error: positionsError } = usePositions();

  const totalBalance = balance?.reduce((sum, asset) => {
    if (asset.asset === 'USDT' || asset.asset === 'USD') {
      return sum + parseFloat(asset.total);
    }
    return sum;
  }, 0) || 0;

  const totalUnrealizedPnl = positions?.reduce((sum, position) => {
    return sum + parseFloat(position.unrealisedPnl);
  }, 0) || 0;

  const totalPositionValue = positions?.reduce((sum, position) => {
    return sum + parseFloat(position.value);
  }, 0) || 0;

  const openPositions = positions?.filter(p => parseFloat(p.size) > 0).length || 0;

  return {
    balance,
    positions,
    isLoading: balanceLoading || positionsLoading,
    error: balanceError || positionsError,
    summary: {
      totalBalance,
      totalUnrealizedPnl,
      totalPositionValue,
      openPositions,
      equity: totalBalance + totalUnrealizedPnl,
    },
  };
}

// Position PnL Calculator Hook
export function usePositionPnL(position: Position | null) {
  if (!position) {
    return {
      pnl: 0,
      pnlPercentage: 0,
      isProfit: false,
      liquidationPrice: 0,
    };
  }

  const pnl = parseFloat(position.unrealisedPnl);
  const pnlPercentage = (pnl / parseFloat(position.value)) * 100;
  const isProfit = pnl > 0;
  const liquidationPrice = parseFloat(position.liquidationPrice);

  return {
    pnl,
    pnlPercentage,
    isProfit,
    liquidationPrice,
    formattedPnl: TradingService.formatOrderStatus(pnl.toFixed(2)),
    formattedPnlPercentage: `${pnlPercentage > 0 ? '+' : ''}${pnlPercentage.toFixed(2)}%`,
  };
}
