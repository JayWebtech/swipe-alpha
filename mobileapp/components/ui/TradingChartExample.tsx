import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Colors } from '@/constants/Colors';
import CustomTradingChart from './CustomTradingChart';
import AdvancedTradingChart from './AdvancedTradingChart';

const TradingChartExample: React.FC = () => {
  const [selectedChart, setSelectedChart] = useState<'basic' | 'advanced'>('advanced');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Custom Trading Charts</Text>
        <Text style={styles.subtitle}>Built from scratch - No external dependencies</Text>
      </View>

      {/* Chart Type Selector */}
      <View style={styles.chartSelector}>
        <TouchableOpacity
          style={[
            styles.selectorButton,
            selectedChart === 'basic' && styles.selectorButtonActive
          ]}
          onPress={() => setSelectedChart('basic')}
        >
          <Text style={[
            styles.selectorText,
            selectedChart === 'basic' && styles.selectorTextActive
          ]}>
            Basic Chart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.selectorButton,
            selectedChart === 'advanced' && styles.selectorButtonActive
          ]}
          onPress={() => setSelectedChart('advanced')}
        >
          <Text style={[
            styles.selectorText,
            selectedChart === 'advanced' && styles.selectorTextActive
          ]}>
            Advanced Chart
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chart Features */}
      <View style={styles.featuresContainer}>
        <Text style={styles.featuresTitle}>Features:</Text>
        {selectedChart === 'basic' ? (
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>✅ Candlestick rendering</Text>
            <Text style={styles.featureItem}>✅ Interactive crosshair</Text>
            <Text style={styles.featureItem}>✅ Pan gestures</Text>
            <Text style={styles.featureItem}>✅ Pinch-to-zoom</Text>
            <Text style={styles.featureItem}>✅ OHLC display</Text>
            <Text style={styles.featureItem}>✅ Timeframe selection</Text>
            <Text style={styles.featureItem}>✅ Haptic feedback</Text>
          </View>
        ) : (
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>✅ All basic features</Text>
            <Text style={styles.featureItem}>✅ Volume chart</Text>
            <Text style={styles.featureItem}>✅ Technical indicators (MA, EMA, RSI)</Text>
            <Text style={styles.featureItem}>✅ Multiple chart types (Candlestick, Line, Area)</Text>
            <Text style={styles.featureItem}>✅ Advanced gesture handling</Text>
            <Text style={styles.featureItem}>✅ Real-time calculations</Text>
            <Text style={styles.featureItem}>✅ Professional styling</Text>
          </View>
        )}
      </View>

      {/* Chart Display */}
      <View style={styles.chartContainer}>
        {selectedChart === 'basic' ? (
          <CustomTradingChart
            symbol="BTC/USD"
            height={400}
            onTimeframeChange={(timeframe) => {
              console.log('Timeframe changed:', timeframe);
            }}
          />
        ) : (
          <AdvancedTradingChart
            symbol="BTC/USD"
            height={500}
            showVolume={true}
            showIndicators={true}
            onTimeframeChange={(timeframe) => {
              console.log('Timeframe changed:', timeframe);
            }}
          />
        )}
      </View>

      {/* Usage Instructions */}
      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsTitle}>How to Use:</Text>
        <Text style={styles.instructionItem}>• Drag to pan through time periods</Text>
        <Text style={styles.instructionItem}>• Pinch to zoom in/out</Text>
        <Text style={styles.instructionItem}>• Tap and drag to see price details</Text>
        <Text style={styles.instructionItem}>• Select timeframes to change data intervals</Text>
        <Text style={styles.instructionItem}>• Switch chart types for different views</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.brand.background,
    padding: 16,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.brand.white,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.brand.whiteOpacity60,
  },
  chartSelector: {
    flexDirection: 'row',
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  selectorButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  selectorButtonActive: {
    backgroundColor: Colors.brand.primary,
  },
  selectorText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '500',
  },
  selectorTextActive: {
    color: Colors.brand.white,
    fontWeight: '600',
  },
  featuresContainer: {
    marginBottom: 20,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.brand.white,
    marginBottom: 8,
  },
  featuresList: {
    backgroundColor: Colors.brand.backgroundSecondary,
    borderRadius: 8,
    padding: 12,
  },
  featureItem: {
    color: Colors.brand.white,
    fontSize: 12,
    marginBottom: 4,
  },
  chartContainer: {
    marginBottom: 20,
  },
  instructionsContainer: {
    backgroundColor: Colors.brand.backgroundSecondary,
    borderRadius: 8,
    padding: 16,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.brand.white,
    marginBottom: 8,
  },
  instructionItem: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginBottom: 4,
  },
});

export default TradingChartExample;
