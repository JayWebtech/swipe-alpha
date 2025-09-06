import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { extendedApi } from '../services/extendedApi';
import { queryKeys } from '../lib/queryClient';
import { Market, MarketStats, Candle, OrderBook, Trade } from '../types';
import { CandlesWebSocketMessage } from '../types/websocket';

export function useMarketData(symbol?: string) {
  const {
    data: markets = [],
    isLoading: marketsLoading,
    error: marketsError,
    refetch: refetchMarkets,
  } = useQuery({
    queryKey: queryKeys.markets,
    queryFn: () => extendedApi.getMarkets(),
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });

  const {
    data: currentMarket,
    isLoading: marketLoading,
    error: marketError,
  } = useQuery({
    queryKey: queryKeys.market(symbol || ''),
    queryFn: () => {
      const convertedSymbol = extendedApi.convertSymbolFormat(symbol!);
      return extendedApi.getMarketStats(convertedSymbol);
    },
    enabled: !!symbol,
    staleTime: 60 * 1000, // 2 seconds for market stats
  });

  return {
    markets,
    currentMarket: currentMarket || null,
    loading: marketsLoading || marketLoading,
    error: marketsError?.message || marketError?.message || null,
    refetch: refetchMarkets,
  };
}

export function useTradingPairs() {
  const [searchQuery, setSearchQuery] = useState('');
  
  const {
    data: allPairs = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.markets,
    queryFn: async () => {
      const markets = await extendedApi.getMarkets();
      return markets.filter(market => market.active && market.status === 'ACTIVE');
    },
    staleTime: 30 * 1000, // 30 seconds for market list
    refetchInterval: 60 * 1000, // Refetch every minute
  });

  // Filter pairs based on search query
  const filteredPairs = useMemo(() => {
    if (!searchQuery.trim()) return allPairs;
    
    return allPairs.filter(pair =>
      pair.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.assetName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, allPairs]);

  return {
    searchQuery,
    setSearchQuery,
    allPairs,
    filteredPairs,
    loading,
    error: error?.message || null,
    refetch,
  };
}

// Custom hook for candles data using TanStack Query
export function useCandles(
  market?: string,
  candleType: 'trades' | 'mark-prices' | 'index-prices' = 'trades',
  interval: string = '1h',
  limit: number = 100,
  endTime?: number
) {
  const {
    data: candles = [],
    isLoading: loading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: queryKeys.candles(market || '', interval, candleType),
    queryFn: () => {
      if (!market) return Promise.resolve([]);
      const convertedSymbol = extendedApi.convertSymbolFormat(market);
      return extendedApi.getCandles(convertedSymbol, candleType, interval, limit, endTime);
    },
    enabled: !!market,
    staleTime: 5 * 1000, // 5 seconds for real-time data
    refetchInterval: 10 * 1000, // Refetch every 10 seconds
    refetchIntervalInBackground: true,
  });

  return {
    candles,
    loading: loading || isRefetching,
    error: error?.message || null,
    refetch,
  };
}

// Custom hook for real-time candles WebSocket
export function useCandlesWebSocket(
  market?: string,
  candleType: 'trades' | 'mark-prices' | 'index-prices' = 'trades',
  interval: string = '1h'
) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(async () => {
    if (!market) return;

    try {
      setError(null);
      
      // Get WebSocket connection info from backend
      const wsInfo = await extendedApi.getCandlesWebSocket(
        extendedApi.convertSymbolFormat(market),
        candleType,
        extendedApi.convertTimeframeToInterval(interval)
      );

      // Create WebSocket connection
      // Note: WebSocket constructor doesn't support headers directly
      // For Extended.finance, we need to include the API key in the URL or use a different approach
      let wsUrl = wsInfo.wsUrl;
      
      // Add API key as query parameter if headers are provided
      if (wsInfo.headers && wsInfo.headers['X-Api-Key']) {
        const url = new URL(wsUrl);
        url.searchParams.set('api_key', wsInfo.headers['X-Api-Key']);
        wsUrl = url.toString();
      }
      
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log(`Candles WebSocket connected for ${market}`);
        setIsConnected(true);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message: CandlesWebSocketMessage = JSON.parse(event.data);
          
          if (message.data && Array.isArray(message.data)) {
            // Update candles with new data
            setCandles(prevCandles => {
              const newCandles = [...prevCandles];
              
              message.data.forEach(newCandle => {
                // Find existing candle by timestamp
                const existingIndex = newCandles.findIndex(
                  candle => candle.T === newCandle.T
                );
                
                if (existingIndex >= 0) {
                  // Update existing candle
                  newCandles[existingIndex] = newCandle;
                } else {
                  // Add new candle (insert in correct position by timestamp)
                  const insertIndex = newCandles.findIndex(
                    candle => candle.T < newCandle.T
                  );
                  
                  if (insertIndex >= 0) {
                    newCandles.splice(insertIndex, 0, newCandle);
                  } else {
                    newCandles.push(newCandle);
                  }
                }
              });
              
              // Sort by timestamp (newest first)
              return newCandles.sort((a, b) => b.T - a.T);
            });
          }
        } catch (err) {
          console.error('Error parsing candles WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('Candles WebSocket error:', error);
        console.error('WebSocket URL:', wsInfo.wsUrl);
        console.error('WebSocket headers:', wsInfo.headers);
        setError(`WebSocket connection error: ${(error as any).message || 'Unknown error'}`);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log(`Candles WebSocket disconnected for ${market}`);
        setIsConnected(false);
        
        // Attempt to reconnect
        if (reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`Attempting to reconnect candles WebSocket (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            connect();
          }, delay);
        } else {
          setError('Failed to reconnect after multiple attempts. Falling back to REST API polling.');
          // Fallback to REST API polling when WebSocket fails completely
          console.log('WebSocket failed, will rely on REST API polling for real-time data');
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Error setting up candles WebSocket:', err);
      setError(err instanceof Error ? err.message : 'Failed to setup WebSocket');
    }
  }, [market, candleType, interval]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttempts.current = 0;
  }, []);

  // Connect when market or interval changes
  useEffect(() => {
    if (market) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [market, candleType, interval, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    candles,
    isConnected,
    error,
    connect,
    disconnect,
  };
}

// Hybrid hook that combines REST API and WebSocket for optimal real-time experience
export function useCandlesWithWebSocket(
  market?: string,
  candleType: 'trades' | 'mark-prices' | 'index-prices' = 'trades',
  interval: string = '1h',
  limit: number = 1000,
  endTime?: number
) {
  // Get initial data from REST API
  const { 
    candles: restCandles, 
    loading: restLoading, 
    error: restError, 
    refetch: refetchRest 
  } = useCandles(market, candleType, interval, limit, endTime);

  // Log timeframe changes for debugging
  React.useEffect(() => {
    if (market && interval) {
      console.log('useCandlesWithWebSocket - Market:', market, 'Interval:', interval, 'Converted:', extendedApi.convertTimeframeToInterval(interval));
    }
  }, [market, interval]);

  // Get real-time updates from WebSocket
  const { 
    candles: wsCandles, 
    isConnected, 
    error: wsError 
  } = useCandlesWebSocket(market, candleType, interval);

  // Combine REST and WebSocket data
  const combinedCandles = useMemo(() => {
    if (wsCandles.length > 0) {
      // Use WebSocket data if available (more real-time)
      return wsCandles;
    }
    // Fallback to REST API data
    return restCandles;
  }, [restCandles, wsCandles]);

  // Determine loading state
  const loading = restLoading && combinedCandles.length === 0;
  
  // Determine error state
  const error = restError || wsError;

  return {
    candles: combinedCandles,
    loading,
    error,
    isConnected,
    refetch: refetchRest,
  };
}

// Custom hook for order book data using TanStack Query
export function useOrderBook(market?: string) {
  const {
    data: orderBook,
    isLoading: loading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: queryKeys.orderBook(market || ''),
    queryFn: async () => {
      if (!market) return Promise.resolve(null);
      try {
        const convertedSymbol = extendedApi.convertSymbolFormat(market);
        const result = await extendedApi.getOrderBook(convertedSymbol);
        console.log('useOrderBook: API response', result);
        return result;
      } catch (err) {
        console.error('useOrderBook: API error', { market, error: err });
        throw err;
      }
    },
    enabled: !!market,
    staleTime: 2 * 5000, // 2 seconds for real-time data
    refetchInterval: 5 * 1000, // Refetch every 5 seconds as fallback
    refetchIntervalInBackground: true,
  });

  return {
    orderBook,
    loading: loading || isRefetching,
    error: error?.message || null,
    refetch,
  };
}

// Custom hook for trades data using TanStack Query
export function useTrades(market?: string) {
  const {
    data: trades = [],
    isLoading: loading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: queryKeys.trades(market || ''),
    queryFn: async () => {
      if (!market) return Promise.resolve([]);
      try {
        const convertedSymbol = extendedApi.convertSymbolFormat(market);
        const result = await extendedApi.getTrades(convertedSymbol);
        console.log('useTrades: API response', { market, result });
        return result;
      } catch (err) {
        console.error('useTrades: API error', { market, error: err });
        throw err;
      }
    },
    enabled: !!market,
    staleTime: 1 * 5000, // 1 second for real-time data
    refetchInterval: 3 * 1000, // Refetch every 3 seconds as fallback
    refetchIntervalInBackground: true,
  });

  return {
    trades,
    loading: loading || isRefetching,
    error: error?.message || null,
    refetch,
  };
}

// Custom hook for real-time order book WebSocket
export function useOrderBookWebSocket(market?: string) {
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(async () => {
    if (!market) return;

    try {
      setError(null);
      
      // Get WebSocket connection info from backend
      const wsInfo = await extendedApi.getOrderBookWebSocket(
        extendedApi.convertSymbolFormat(market),
        20 // depth
      );

      // Create WebSocket connection
      let wsUrl = wsInfo.wsUrl;
      
      // Add API key as query parameter if headers are provided
      if (wsInfo.headers && wsInfo.headers['X-Api-Key']) {
        const url = new URL(wsUrl);
        url.searchParams.set('api_key', wsInfo.headers['X-Api-Key']);
        wsUrl = url.toString();
      }
      
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log(`Order Book WebSocket connected for ${market}`);
        setIsConnected(true);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.data) {
            setOrderBook(message.data);
          }
        } catch (err) {
          console.error('Error parsing order book WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('Order Book WebSocket error:', error);
        setError(`WebSocket connection error: ${(error as any).message || 'Unknown error'}`);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log(`Order Book WebSocket disconnected for ${market}`);
        setIsConnected(false);
        
        // Attempt to reconnect
        if (reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`Attempting to reconnect order book WebSocket (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            connect();
          }, delay);
        } else {
          setError('Failed to reconnect after multiple attempts. Falling back to REST API polling.');
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Error setting up order book WebSocket:', err);
      setError(err instanceof Error ? err.message : 'Failed to setup WebSocket');
    }
  }, [market]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttempts.current = 0;
  }, []);

  // Connect when market changes
  useEffect(() => {
    if (market) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [market, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    orderBook,
    isConnected,
    error,
    connect,
    disconnect,
  };
}

// Custom hook for real-time trades WebSocket
export function useTradesWebSocket(market?: string) {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(async () => {
    if (!market) return;

    try {
      setError(null);
      
      // Get WebSocket connection info from backend
      const wsInfo = await extendedApi.getTradesWebSocket(
        extendedApi.convertSymbolFormat(market)
      );

      // Create WebSocket connection
      let wsUrl = wsInfo.wsUrl;
      
      // Add API key as query parameter if headers are provided
      if (wsInfo.headers && wsInfo.headers['X-Api-Key']) {
        const url = new URL(wsUrl);
        url.searchParams.set('api_key', wsInfo.headers['X-Api-Key']);
        wsUrl = url.toString();
      }
      
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log(`Trades WebSocket connected for ${market}`);
        setIsConnected(true);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.data && Array.isArray(message.data)) {
            setTrades(prevTrades => {
              // Add new trades to the beginning and keep only the latest 50
              const newTrades = [...message.data, ...prevTrades].slice(0, 50);
              return newTrades;
            });
          }
        } catch (err) {
          console.error('Error parsing trades WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('Trades WebSocket error:', error);
        setError(`WebSocket connection error: ${(error as any).message || 'Unknown error'}`);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log(`Trades WebSocket disconnected for ${market}`);
        setIsConnected(false);
        
        // Attempt to reconnect
        if (reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`Attempting to reconnect trades WebSocket (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            connect();
          }, delay);
        } else {
          setError('Failed to reconnect after multiple attempts. Falling back to REST API polling.');
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Error setting up trades WebSocket:', err);
      setError(err instanceof Error ? err.message : 'Failed to setup WebSocket');
    }
  }, [market]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttempts.current = 0;
  }, []);

  // Connect when market changes
  useEffect(() => {
    if (market) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [market, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    trades,
    isConnected,
    error,
    connect,
    disconnect,
  };
}

// Hybrid hooks that combine REST API and WebSocket for optimal real-time experience
export function useOrderBookWithWebSocket(market?: string) {
  // Get initial data from REST API
  const { 
    orderBook: restOrderBook, 
    loading: restLoading, 
    error: restError, 
    refetch: refetchRest 
  } = useOrderBook(market);

  // Get real-time updates from WebSocket
  const { 
    orderBook: wsOrderBook, 
    isConnected, 
    error: wsError 
  } = useOrderBookWebSocket(market);

  // Combine REST and WebSocket data
  const combinedOrderBook = useMemo(() => {
    if (wsOrderBook) {
      // Use WebSocket data if available (more real-time)
      return wsOrderBook;
    }
    // Fallback to REST API data
    return restOrderBook;
  }, [restOrderBook, wsOrderBook]);

  // Determine loading state
  const loading = restLoading && !combinedOrderBook;
  
  // Determine error state
  const error = restError || wsError;

  return {
    orderBook: combinedOrderBook,
    loading,
    error,
    isConnected,
    refetch: refetchRest,
  };
}

export function useTradesWithWebSocket(market?: string) {
  // Get initial data from REST API
  const { 
    trades: restTrades, 
    loading: restLoading, 
    error: restError, 
    refetch: refetchRest 
  } = useTrades(market);

  // Get real-time updates from WebSocket
  const { 
    trades: wsTrades, 
    isConnected, 
    error: wsError 
  } = useTradesWebSocket(market);

  // Combine REST and WebSocket data
  const combinedTrades = useMemo(() => {
    if (wsTrades.length > 0) {
      // Use WebSocket data if available (more real-time)
      return wsTrades;
    }
    // Fallback to REST API data
    return restTrades;
  }, [restTrades, wsTrades]);

  // Determine loading state
  const loading = restLoading && combinedTrades.length === 0;
  
  // Determine error state
  const error = restError || wsError;

  return {
    trades: combinedTrades,
    loading,
    error,
    isConnected,
    refetch: refetchRest,
  };
}