import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
import GradientBackground from '@/components/ui/GradientBackground';
import { Colors } from '@/constants/Colors';
import { mockCopiedTrades, mockPortfolio } from '@/data/mockData';

export default function PortfolioScreen() {
  const [selectedTab, setSelectedTab] = useState<'active' | 'closed'>('active');

  const formatPrice = (price: number): string => {
    if (price >= 1000000) return `$${(price / 1000000).toFixed(2)}M`;
    if (price >= 1000) return `$${(price / 1000).toFixed(1)}K`;
    return `$${price.toFixed(2)}`;
  };

  const formatPercentage = (percentage: number): string => {
    const sign = percentage >= 0 ? '+' : '';
    return `${sign}${percentage.toFixed(2)}%`;
  };

  const activeTrades = mockCopiedTrades.filter(trade => trade.status === 'ACTIVE');
  const closedTrades = mockCopiedTrades.filter(trade => trade.status === 'CLOSED');

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Portfolio</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <IconSymbol name="gearshape" size={24} color={Colors.brand.white} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Portfolio Summary Card */}
        <View style={styles.summaryCard}>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.summaryGradient}
          >
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryTitle}>Total Portfolio Value</Text>
              <TouchableOpacity>
                <IconSymbol name="eye" size={20} color={Colors.brand.whiteOpacity60} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.totalBalance}>{formatPrice(mockPortfolio.totalBalance)}</Text>
            
            <View style={styles.pnlContainer}>
              <Text style={[
                styles.totalPnL,
                { color: mockPortfolio.totalPnL >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                {mockPortfolio.totalPnL >= 0 ? '+' : ''}{formatPrice(mockPortfolio.totalPnL)}
              </Text>
              <Text style={[
                styles.totalPnLPercentage,
                { color: mockPortfolio.totalPnL >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                ({formatPercentage(mockPortfolio.totalPnLPercentage)})
              </Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{mockPortfolio.activeTrades}</Text>
                <Text style={styles.statLabel}>Active</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{mockPortfolio.totalTrades}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{mockPortfolio.winRate}%</Text>
                <Text style={styles.statLabel}>Win Rate</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Performance Cards */}
        <View style={styles.performanceSection}>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceCard}
          >
            <View style={styles.performanceHeader}>
              <IconSymbol name="arrow.up.circle.fill" size={24} color={Colors.brand.success} />
              <Text style={styles.performanceTitle}>Best Trade</Text>
            </View>
            <Text style={styles.performanceSymbol}>{mockPortfolio.bestTrade.symbol}</Text>
            <Text style={[styles.performanceValue, { color: Colors.brand.success }]}>
              +{formatPrice(mockPortfolio.bestTrade.pnl)}
            </Text>
            <Text style={[styles.performancePercentage, { color: Colors.brand.success }]}>
              +{mockPortfolio.bestTrade.percentage}%
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceCard}
          >
            <View style={styles.performanceHeader}>
              <IconSymbol name="arrow.down.circle.fill" size={24} color={Colors.brand.error} />
              <Text style={styles.performanceTitle}>Worst Trade</Text>
            </View>
            <Text style={styles.performanceSymbol}>{mockPortfolio.worstTrade.symbol}</Text>
            <Text style={[styles.performanceValue, { color: Colors.brand.error }]}>
              {formatPrice(mockPortfolio.worstTrade.pnl)}
            </Text>
            <Text style={[styles.performancePercentage, { color: Colors.brand.error }]}>
              {mockPortfolio.worstTrade.percentage}%
            </Text>
          </LinearGradient>
        </View>

        {/* Tab Navigation */}
        <LinearGradient
          colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
          style={styles.tabContainer}
        >
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'active' && styles.activeTab]}
            onPress={() => setSelectedTab('active')}
          >
            <Text style={[styles.tabText, selectedTab === 'active' && styles.activeTabText]}>
              Active ({activeTrades.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'closed' && styles.activeTab]}
            onPress={() => setSelectedTab('closed')}
          >
            <Text style={[styles.tabText, selectedTab === 'closed' && styles.activeTabText]}>
              Closed ({closedTrades.length})
            </Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Trades List */}
        <View style={styles.tradesContainer}>
          {(selectedTab === 'active' ? activeTrades : closedTrades).map((trade) => (
            <View key={trade.id} style={styles.tradeCard}>
              <LinearGradient
                colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
                style={styles.tradeBlur}
              >
                <View style={styles.tradeHeader}>
                  <View style={styles.tradeInfo}>
                    <Image source={{ uri: trade.originalTrader.avatar }} style={styles.traderAvatar} />
                    <View style={styles.tradeDetails}>
                      <View style={styles.symbolRow}>
                        <Text style={styles.tradeSymbol}>{trade.symbol}</Text>
                        <View style={[
                          styles.directionBadge,
                          { backgroundColor: trade.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
                        ]}>
                          <Text style={styles.directionText}>{trade.direction}</Text>
                        </View>
                      </View>
                      <Text style={styles.traderName}>@{trade.originalTrader.username}</Text>
                    </View>
                  </View>
                  <View style={styles.tradePnL}>
                    <Text style={[
                      styles.tradePnLValue,
                      { color: trade.pnl >= 0 ? Colors.brand.success : Colors.brand.error }
                    ]}>
                      {trade.pnl >= 0 ? '+' : ''}{formatPrice(trade.pnl)}
                    </Text>
                    <Text style={[
                      styles.tradePnLPercentage,
                      { color: trade.pnl >= 0 ? Colors.brand.success : Colors.brand.error }
                    ]}>
                      {formatPercentage(trade.pnlPercentage)}
                    </Text>
                  </View>
                </View>

                <View style={styles.tradeMetrics}>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Entry</Text>
                    <Text style={styles.metricValue}>{formatPrice(trade.entryPrice)}</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Current</Text>
                    <Text style={styles.metricValue}>{formatPrice(trade.currentPrice)}</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Size</Text>
                    <Text style={styles.metricValue}>{formatPrice(trade.positionSize)}</Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={styles.metricLabel}>Leverage</Text>
                    <Text style={styles.metricValue}>{trade.leverage}x</Text>
                  </View>
                </View>

                {selectedTab === 'active' && (
                  <View style={styles.tradeActions}>
                    <TouchableOpacity style={styles.closeButton}>
                      <Text style={styles.closeButtonText}>Close Position</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </LinearGradient>
            </View>
          ))}
        </View>
      </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 28,
    fontWeight: 'bold',
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summaryCard: {
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
  },
  summaryGradient: {
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
    borderRadius: 20,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  totalBalance: {
    color: Colors.brand.white,
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  pnlContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 20,
  },
  totalPnL: {
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  totalPnLPercentage: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: Colors.brand.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  performanceSection: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  performanceCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  performanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  performanceTitle: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  performanceSymbol: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginBottom: 8,
  },
  performanceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  performancePercentage: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: Colors.brand.primary,
  },
  tabText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: Colors.brand.white,
  },
  tradesContainer: {
    gap: 12,
    paddingBottom: 100,
  },
  tradeCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  tradeBlur: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  tradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tradeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  traderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  tradeDetails: {
    flex: 1,
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tradeSymbol: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
  },
  directionBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  directionText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  traderName: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  tradePnL: {
    alignItems: 'flex-end',
  },
  tradePnLValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  tradePnLPercentage: {
    fontSize: 12,
    fontWeight: '600',
  },
  tradeMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginBottom: 4,
  },
  metricValue: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  tradeActions: {
    alignItems: 'flex-start',
  },
  closeButton: {
    backgroundColor: Colors.brand.error + '20',
    borderColor: Colors.brand.error + '50',
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  closeButtonText: {
    color: Colors.brand.error,
    fontSize: 12,
    fontWeight: '600',
  },
});
