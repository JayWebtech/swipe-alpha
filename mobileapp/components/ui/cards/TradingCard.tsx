import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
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

interface TradingCardProps {
  trade: Trade;
  style?: ViewStyle;
  variant?: 'default' | 'compact' | 'detailed';
}

const TradingCard: React.FC<TradingCardProps> = ({ 
  trade, 
  style, 
  variant = 'default' 
}) => {
  const formatPrice = (price: number): string => {
    if (price >= 1000) return `$${price.toLocaleString()}`;
    return `$${price.toFixed(2)}`;
  };

  const formatPercentage = (percentage: number): string => {
    const sign = percentage >= 0 ? '+' : '';
    return `${sign}${percentage.toFixed(2)}%`;
  };

  const isProfit = trade.pnl >= 0;

  if (variant === 'compact') {
    return (
      <View style={[styles.compactCard, style]}>
        <BlurView intensity={10} style={styles.compactBlur}>
          <View style={styles.compactHeader}>
            <Text style={styles.compactSymbol}>{trade.symbol}</Text>
            <View style={[
              styles.compactDirection,
              { backgroundColor: trade.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
            ]}>
              <Text style={styles.compactDirectionText}>{trade.direction}</Text>
            </View>
          </View>
          <Text style={[
            styles.compactPnL,
            { color: isProfit ? Colors.brand.success : Colors.brand.error }
          ]}>
            {formatPercentage(trade.pnlPercentage)}
          </Text>
        </BlurView>
      </View>
    );
  }

  return (
    <View style={[styles.card, style]}>
      <BlurView intensity={20} style={styles.blur}>
        <LinearGradient
          colors={[Colors.brand.whiteOpacity10, 'rgba(255,255,255,0.05)']}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.symbolContainer}>
              <Text style={styles.symbol}>{trade.symbol}</Text>
              <View style={[
                styles.directionBadge,
                { backgroundColor: trade.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
              ]}>
                <IconSymbol
                  name={trade.direction === 'LONG' ? "arrow.up" : "arrow.down"}
                  size={12}
                  color={Colors.brand.white}
                />
                <Text style={styles.directionText}>{trade.direction}</Text>
              </View>
            </View>
            <Text style={styles.timeframe}>{trade.timeframe}</Text>
          </View>

          {/* Price Info */}
          <View style={styles.priceRow}>
            <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>Entry</Text>
              <Text style={styles.priceValue}>{formatPrice(trade.entryPrice)}</Text>
            </View>
            <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>Current</Text>
              <Text style={styles.priceValue}>{formatPrice(trade.currentPrice)}</Text>
            </View>
            <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>Leverage</Text>
              <Text style={styles.leverageValue}>{trade.leverage}x</Text>
            </View>
          </View>

          {/* P&L Section */}
          <View style={styles.pnlSection}>
            <View style={styles.pnlContainer}>
              <Text style={[styles.pnlAmount, { color: isProfit ? Colors.brand.success : Colors.brand.error }]}>
                {isProfit ? '+' : ''}{formatPrice(trade.pnl)}
              </Text>
              <Text style={[styles.pnlPercentage, { color: isProfit ? Colors.brand.success : Colors.brand.error }]}>
                ({formatPercentage(trade.pnlPercentage)})
              </Text>
            </View>
            <Text style={styles.positionSize}>Size: {formatPrice(trade.positionSize)}</Text>
          </View>

          {/* Strategy */}
          <View style={styles.strategyContainer}>
            <View style={styles.strategyTag}>
              <Text style={styles.strategyText}>{trade.strategy}</Text>
            </View>
          </View>
        </LinearGradient>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  blur: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradient: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.whiteOpacity10,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  symbolContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  symbol: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  directionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  directionText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  timeframe: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginBottom: 4,
  },
  priceValue: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  leverageValue: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  pnlSection: {
    alignItems: 'center',
    marginBottom: 12,
  },
  pnlContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  pnlAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginRight: 8,
  },
  pnlPercentage: {
    fontSize: 16,
    fontWeight: '600',
  },
  positionSize: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  strategyContainer: {
    alignItems: 'center',
  },
  strategyTag: {
    backgroundColor: Colors.brand.primary + '30',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '50',
  },
  strategyText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  // Compact variant styles
  compactCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  compactBlur: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    padding: 12,
  },
  compactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  compactSymbol: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  compactDirection: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  compactDirectionText: {
    color: Colors.brand.white,
    fontSize: 9,
    fontWeight: 'bold',
  },
  compactPnL: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default TradingCard;
