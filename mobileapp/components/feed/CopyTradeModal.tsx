import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { TradingPost } from '@/data/mockData';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CopyTradeModalProps {
  visible: boolean;
  post: TradingPost;
  onClose: () => void;
  onConfirm: (amount: number, leverage: number) => void;
}

const CopyTradeModal: React.FC<CopyTradeModalProps> = ({
  visible,
  post,
  onClose,
  onConfirm,
}) => {
  const [amount, setAmount] = useState('100');
  const [leverage, setLeverage] = useState(post.trade.leverage);
  const [selectedPercentage, setSelectedPercentage] = useState<number | null>(null);

  const leverageOptions = [1, 2, 3, 5, 10, 20, 25, 50];
  const percentageOptions = [10, 25, 50, 75, 100];

  const calculatePotentialPnL = () => {
    const investmentAmount = parseFloat(amount) || 0;
    const potentialReturn = (investmentAmount * leverage * post.trade.pnlPercentage) / 100;
    return potentialReturn;
  };

  const handlePercentageSelect = (percentage: number) => {
    setSelectedPercentage(percentage);
    const calculatedAmount = (1000 * percentage) / 100;
    setAmount(calculatedAmount.toString());
  };

  const handleConfirm = () => {
    const investmentAmount = parseFloat(amount) || 0;
    if (investmentAmount > 0) {
      onConfirm(investmentAmount, leverage);
    }
  };

  const formatPrice = (price: number): string => {
    return `$${price.toFixed(2)}`;
  };

  const isProfit = post.trade.pnl >= 0;
  const potentialPnL = calculatePotentialPnL();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[Colors.brand.background, Colors.brand.backgroundSecondary]}
          style={styles.gradient}
        >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <IconSymbol name="chevron.down" size={18} color={Colors.brand.white} />
              </TouchableOpacity>
              <Text style={styles.title}>Copy Trade</Text>
              <View style={styles.placeholder} />
            </View>

            {/* Trader Info */}
            <LinearGradient
              colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
              style={[styles.traderInfo, { marginHorizontal: 20, marginVertical: 20 }]}
            >
              <Image source={{ uri: post.user.avatar }} style={styles.traderAvatar} />
              <View style={styles.traderDetails}>
                <View style={styles.traderNameContainer}>
                  <Text style={styles.traderName}>{post.user.displayName}</Text>
                  {post.user.verified && (
                    <IconSymbol name="checkmark.circle.fill" size={16} color={Colors.brand.primary} />
                  )}
                </View>
                <Text style={styles.traderUsername}>@{post.user.username}</Text>
                <Text style={styles.traderStats}>
                  Win Rate: {post.user.winRate}% • {post.user.totalTrades} trades
                </Text>
              </View>
            </LinearGradient>

            {/* Trade Summary */}
            <LinearGradient
              colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
              style={[styles.tradeCard, { marginHorizontal: 20 }]}
            >
              <View style={styles.tradeHeader}>
                <View style={styles.symbolContainer}>
                  <Text style={styles.symbol}>{post.trade.symbol}</Text>
                  <View style={[
                    styles.directionBadge,
                    { backgroundColor: post.trade.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
                  ]}>
                    <Text style={styles.directionText}>{post.trade.direction}</Text>
                  </View>
                </View>
                <Text style={[
                  styles.currentPnL,
                  { color: isProfit ? Colors.brand.success : Colors.brand.error }
                ]}>
                  {isProfit ? '+' : ''}{post.trade.pnlPercentage.toFixed(2)}%
                </Text>
              </View>
              
              <View style={styles.tradeDetails}>
                <Text style={styles.tradeDetailText}>
                  Entry: {formatPrice(post.trade.entryPrice)} • Current: {formatPrice(post.trade.currentPrice)}
                </Text>
                <Text style={styles.tradeDetailText}>
                  Strategy: {post.trade.strategy} • Timeframe: {post.trade.timeframe}
                </Text>
              </View>
            </LinearGradient>

            {/* Investment Amount */}
            <View style={[styles.section, { paddingHorizontal: 20 }]}>
              <Text style={styles.sectionTitle}>Investment Amount</Text>
              <View style={styles.amountContainer}>
                <View style={styles.inputContainer}>
                  <Text style={styles.currencySymbol}>$</Text>
                  <TextInput
                    style={styles.amountInput}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="numeric"
                    placeholder="0.00"
                    placeholderTextColor={Colors.brand.whiteOpacity60}
                  />
                </View>
                <View style={styles.percentageButtons}>
                  {percentageOptions.map((percentage) => (
                    <TouchableOpacity
                      key={percentage}
                      style={[
                        styles.percentageButton,
                        selectedPercentage === percentage && styles.selectedPercentageButton
                      ]}
                      onPress={() => handlePercentageSelect(percentage)}
                    >
                      <Text style={[
                        styles.percentageText,
                        selectedPercentage === percentage && styles.selectedPercentageText
                      ]}>
                        {percentage}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Leverage Selection */}
            <View style={[styles.section, { paddingHorizontal: 20 }]}>
              <Text style={styles.sectionTitle}>Leverage</Text>
              <View style={styles.leverageContainer}>
                {leverageOptions.map((lev) => (
                  <TouchableOpacity
                    key={lev}
                    style={[
                      styles.leverageButton,
                      leverage === lev && styles.selectedLeverageButton
                    ]}
                    onPress={() => setLeverage(lev)}
                  >
                    <Text style={[
                      styles.leverageText,
                      leverage === lev && styles.selectedLeverageText
                    ]}>
                      {lev}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Potential P&L */}
            <View style={[styles.potentialPnLContainer, { marginHorizontal: 20 }]}>
              <Text style={styles.potentialPnLLabel}>Potential P&L</Text>
              <Text style={[
                styles.potentialPnLValue,
                { color: potentialPnL >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                {potentialPnL >= 0 ? '+' : ''}{formatPrice(potentialPnL)}
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={[styles.actionButtons, { paddingHorizontal: 20 }]}>
              <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.confirmButtonWrapper} onPress={handleConfirm}>
                <LinearGradient
                  colors={[Colors.brand.primary, '#02a06b']}
                  style={styles.confirmButton}
                >
                  <IconSymbol name="arrow.right.circle.fill" size={20} color={Colors.brand.white} />
                  <Text style={styles.confirmButtonText}>Copy Trade</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

          </LinearGradient>
        </SafeAreaView>
      </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 30,
  },
  traderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  traderAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  traderDetails: {
    flex: 1,
  },
  traderNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  traderName: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 6,
  },
  traderUsername: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginBottom: 4,
  },
  traderStats: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  tradeCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  tradeHeader: {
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  directionText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  currentPnL: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  tradeDetails: {
    gap: 4,
  },
  tradeDetailText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  amountContainer: {
    gap: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
  },
  currencySymbol: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: '600',
  },
  percentageButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  percentageButton: {
    flex: 1,
    height: 40,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPercentageButton: {
    backgroundColor: Colors.brand.primary,
  },
  percentageText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedPercentageText: {
    color: Colors.brand.white,
  },
  leverageContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  leverageButton: {
    width: (SCREEN_WIDTH - 80) / 4,
    height: 40,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLeverageButton: {
    backgroundColor: Colors.brand.primary,
  },
  leverageText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedLeverageText: {
    color: Colors.brand.white,
  },
  potentialPnLContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  potentialPnLLabel: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  potentialPnLValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  confirmButtonWrapper: {
    flex: 1,
  },
  cancelButton: {
    flex: 1,
    height: 56,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    flexShrink: 1,
  },
  cancelButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minWidth: 0,
    flexShrink: 1,
  },
  confirmButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  riskWarning: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default CopyTradeModal;
