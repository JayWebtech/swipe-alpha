import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { 
  GestureHandlerRootView,
  PanGestureHandler,
  PinchGestureHandler,
  State,
} from 'react-native-gesture-handler';
import Svg, { Rect, Line, Circle, Text as SvgText, G } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { useCandlesWithWebSocket } from '@/hooks/useExtendedTrading';
import { Candle } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CandleData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TradingChartProps {
  symbol?: string;
  height?: number;
  timeframe?: string;
  onTimeframeChange?: (timeframe: string) => void;
}

type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

// Convert Extended API candles to internal CandleData format
const convertCandlesToCandleData = (candles: Candle[]): CandleData[] => {
  return candles.map(candle => ({
    timestamp: candle.T,
    open: parseFloat(candle.o),
    high: parseFloat(candle.h),
    low: parseFloat(candle.l),
    close: parseFloat(candle.c),
    volume: parseFloat(candle.v || '0'),
  }));
};

// Generate comprehensive demo candlestick data with volume (fallback)
const generateCandleData = (): CandleData[] => {
  const data: CandleData[] = [];
  let basePrice = 33000;
  let timestamp = Date.now() - (7 * 24 * 60 * 60 * 1000); // Start 7 days ago
  
  for (let i = 0; i < 1008; i++) { // 7 days of 10-minute candles
    const volatility = 0.015; // 1.5% volatility
    const trend = Math.sin(i / 100) * 0.005; // Slight trend
    const randomChange = (Math.random() - 0.5) * volatility;
    
    const open = basePrice;
    const close = basePrice * (1 + trend + randomChange);
    const high = Math.max(open, close) * (1 + Math.random() * 0.008);
    const low = Math.min(open, close) * (1 - Math.random() * 0.008);
    const volume = Math.random() * 2000000 + 800000; // Random volume
    
    data.push({
      timestamp: timestamp + (i * 10 * 60 * 1000), // 10-minute intervals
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

const demoCandleData = generateCandleData();

const TradingChart: React.FC<TradingChartProps> = ({ 
  symbol = 'BTC/USD', 
  height = 400,
  timeframe = '1h',
  onTimeframeChange,
}) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>(timeframe as Timeframe);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 }); // Will be updated to show recent data
  const [crosshairPosition, setCrosshairPosition] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isZooming, setIsZooming] = useState(false);

  // State for managing historical data loading
  const [isLoadingMoreData, setIsLoadingMoreData] = useState(false);
  const [hasReachedBeginning, setHasReachedBeginning] = useState(false);
  const [endTime, setEndTime] = useState<number | undefined>(undefined);
  const [originalDataLength, setOriginalDataLength] = useState(0);
  const [isExploringHistorical, setIsExploringHistorical] = useState(false);

  // Fetch real candle data with WebSocket real-time updates
  const { 
    candles: rawCandles, 
    loading: candlesLoading, 
    error: candlesError, 
    isConnected,
    refetch: refetchCandles
  } = useCandlesWithWebSocket(
    symbol,
    'trades',
    selectedTimeframe,
    1000, // Get more candles for better chart experience
    endTime
  );

  // Convert candles to internal format and ensure newest data is at the end
  const chartData = useMemo(() => {
    if (rawCandles && rawCandles.length > 0) {
      // Sort candles by timestamp to ensure chronological order (oldest to newest)
      const sortedCandles = [...rawCandles].sort((a, b) => a.T - b.T);
      return convertCandlesToCandleData(sortedCandles);
    }
    return demoCandleData; // Fallback to demo data
  }, [rawCandles]);

  // Function to load more historical data
  const loadMoreHistoricalData = useCallback(async () => {
    if (isLoadingMoreData || hasReachedBeginning || chartData.length === 0) return;
    
    setIsLoadingMoreData(true);
    
    try {
      // Get the timestamp of the oldest candle
      const oldestCandle = chartData[0];
      if (oldestCandle) {
        const previousDataLength = chartData.length;
        
        // Set endTime to the oldest candle's timestamp to load data before it
        setEndTime(oldestCandle.timestamp);
        
        // Trigger a refetch with the new endTime
        await refetchCandles();
        
        // Check if we got new data
        // If no new data was loaded, we've reached the beginning
        setTimeout(() => {
          if (chartData.length === previousDataLength) {
            setHasReachedBeginning(true);
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Error loading more historical data:', error);
      setHasReachedBeginning(true);
    } finally {
      setIsLoadingMoreData(false);
    }
  }, [isLoadingMoreData, hasReachedBeginning, chartData, refetchCandles]);

  // Track original data length for first load
  React.useEffect(() => {
    if (chartData.length > 0 && originalDataLength === 0) {
      setOriginalDataLength(chartData.length);
    }
  }, [chartData.length, originalDataLength]);

  // Auto-scroll to show the most recent data when new data arrives
  React.useEffect(() => {
    if (chartData.length > 0) {
      const visibleCandlesCount = 50; // Show last 50 candles
      const newStart = Math.max(0, chartData.length - visibleCandlesCount);
      const newEnd = chartData.length;
      
      // Only auto-scroll if:
      // 1. This is the very first load (visibleRange.end === 50)
      // 2. We're not currently dragging
      // 3. We're not loading historical data
      // 4. We're not exploring historical data
      // 5. We're viewing recent data (end is close to the total length)
      const isFirstLoad = visibleRange.end === 50;
      const isViewingRecentData = visibleRange.end >= chartData.length - 5; // Very close to the end
      const shouldAutoScroll = !isDragging && !isLoadingMoreData && !isExploringHistorical && (isFirstLoad || isViewingRecentData);
      
      if (shouldAutoScroll) {
        setVisibleRange({ start: newStart, end: newEnd });
      }
    }
  }, [chartData.length, isDragging, visibleRange.end, isLoadingMoreData]);

  // Check if we need to load more data when user scrolls to the beginning
  React.useEffect(() => {
    if (visibleRange.start <= 5 && !isLoadingMoreData && !hasReachedBeginning) {
      // User is near the beginning of current data, load more historical data
      loadMoreHistoricalData();
    }
  }, [visibleRange.start, isLoadingMoreData, hasReachedBeginning, loadMoreHistoricalData]);

  // Detect when user is exploring historical data
  React.useEffect(() => {
    if (chartData.length > 0) {
      const isViewingHistoricalData = visibleRange.end < chartData.length - 10;
      setIsExploringHistorical(isViewingHistoricalData);
    }
  }, [visibleRange.end, chartData.length]);
  const chartWidth = SCREEN_WIDTH - 32;
  const chartHeight = height - 60; // Minimal space reservation to maximize chart area
  
  // Gesture handlers
  const panRef = useRef<PanGestureHandler>(null);
  const scale = useRef(new Animated.Value(1)).current;
  
  // Animated values for smooth transitions
  const animatedScale = useRef(new Animated.Value(1)).current;
  const animatedOpacity = useRef(new Animated.Value(1)).current;
  const rangeAnimation = useRef<Animated.CompositeAnimation | null>(null);
  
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
  
  // Handle pan gesture for horizontal scrolling and crosshair
  const onPanGestureEvent = useCallback((event: any) => {
    const { translationX, x, velocityX } = event.nativeEvent;
    
    // Handle horizontal scrolling with momentum
    // Swipe right = show older data (move start backward)
    // Swipe left = show newer data (move start forward)
    const sensitivity = 0.15; // Adjust sensitivity for smoother scrolling
    const range = visibleRange.end - visibleRange.start;
    const scrollAmount = Math.floor(translationX * sensitivity);
    
    let newStart = visibleRange.start - scrollAmount;
    let newEnd = newStart + range;
    
    // Ensure we don't go beyond the data boundaries
    if (newStart < 0) {
      newStart = 0;
      newEnd = Math.min(chartData.length, range);
    } else if (newEnd > chartData.length) {
      newEnd = chartData.length;
      newStart = Math.max(0, newEnd - range);
    }
    
    if (newStart !== visibleRange.start || newEnd !== visibleRange.end) {
      setVisibleRange({ start: newStart, end: newEnd });
    }
    
    // Update crosshair position based on touch position
    const touchX = Math.max(0, Math.min(chartWidth, x));
    const candleIndex = Math.floor((touchX / chartWidth) * visibleCandles.length);
    setCrosshairPosition(candleIndex);
  }, [chartWidth, visibleCandles.length, visibleRange, chartData.length]);
  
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
        // Keep crosshair visible for a moment after drag ends
        setTimeout(() => {
          setCrosshairPosition(null);
        }, 1000);
        break;
    }
  }, []);
  
  // Smooth transition function for zoom
  const animateZoomTransition = useCallback((newStart: number, newEnd: number) => {
    // Stop any existing animation
    if (rangeAnimation.current) {
      rangeAnimation.current.stop();
    }
    
    setIsZooming(true);
    
    // Animate with bounce effect
    rangeAnimation.current = Animated.sequence([
      // Quick scale up with fade
      Animated.parallel([
        Animated.timing(animatedOpacity, {
          toValue: 0.4,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(animatedScale, {
          toValue: 1.05,
          duration: 100,
          useNativeDriver: true,
        })
      ]),
      // Update range and bounce back
      Animated.parallel([
        Animated.timing(animatedOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(animatedScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        })
      ])
    ]);
    
    rangeAnimation.current.start(() => {
      setVisibleRange({ start: newStart, end: newEnd });
      setIsZooming(false);
      rangeAnimation.current = null;
    });
  }, [animatedOpacity, animatedScale]);

  // Handle pinch gesture for zooming
  const onPinchGestureEvent = useCallback((event: any) => {
    const { scale: scaleValue } = event.nativeEvent;
    scale.setValue(scaleValue);
    
    // Update animated scale for real-time feedback
    animatedScale.setValue(scaleValue);
  }, [scale, animatedScale]);
  
  const onPinchHandlerStateChange = useCallback((event: any) => {
    const { state, scale: scaleValue } = event.nativeEvent;
    
    if (state === State.END) {
      // Calculate new range based on pinch scale
      const currentRange = visibleRange.end - visibleRange.start;
      const center = (visibleRange.start + visibleRange.end) / 2;
      
      // Scale the range inversely (pinch out = zoom in = smaller range)
      const newRange = Math.max(10, Math.min(100, currentRange / scaleValue));
      
      let newStart = center - newRange / 2;
      let newEnd = newStart + newRange;
      
      // Ensure we don't go beyond the data boundaries
      if (newStart < 0) {
        newStart = 0;
        newEnd = Math.min(chartData.length, newRange);
      } else if (newEnd > chartData.length) {
        newEnd = chartData.length;
        newStart = Math.max(0, newEnd - newRange);
      }
      
      // Use smooth transition for zoom
      animateZoomTransition(newStart, newEnd);
      
      // Reset scale
      scale.setValue(1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [visibleRange, chartData.length, scale, animateZoomTransition]);
  
  // Handle timeframe change
  const handleTimeframeChange = useCallback((timeframe: Timeframe) => {
    console.log('Timeframe changed to:', timeframe);
    setSelectedTimeframe(timeframe);
    onTimeframeChange?.(timeframe);
    
    // Reset historical data loading state when timeframe changes
    setEndTime(undefined);
    setHasReachedBeginning(false);
    setIsLoadingMoreData(false);
    setOriginalDataLength(0);
    setIsExploringHistorical(false);
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [onTimeframeChange]);
  
  // Get current price info
  const currentPrice = chartData[chartData.length - 1]?.close || 0;
  const previousPrice = chartData[chartData.length - 2]?.close || currentPrice;
  const priceChange = currentPrice - previousPrice;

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
          fill={color}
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
          ${Number(candle.close).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </SvgText>
      </G>
    );
  }, [crosshairPosition, visibleCandles, timestampToX, priceToY, candleWidth, chartHeight]);

  // Show loading state
  if (candlesLoading && chartData === demoCandleData) {
    return (
      <View style={[styles.container, { height, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.loadingText}>Loading chart data...</Text>
      </View>
    );
  }

  // Show error state
  if (candlesError && chartData === demoCandleData) {
    return (
      <View style={[styles.container, { height, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>Failed to load chart data</Text>
        <Text style={styles.errorSubtext}>Using demo data</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={[styles.container, { height }]}>
      {/* Header */}
      <View style={styles.header}>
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
        {/* Connection Status Indicator */}
        <View style={[styles.connectionIndicator, { backgroundColor: isConnected ? Colors.brand.success : Colors.brand.error }]}>
          <Text style={styles.connectionText}>
            {isConnected ? '●' : '○'} {isConnected ? 'Live' : 'Offline'}
          </Text>
        </View>
        
        {/* Go to Latest Button */}
        {visibleRange.end < chartData.length && !isZooming && (
          <TouchableOpacity 
            style={styles.goToLatestButton}
            onPress={() => {
              const visibleCandlesCount = visibleRange.end - visibleRange.start;
              const newStart = Math.max(0, chartData.length - visibleCandlesCount);
              const newEnd = chartData.length;
              setVisibleRange({ start: newStart, end: newEnd });
              setIsExploringHistorical(false);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Text style={styles.goToLatestText}>Latest</Text>
          </TouchableOpacity>
        )}
        
        {/* Loading More Data Indicator */}
        {isLoadingMoreData && (
          <View style={styles.loadingMoreIndicator}>
            <Text style={styles.loadingMoreText}>Loading more data...</Text>
          </View>
        )}
        
        {/* Reached Beginning Indicator */}
        {hasReachedBeginning && visibleRange.start <= 5 && (
          <View style={styles.reachedBeginningIndicator}>
            <Text style={styles.reachedBeginningText}>No more historical data</Text>
          </View>
        )}
        
        {/* Zoom Indicator */}
        {isZooming && (
          <View style={styles.zoomIndicator}>
            <Text style={styles.zoomText}>Zooming...</Text>
          </View>
        )}
        
        <PinchGestureHandler
          onGestureEvent={onPinchGestureEvent}
          onHandlerStateChange={onPinchHandlerStateChange}
        >
          <Animated.View style={{ flex: 1 }}>
            <PanGestureHandler
              ref={panRef}
              onGestureEvent={onPanGestureEvent}
              onHandlerStateChange={onPanHandlerStateChange}
            >
              <Animated.View 
                style={{ 
                  flex: 1,
                  transform: [{ scale: animatedScale }],
                  opacity: animatedOpacity,
                }}
              >
                <Svg width={chartWidth} height={chartHeight}>
                 
                  {/* Horizontal Grid lines */}
                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <Line
                      key={`h-${ratio}`}
                      x1={0}
                      y1={chartHeight * ratio}
                      x2={chartWidth}
                      y2={chartHeight * ratio}
                      stroke={Colors.brand.whiteOpacity10}
                      strokeWidth={1}
                    />
                  ))}
                  
                  {/* Vertical Grid lines */}
                  {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
                    <Line
                      key={`v-${ratio}`}
                      x1={chartWidth * ratio}
                      y1={0}
                      x2={chartWidth * ratio}
                      y2={chartHeight}
                      stroke={Colors.brand.whiteOpacity10}
                      strokeWidth={1}
                    />
                  ))}
                  
                  {/* Candlesticks */}
                  {visibleCandles.map((candle, index) => renderCandlestick(candle, index))}
                  
                  {/* Crosshair */}
                  {renderCrosshair()}
                </Svg>
                
                {/* Price Labels on the Right */}
                <View style={styles.priceLabels}>
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const price = priceRange.min + (priceRange.max - priceRange.min) * (1 - ratio);
                    return (
                      <Text key={ratio} style={styles.priceLabel}>
                        {Number(price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                    );
                  })}
                </View>
                
                {/* Time Labels at the Bottom */}
                <View style={styles.timeLabels}>
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const index = Math.floor(ratio * (visibleCandles.length - 1));
                    const candle = visibleCandles[index];
                    if (!candle) return null;
                    
                    const date = new Date(candle.timestamp);
                    const timeString = date.toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: false 
                    });
                    
                    return (
                      <Text key={ratio} style={styles.timeLabel}>
                        {timeString}
                      </Text>
                    );
                  })}
                </View>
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
              ${Number(visibleCandles[crosshairPosition].open).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={[styles.ohlcLabel, { color: Colors.brand.success }]}>H:</Text>
            <Text style={[styles.ohlcValue, { color: Colors.brand.success }]}>
              ${Number(visibleCandles[crosshairPosition].high).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={[styles.ohlcLabel, { color: Colors.brand.error }]}>L:</Text>
            <Text style={[styles.ohlcValue, { color: Colors.brand.error }]}>
              ${Number(visibleCandles[crosshairPosition].low).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.ohlcRow}>
            <Text style={styles.ohlcLabel}>C:</Text>
            <Text style={styles.ohlcValue}>
              ${Number(visibleCandles[crosshairPosition].close).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
    paddingVertical: 4,
    backgroundColor: Colors.brand.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  symbolInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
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
    marginTop: 2,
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
  rangeIndicator: {
    alignItems: 'center',
    marginTop: 2,
    paddingHorizontal: 16,
  },
  rangeText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  rangeSubtext: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginTop: 2,
  },
  chartContainer: {
    flex: 1,
    backgroundColor: Colors.brand.background,
    position: 'relative',
    minHeight: 300, // Ensure minimum height
  },
  connectionIndicator: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  connectionText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '600',
  },
  goToLatestButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  goToLatestText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  loadingMoreIndicator: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  loadingMoreText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  reachedBeginningIndicator: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  reachedBeginningText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '500',
  },
  zoomIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  zoomText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
  },
  priceLabels: {
    position: 'absolute',
    right: 8,
    top: 0,
    bottom: 0,
    width: 60,
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  priceLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'right',
  },
  timeLabels: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  timeLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  loadingText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.brand.error,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorSubtext: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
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

export default TradingChart;
