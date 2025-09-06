import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { Colors } from "@/constants/Colors";
import { useOrderBookWithWebSocket, useTradesWithWebSocket } from "@/hooks/useExtendedTrading";
import { OrderBook, Trade } from "@/types";
import { extendedApi } from "@/services/extendedApi";

interface OrderBookTradesProps {
  symbol?: string;
}

type TabType = 'orderbook' | 'trades';

interface OrderBookRow {
  bidSize: number;
  bidPrice: number;
  askPrice: number;
  askSize: number;
  bidTotal: number;
  askTotal: number;
}

export default function OrderBookTrades({ symbol = "ETH-USD" }: OrderBookTradesProps) {
  const [activeTab, setActiveTab] = useState<TabType>('orderbook');
  
  // Convert API symbol format to display format
  const displaySymbol = useMemo(() => {
    const converted = extendedApi.convertToDisplayFormat(symbol);
    console.log('OrderBookTrades: Symbol conversion', { 
      originalSymbol: symbol, 
      displaySymbol: converted 
    });
    return converted;
  }, [symbol]);

  // Use custom hooks for data fetching
  const { 
    orderBook, 
    loading: orderBookLoading, 
    error: orderBookError, 
    isConnected: orderBookConnected 
  } = useOrderBookWithWebSocket(symbol);

  const { 
    trades, 
    loading: tradesLoading, 
    error: tradesError, 
    isConnected: tradesConnected 
  } = useTradesWithWebSocket(symbol);

  // Convert order book data to display format
  const orderBookData = useMemo((): OrderBookRow[] => {
    if (!orderBook || !orderBook.bid || !orderBook.ask) {
      console.log('OrderBookTrades: Missing order book data', { orderBook });
      return [];
    }
    
    console.log('OrderBookTrades: Processing order book data', { 
      bidLength: orderBook.bid.length, 
      askLength: orderBook.ask.length,
      orderBook 
    });
    
    const rows: OrderBookRow[] = [];
    const maxLength = Math.max(orderBook.bid.length, orderBook.ask.length);
    
    let bidTotal = 0;
    let askTotal = 0;
    
    for (let i = 0; i < maxLength; i++) {
      const bid = orderBook.bid[i];
      const ask = orderBook.ask[i];
      
      if (bid) {
        bidTotal += parseFloat(bid.qty);
      }
      if (ask) {
        askTotal += parseFloat(ask.qty);
      }
      
      rows.push({
        bidSize: bid ? parseFloat(bid.qty) : 0,
        bidPrice: bid ? parseFloat(bid.price) : 0,
        askPrice: ask ? parseFloat(ask.price) : 0,
        askSize: ask ? parseFloat(ask.qty) : 0,
        bidTotal,
        askTotal,
      });
    }
    
    return rows;
  }, [orderBook]);

  // Calculate market metrics
  const marketMetrics = useMemo(() => {
    if (!orderBook || !orderBook.bid || !orderBook.ask || orderBook.bid.length === 0 || orderBook.ask.length === 0) {
      return {
        midPrice: 0,
        spread: 0,
        spreadPercent: 0,
        bidPercentage: 0,
        askPercentage: 0,
      };
    }

    const bestBid = parseFloat(orderBook.bid[0].price);
    const bestAsk = parseFloat(orderBook.ask[0].price);
    const mid = (bestBid + bestAsk) / 2;
    const spreadValue = bestAsk - bestBid;
    const spreadPercentValue = (spreadValue / mid) * 100;
    
    // Calculate bid/ask percentages
    const totalBidVolume = orderBook.bid.reduce((sum: number, entry: any) => sum + parseFloat(entry.qty), 0);
    const totalAskVolume = orderBook.ask.reduce((sum: number, entry: any) => sum + parseFloat(entry.qty), 0);
    const totalVolume = totalBidVolume + totalAskVolume;
    
    const bidPercentage = totalVolume > 0 ? (totalBidVolume / totalVolume) * 100 : 0;
    const askPercentage = totalVolume > 0 ? (totalAskVolume / totalVolume) * 100 : 0;

    return {
      midPrice: mid,
      spread: spreadValue,
      spreadPercent: spreadPercentValue,
      bidPercentage,
      askPercentage,
    };
  }, [orderBook]);

  // Calculate max totals for bar scaling
  const maxBidTotal = orderBookData && orderBookData.length > 0 ? Math.max(...orderBookData.map(row => row.bidTotal)) : 0;
  const maxAskTotal = orderBookData && orderBookData.length > 0 ? Math.max(...orderBookData.map(row => row.askTotal)) : 0;

  // Determine loading and error states
  const loading = activeTab === 'orderbook' ? orderBookLoading : tradesLoading;
  const error = activeTab === 'orderbook' ? orderBookError : tradesError;

  // Format trade time for display
  const formatTradeTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const renderOrderBook = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={Colors.brand.primary} />
          <Text style={styles.loadingText}>Loading order book...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.scrollableContent} showsVerticalScrollIndicator={false}>
        <View style={styles.contentContainer}>
          {/* Market Info */}
          <View style={styles.marketInfo}>
            <Text style={styles.midPrice}>Mid: {marketMetrics.midPrice.toLocaleString()}</Text>
            <Text style={styles.midPrice}>Spread: {Number(marketMetrics.spread).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/{marketMetrics.spreadPercent.toFixed(2)}%</Text>
          </View>

          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.bidHeader]}>BID SIZE ({displaySymbol.split('/')[0]})</Text>
            <Text style={[styles.headerText, styles.bidHeader]}>BID PRICE (USD)</Text>
            <Text style={[styles.headerText, styles.askHeader]}>ASK PRICE (USD)</Text>
            <Text style={[styles.headerText, styles.askHeader]}>ASK SIZE ({displaySymbol.split('/')[0]})</Text>
          </View>

          {/* Order Book Rows */}
          {orderBookData.map((row, index) => {
            const bidBarWidth = maxBidTotal > 0 ? (row.bidTotal / maxBidTotal) * 100 : 0;
            const askBarWidth = maxAskTotal > 0 ? (row.askTotal / maxAskTotal) * 100 : 0;
            
            return (
              <View key={index} style={styles.orderBookRow}>
                {/* Bid Size */}
                <View style={styles.bidSizeContainer}>
                  <Text style={styles.bidSizeText}>{row.bidSize > 0 ? row.bidSize.toFixed(3) : '-'}</Text>
                </View>
                
                {/* Bid Price with Bar */}
                <View style={styles.priceContainer}>
                  <View style={[styles.bidBar, { width: `${bidBarWidth}%` }]} />
                  <Text style={styles.bidPriceText}>{row.bidPrice > 0 ? row.bidPrice.toLocaleString() : '-'}</Text>
                </View>
                
                {/* Ask Price with Bar */}
                <View style={styles.priceContainer}>
                  <View style={[styles.askBar, { width: `${askBarWidth}%` }]} />
                  <Text style={styles.askPriceText}>{row.askPrice > 0 ? row.askPrice.toLocaleString() : '-'}</Text>
                </View>
                
                {/* Ask Size */}
                <View style={styles.askSizeContainer}>
                  <Text style={styles.askSizeText}>{row.askSize > 0 ? row.askSize.toFixed(3) : '-'}</Text>
                </View>
              </View>
            );
          })}

          {/* Market Depth Bar */}
          <View style={styles.depthBarContainer}>
            <View style={styles.depthBar}>
              <View style={[styles.depthBarBid, { width: `${marketMetrics.bidPercentage}%` }]} />
              <View style={[styles.depthBarAsk, { width: `${marketMetrics.askPercentage}%` }]} />
            </View>
            <View style={styles.depthLabels}>
              <Text style={styles.depthBidLabel}>Bid {marketMetrics.bidPercentage.toFixed(2)}%</Text>
              <Text style={styles.depthAskLabel}>{marketMetrics.askPercentage.toFixed(2)}% Ask</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderTrades = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={Colors.brand.primary} />
          <Text style={styles.loadingText}>Loading trades...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.scrollableContent} showsVerticalScrollIndicator={false}>
        <View style={styles.contentContainer}>
          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={styles.headerText}>PRICE</Text>
            <Text style={styles.headerText}>SIZE</Text>
            <Text style={styles.headerText}>TIME</Text>
          </View>
          <View style={styles.tableSubHeader}>
            <Text style={styles.subHeaderText}>USD</Text>
            <Text style={styles.subHeaderText}>{displaySymbol.split('/')[0]}</Text>
            <Text style={styles.subHeaderText}>UTC</Text>
          </View>

          {/* Trades List */}
          {trades.map((trade, index) => (
            <View key={`${trade.i}-${trade.T}-${index}`} style={styles.tradeRow}>
              <Text style={[
                styles.priceText, 
                styles.tradePrice,
                { color: trade.S === 'BUY' ? Colors.brand.success : Colors.brand.error }
              ]}>
                {Number(parseFloat(trade.p)).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              </Text>
              <Text style={styles.sizeText}>{parseFloat(trade.q).toFixed(3)}</Text>
              <Text style={styles.timeText}>{formatTradeTime(trade.T)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orderbook' && styles.activeTab]}
          onPress={() => setActiveTab('orderbook')}
        >
          <Text style={[styles.tabText, activeTab === 'orderbook' && styles.activeTabText]}>
            Order Book
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'trades' && styles.activeTab]}
          onPress={() => setActiveTab('trades')}
        >
          <Text style={[styles.tabText, activeTab === 'trades' && styles.activeTabText]}>
            Trades
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'orderbook' ? renderOrderBook() : renderTrades()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.brand.whiteOpacity10,
    overflow: 'hidden',
    marginTop: 5,
    maxHeight: 300,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.brand.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: Colors.brand.primary + '20',
    borderBottomWidth: 2,
    borderBottomColor: Colors.brand.primary,
  },
  tabText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '500',
  },
  activeTabText: {
    color: Colors.brand.white,
    fontWeight: '600',
  },
  contentContainer: {
    padding: 16,
  },
  scrollableContent: {
    maxHeight: 300,
  },
  marketInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  midPrice: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '500',
  },
  spread: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginTop: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    marginBottom: 8,
    justifyContent: 'space-between',
    width: '100%',
  },
  bidHeader: {
    color: Colors.brand.success,
  },
  askHeader: {
    color: Colors.brand.error,
  },
  orderBookRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 3,
    minHeight: 20,
    alignItems: 'center',
  },
  bidSizeContainer: {
    flex: 1,
    alignItems: 'flex-start',
  },
  bidSizeText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '400',
  },
  priceContainer: {
    flex: 1.2,
    position: 'relative',
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bidBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.brand.success + '20',
    borderRadius: 2,
  },
  askBar: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.brand.error + '20',
    borderRadius: 2,
  },
  bidPriceText: {
    color: Colors.brand.success,
    fontSize: 10,
    fontWeight: '500',
    zIndex: 1,
  },
  askPriceText: {
    color: Colors.brand.error,
    fontSize: 10,
    fontWeight: '500',
    zIndex: 1,
  },
  askSizeContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  askSizeText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '400',
  },
  emptyText: {
    color: Colors.brand.whiteOpacity10,
    fontSize: 11,
    minWidth: 50,
    textAlign: 'center',
  },
  tableSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingLeft: 0,
    width: '100%'
  },
  headerText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
  },
  subHeaderText: {
    color: Colors.brand.whiteOpacity10,
    fontSize: 9,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  tradeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    flex: 3,
    width: '100%'
  },
  priceText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1.6
  },
  askPrice: {
    color: Colors.brand.error,
  },
  bidPrice: {
    color: Colors.brand.success,
  },
  tradePrice: {
    color: Colors.brand.error,
  },
  sizeText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '400',
    flex: 1.5
  },
  totalText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '400',
    flex: 1,
  },
  timeText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'center',
  },
  depthBarContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.brand.whiteOpacity10,
  },
  depthBar: {
    height: 8,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  depthBarBid: {
    backgroundColor: Colors.brand.success,
    height: '100%',
  },
  depthBarAsk: {
    backgroundColor: Colors.brand.error,
    height: '100%',
  },
  depthLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  depthBidLabel: {
    color: Colors.brand.success,
    fontSize: 10,
    fontWeight: '500',
  },
  depthAskLabel: {
    color: Colors.brand.error,
    fontSize: 10,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginTop: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: Colors.brand.error,
    fontSize: 12,
    textAlign: 'center',
  },
});
