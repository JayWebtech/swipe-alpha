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
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Svg, { Rect, Line, Circle, Text as SvgText, G } from 'react-native-svg';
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

interface CustomTradingChartProps {
  symbol?: string;
  height?: number;
  data?: CandleData[];
  onTimeframeChange?: (timeframe: string) => void;
}

type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

// Generate realistic trading data
const generateTradingData = (): CandleData[] => {
  const data: CandleData[] = [];
  let basePrice = 33000;
  let timestamp = Date.now() - (7 * 24 * 60 * 60 * 1000); // 7 days ago
  
  for (let i = 0; i < 1008; i++) { // 7 days of 10-minute candles
    const volatility = 0.015; // 1.5% volatility
    const trend = Math.sin(i / 100) * 0.005; // Slight trend
    const randomChange = (Math.random() - 0.5) * volatility;
    
    const open = basePrice;
    const close = basePrice * (1 + trend + randomChange);
    const high = Math.max(open, close) * (1 + Math.random() * 0.008);
    const low = Math.min(open, close) * (1 - Math.random() * 0.008);
    const volume = Math.random() * 1000000 + 500000; // Random volume
    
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

const CustomTradingChart: React.FC<CustomTradingChartProps> = ({
  symbol = 'BTC/USD',
  height = 400,
  data,
  onTimeframeChange,
}) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('1h');
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 });
  const [crosshairPosition, setCrosshairPosition] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const chartData = data || generateTradingData();
  const chartWidth = SCREEN_WIDTH - 32;
  const chartHeight = height - 200; // Reserve space for header and controls
  
  // Gesture handlers
  const panRef = useRef<PanGestureHandler>(null);
  const pinchRef = useRef<PinchGestureHandler>(null);
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  
  // Calculate visible candles
  const visibleCandles = useMemo(() => {
    const start = Math.max(0, visibleRange.start);
    const end = Math.min(chartData.length, visibleRange.end);
    return chartData.slice(start, end);
  }, [chartData, visibleRange]);
  
  // Calculate price range for visible candles
  const priceRange = useMemo(() => {
    if (visibleCandles.length === 0) return { min: 0, max: 0 };
    
    const prices = visibleCandles.flatMap(candle => [candle.high, candle.low]);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const padding = (max - min) * 0.1; // 10% padding
    
    return {
      min: min - padding,
      max: max + padding,
    };
  }, [visibleCandles]);
  
  // Calculate candle width and positions
  const candleWidth = Math.max(2, chartWidth / visibleCandles.length - 1);
  
  // Convert price to Y coordinate
  const priceToY = useCallback((price: number) => {
    const range = priceRange.max - priceRange.min;
    if (range === 0) return chartHeight / 2;
    return chartHeight - ((price - priceRange.min) / range) * chartHeight;
  }, [priceRange, chartHeight]);
  
  // Convert timestamp to X coordinate
  const timestampToX = useCallback((index: number) => {
    return (index / visibleCandles.length) * chartWidth;
  }, [visibleCandles.length, chartWidth]);
  
  // Handle pan gesture
  const onPanGestureEvent = useCallback((event: any) => {
    const { translationX, translationY } = event.nativeEvent;
    
    if (isDragging) {
      // Update crosshair position
      const x = Math.max(0, Math.min(chartWidth, translationX));
      const candleIndex = Math.floor((x / chartWidth) * visibleCandles.length);
      setCrosshairPosition(candleIndex);
    }
  }, [isDragging, chartWidth, visibleCandles.length]);
  
  const onPanHandlerStateChange = useCallback((event: any) => {
    const { state, translationX } = event.nativeEvent;
    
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
  
  // Handle pinch gesture for zooming
  const onPinchGestureEvent = useCallback((event: any) => {
    const { scale: scaleValue } = event.nativeEvent;
    scale.setValue(scaleValue);
  }, [scale]);
  
  const onPinchHandlerStateChange = useCallback((event: any) => {
    const { state, scale: scaleValue } = event.nativeEvent;
    
    if (state === State.END) {
      // Update visible range based on zoom
      const newRange = Math.max(10, Math.min(100, visibleRange.end - visibleRange.start));
      const center = (visibleRange.start + visibleRange.end) / 2;
      const newStart = Math.max(0, center - newRange / 2);
      const newEnd = Math.min(chartData.length, newStart + newRange);
      
      setVisibleRange({ start: newStart, end: newEnd });
      
      // Reset scale
      scale.setValue(1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [visibleRange, chartData.length, scale]);
  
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
  }, [timestampToX, priceToY, candleWidth]);
  
  // Render crosshair
  const renderCrosshair = useCallback(() => {
    if (crosshairPosition === null || !visibleCandles[crosshairPosition]) return null;
    
    const candle = visibleCandles[crosshairPosition];
    const x = timestampToX(crosshairPosition);
    
    return (
      <G>
        {/* Vertical line */}
        <Line
          x1={x + candleWidth / 2}
          y1={0}
          x2={x + candleWidth / 2}
          y2={chartHeight}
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
  }, [crosshairPosition, visibleCandles, timestampToX, priceToY, candleWidth, chartHeight]);
  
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
        <PinchGestureHandler
          ref={pinchRef}
          onGestureEvent={onPinchGestureEvent}
          onHandlerStateChange={onPinchHandlerStateChange}
        >
          <Animated.View style={{ flex: 1 }}>
            <PanGestureHandler
              ref={panRef}
              onGestureEvent={onPanGestureEvent}
              onHandlerStateChange={onPanHandlerStateChange}
              simultaneousHandlers={pinchRef}
            >
              <Animated.View style={{ flex: 1 }}>
                <Svg width={chartWidth} height={chartHeight}>
                  {/* Grid lines */}
                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <Line
                      key={ratio}
                      x1={0}
                      y1={chartHeight * ratio}
                      x2={chartWidth}
                      y2={chartHeight * ratio}
                      stroke={Colors.brand.whiteOpacity10}
                      strokeWidth={1}
                    />
                  ))}
                  
                  {/* Candlesticks */}
                  {visibleCandles.map((candle, index) => renderCandlestick(candle, index))}
                  
                  {/* Crosshair */}
                  {renderCrosshair()}
                </Svg>
              </Animated.View>
            </PanGestureHandler>
          </Animated.View>
        </PinchGestureHandler>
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
    marginBottom: 12,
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

export default CustomTradingChart;
