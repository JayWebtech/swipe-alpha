import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  TouchableOpacity,
  PanGestureHandler,
  PinchGestureHandler,
  State,
  Animated,
  ScrollView,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Svg, { Rect, Line, Circle, Text as SvgText, G, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CandleData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TechnicalIndicator {
  type: 'MA' | 'EMA' | 'RSI' | 'MACD';
  period: number;
  color: string;
  values: number[];
}

interface AdvancedTradingChartProps {
  symbol?: string;
  height?: number;
  data?: CandleData[];
  onTimeframeChange?: (timeframe: string) => void;
  showVolume?: boolean;
  showIndicators?: boolean;
}

type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';
type ChartType = 'candlestick' | 'line' | 'area';

// Technical Analysis Functions
const calculateMA = (data: number[], period: number): number[] => {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }
  return result;
};

const calculateEMA = (data: number[], period: number): number[] => {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  
  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      result.push(data[i]);
    } else {
      result.push((data[i] * multiplier) + (result[i - 1] * (1 - multiplier)));
    }
  }
  return result;
};

const calculateRSI = (data: number[], period: number = 14): number[] => {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  // Calculate price changes
  for (let i = 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  // Calculate RSI
  for (let i = 0; i < gains.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const avgGain = gains.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      
      if (avgLoss === 0) {
        result.push(100);
      } else {
        const rs = avgGain / avgLoss;
        const rsi = 100 - (100 / (1 + rs));
        result.push(rsi);
      }
    }
  }
  
  return [NaN, ...result]; // Add NaN for first price (no change)
};

// Generate comprehensive trading data
const generateAdvancedTradingData = (): CandleData[] => {
  const data: CandleData[] = [];
  let basePrice = 33000;
  let timestamp = Date.now() - (30 * 24 * 60 * 60 * 1000); // 30 days ago
  
  for (let i = 0; i < 4320; i++) { // 30 days of 10-minute candles
    const volatility = 0.012; // 1.2% volatility
    const trend = Math.sin(i / 200) * 0.003; // Slight trend
    const randomChange = (Math.random() - 0.5) * volatility;
    
    const open = basePrice;
    const close = basePrice * (1 + trend + randomChange);
    const high = Math.max(open, close) * (1 + Math.random() * 0.006);
    const low = Math.min(open, close) * (1 - Math.random() * 0.006);
    const volume = Math.random() * 2000000 + 800000; // Random volume
    
    data.push({
      timestamp: timestamp + (i * 10 * 60 * 1000),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Number(volume.toFixed(0)),
    });
    
    basePrice = close;
  }
  
  return data;
};

const AdvancedTradingChart: React.FC<AdvancedTradingChartProps> = ({
  symbol = 'BTC/USD',
  height = 500,
  data,
  onTimeframeChange,
  showVolume = true,
  showIndicators = true,
}) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('1h');
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 100 });
  const [crosshairPosition, setCrosshairPosition] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIndicators, setSelectedIndicators] = useState<string[]>(['MA20', 'MA50']);
  
  const chartData = data || generateAdvancedTradingData();
  const chartWidth = SCREEN_WIDTH - 32;
  const priceChartHeight = showVolume ? (height - 250) * 0.7 : height - 200;
  const volumeChartHeight = showVolume ? (height - 250) * 0.3 : 0;
  
  // Calculate technical indicators
  const indicators = useMemo(() => {
    const closes = chartData.map(d => d.close);
    const result: TechnicalIndicator[] = [];
    
    if (selectedIndicators.includes('MA20')) {
      result.push({
        type: 'MA',
        period: 20,
        color: Colors.brand.primary,
        values: calculateMA(closes, 20),
      });
    }
    
    if (selectedIndicators.includes('MA50')) {
      result.push({
        type: 'MA',
        period: 50,
        color: '#FF6B6B',
        values: calculateMA(closes, 50),
      });
    }
    
    if (selectedIndicators.includes('EMA12')) {
      result.push({
        type: 'EMA',
        period: 12,
        color: '#4ECDC4',
        values: calculateEMA(closes, 12),
      });
    }
    
    if (selectedIndicators.includes('RSI')) {
      result.push({
        type: 'RSI',
        period: 14,
        color: '#FFE66D',
        values: calculateRSI(closes, 14),
      });
    }
    
    return result;
  }, [chartData, selectedIndicators]);
  
  // Calculate visible candles
  const visibleCandles = useMemo(() => {
    const start = Math.max(0, visibleRange.start);
    const end = Math.min(chartData.length, visibleRange.end);
    return chartData.slice(start, end);
  }, [chartData, visibleRange]);
  
  // Calculate price range
  const priceRange = useMemo(() => {
    if (visibleCandles.length === 0) return { min: 0, max: 0 };
    
    const prices = visibleCandles.flatMap(candle => [candle.high, candle.low]);
    
    // Include indicator values in range calculation
    indicators.forEach(indicator => {
      const indicatorValues = indicator.values.slice(visibleRange.start, visibleRange.end);
      indicatorValues.forEach(value => {
        if (!isNaN(value)) prices.push(value);
      });
    });
    
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const padding = (max - min) * 0.05; // 5% padding
    
    return {
      min: min - padding,
      max: max + padding,
    };
  }, [visibleCandles, indicators, visibleRange]);
  
  // Calculate volume range
  const volumeRange = useMemo(() => {
    if (!showVolume || visibleCandles.length === 0) return { min: 0, max: 0 };
    
    const volumes = visibleCandles.map(candle => candle.volume);
    return {
      min: 0,
      max: Math.max(...volumes),
    };
  }, [visibleCandles, showVolume]);
  
  // Utility functions
  const priceToY = useCallback((price: number) => {
    const range = priceRange.max - priceRange.min;
    if (range === 0) return priceChartHeight / 2;
    return priceChartHeight - ((price - priceRange.min) / range) * priceChartHeight;
  }, [priceRange, priceChartHeight]);
  
  const volumeToY = useCallback((volume: number) => {
    const range = volumeRange.max - volumeRange.min;
    if (range === 0) return volumeChartHeight;
    return volumeChartHeight - ((volume - volumeRange.min) / range) * volumeChartHeight;
  }, [volumeRange, volumeChartHeight]);
  
  const timestampToX = useCallback((index: number) => {
    return (index / visibleCandles.length) * chartWidth;
  }, [visibleCandles.length, chartWidth]);
  
  // Gesture handlers
  const onPanGestureEvent = useCallback((event: any) => {
    const { translationX } = event.nativeEvent;
    
    if (isDragging) {
      const x = Math.max(0, Math.min(chartWidth, translationX));
      const candleIndex = Math.floor((x / chartWidth) * visibleCandles.length);
      setCrosshairPosition(candleIndex);
    }
  }, [isDragging, chartWidth, visibleCandles.length]);
  
  const onPanHandlerStateChange = useCallback((event: any) => {
    const { state } = event.nativeEvent;
    
    switch (state) {
      case State.BEGAN:
        setIsDragging(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case State.END:
      case State.CANCELLED:
        setIsDragging(false);
        setCrosshairPosition(null);
        break;
    }
  }, []);
  
  // Render candlestick
  const renderCandlestick = useCallback((candle: CandleData, index: number) => {
    const x = timestampToX(index);
    const isGreen = candle.close >= candle.open;
    const color = isGreen ? Colors.brand.success : Colors.brand.error;
    
    const openY = priceToY(candle.open);
    const closeY = priceToY(candle.close);
    const highY = priceToY(candle.high);
    const lowY = priceToY(candle.low);
    
    const bodyHeight = Math.abs(closeY - openY);
    const bodyY = Math.min(openY, closeY);
    const candleWidth = Math.max(2, chartWidth / visibleCandles.length - 1);
    
    return (
      <G key={index}>
        {/* High-Low line */}
        <Line
          x1={x + candleWidth / 2}
          y1={highY}
          x2={x + candleWidth / 2}
          y2={lowY}
          stroke={color}
          strokeWidth={1}
        />
        {/* Body */}
        <Rect
          x={x + 1}
          y={bodyY}
          width={candleWidth - 2}
          height={Math.max(1, bodyHeight)}
          fill={isGreen ? color : 'transparent'}
          stroke={color}
          strokeWidth={1}
        />
      </G>
    );
  }, [timestampToX, priceToY, chartWidth, visibleCandles.length]);
  
  // Render line chart
  const renderLineChart = useCallback(() => {
    const points = visibleCandles.map((candle, index) => {
      const x = timestampToX(index);
      const y = priceToY(candle.close);
      return `${x},${y}`;
    }).join(' ');
    
    return (
      <Path
        d={`M ${points}`}
        stroke={Colors.brand.primary}
        strokeWidth={2}
        fill="none"
      />
    );
  }, [visibleCandles, timestampToX, priceToY]);
  
  // Render technical indicators
  const renderIndicators = useCallback(() => {
    return indicators.map((indicator, indicatorIndex) => {
      const points = indicator.values.slice(visibleRange.start, visibleRange.end)
        .map((value, index) => {
          if (isNaN(value)) return null;
          const x = timestampToX(index);
          const y = priceToY(value);
          return `${x},${y}`;
        })
        .filter(Boolean)
        .join(' ');
      
      if (points.length === 0) return null;
      
      return (
        <Path
          key={`${indicator.type}-${indicator.period}`}
          d={`M ${points}`}
          stroke={indicator.color}
          strokeWidth={1.5}
          fill="none"
          strokeDasharray={indicator.type === 'MA' ? '5,5' : 'none'}
        />
      );
    });
  }, [indicators, visibleRange, timestampToX, priceToY]);
  
  // Render volume bars
  const renderVolumeBars = useCallback(() => {
    if (!showVolume) return null;
    
    return visibleCandles.map((candle, index) => {
      const x = timestampToX(index);
      const y = volumeToY(candle.volume);
      const height = volumeChartHeight - y;
      const candleWidth = Math.max(1, chartWidth / visibleCandles.length - 1);
      const isGreen = candle.close >= candle.open;
      const color = isGreen ? Colors.brand.success : Colors.brand.error;
      
      return (
        <Rect
          key={index}
          x={x + 1}
          y={y}
          width={candleWidth - 2}
          height={height}
          fill={color}
          opacity={0.6}
        />
      );
    });
  }, [visibleCandles, showVolume, timestampToX, volumeToY, volumeChartHeight, chartWidth]);
  
  // Render crosshair
  const renderCrosshair = useCallback(() => {
    if (crosshairPosition === null || !visibleCandles[crosshairPosition]) return null;
    
    const candle = visibleCandles[crosshairPosition];
    const x = timestampToX(crosshairPosition);
    const candleWidth = Math.max(2, chartWidth / visibleCandles.length - 1);
    
    return (
      <G>
        {/* Vertical line */}
        <Line
          x1={x + candleWidth / 2}
          y1={0}
          x2={x + candleWidth / 2}
          y2={priceChartHeight + (showVolume ? volumeChartHeight : 0)}
          stroke={Colors.brand.whiteOpacity60}
          strokeWidth={1}
          strokeDasharray="5,5"
        />
        {/* Price label */}
        <Rect
          x={x + candleWidth / 2 - 30}
          y={priceToY(candle.close) - 15}
          width={60}
          height={20}
          fill={Colors.brand.backgroundSecondary}
          stroke={Colors.brand.whiteOpacity10}
          strokeWidth={1}
          rx={4}
        />
        <SvgText
          x={x + candleWidth / 2}
          y={priceToY(candle.close) - 5}
          textAnchor="middle"
          fontSize="10"
          fill={Colors.brand.white}
          fontWeight="600"
        >
          ${candle.close.toFixed(2)}
        </SvgText>
      </G>
    );
  }, [crosshairPosition, visibleCandles, timestampToX, priceToY, chartWidth, priceChartHeight, volumeChartHeight, showVolume]);
  
  // Handle timeframe change
  const handleTimeframeChange = useCallback((timeframe: Timeframe) => {
    setSelectedTimeframe(timeframe);
    onTimeframeChange?.(timeframe);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [onTimeframeChange]);
  
  // Get current price info
  const currentPrice = chartData[chartData.length - 1]?.close || 0;
  const previousPrice = chartData[chartData.length - 2]?.close || currentPrice;
  const priceChange = currentPrice - previousPrice;
  const priceChangePercent = previousPrice ? (priceChange / previousPrice) * 100 : 0;
  
  return (
    <GestureHandlerRootView style={[styles.container, { height }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.symbolInfo}>
          <Text style={styles.symbolText}>{symbol}</Text>
          <Text style={styles.priceText}>${currentPrice.toFixed(2)}</Text>
          <Text style={[
            styles.changeText,
            { color: priceChange >= 0 ? Colors.brand.success : Colors.brand.error }
          ]}>
            {priceChange >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%
          </Text>
        </View>
        
        {/* Chart Type Selector */}
        <View style={styles.chartTypeSelector}>
          {(['candlestick', 'line', 'area'] as ChartType[]).map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.chartTypeButton,
                chartType === type && styles.chartTypeButtonActive
              ]}
              onPress={() => setChartType(type)}
            >
              <Text style={[
                styles.chartTypeText,
                chartType === type && styles.chartTypeTextActive
              ]}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        
        {/* Timeframe Selector */}
        <View style={styles.timeframeSelector}>
          {(['1m', '5m', '15m', '1h', '4h', '1d'] as Timeframe[]).map((timeframe) => (
            <TouchableOpacity
              key={timeframe}
              style={[
                styles.timeframeButton,
                selectedTimeframe === timeframe && styles.timeframeButtonActive
              ]}
              onPress={() => handleTimeframeChange(timeframe)}
            >
              <Text style={[
                styles.timeframeText,
                selectedTimeframe === timeframe && styles.timeframeTextActive
              ]}>
                {timeframe}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      {/* Chart Container */}
      <View style={styles.chartContainer}>
        <PanGestureHandler
          onGestureEvent={onPanGestureEvent}
          onHandlerStateChange={onPanHandlerStateChange}
        >
          <Animated.View style={{ flex: 1 }}>
            <Svg width={chartWidth} height={priceChartHeight + (showVolume ? volumeChartHeight : 0)}>
              {/* Price Chart */}
              <G>
                {/* Grid lines */}
                {[0.25, 0.5, 0.75].map((ratio) => (
                  <Line
                    key={ratio}
                    x1={0}
                    y1={priceChartHeight * ratio}
                    x2={chartWidth}
                    y2={priceChartHeight * ratio}
                    stroke={Colors.brand.whiteOpacity10}
                    strokeWidth={1}
                  />
                ))}
                
                {/* Technical Indicators */}
                {showIndicators && renderIndicators()}
                
                {/* Price Chart */}
                {chartType === 'candlestick' 
                  ? visibleCandles.map((candle, index) => renderCandlestick(candle, index))
                  : renderLineChart()
                }
                
                {/* Crosshair */}
                {renderCrosshair()}
              </G>
              
              {/* Volume Chart */}
              {showVolume && (
                <G transform={`translate(0, ${priceChartHeight})`}>
                  {renderVolumeBars()}
                </G>
              )}
            </Svg>
          </Animated.View>
        </PanGestureHandler>
      </View>
      
      {/* OHLC Info */}
      {crosshairPosition !== null && visibleCandles[crosshairPosition] && (
        <View style={styles.ohlcInfo}>
          <View style={styles.ohlcRow}>
            <Text style={styles.ohlcLabel}>O:</Text>
            <Text style={styles.ohlcValue}>
              ${visibleCandles[crosshairPosition].open.toFixed(2)}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={[styles.ohlcLabel, { color: Colors.brand.success }]}>H:</Text>
            <Text style={[styles.ohlcValue, { color: Colors.brand.success }]}>
              ${visibleCandles[crosshairPosition].high.toFixed(2)}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={[styles.ohlcLabel, { color: Colors.brand.error }]}>L:</Text>
            <Text style={[styles.ohlcValue, { color: Colors.brand.error }]}>
              ${visibleCandles[crosshairPosition].low.toFixed(2)}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={styles.ohlcLabel}>C:</Text>
            <Text style={styles.ohlcValue}>
              ${visibleCandles[crosshairPosition].close.toFixed(2)}
            </Text>
          </View>
          {showVolume && (
            <View style={styles.ohlcRow}>
              <Text style={styles.ohlcLabel}>V:</Text>
              <Text style={styles.ohlcValue}>
                {(visibleCandles[crosshairPosition].volume / 1000000).toFixed(2)}M
              </Text>
            </View>
          )}
        </View>
      )}
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.brand.background,
    borderWidth: 1,
    borderColor: Colors.brand.whiteOpacity10,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.brand.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  symbolInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  symbolText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  priceText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartTypeSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
    gap: 8,
  },
  chartTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  chartTypeButtonActive: {
    backgroundColor: Colors.brand.primary,
  },
  chartTypeText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
  },
  chartTypeTextActive: {
    color: Colors.brand.white,
    fontWeight: '600',
  },
  timeframeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeframeButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  timeframeButtonActive: {
    backgroundColor: Colors.brand.primary,
  },
  timeframeText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
  },
  timeframeTextActive: {
    color: Colors.brand.white,
    fontWeight: '600',
  },
  chartContainer: {
    flex: 1,
    backgroundColor: Colors.brand.background,
  },
  ohlcInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.brand.background,
    borderTopWidth: 1,
    borderTopColor: Colors.brand.whiteOpacity10,
  },
  ohlcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ohlcLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
  },
  ohlcValue: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '600',
  },
});

export default AdvancedTradingChart;
