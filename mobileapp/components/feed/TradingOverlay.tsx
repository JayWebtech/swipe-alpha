import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/Colors';

interface Trade {
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercentage: number;
  positionSize: number;
  leverage: number;
  timeframe: string;
  strategy: string;
  stopLoss?: number;
  takeProfit?: number;
}

interface TradingOverlayProps {
  trade: Trade;
}

const TradingOverlay: React.FC<TradingOverlayProps> = ({ trade }) => {
  const formatPrice = (price: number): string => {
    if (price >= 1000) return `$${price.toLocaleString()}`;
    return `$${price.toFixed(2)}`;
  };

  const formatPnL = (pnl: number): string => {
    const sign = pnl >= 0 ? '+' : '';
    return `${sign}$${pnl.toFixed(2)}`;
  };

  const formatPercentage = (percentage: number): string => {
    const sign = percentage >= 0 ? '+' : '';
    return `${sign}${percentage.toFixed(2)}%`;
  };

  const isProfit = trade.pnl >= 0;

  return (
    <View style={styles.container}>
      <BlurView intensity={30} style={styles.blurContainer}>
        <LinearGradient
          colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.6)']}
          style={styles.cardGradient}
        >
          {/* Header Row */}
          <View style={styles.header}>
            <View style={styles.symbolContainer}>
              <Text style={styles.symbol}>{trade.symbol}</Text>
              <View style={[
                styles.directionBadge,
                { backgroundColor: trade.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
              ]}>
                <Text style={styles.directionText}>{trade.direction}</Text>
              </View>
            </View>
            <View style={styles.rightHeader}>
              <Text style={styles.timeframe}>{trade.timeframe}</Text>
              <Text style={styles.leverageValue}>{trade.leverage}x</Text>
            </View>
          </View>

          {/* Main Content Row */}
          <View style={styles.mainRow}>
            <View style={styles.priceSection}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Entry:</Text>
                <Text style={styles.priceValue}>{formatPrice(trade.entryPrice)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Current:</Text>
                <Text style={styles.priceValue}>{formatPrice(trade.currentPrice)}</Text>
              </View>
            </View>

            <View style={styles.pnlSection}>
              <Text style={[styles.pnlAmount, { color: isProfit ? Colors.brand.success : Colors.brand.error }]}>
                {formatPnL(trade.pnl)}
              </Text>
              <Text style={[styles.pnlPercentage, { color: isProfit ? Colors.brand.success : Colors.brand.error }]}>
                {formatPercentage(trade.pnlPercentage)}
              </Text>
            </View>
          </View>

          {/* Bottom Row */}
          <View style={styles.bottomRow}>
            <Text style={styles.positionSize}>Size: {formatPrice(trade.positionSize)}</Text>
            <Text style={styles.strategyText}>{trade.strategy}</Text>
          </View>

          {/* SL/TP Row */}
          {(trade.stopLoss || trade.takeProfit) && (
            <View style={styles.levelsRow}>
              {trade.stopLoss && (
                <View style={styles.levelItem}>
                  <View style={[styles.levelIndicator, { backgroundColor: Colors.brand.error }]} />
                  <Text style={styles.levelText}>SL: {formatPrice(trade.stopLoss)}</Text>
                </View>
              )}
              {trade.takeProfit && (
                <View style={styles.levelItem}>
                  <View style={[styles.levelIndicator, { backgroundColor: Colors.brand.success }]} />
                  <Text style={styles.levelText}>TP: {formatPrice(trade.takeProfit)}</Text>
                </View>
              )}
            </View>
          )}
        </LinearGradient>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 12,
    right: 12,
  },
  blurContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cardGradient: {
    padding: 12,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  symbolContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  symbol: {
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
  rightHeader: {
    alignItems: 'flex-end',
  },
  timeframe: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '500',
  },
  leverageValue: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceSection: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  priceLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 11,
    marginRight: 4,
  },
  priceValue: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  pnlSection: {
    alignItems: 'flex-end',
  },
  pnlAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  pnlPercentage: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  positionSize: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 11,
  },
  strategyText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  levelsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  levelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  levelIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  levelText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '600',
  },
});

export default TradingOverlay;
