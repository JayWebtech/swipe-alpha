import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl 
} from 'react-native';
import { Colors } from '@/constants/Colors';
import { 
  useMarkets, 
  useMarketStats, 
  useCandles, 
  useBalance, 
  usePositions, 
  useOrders,
  useTrendingSignals,
  useCreateOrder,
  useLivePrice 
} from '@/hooks/queries';

// Example component showing TanStack Query usage
export default function TradingDashboard() {
  const [selectedSymbol, setSelectedSymbol] = useState('BTC-USD');
  const [refreshing, setRefreshing] = useState(false);

  // Market data queries
  const { data: markets, isLoading: marketsLoading, error: marketsError } = useMarkets();
  const { data: marketStats, isLoading: statsLoading } = useMarketStats(selectedSymbol);
  const { data: candles, isLoading: candlesLoading } = useCandles(selectedSymbol, { interval: '1h' });
  
  // Live price with formatting
  const { 
    price, 
    priceChangePercent, 
    formatPrice, 
    formatPriceChange, 
    isPositive 
  } = useLivePrice(selectedSymbol);

  // User account data
  const { data: balance, isLoading: balanceLoading } = useBalance();
  const { data: positions, isLoading: positionsLoading } = usePositions();
  const { data: orders, isLoading: ordersLoading } = useOrders();

  // Social trading data
  const { data: trendingSignals, isLoading: signalsLoading } = useTrendingSignals({ limit: 5 });

  // Mutations
  const createOrderMutation = useCreateOrder();

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    // TanStack Query will automatically refetch all active queries
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Handle order creation
  const handleCreateOrder = async () => {
    try {
      await createOrderMutation.mutateAsync({
        market: selectedSymbol,
        type: 'LIMIT',
        side: 'BUY',
        quantity: '0.001',
        price: price,
      });
      console.log('Order created successfully!');
    } catch (error) {
      console.error('Failed to create order:', error);
    }
  };

  if (marketsLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.brand.primary} />
        <Text style={styles.loadingText}>Loading markets...</Text>
      </View>
    );
  }

  if (marketsError) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Failed to load markets</Text>
        <Text style={styles.errorSubtext}>{marketsError.message}</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Market Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Markets</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {markets?.slice(0, 10).map((market) => (
            <TouchableOpacity
              key={market.symbol}
              style={[
                styles.marketButton,
                selectedSymbol === market.symbol && styles.selectedMarketButton
              ]}
              onPress={() => setSelectedSymbol(market.symbol)}
            >
              <Text style={[
                styles.marketButtonText,
                selectedSymbol === market.symbol && styles.selectedMarketButtonText
              ]}>
                {market.symbol}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Live Price */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Live Price - {selectedSymbol}</Text>
        <View style={styles.priceContainer}>
          <Text style={styles.priceText}>${formatPrice(2)}</Text>
          <Text style={[
            styles.changeText,
            { color: isPositive ? Colors.brand.success : Colors.brand.error }
          ]}>
            {formatPriceChange()}
          </Text>
        </View>
      </View>

      {/* Account Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Summary</Text>
        {balanceLoading ? (
          <ActivityIndicator color={Colors.brand.primary} />
        ) : (
          <View style={styles.balanceContainer}>
            {balance?.slice(0, 3).map((asset) => (
              <View key={asset.asset} style={styles.balanceItem}>
                <Text style={styles.assetText}>{asset.asset}</Text>
                <Text style={styles.balanceText}>{parseFloat(asset.total).toFixed(4)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Open Positions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Open Positions</Text>
        {positionsLoading ? (
          <ActivityIndicator color={Colors.brand.primary} />
        ) : positions?.length === 0 ? (
          <Text style={styles.emptyText}>No open positions</Text>
        ) : (
          positions?.slice(0, 3).map((position) => (
            <View key={position.id} style={styles.positionItem}>
              <Text style={styles.positionMarket}>{position.market}</Text>
              <Text style={[
                styles.positionPnl,
                { color: parseFloat(position.unrealisedPnl) >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                {parseFloat(position.unrealisedPnl) >= 0 ? '+' : ''}
                {parseFloat(position.unrealisedPnl).toFixed(2)}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Recent Orders */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Orders</Text>
        {ordersLoading ? (
          <ActivityIndicator color={Colors.brand.primary} />
        ) : orders?.length === 0 ? (
          <Text style={styles.emptyText}>No recent orders</Text>
        ) : (
          orders?.slice(0, 3).map((order) => (
            <View key={order.id} style={styles.orderItem}>
              <Text style={styles.orderMarket}>{order.market}</Text>
              <Text style={styles.orderType}>{order.type}</Text>
              <Text style={[
                styles.orderStatus,
                { color: order.status === 'FILLED' ? Colors.brand.success : Colors.brand.warning }
              ]}>
                {order.status}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Trending Signals */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Trending Signals</Text>
        {signalsLoading ? (
          <ActivityIndicator color={Colors.brand.primary} />
        ) : (
          trendingSignals?.slice(0, 3).map((signal) => (
            <View key={signal.id} style={styles.signalItem}>
              <Text style={styles.signalMarket}>{signal.market}</Text>
              <Text style={styles.signalSide}>{signal.side}</Text>
              <Text style={styles.signalConfidence}>{signal.confidence}%</Text>
            </View>
          ))
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.actionButton, createOrderMutation.isPending && styles.disabledButton]}
          onPress={handleCreateOrder}
          disabled={createOrderMutation.isPending}
        >
          {createOrderMutation.isPending ? (
            <ActivityIndicator color={Colors.brand.white} />
          ) : (
            <Text style={styles.actionButtonText}>Create Test Order</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.brand.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.brand.background,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  sectionTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  loadingText: {
    color: Colors.brand.whiteOpacity60,
    marginTop: 8,
  },
  errorText: {
    color: Colors.brand.error,
    fontSize: 16,
    fontWeight: '600',
  },
  errorSubtext: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginTop: 4,
  },
  marketButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 6,
  },
  selectedMarketButton: {
    backgroundColor: Colors.brand.primary,
  },
  marketButtonText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '500',
  },
  selectedMarketButtonText: {
    color: Colors.brand.white,
    fontWeight: '600',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceText: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
  },
  changeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  balanceContainer: {
    gap: 8,
  },
  balanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assetText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '500',
  },
  balanceText: {
    color: Colors.brand.whiteOpacity80,
    fontSize: 14,
  },
  emptyText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontStyle: 'italic',
  },
  positionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  positionMarket: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '500',
  },
  positionPnl: {
    fontSize: 14,
    fontWeight: '600',
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  orderMarket: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  orderType: {
    color: Colors.brand.whiteOpacity80,
    fontSize: 12,
    flex: 1,
    textAlign: 'center',
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  signalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  signalMarket: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  signalSide: {
    color: Colors.brand.whiteOpacity80,
    fontSize: 12,
    flex: 1,
    textAlign: 'center',
  },
  signalConfidence: {
    color: Colors.brand.success,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  actionButton: {
    backgroundColor: Colors.brand.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  actionButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
